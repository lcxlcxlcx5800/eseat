// 名签架：从屏幕顶上垂下来的一排。平时只露一截流苏尖；哪趟车要你处理，哪张签才落下来。
import { Slips, CELL } from './slips.js';
import { BOX } from './hang.js';
import { hash } from './audio.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  T = () => performance.now(),
  Z = 1.24, // 签在屏幕上比画里略大
  GAP = 11,
  TAS = { w: 26, h: 31, tip: 15 }, // 流苏：全长，平时露出来多少
  PEEK = 25, // 看过的签缩上去，只留签尾那方印
  // 独立版的窗口：流苏那一点左边留多宽、右边留多宽，至少这么多，再按这一格取整
  SIDE = { l: 390, r: 200, step: 40, air: 46 };
export class Tags {
  constructor(o) {
    Object.assign(this, { k: 1, mb: 0, on: false }, o);
    this.paint = new Slips();
    this.it = new Map(); // 会话 → 一张签
    this.over = false; // 鼠标在这一带：全都垂下来
    this.hold = null; // 鼠标底下的那一张。别的签垂下来往两边挤，它不许动
    this.eye = null; // 指着它的时候，鼠标在屏幕上的位置
    this.nap = false; // 帘子放下了
    this.t = { x: 0, vx: 0, tx: 0, y: TAS.tip, vy: 0, ty: TAS.tip, a: 0, va: 0, pull: 0 };
    this.size = { w: 0, h: 0, l: 0, r: 0 };
    this._bind();
  }
  // 收起来以后鼠标还停在原地，就不算又指上来；挪开十来个像素再说
  shun() {
    this.shy = [];
  }
  _bind() {
    const t = this.tas;
    let d = null;
    addEventListener(
      'pointermove',
      (e) => {
        const s = this.shy;
        if (!s) return;
        if (!s.length) s.push(e.clientX, e.clientY);
        else if (Math.hypot(e.clientX - s[0], e.clientY - s[1]) > 12) this.shy = null;
      },
      true,
    );
    const enter = (e) => {
        if (e.currentTarget === t) this.hold = { i: t, x: this.t.x };
        this.near = true;
        this._over(true);
      },
      leave = () => {
        this.near = false;
        this._over(false);
      };
    for (const el of [t, this.rack, this.hang.el]) {
      el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && enter(e));
      el.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && leave());
    }
    // 流苏：往下拽是落帘，左右拖是挪地方
    t.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      t.setPointerCapture(e.pointerId);
      d = { x: e.screenX, y: e.screenY, lx: e.screenX, far: 0, way: '' };
    });
    t.addEventListener('pointermove', (e) => {
      if (!d) return;
      const x = e.screenX - d.x,
        y = e.screenY - d.y;
      d.far = Math.max(d.far, Math.hypot(x, y));
      if (!d.way && d.far > 6) {
        d.way = Math.abs(x) > Math.abs(y) * 1.2 ? 'x' : 'y';
        if (d.way === 'x') this.slide(0, 'start');
      }
      if (d.way === 'y') {
        const p = Math.max(0, y) / this.k;
        this.t.pull = p < 40 ? p : 40 + (p - 40) * 0.25;
        this.wake();
      } else if (d.way === 'x') this.slide(e.screenX - d.x, 'move');
    });
    const up = (e) => {
      if (!d) return;
      const { way } = d,
        p = this.t.pull;
      d = null;
      this.t.pull = 0;
      if (way === 'x') this.slide(e.screenX, 'end');
      else if (way === 'y') p > 22 && this.drop(!this.nap);
      else if (e.type === 'pointerup') {
        if (this.nap) this.drop(false);
        else if (e.pointerType !== 'mouse' && !this.over) {
          this._over(true);
          clearTimeout(this.tw);
          this.tw = setTimeout(() => this._over(false), 7000);
        } else if (e.pointerType === 'mouse') this.drop(true);
      }
      this.wake();
    };
    t.addEventListener('pointerup', up);
    t.addEventListener('pointercancel', up);
    t.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.drop(!this.nap);
      }
    });
    t.addEventListener('focus', () => t.matches(':focus-visible') && this._over(true));
    t.addEventListener('blur', () => this._over(false));
  }
  _over(on) {
    clearTimeout(this.ot);
    if (on && this.nap) return;
    this.ot = setTimeout(
      () => {
        if (this.over === on) return;
        this.over = on;
        if (!on) this.hold = this.eye = null;
        if (!on && this.hang.up && !this.hang.busy) this.hang.close();
        this.sync();
      },
      on ? 60 : 420,
    );
  }
  // 在一张签上停够了才算指着它。中间要是卡了一下，鼠标早就走开了也还没轮到说，那就再等一拍，最多三回
  _dwell(ms, f, n = 3) {
    const t = T();
    clearTimeout(this.dt);
    this.dt = setTimeout(() => (n && T() - t > ms + 60 ? this._dwell(70, f, n - 1) : f()), ms);
  }
  // 亮个相：整排垂下来，没人指着，过一会儿自己收上去
  wave(ms = 2600) {
    if (this.nap) return;
    this._over(true);
    clearTimeout(this.wv);
    this.wv = setTimeout(() => !this.near && this._over(false), ms);
  }
  // 流苏旁边垂下一张字条，过一会儿自己收上去。左边放不下，就挂到最后一张签的右边
  // 和签一样竖着写，一句一行，窄窄一条，不去压别人窗口的标题栏
  memo(t, ms = 7000) {
    const m = this.slip,
      k = this.k;
    this.late = '';
    if (this.hang.up) return void (this.late = t); // 立轴正展开着，等它收了再说
    clearTimeout(this.mt);
    this.told = { t, at: T() };
    m.replaceChildren(
      ...t
        .split(/[，。]/)
        .filter(Boolean)
        .map((x) => Object.assign(document.createElement('span'), { textContent: x })),
    );
    m.hidden = false;
    this.sync(); // 窗口先留够高
    // 等一下再量：整排正要垂下来，流苏还会往旁边让
    this.mt = setTimeout(() => {
      const left = this.t.tx - 24 * k,
        fit = left - m.offsetWidth > this.free()[0] + 8,
        ends = [...this.it.values()].map((i) => (i.at === 'hide' ? 0 : i.tx + (i.w * Z * k) / 2));
      m.style.right = fit ? `${-left}px` : '';
      m.style.left = fit ? '' : `${Math.max(this.t.tx, ...ends) + 22 * k}px`;
      m.classList.add('on');
      this.mt = setTimeout(() => this._lift(), ms);
    }, 160);
  }
  _lift() {
    this.told = null;
    clearTimeout(this.mt);
    this.slip.classList.remove('on');
    this.mt = setTimeout(() => {
      this.slip.hidden = true;
      this.sync();
    }, 700);
  }
  // 立轴一展开，字条就让开，不然两样叠在一起。才垂下来没几秒的，等立轴收了再说一遍
  _yield() {
    if (this.hang.up && this.told) {
      if (T() - this.told.at < 4500) this.late = this.told.t;
      this._lift();
    } else if (this.late && !this.hang.up && !this.hang.s) this.memo(this.late, 5000);
  }
  // ── 该挂哪几张 ──
  _list(now) {
    const c = this.con(),
      all = c.counts().all,
      need = (s) => s.state !== 'run',
      keep = new Set([...all].sort((a, b) => need(b) - need(a) || b.last - a.last).slice(0, CELL.n));
    return all
      .filter((s) => keep.has(s))
      .sort((a, b) => a.born - b.born)
      .map((s) => {
        const seen = c.ack.has(s.id + ':' + s.since) || now - s.since > c.hold,
          at =
            this.hang.up && this.hang.s === s
              ? 'open'
              : this.nap
                ? 'hide'
                : this.over || (need(s) && !seen)
                  ? 'full'
                  : need(s)
                    ? 'tuck'
                    : 'hide';
        return { s, at };
      });
  }
  sync(now = Date.now()) {
    if (!this.on) return;
    this._yield();
    const L = this._list(now),
      fresh = [];
    this.row = L.map((q) => q.s);
    this.paint.set(this.row);
    for (const { s, at } of L) {
      const q = this.paint.at.get(s);
      if (!q) continue;
      let i = this.it.get(s);
      if (!i) {
        if (at === 'hide') continue;
        this.it.set(s, (i = this._make(s)));
        fresh.push(i);
      }
      if (i.key !== q.k) {
        i.key = q.k;
        i.q = q;
        this._draw(i);
      }
      if (i.at !== at) {
        if (at === 'full' && i.at !== 'open') i.va += (hash(s.id + now) % 2 ? 1 : -1) * (26 + (hash(s.id) % 18)); // 落下来，晃几下
        i.at = at;
      }
    }
    for (const [s, i] of this.it) if (!L.some((q) => q.s === s)) i.at = 'hide';
    this.tas.classList.toggle('nap', this.nap);
    this.tas.setAttribute('aria-pressed', this.nap);
    this._aim(fresh);
    this.wake();
  }
  // 字体到了，重写一遍
  repaint() {
    this.paint.at.clear();
    for (const i of this.it.values()) i.key = '';
    if (this.on) this.sync();
  }
  _make(s) {
    const el = document.createElement('button'),
      cv = document.createElement('canvas');
    el.className = 'tag';
    el.append(cv);
    const i = { s, el, cv, x: 0, vx: 0, tx: 0, d: 0, vd: 0, td: 0, a: 0, va: 0, at: 'hide', key: '' };
    // 窗口跟着签伸缩的时候，签会从没动的鼠标底下滑过去，那不算指着它：看鼠标在屏幕上动没动
    const moved = (e) => !this.eye || Math.hypot(e.screenX - this.eye[0], e.screenY - this.eye[1]) > 2,
      point = (e) => {
        this.eye = [e.screenX, e.screenY];
        this.hold = { i, x: i.x };
        this.warm?.();
        i.va += clamp((e.movementX || 0) * 1.6, -22, 22);
        this.wake();
        this._dwell(this.hang.up ? 340 : 260, () => {
          const half = this.hang.up && this.hang.pen.value.trim(); // 写了一半的，扫过别的签不翻走
          if (this.on && !this.nap && !this.shy && !half) this.hang.open(s, 'peek');
        });
      };
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' && (moved(e) || !this.it.has(this.hold?.i.s))) point(e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (this.hold?.i !== i && moved(e)) point(e);
      else this.eye = [e.screenX, e.screenY];
    });
    el.addEventListener('pointerleave', (e) => moved(e) && clearTimeout(this.dt));
    const pin = () => {
      clearTimeout(this.dt);
      this.hang.open(s, 'pin');
    };
    // 鼠标一按下就算数：等到抬起来，签可能已经因为“停在上面”展开、挪走了，这一下就落了空
    el.addEventListener('pointerdown', (e) => !e.button && e.pointerType === 'mouse' && pin());
    el.addEventListener('mousedown', (e) => e.preventDefault()); // 别把纸上的光标抢走
    el.addEventListener('click', pin);
    this.rack.append(el);
    return i;
  }
  // 摘下来：画布当场还掉，不等浏览器哪天想起来收拾
  _drop(i) {
    i.el.remove();
    i.cv.width = i.cv.height = 0;
    this.it.delete(i.s);
    if (this.hold?.i === i) this.hold = null;
  }
  _draw(i) {
    const n = 3,
      { q, cv } = i,
      w = CELL.w * n,
      h = CELL.h * n,
      g = cv.getContext('2d');
    cv.width = w;
    cv.height = h;
    g.drawImage(this.paint.c, q.i * w, 0, w, h, 0, 0, w, h);
    i.w = q.w;
    i.h = q.h;
    i.el.style.width = q.w * Z * this.k + 'px';
    i.el.style.height = q.h * Z * this.k + 'px';
    i.el.setAttribute(
      'aria-label',
      `${i.s.title}，${{ run: '在跑', wait: '到站了', ask: '有事问你', err: '停在红灯前' }[i.s.state] || ''}`,
    );
  }
  // ── 排队 ──流苏在最左，签挨着往右；展开的那幅占住自己的位置，别人往两边让
  _aim(fresh = []) {
    const A = [...this.it.values()].filter((i) => i.at !== 'hide' && i.q),
      wide = (i) => (i.at === 'open' ? this.hang.w * this.hang.k + 14 * this.k : (i.w * Z + GAP) * this.k),
      W = [TAS.w * this.k, ...A.map(wide)],
      sum = W.reduce((a, b) => a + b, 0),
      X = [];
    let x = -sum / 2;
    for (const w of W) {
      X.push(x + w / 2);
      x += w;
    }
    const o = A.findIndex((i) => i.at === 'open');
    let off = 0;
    if (o >= 0) {
      if (this.hx === null || this.hx === undefined) {
        // 展开在鼠标底下；要是有签会被挤出屏幕，就整排挪一挪，但鼠标还得落在这幅上
        const half = (this.hang.w * this.hang.k) / 2,
          at = A[o].x - X[o + 1],
          d = this.keep ? this.keep(at, sum / 2 + 6) - at : 0;
        this.hx = A[o].x + clamp(d, 34 - half, half - 34);
        if (this.keep) this.hx = this.keep(this.hx, half + 10);
      }
      off = this.hx - X[o + 1];
    } else {
      this.hx = null;
      const h = this.over && this.hold,
        n = !h ? -1 : h.i === this.tas ? 0 : A.indexOf(h.i) + 1 || -1;
      if (n >= 0) off = h.x - X[n];
      if (this.keep) off = this.keep(off, sum / 2 + 6);
    }
    this.t.tx = X[0] + off;
    A.forEach((i, n) => {
      i.tx = X[n + 1] + off;
      const H = i.h * Z + 4;
      i.td = i.at === 'open' ? 0 : i.at === 'tuck' ? PEEK / H : 1;
      if (fresh.includes(i)) i.x = i.tx;
    });
    for (const i of this.it.values()) if (i.at === 'hide') i.td = 0;
    this.t.ty = this.over || this.nap ? TAS.h : this.tuck ? 0 : TAS.tip;
    // 要多大的窗口，流苏旁边挂着字条的，连它一起算
    const m = this.slip.hidden ? null : this.slip,
      side = (d) =>
        Math.max(
          ...[this.t.tx, ...A.map((i) => i.tx)].map((x, n) => x * d + W[n] / 2),
          m ? Math.abs(this.t.tx) + 24 * this.k + m.offsetWidth : 0,
          20,
        ),
      h =
        o >= 0
          ? (this.hang.box || BOX.h) * this.hang.k + 46
          : A.some((i) => i.at === 'full') || this.over
            ? CELL.h * Z * this.k + 26
            : 52 * this.k;
    // 立轴一展开，鼠标多半要进来，整排会跟着全垂下来。先照那时候留够宽，省得刚展开、正要点，窗口又变一回
    const full = (d) => {
        if (o < 0) return 0;
        const row = [...this.it.values()].filter((i) => i.q),
          n = row.indexOf(A[o]),
          more = this.row.filter((s) => !this.it.has(s)).map((s) => this.paint.at.get(s)), // 还没做出来的，会接在最右
          near = d < 0 ? row.slice(0, n) : [...row.slice(n + 1), ...more];
        return near.reduce(
          (w, i) => w + ((i?.w || 0) * Z + GAP) * this.k,
          A[o].tx * d + wide(A[o]) / 2 + (d < 0 ? TAS.w * this.k : 0),
        );
      },
      L = Math.max(side(-1), full(-1)),
      R = Math.max(side(1), full(1)),
      // 网页按窗口的大小占内存，所以够用就行。独立版里左边那一截轻易不动：左边一动，窗口的原点就挪，签会跟着闪一下
      span = (v, k) => Math.ceil((Math.max(v + SIDE.air * this.k, SIDE[k] * this.k) + 1) / SIDE.step) * SIDE.step;
    this.need = {
      w: Math.ceil(Math.max(L, R) + 20 * this.k) * 2,
      h: Math.ceil(Math.max(h, m ? m.offsetHeight + 34 * this.k : 0) + this.mb),
      l: span(L, 'l'),
      r: span(R, 'r'),
    };
    const S = this.size,
      N = this.need,
      all = this.sides ? ['l', 'r', 'h'] : ['w', 'h'];
    if (all.some((k) => N[k] > S[k])) {
      const z = { ...N };
      for (const k in z) z[k] = Math.max(z[k], S[k]);
      this.fits = this._size(z);
    }
  }
  async _size(z) {
    clearTimeout(this.st);
    this.due = '';
    this.size = z;
    await this.grow?.(z);
  }
  // 立轴展开之前，先等窗口长够
  async room() {
    this.sync();
    await this.fits;
  }
  // ── 物理：每张签是一根线吊着的纸 ──
  wake() {
    if (this.go || !this.on) return;
    this.go = true;
    this.lt = 0;
    const f = (t) => {
      const dt = this.lt ? Math.min(0.034, (t - this.lt) / 1000) : 0.016;
      this.lt = t;
      const more = this._step(dt);
      if (more && this.on) requestAnimationFrame(f);
      else {
        this.go = false;
        this._rest();
      }
    };
    requestAnimationFrame(f);
  }
  _step(dt) {
    let e = 0;
    const s = this.t,
      sp = (o, p, v, t, K, C) => {
        const a = (o[t] - o[p]) * K - o[v] * C;
        o[v] += a * dt;
        o[p] += o[v] * dt;
        return Math.abs(o[t] - o[p]) + Math.abs(o[v]) * 0.05;
      };
    if (this.still) dt = 0.034;
    for (const i of this.it.values()) {
      const v0 = i.vx;
      e = Math.max(
        e,
        sp(i, 'x', 'vx', 'tx', 150, 21),
        60 * sp(i, 'd', 'vd', 'td', i.td > i.d ? 105 : 140, i.td > i.d ? 13.5 : 23),
      );
      i.va += (-i.a * 74 - i.va * 3.9) * dt - clamp((i.vx - v0) * 0.05, -9, 9);
      i.a += i.va * dt;
      e = Math.max(e, Math.abs(i.a) * 2 + Math.abs(i.va) * 0.2);
      if (i.d < 0.004 && i.td === 0 && i.at === 'hide') {
        this._drop(i);
        continue;
      }
      const H = (i.h * Z + 4) * this.k,
        y = this.mb - (1 - i.d) * (H + 5);
      i.el.style.transform = `translate3d(${(i.x - (i.w * Z * this.k) / 2).toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(this.still ? 0 : i.a).toFixed(3)}deg)`;
      i.el.style.visibility = i.d < 0.02 ? 'hidden' : '';
    }
    const v0 = s.vx;
    e = Math.max(e, sp(s, 'x', 'vx', 'tx', 150, 21), sp(s, 'y', 'vy', 'ty', 160, 17));
    s.va += (-s.a * 88 - s.va * 3.2) * dt - clamp((s.vx - v0) * 0.06, -9, 9);
    s.a += s.va * dt;
    e = Math.max(e, Math.abs(s.a) * 2 + Math.abs(s.va) * 0.2, s.pull ? 1 : 0);
    const y = this.mb + (s.y + s.pull - TAS.h) * this.k;
    this.tas.style.transform = `translate3d(${s.x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${(this.still ? 0 : s.a).toFixed(3)}deg)`;
    // 哪儿接鼠标，按时间报，不按帧数报：机器慢的时候帧少，签落下来了也得马上点得着
    if (this.heat && T() - (this.ht || 0) > 90) {
      this.ht = T();
      this.heat(this.rects());
    }
    const o = [...this.it.values()].find((i) => i.at === 'open');
    if (o) this.hang.el.style.setProperty('--x', `${o.x.toFixed(2)}px`);
    return e > 0.12;
  }
  // 哪几块要接鼠标：签、流苏、展开的那幅；空处的点击落到后面的应用上
  rects() {
    const R = [],
      add = (el, m = 0) => {
        const b = el.getBoundingClientRect();
        if (b.width) R.push([b.x - m, b.y - m, b.width + m * 2, b.height + m * 2].map(Math.round));
      };
    if (!this.on) return R;
    add(this.tas, 4);
    for (const i of this.it.values()) if (i.d > 0.04 && i.at !== 'open') add(i.el, 3);
    if (this.hang.up) add(this.hang.el, 12);
    if (this.hang.wide) add(this.hang.wide, 8);
    return R;
  }
  // 都停稳了，窗口再缩回去：网页按窗口的大小占内存，展开过的立轴收了，那一大块要还。
  // 平时一秒理好几遍，要的大小没变，就别把钟重新拨一遍，不然永远轮不到它。
  // 立轴还展开着就不缩：正点着纸上的字，窗口一动，这一下就落空了
  _rest() {
    if (!this.on) return clearTimeout(this.st);
    this.heat?.(this.rects());
    // 要多大。左边那一截，有签挂着的时候不缩
    const fit = () => ({ ...this.need, l: this.it.size ? Math.max(this.need.l, this.size.l) : this.need.l }),
      name = (z) => (this.sides ? [z.l, z.r, z.h] : [z.w, z.h]).join('×'),
      z = this.need && fit(),
      idle = () => !this.hang.up && this.hang.o < 0.01,
      key = z && idle() && name(z) !== name(this.size) ? name(z) : '';
    if (key === this.due) return;
    clearTimeout(this.st);
    this.due = key;
    if (!key) return;
    this.st = setTimeout(() => {
      this.due = '';
      const m = fit();
      if (!this.go && this.on && idle() && name(m) === key) this._size(m);
    }, 260);
  }
  sway(v) {
    this.t.va += v;
    this.wake();
  }
  show(on) {
    this.on = on;
    this.size = { w: 0, h: 0, l: 0, r: 0 };
    if (!on) {
      for (const i of [...this.it.values()]) this._drop(i);
      clearTimeout(this.st);
      this.due = '';
      return;
    }
    this.sync();
  }
}
