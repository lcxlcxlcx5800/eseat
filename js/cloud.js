// 霞：古画要题字，就从画边横进来几道云，字写在云上。
// 这里管字怎么排、云伸多长、怎么来、怎么散；长什么样在着色器里。长度都按CSS像素算，画的时候再换成画上的尺寸。
import { TYPE, words } from './type.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const HAN = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f\u2014\u2018-\u201d\u2026]/,
  STOP = /[，。、：；！？）》」』”’]/, // 后半格是空的，收窄
  OPEN = /[（《「『“‘]/,
  ROWS = 12, // 图上一共放得下几行，包括正在散去的
  AGE = 3, // 图里记的先后，最多差这么多秒
  A = 0.52;
export class Cloud {
  constructor() {
    this.c = document.createElement('canvas');
    this.g = this.c.getContext('2d', { alpha: false, willReadFrequently: true });
    this.rows = []; // 云上的字，也包括正在散的
    this.bars = []; // 一行字托着一道云
    this.t = 0;
    this.go = 0; // 散到什么程度：0还在，1没了
    this.side = 'l';
    this.low = false; // 在上头，还是贴着下沿
    this.past = null; // 换了地方，原来那朵自己飘走，散完为止
    this.want = false;
    this.fresh = []; // 刚写好、还没送进显卡的几行
    this.calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.size(620, 322, 1, (620 / 322) * A);
  }
  // 整幅画多大；一个CSS像素合几个真像素；画面横向有多长；cut：只露出其中一块（立轴、小组件）
  size(W, H, D, XR, cut) {
    const w = cut ? cut.w * W : W,
      h = cut ? cut.h * H : H,
      k = cut ? 1 : clamp(w / 620, 0.9, 1.3),
      same = this.w === w && this.D === D && this.k === k;
    Object.assign(this, { w, h, D, k, px: XR / W, ox: cut ? cut.x * W : 0, oy: cut ? cut.y * H : 0 });
    if (same) return;
    this.rh = Math.ceil(34 * this.k * D);
    this.c.width = Math.min(4096, Math.ceil(Math.min(w, 980 * this.k) * D));
    this.c.height = this.rh;
    this.reset = true; // 图要重新开
    this.wipe();
  }
  wipe() {
    this.rows = [];
    this.bars = [];
    this.fresh = [];
    this.key = '';
    this.want = false;
    this.pen = this.past = null;
    this.go = 1;
  }
  // 换一边，或者从天上换到地上：原来那朵留在原处慢慢散，新的另起一朵
  _turn(side, low) {
    if (side === this.side && low === this.low) return;
    if (this.on && this.go < 1) {
      this.past = Object.assign(Object.create(Cloud.prototype), this, { past: null, want: false, pen: null, key: '' });
      for (const r of this.rows) r.out0 ||= this.t;
    }
    this.rows = [];
    this.bars = [];
    this.want = false;
    this.pen = null;
    this.go = 1;
    this.side = side;
    this.low = low;
  }
  get on() {
    return this.bars.length > 0;
  }
  // 鼠标是不是正指着云（CSS像素）
  hit(x, y) {
    const z = this.bars[this.bars.length - 1];
    if (!z || !this.want) return false;
    const m = Math.max(...this.bars.map((b) => b.x));
    return y < z.y + z.r && (this.side === 'r' ? x > this.w - m : x < m);
  }

  // ── 排字 ──汉字和西文之间让出一丝缝，标点收窄，全角空格当停顿
  _set(t, fs, sp) {
    const g = this.g,
      out = [];
    g.font = `400 ${fs}px ${TYPE}`;
    let x = 0,
      was = '';
    for (const m of String(t).matchAll(/[!-\u2017\u2020-\u2025\u2027-\u2e7f]+|[^]/gu)) {
      const s = m[0];
      if (/^\s$/.test(s)) {
        x += fs * (s === '\u3000' ? 1.15 : 0.3);
        was = '';
        out.push({ s: '', x, w: 0 });
        continue;
      }
      const han = HAN.test(s);
      if (was && han !== (was === 'h') && !STOP.test(s)) x += fs * 0.13;
      const w = g.measureText(s).width + (han ? 0 : s.length * fs * sp * 0.3),
        open = OPEN.test(s);
      if (han && w < fs * 0.7) {
        // 引号只有小半格宽，不用收，两边各让一点
        if (open) x += fs * 0.07;
        out.push({ s, x, w, han });
        x += w + fs * (open ? 0.03 : 0.08);
        was = open ? '' : 'h';
        continue;
      }
      out.push({ s, x: open ? x - fs * 0.4 : x, w, han });
      x += han ? (STOP.test(s) ? w * 0.68 : open ? w * 0.6 : w + fs * sp) : w + fs * sp * 0.4;
      was = open ? '' : han ? 'h' : 'l';
    }
    return { out, w: Math.max(0, x - (out.length ? fs * sp * 0.8 : 0)) };
  }
  // 放不下就先缩一号，再不行就省掉后面的
  _fit(l, max) {
    const { k } = this;
    let z = l.z;
    for (const q of [1, 0.9, 0.8]) {
      const s = this._set(l.t, l.z * q * k, this._sp(l.z * q));
      if (s.w <= max) return { ...l, z: l.z * q, ...s };
      z = l.z * q;
    }
    let t = [...l.t];
    while (t.length > 2) {
      t.pop();
      const s = this._set(t.join('') + '…', z * k, this._sp(z));
      if (s.w <= max) return { ...l, z, ...s };
    }
    return { ...l, z, ...this._set(l.t, z * k, this._sp(z)) };
  }
  _sp(z) {
    return z > 20 ? 0.14 : z > 15 ? 0.1 : 0.075;
  } // 字越大，字距越松
  // 这句话要占几行
  lines(l) {
    return this._wrap(l).length;
  }
  // 一行一行都摆得下，一个字不省吗
  whole(L, top = 30) {
    const max = this.w - 2 * this.M - 26 * this.k,
      set = L.flatMap((l) => this._wrap(l));
    return (
      set.length < ROWS - 1 &&
      set.every((l) => this._fit(l, max).t === l.t) &&
      top * this.k + set.reduce((a, l) => a + (l.z * 0.5 + 7.4) * this.k * 1.84, 0) < this.h - 8 * this.k
    );
  }
  // 指着的是第几条选项
  which(x, y) {
    if (!this.want) return -1;
    for (const r of this.rows) {
      if (r.opt === undefined || r.out0 || Math.abs(y - r.y) > r.r * 0.92) continue;
      const m = this.M + r.w + 22 * this.k;
      if (this.side === 'r' ? x > this.w - m : x < m) return r.opt;
    }
    return -1;
  }
  // 每条选项打头那个字的中心
  get heads() {
    return this.rows
      .filter((r) => r.opt !== undefined && !r.out0)
      .sort((a, b) => a.opt - b.opt)
      .map((r) => [(this.side === 'r' ? this.w - this.M - r.w : this.M) + r.fs * 0.5, r.y]);
  }
  // 一句话太长就分两行：断在标点后面，两行尽量一样长
  _wrap(l) {
    const { k, w } = this,
      W = (s) => this._set(s, l.z * k, this._sp(l.z)).w;
    if (!l.wrap || W(l.t) < Math.max(w * 0.46, 250 * k)) return [l];
    const T = words(String(l.t)),
      A = [];
    for (let i = 1; i < T.length; i++) {
      const a = T.slice(0, i).join('').trimEnd(),
        b = T.slice(i).join('').trimStart();
      if (!a || !b || STOP.test(b[0]) || OPEN.test(a.slice(-1))) continue;
      A.push([
        Math.abs(W(a) - W(b)) + (/[，。；：！？,.;:!?\s]$/.test(T[i - 1]) || /^\s$/.test(T[i]) ? 0 : 64 * k),
        a,
        b,
      ]);
    }
    if (!A.length) return [l];
    const [, a, b] = A.sort((x, y) => x[0] - y[0])[0];
    return [
      { ...l, t: a, wrap: 0 },
      { ...l, t: b, wrap: 0 },
    ];
  }
  // 一行写进图里。R笔画 G先后 B早就在的
  _paint(r) {
    const { g, D, rh } = this,
      W = this.c.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, rh);
    g.setTransform(D, 0, 0, D, 0, 0);
    g.font = `400 ${r.fs}px ${TYPE}`;
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.lineJoin = 'round';
    const y = rh / D / 2 + r.fs * 0.36,
      fat = clamp((17 - r.z) * 0.03, 0, 0.16) + (D < 1.5 ? 0.12 : 0), // 小字、普通屏上略微加粗，看着才一样重
      base = r.t0;
    const when = (p, R) => {
      const a = (p.t0 ?? base) - base,
        b = a + (p.lag || 0),
        q = (v) => Math.round((clamp(v, 0, AGE) / AGE) * 255),
        old = a <= -0.001 ? 255 : 0;
      if (old || !p.lag) return `rgb(${R},${q(a)},${old})`;
      const G = g.createLinearGradient(6 + p.x, 0, 6 + p.x + p.w, 0); // 一长串西文，字母也有先后
      G.addColorStop(0, `rgb(${R},${q(a)},0)`);
      G.addColorStop(1, `rgb(${R},${q(b)},0)`);
      return G;
    };
    for (const p of r.out) {
      if (!p.s) continue;
      g.fillStyle = when(p, 0);
      g.fillRect(6 + p.x - r.fs * 0.3, 0, p.w + r.fs * 0.6, rh / D);
    }
    for (const p of r.out) {
      if (!p.s) continue;
      g.fillStyle = g.strokeStyle = when(p, 255);
      g.letterSpacing = p.han ? '0px' : r.fs * this._sp(r.z) * 0.3 + 'px';
      g.fillText(p.s, 6 + p.x, y);
      if (fat > 0.02) {
        g.lineWidth = fat;
        g.strokeText(p.s, 6 + p.x, y);
      }
    }
    g.letterSpacing = '0px';
    // 这一行马上要送走，画布下一行还要用，先存一份
    const c = document.createElement('canvas');
    c.width = W;
    c.height = rh;
    c.getContext('2d', { alpha: false, willReadFrequently: true }).drawImage(this.c, 0, 0); // 寄走的时候要从字上取金粉
    r.im = c;
    this.fresh.push(r);
  }
  _slot() {
    const used = new Set([...this.rows, ...(this.past?.rows || [])].map((r) => r.slot));
    for (let i = 0; i < ROWS; i++) if (!used.has(i)) return i;
    const o = this.rows.filter((r) => r.out0).sort((a, b) => a.out0 - b.out0)[0];
    if (!o) return 0;
    this.rows.splice(this.rows.indexOf(o), 1);
    return o.slot;
  }

  // ── 摆字 ──L=[{t,z,a}]：字、大小、浓淡。o：side从哪边进来，top头一行离上沿多远
  say(L, o = {}) {
    const { k, w } = this,
      top = o.foot === undefined ? (o.top ?? 30) : 0;
    this._turn(o.side || this.side, o.foot !== undefined);
    const key = JSON.stringify([L, o.foot ?? top]);
    if (this.want && key === this.key) return;
    this.key = key;
    this.pen = null;
    if (!this.want) {
      for (const r of this.rows) r.out0 ||= this.t;
      if (this.go >= 1) this.bars = [];
    }
    const wake = !this.want || this.go > 0;
    this.want = true;
    this.edge = o.edge;
    this.front = !!o.front; // 低处的云画在最前面，不让月台和灯柱挡着
    this.solid = !!(o.front || o.solid); // 底下不是空空的天，云就画实一点
    const max = w - 2 * this.M - (o.edge ? 0 : 26 * k),
      live = this.rows.filter((r) => !r.out0),
      now = this.t;
    let y = top * k;
    const set = L.flatMap((l) => this._wrap(l)).map((l, i) => {
      const f = this._fit(l, max * (l.z > 19 ? 0.86 : 1)),
        fs = f.z * k,
        r = fs * 0.5 + (l.z > 19 ? 8.5 : 7.4) * k;
      y += i ? r * 0.92 : r;
      const q = { ...f, id: f.z.toFixed(1) + '|' + l.t, fs, r, y, i, a: l.a ?? 1 };
      y += r * 0.92;
      return q;
    });
    if (o.foot !== undefined) for (const q of set) q.y += this.h - o.foot * k - y; // 贴着下沿摆
    // 几条选项打头对齐
    const wide = Math.max(0, ...set.map((q) => (q.opt === undefined ? 0 : q.w)));
    for (const q of set) if (q.opt !== undefined) q.w = wide;
    for (const q of set) {
      const had = live.find((r) => r.id === q.id && !r.taken);
      if (had) {
        had.taken = true;
        Object.assign(had, { y: q.y, r: q.r, i: q.i, a: q.a, w: q.w, opt: q.opt });
        continue;
      }
      const was = !wake && live.find((r) => !r.taken && r.ink === undefined && r.i === q.i && r.z === q.z),
        part = was && this._keep(was, q),
        row = { ...q, taken: true, dx: part && this.side === 'r' ? q.w - was.w + was.dx : 0 },
        L = part || row.out,
        n = L.reduce((a, p) => a + Math.max(1, p.han ? 1 : p.s.length * 0.55), 0),
        gap = Math.min(0.026, 0.5 / Math.max(1, n));
      let at = now + (wake ? 0.2 + q.i * 0.1 : 0.12);
      row.t0 = part ? now - 1 : at;
      for (const p of L) {
        p.t0 = at;
        p.lag = p.han ? 0 : Math.max(0, p.s.length - 1) * 0.55 * gap;
        at += Math.max(1, p.han ? 1 : p.s.length * 0.55) * gap;
      }
      row.slot = this._slot();
      this.rows.push(row);
      this._paint(row);
    }
    for (const r of this.rows) {
      if (!r.taken && !r.out0) r.out0 = now;
      r.taken = false;
    }
    this._bars(set);
  }
  // 一行里只变了几个字：没动的留在原处，变了的散开重聚。返回要新写的那几个；整行都不一样就什么也不返回
  _keep(old, q) {
    const A = old.out.filter((p) => p.s),
      B = q.out.filter((p) => p.s),
      n = Math.min(A.length, B.length);
    let a = 0,
      b = 0;
    while (a < n && A[a].s === B[a].s) a++;
    if (Math.abs(q.w - old.w) < 0.7) while (b < n - a && A[A.length - 1 - b].s === B[B.length - 1 - b].s) b++; // 长短一变，后面的就错位了
    if (a + b < 2) return null;
    for (let i = 0; i < a; i++) B[i].t0 = A[i].t0;
    for (let i = 1; i <= b; i++) B[B.length - i].t0 = A[A.length - i].t0;
    old.out = A.slice(a, A.length - b);
    this._paint(old);
    return B.slice(a, B.length - b);
  }
  // 每行字下面托一道云，云头比字长出一截
  _bars(set) {
    const { k } = this,
      M = this.M;
    set.forEach((q, i) => {
      const to = M + q.w + q.r * (q.opt === undefined ? 1.35 : 2.1), // 选项打头要留出画圈的地方
        b = this.bars[i];
      if (b) Object.assign(b, { to, ty: q.y, tr: q.r, end: false });
      else this.bars[i] = { x: -40 * k, v: 0, y: q.y, r: q.r, to, ty: q.y, tr: q.r, d: 0.05 * i, s: i * 1.7 };
    });
    for (let i = set.length; i < this.bars.length; i++) Object.assign(this.bars[i], { to: -60 * k, end: true });
  }
  get M() {
    return (this.edge ?? 36) * this.k;
  }
  // 散了
  none() {
    if (!this.want) return;
    this.want = false;
    this.key = '';
    this.pen = null;
    for (const r of this.rows) r.out0 ||= this.t;
  }

  // ── 边打边写 ──写到哪儿，云就长到哪儿。返回笔尖的位置
  type(text, o = {}) {
    const { k, w, h } = this,
      n = [...text].length;
    this._turn(o.side || this.side, false);
    const was = this.pen;
    if (!was) {
      for (const r of this.rows) r.out0 ||= this.t;
      this.key = 'pen';
    }
    this.front = false;
    this.solid = !!o.solid;
    this.want = true;
    const z = n <= 44 ? 19 : 16.5,
      fs = z * k,
      max = Math.min(w * 0.72, 760 * k),
      r = fs * 0.5 + 8 * k,
      now = this.t,
      top = (o.top ?? 30) * k,
      most = Math.max(2, Math.floor((h - top - 18 * k) / (r * 1.84)));
    // 折行：西文不从中间断
    const L = [];
    for (const para of String(text).split('\n')) {
      let cur = '';
      for (const m of para.matchAll(/[!-\u2e7f]+|[^]/gu)) {
        for (const s of m[0].length > 30 ? m[0].match(/.{1,30}/g) : [m[0]]) {
          if (cur && this._set(cur + s, fs, this._sp(z)).w > max && !STOP.test(s)) {
            L.push(cur);
            cur = s.trimStart();
          } else cur += s;
        }
      }
      L.push(cur);
    }
    const ghost = !text && o.hint;
    if (ghost) L[0] = '\u3000' + o.hint;
    if (was && was.z !== z) this.rows = this.rows.filter((q) => q.ink === undefined); // 换了字号，整篇重写
    const V = L.slice(-most),
      skip = L.length - V.length,
      old = this.rows.filter((q) => q.ink !== undefined && !q.out0);
    let y = top;
    const set = V.map((t, i) => {
      y += i ? r * 0.92 : r;
      const q = {
        t,
        ...this._set(t, fs, this._sp(z)),
        z,
        fs,
        r,
        y,
        i,
        a: ghost ? 0.46 : 1,
        ink: ghost ? 'hint' : i + skip,
      };
      y += r * 0.92;
      return q;
    });
    for (const q of set) {
      const had = old.find((p) => p.ink === q.ink && p.z === q.z);
      if (had) {
        had.taken = true;
        had.y = q.y;
        if (had.t === q.t) continue;
        // 没动过的字留着原来的时间，新写的从现在算
        q.out.forEach((p, j) => (p.t0 = had.out[j]?.s === p.s ? had.out[j].t0 : now));
        Object.assign(had, { t: q.t, out: q.out, w: q.w, t0: now - 0.6 });
        had.out.forEach((p) => p.t0 < had.t0 && (p.t0 = had.t0 - 1));
        this._paint(had);
      } else {
        const row = { ...q, taken: true, slot: this._slot(), t0: now - 0.6 };
        for (const p of row.out) p.t0 = was && was.z !== z ? row.t0 - 1 : now;
        this.rows.push(row);
        this._paint(row);
      }
    }
    for (const q of this.rows) {
      if (!q.taken && !q.out0) q.out0 = now - (q.ink !== undefined ? 0.3 : 0);
      q.taken = false;
    }
    const e = set[set.length - 1];
    this._bars(set.map((q) => (q === e ? { ...q, w: Math.max(q.w + fs * 0.5, 26 * k) } : q)));
    this.pen = { x: this.M + (ghost ? 0 : e.w) + fs * (e.t && !ghost ? 0.26 : 0.12), y: e.y, fs, z, n: was?.n || 0 };
    return this.pen;
  }

  // 从字上取下n粒金粉：[横, 高, 第几个走]，画上的尺寸
  grains(n) {
    const L = this.rows.filter((r) => !r.out0 && r.im && r.ink !== 'hint'),
      out = [];
    if (!L.length) return out;
    const all = L.reduce((a, r) => a + r.w, 0);
    let done = 0;
    for (const r of L) {
      const W = Math.min(r.im.width, Math.ceil((r.w + 12) * this.D)),
        H = r.im.height,
        d = r.im.getContext('2d').getImageData(0, 0, W, H).data,
        q = this.quad(r),
        m = Math.round((n * r.w) / all);
      for (let i = 0, k = 0; i < m && k < m * 60; k++) {
        const x = (Math.random() * W) | 0,
          y = (Math.random() * H) | 0;
        if (d[(y * W + x) * 4] < 110) continue;
        out.push([
          q.at[0] + (x / this.D) * this.px,
          q.at[1] + (1 - y / H) * q.at[3],
          (done + x / this.D) / Math.max(1, all),
        ]);
        i++;
      }
      done += r.w;
    }
    return out;
  }

  // ── 每帧 ──
  step(dt) {
    this.past?.step(dt);
    if (!this.past?.on) this.past = null;
    this.t += dt;
    if (this.calm) dt *= 3;
    // 散：顺着车窗外的方向飘走，越来越薄
    this.go = clamp(this.go + (this.want ? -dt * 3.2 : dt * 1.75));
    if (this.want && this.go > 0 && this.bars.every((b) => b.x < 0)) this.go = 0;
    for (const b of this.bars) {
      if ((b.d -= dt) > 0) continue;
      const n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i++) {
        const q = dt / n;
        b.v += ((b.to - b.x) * 74 - b.v * 15.5) * q;
        b.x += b.v * q;
      }
      const e = 1 - Math.exp(-dt * 9);
      b.y += (b.ty - b.y) * e;
      b.r += (b.tr - b.r) * e;
    }
    while (this.bars.length && this.bars[this.bars.length - 1].end && this.bars[this.bars.length - 1].x < -20)
      this.bars.pop();
    for (const r of this.rows) {
      r.yy = r.yy === undefined ? r.y : r.yy + (r.y - r.yy) * (1 - Math.exp(-dt * 11));
      if (r.dx) r.dx = Math.abs(r.dx) < 0.05 ? 0 : r.dx * Math.exp(-dt * 11);
      r.aa = r.aa === undefined ? r.a : r.aa + (r.a - r.aa) * (1 - Math.exp(-dt * 13));
    }
    this.rows = this.rows.filter((r) => !r.out0 || this.t - r.out0 < 0.62);
    if (!this.want && this.go >= 1 && this.bars.length) {
      this.bars = [];
      this.rows = [];
    }
    if (this.pen) this.pen.n += dt;
  }
  // 着色器要的数：几道云 [左 右 高低 半厚 浓淡 是不是一缕]
  get bands() {
    const { px, M, k, ox, oy, bars: B } = this,
      R = this.side === 'r',
      X = (ox + this.w) * px, // 露出来的那块，右边在哪儿
      e = this.go * this.go,
      out = [],
      thin = 1 - 0.72 * ss(0, 1, this.go),
      a = 1 - ss(0.25, 1, this.go),
      move = (R ? -1 : 1) * e * 74 * k,
      put = (x0, x1, y, r, wisp = 0, al = 1) => {
        const l = (x0 + move) * px,
          q = (x1 + move) * px,
          Y = A - (oy + y) * px;
        out.push(R ? [X - q, X - l, Y, r * px, al * a, wisp] : [ox * px + l, ox * px + q, Y, r * px, al * a, wisp]);
      };
    if (!B.length || a < 0.004) return out;
    const t = this.t,
      sway = (b, q = 1) => Math.sin(t * 0.42 + b.s) * 2.2 * k * q;
    B.forEach((b, i) => {
      put(-300, b.x + sway(b), b.y, b.r * thin);
      // 相接的地方填实，里面不留缝
      const n = B[i + 1];
      if (n) {
        const x = Math.min(b.x, n.x),
          r = Math.min(b.r, n.r) * 0.8 * thin;
        if (x > r * 2) put(-300, x - r * 0.35 + sway(b), (b.y + b.r + n.y - n.r) / 2, r);
      }
    });
    const f = B[0],
      z = B[B.length - 1],
      u = clamp(f.x / Math.max(1, f.to)) ** 2,
      q = clamp(z.x / Math.max(1, z.to)) ** 2;
    if (u > 0.02) put(M * 0.6 + f.x * 0.22 + sway(z, 2), f.x + 84 * k * u, f.y - f.r - 9 * k, 1.8 * k * thin, 1, u);
    if (q > 0.02) put(z.x * 0.5 + sway(f, 2), z.x + 70 * k * q, z.y + z.r + 7.5 * k, 2.2 * k * thin, 1, q);
    return out;
  }
  // 四面围上来的云。q：0一丝没有，1只留中间，再多就快合上了
  ring(q, t) {
    if (q < 0.004) return [];
    const X = this.w * this.px,
      more = 1 + Math.max(0, q - 1) * 1.5, // 过了1就往中间合拢
      busy = this.want ? 1 : this.on ? 1 - this.go : 0, // 上面正题着字，这一边就别来
      out = [],
      put = (R, y, r, to, d) => {
        const x = -0.06 + (to * more + 0.06) * ss(d, d + 0.62, q) + Math.sin(t * 0.21 + y * 40) * 0.004;
        if (x > 0) out.push(R ? [X - x, X + 0.5, y, r, 1, 0] : [-0.5, x, y, r, 1, 0]);
      };
    put(0, 0.012, 0.03, X * 0.44, 0);
    put(0, 0.058, 0.024, X * 0.25, 0.1);
    put(0, 0.096, 0.017, X * 0.115, 0.24);
    put(1, 0.006, 0.03, X * 0.36, 0.05);
    put(1, 0.05, 0.022, X * 0.2, 0.18);
    put(1, 0.084, 0.015, X * 0.085, 0.3);
    if (!busy || this.side === 'r') {
      put(0, A - 0.012, 0.026, X * 0.33 * (1 - busy * 0.4), 0.12);
      put(0, A - 0.052, 0.019, X * 0.17 * (1 - busy * 0.4), 0.26);
    }
    if (!busy || this.side === 'l') {
      put(1, A - 0.01, 0.026, X * 0.4 * (1 - busy * 0.4), 0.08);
      put(1, A - 0.05, 0.02, X * 0.22 * (1 - busy * 0.4), 0.2);
    }
    return out;
  }
  // 云根在哪边，云头到哪儿，云脚从哪儿散、散多长
  get ends() {
    const R = this.side === 'r',
      B = this.bars,
      z = B[B.length - 1],
      m = Math.max(40, ...B.map((b) => b.x));
    return [
      R ? 1 : 0,
      (this.ox + (R ? this.w - m : m)) * this.px,
      A - (this.oy + z.y + z.r * (this.solid ? 0.84 : 0.52)) * this.px,
      z.r * (this.solid ? 0.8 : 1) * this.px,
    ];
  }
  // 一行字在画上、在图上的位置，写到哪儿了，散了多少
  quad(r) {
    const { px, M, D, k } = this,
      h = this.rh / D,
      w = Math.min(this.c.width / D, r.w + 12 + 40 * k),
      e = this.go * this.go * 74 * k,
      x = (this.side === 'r' ? this.w - M - r.w : M) - 6 + e + (r.dx || 0),
      H = this.rh * ROWS;
    return {
      at: [(this.ox + x) * px, A - (this.oy + (r.yy ?? r.y) + h / 2) * px, w * px, h * px],
      map: [0, (r.slot * this.rh) / H, (w * D) / this.c.width, this.rh / H],
      g: [
        this.calm ? 9 : this.t - r.t0,
        r.out0 ? clamp((this.t - r.out0) / 0.6) : 0,
        (r.aa ?? r.a) * (1 - ss(0.35, 1, this.go)),
        r.fs * px,
      ],
    };
  }
  // 笔尖上那一点光
  get nib() {
    const P = this.pen;
    if (!P || !this.want) return null;
    const { px, k } = this,
      z = 15 * k,
      b = this.bars[this.bars.length - 1];
    return {
      at: [(this.ox + P.x - z) * px, A - (this.oy + b.y + z) * px, z * 2 * px, z * 2 * px],
      a: ss(0.05, 0.4, P.n),
      t: this.t,
    };
  }
  get tall() {
    return this.rh * ROWS;
  }
}
