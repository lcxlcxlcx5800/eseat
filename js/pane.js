// 这块玻璃上的所有动作：凑近起雾显字，指到天上召鹤换车，按住写字，擦雾，往回拖，点一下去那个会话。
import { say, note, SEAL } from './words.js';
import { HAND } from './glass.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  T = () => performance.now(),
  SKY = 0.3, // 玻璃上沿往下这么多，算是天上
  LOW = 0.6; // 鹤召来以后，名签垂到这里
export class Pane {
  constructor(o) {
    Object.assign(this, o);
    this.on = false;
    this.anchor = null;
    this.writing = false;
    this.text = '';
    this.mode = '';
    this.down = null;
    this.wy = 0;
    this.tips = {};
    this.mv = 0;
    this.off = 0;
    this._bind();
  }
  get g() {
    return this.scene()?.glass;
  }
  get ratio() {
    const e = this.el;
    return e.clientHeight / Math.max(1, e.clientWidth);
  }
  get k() {
    const w = Math.max(1, this.el.clientWidth);
    return this.wide ? clamp(700 / w, 0.42, 1) : clamp(600 / w, 1, 1.5);
  } // 玻璃小的时候，字相对大一点；铺满整块屏幕时，字按平常大小
  uv(e) {
    const b = this.el.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  }
  _bind() {
    const el = this.el,
      p = this.pen,
      near = (e) => {
        const [u, v] = this.uv(e);
        if (!this.on || Math.hypot(u - this.u, v - this.v) > 0.003) this.mv = T();
        this.u = u;
        this.v = v;
        this.on = true;
        const s = this.scene();
        if (s) s.ptT = [u * s.XR, (1 - v) * s.A, 1];
        this._over(u, v);
        return [u, v];
      };
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') near(e);
    });
    const out = () => {
      const s = this.scene();
      if (s) s.ptT = null;
      this._over(-1, -1);
      if (this.on) {
        this.on = false;
        this.off = T();
      }
    };
    el.addEventListener('pointerleave', out);
    document.addEventListener('mouseleave', out);
    el.addEventListener('pointerdown', (e) => {
      if (e.button || e.target.closest('.keep')) return;
      const [u, v] = this.uv(e);
      this.touch && this.touch();
      this.down = { u, v, x: e.clientX, y: e.clientY, t: T(), far: 0, type: e.pointerType, lx: e.clientX };
      clearTimeout(this.hold);
      if (!this.gate && !this.writing && this.live())
        this.hold = setTimeout(() => {
          if (this.down && this.down.far < 6) {
            this.down.held = true;
            this.write();
          }
        }, 420);
    });
    el.addEventListener('pointermove', (e) => {
      const [u, v] = e.pointerType === 'mouse' ? near(e) : this.uv(e),
        d = this.down;
      if (!d || !this.live() || this.gate) return;
      d.far = Math.max(d.far, Math.hypot(e.clientX - d.x, e.clientY - d.y));
      if (d.far < 6) return;
      clearTimeout(this.hold);
      if (!d.cap) {
        d.cap = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {}
        d.rub = this.writing || (this.scene()?.mist || 0) > 0.22;
      }
      if (d.rub) this.g?.rub(d.u, d.v, u, v, 0.014 * this.k);
      else this.swipe(((d.lx - e.clientX) / Math.max(1, el.clientWidth)) * 5.4);
      d.lx = e.clientX;
      d.u = u;
      d.v = v;
    });
    const up = (e) => {
      clearTimeout(this.hold);
      const d = this.down;
      this.down = null;
      if (!d) return;
      if (this.writing) {
        p.focus({ preventScroll: true });
        return;
      }
      if (d.type === 'mouse') this.grab && this.grab();
      if (d.far >= 6 || d.held || e.type === 'pointercancel' || T() - d.t > 420) return;
      if (this.gate) {
        this.gate.act();
        return;
      }
      if (!this.live()) return;
      const b = this._bird(d.u, d.v);
      if (d.type !== 'mouse' && !b) {
        this.u = d.u;
        this.v = d.v;
        if (d.v < SKY && this.con.others.length && !this.con.muster) {
          this.called = T() + 7000;
          return;
        }
        if (this.called) {
          this.called = 0;
          return;
        }
        if (!this.peek || T() > this.peek) {
          this.anchor = null;
          this.peek = T() + 5200;
          return;
        }
        this.peek = 0;
      }
      this.tap(b);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      (e) => {
        if (!this.live() || this.gate || this.writing) return;
        const q = e.deltaMode ? 24 : 1,
          dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * q,
          dy = e.shiftKey ? 0 : e.deltaY * q;
        if (Math.abs(dx) > Math.abs(dy)) {
          if (this.swipe(dx / 150)) e.preventDefault();
        } else if (this.wheelY) {
          e.preventDefault();
          const t = T();
          if (t - (this.wt || 0) > 380) this.wy = 0;
          this.wt = t;
          this.wy += dy;
          if (Math.abs(this.wy) > 70 && t - (this.sw || 0) > 800) {
            this.sw = t;
            this.step(this.wy > 0 ? 1 : -1);
            this.wy = 0;
          }
        }
      },
      { passive: false },
    );
    const take = () => {
      if (this.writing) {
        this.text = p.value;
        this._lay();
      } else if (p.value && !this.write(p.value)) p.value = '';
    };
    p.addEventListener('input', take);
    p.addEventListener('compositionstart', () => {
      if (!this.writing && !this.write('')) p.blur();
    });
    p.addEventListener('compositionend', take);
    p.addEventListener('keydown', (e) => {
      if (!this.writing) return;
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        this._send();
      }
    });
    p.addEventListener('blur', () => {
      if (this.writing && !this.text.trim() && !this.sending) this.close();
    });
  }
  swipe(d) {
    const ok = this.con.scrub(d);
    if (ok) {
      this.anchor = null;
      this.touch && this.touch();
    }
    return ok;
  }
  // 窗前的鹤，连同嘴里的名签，都能点：返回指着的那一趟
  _bird(u, v) {
    const c = this.con,
      sc = this.scene();
    let hit = null,
      near = 1;
    if (!sc || !this.live() || this.gate || this.writing || c.back) return null;
    for (const b of c.birds.values()) {
      const q =
        (c.muster || b.s === c.herald?.s) && b.near && b.slip && b.a > 0.35 && b.s !== c.cur && sc.slips.at.get(b.s);
      if (!q) continue;
      const [x, y] = sc.beak(b),
        top = 1 - (sc.yh + y) / sc.A,
        k = (b.k * sc.XR) / 620,
        on =
          (Math.abs(u - x) < (q.w / 2 + 7) * (b.k / 620) && v > top - 0.02 && v < top + ((q.h + 6) * k) / sc.A) ||
          (u > x - 0.01 && u < b.x + b.w * 0.46 && Math.abs(v - top) < (b.w * 0.42) / sc.A),
        d = Math.min(Math.abs(u - x), Math.abs(u - b.x));
      if (on && d < near) {
        near = d;
        hit = b.s;
      }
    }
    return hit;
  }
  _over(u, v) {
    const b = this._bird(u, v),
      c = this.con;
    if (b === c.point) return;
    c.point = b;
    this.tk = 0;
    this.el.classList.toggle('pick', !!b);
  }
  // 指到天上，鹤就飞近；离开这片天，又飞回远处
  _call(p) {
    const c = this.con,
      n = c.others.length,
      free = n && this.live() && !this.gate && !this.writing && !c.back && !this.down?.cap,
      up = this.on && (this.v ?? 1) < (c.muster ? LOW : SKY) && !this.hem;
    if (!up) this.rest = false; // 刚换过一趟，等鼠标离开天上再说
    if (free && !c.solo && !this.rest && (up || p < (this.called || 0))) {
      this.upAt ||= p;
      this.upTo = p;
      if (p - this.upAt > 140 && !c.muster) {
        c.muster = true;
        this.hush();
      }
    } else {
      this.upAt = 0;
      if (c.muster && (!free || p - (this.upTo || 0) > 380)) c.muster = false;
    }
    if ((c.muster || c.caller) && this.on) this._over(this.u, this.v);
    else if (c.point && !c.caller) this._over(-1, -1);
  }
  // ── 写字 ──
  write(seed = '') {
    if (this.writing) return true;
    if (!this.g || !this.live() || this.gate) return false;
    const no = this.canWrite();
    if (no) {
      this.tell(no, 3600);
      return false;
    }
    this.writing = true;
    this.anchor = null;
    this.msg = null;
    this.text = seed;
    if (this.pen.value !== seed) this.pen.value = seed;
    this.el.classList.add('writing');
    this.g.fadeText();
    this.g.breath(0.5, 0.52, 1.7, 0.95);
    this.pen.focus({ preventScroll: true });
    this.born = T();
    this._lay();
    this.onwrite && this.onwrite(true);
    return true;
  }
  close(sent) {
    if (!this.writing) return;
    this.writing = false;
    this.sending = false;
    this.el.classList.remove('writing');
    this.pen.value = '';
    this.text = '';
    this.bead.style.opacity = 0;
    this.g?.noBreath();
    if (!sent) this.g?.fadeText();
    this.off = T();
    this.quiet = T() + (sent ? 1500 : 500);
    this.onwrite && this.onwrite(false);
  }
  _lay() {
    const g = this.g;
    if (!this.writing || !g) return;
    const R = this.ratio,
      k = this.k,
      n = [...this.text].length,
      size = (n <= 10 ? 0.08 : n <= 26 ? 0.06 : n <= 64 ? 0.045 : n <= 120 ? 0.036 : 0.029) * k,
      x0 = 0.1,
      maxW = 0.8,
      c = g.wg,
      L = [],
      put = this.pen.style,
      b = this.bead.style;
    c.font = `400 ${size * g.w}px ${HAND}`;
    const wide = (ch) => c.measureText(ch).width / g.w + size * 0.015;
    let cur = '',
      w = 0;
    for (const ch of this.text) {
      if (ch === '\n') {
        L.push(cur);
        cur = '';
        w = 0;
        continue;
      }
      const cw = wide(ch);
      if (w + cw > maxW && cur) {
        const m = cur.match(/^(.*[^\w])(\w+)$/);
        if (/\w/.test(ch) && m && m[2].length < 16) {
          L.push(m[1]);
          cur = m[2];
          w = [...cur].reduce((a, q) => a + wide(q), 0);
        } else {
          L.push(cur);
          cur = '';
          w = 0;
        }
      }
      cur += ch;
      w += cw;
    }
    L.push(cur);
    const lh = size * 1.42,
      V = L.slice(-Math.max(1, Math.floor((R - 0.13) / lh))),
      y0 = clamp((R - V.length * lh) * 0.42 + size, size + 0.04, R * 0.5 + size * 0.4);
    if (this.text.trim())
      g.write(
        V.map((t, i) => ({ t, size, x: x0, y: y0 + i * lh })),
        { keep: true, fast: true, delay: 0 },
      );
    else if (!this.hintUp) g.fadeText();
    let x = x0;
    for (const ch of V[V.length - 1]) x += wide(ch);
    b.left = (x + size * 0.1) * 100 + '%';
    b.top = ((y0 + (V.length - 1) * lh - size * 0.36) / R) * 100 + '%';
    b.setProperty('--z', size * this.el.clientWidth * 0.16 + 'px');
    b.opacity = 1;
    put.left = b.left;
    put.top = b.top;
    put.fontSize = Math.max(16, size * this.el.clientWidth) + 'px';
  }
  async _send() {
    const t = this.text.trim();
    if (!t) {
      this.close();
      return;
    }
    if (this.sending) return;
    this.sending = true;
    this.bead.style.opacity = 0;
    const r = await this.send(t);
    if (r.ok) {
      this.g?.blow();
      this.close(true);
    } else {
      this.close();
      this.tell(r.lines || ['没能送到'], 6000);
    }
  }
  // 换到哪一趟都从这里走：鹤飞走，等鼠标离开天上再召
  pick(s) {
    this.rest = true;
    this.called = this.upAt = 0;
    this.el.classList.remove('pick');
    this.con.look(s);
  }
  tell(lines, ms = 3600) {
    this.msg = { lines, until: T() + ms, key: Math.random() };
    this.quiet = 0;
  }
  hush() {
    this.msg = null;
  }
  // 从上往下排几行，居中；太长的行自动缩小
  _put(L, x, y, sz, al = 'center', mx = 0.84) {
    const c = this.g.wg,
      k = this.k;
    let yy = y;
    return L.map((t, i) => {
      let s = (sz[i] ?? sz[sz.length - 1]) * k;
      const nx = (sz[i + 1] ?? sz[sz.length - 1]) * k;
      c.font = `400 ${s * this.g.w}px ${HAND}`;
      const w = c.measureText(t).width / this.g.w;
      if (w > mx) s *= mx / w;
      const l = { t, size: s, x, y: yy, align: al };
      yy += s * 0.58 + nx * 1.1;
      return l;
    });
  }
  // 雾要多大：比字宽出一圈；整块屏幕时按字的大小收小
  get z() {
    return this.wide ? this.k : 1;
  }
  _r(P, pad, lo, hi) {
    return clamp(this._wide(P) * 0.5 + pad * this.z, lo * this.z, hi);
  }
  _wide(L) {
    const c = this.g.wg;
    let m = 0;
    for (const l of L) {
      c.font = `400 ${l.size * this.g.w}px ${HAND}`;
      m = Math.max(m, c.measureText(l.t).width / this.g.w);
    }
    return m;
  }
  // ── 每帧决定玻璃上该有什么 ──
  frame(now) {
    const g = this.g,
      p = T(),
      c = this.con,
      R = this.ratio,
      k = this.k;
    if (!g) return;
    if (this.writing) {
      const h = this.tips.write && !this.text && p - this.born > 700;
      if (h && !this.hintUp)
        g.write([{ t: this.tips.write, size: 0.034 * k, x: 0.1, y: R * 0.5 + 0.075 * k }], { fast: true });
      this.hintUp = h;
      return;
    }
    this.hintUp = false;
    this._call(p);
    let want = '';
    if (this.gate) want = 'gate' + this.gate.key;
    else if (!this.live() || p < (this.quiet || 0)) want = '';
    else if (this.msg && p < this.msg.until) want = 'msg' + this.msg.key;
    else if (c.back) want = c.here ? 'back' + c.here.t + c.here.k + c.here.l : 'way';
    else if (this.hem)
      want = this.veil > 0.15 ? '' : 'hem'; // 拉起来以后，雾让开
    else if (c.point) want = 'sky' + c.point.id;
    else if (c.muster) want = this.tips.sky ? 'tip' : 'way';
    else if (this.on && !this.down?.cap && p - this.mv < 9000 && (this.anchor || p - this.mv > 150)) want = 'hover';
    else if (p < (this.peek || 0)) want = 'hover';
    else if (!this.on && this.anchor && p - this.off < 260) want = 'hover';
    if (want !== this.mode) {
      this.mode = want;
      this.at = p;
      if (want !== 'hover') this.anchor = null;
      if (!want) {
        g.noBreath();
        g.fadeText();
        return;
      }
      this.tk = 0;
    }
    if (!want || p < (this.tk || 0)) return;
    this.tk = p + 500;
    if (want === 'way') {
      g.noBreath();
      g.fadeText();
      return;
    }
    const w0 = want.slice(0, 3);
    if (w0 === 'gat') {
      g.breath(0.5, 0.5, 1.9, 0.97);
      g.write(this._put(this.gate.lines, 0.5, R * 0.5 - 0.052 * k, [0.092, 0.044, 0.03]), { keep: true });
      return;
    }
    if (w0 === 'msg') {
      const P = this._put(this.msg.lines, 0.5, R * 0.5 - 0.01, [0.054, 0.036, 0.03]);
      g.breath(0.5, 0.53, this._r(P, 0.12, 0.27, 0.6), 0.94);
      g.write(P, { keep: true });
      return;
    }
    if (w0 === 'bac') {
      const P = this._put(note(c.here), 0.29, R * 0.49, [0.031, 0.046]);
      g.breath(0.29, 0.545, this._r(P, 0.1, 0.2, 0.4), 0.93);
      g.write(P, { fast: true, delay: 0 });
      return;
    }
    if (w0 === 'hem') {
      const P = this._put(['往下一拉，就不打扰你', '画面停住，铃声和通知也不响'], 0.5, R * 0.52, [0.05, 0.033]);
      g.breath(0.5, 0.57, this._r(P, 0.12, 0.27, 0.6), 0.94);
      g.write(P, { fast: true, delay: 0, keep: true });
      return;
    }
    if (w0 === 'sky' || w0 === 'tip') {
      // 名签上写了是谁，雾里只补一句它在做什么
      const s = c.point,
        W = s ? say(s, now) : [],
        small = k > 1.2,
        L = s ? [`${s.agent}，${W[1]}`, ...(small ? [] : W.slice(2, 3))] : [this.tips.sky],
        P = this._put(L, 0.5, R * (small ? 0.86 : L.length > 1 ? 0.77 : 0.8), [0.037, 0.031]),
        r = this._r(P, 0.13, 0.26, 0.6);
      g.breath(0.5, small ? 0.86 : 0.815, r, 0.94, (r / (R * (small ? 0.22 : 0.27))) ** 2); // 压扁一点，不蒙住名签
      g.write(P, { fast: true, delay: 0, keep: !s });
      return;
    }
    const s = c.cur,
      on = s && s.live,
      st = on && s.state !== 'run';
    let L = on ? say(s, now) : this.idle();
    if (!this.anchor)
      this.anchor = st
        ? { x: 0.5, y: R, st: 1 }
        : this.wide
          ? { x: clamp(this.u ?? 0.5, 0.17, 0.83), y: clamp((this.v ?? 0.5) * R, R * 0.2, R * 0.88) }
          : { x: clamp(this.u ?? 0.5, 0.4, 0.6), y: clamp((this.v ?? 0.5) * R, R * 0.38, R * 0.64) };
    const a = this.anchor;
    if (
      !!a.st !== !!st ||
      (!st && Math.hypot((this.u ?? a.x) - a.x, (this.v ?? a.y / R) * R - a.y) > 0.34 && p - this.mv > 260)
    ) {
      this.anchor = null;
      this.tk = 0;
      g.fadeText();
      return;
    }
    if (st) {
      L = L.slice(1);
      const tip = s.state === 'ask' ? this.tips.ask : this.tips.stop;
      if (tip) L = [...L.slice(0, 2), tip];
      const red = s.state !== 'wait',
        X = red ? 0.715 : 0.5,
        P = this._put(L, X, 0, [0.046, 0.036, 0.027], 'center', red ? 0.5 : 0.76),
        h = P[P.length - 1].y,
        y0 = R * (red ? 0.335 : 0.262) - h / 2;
      for (const l of P) l.y += y0;
      const r = this._r(P, 0.14, 0.26, 0.56);
      g.breath(X, (y0 + h / 2) / R - 0.03 * this.z, r, 0.96, (r / (R * (red ? 0.42 : 0.35) * this.z)) ** 2);
      g.write(P, { keep: true });
    } // 停站时字题在天上，像画里的落款，不挡站牌和人
    else {
      if (this.tips.run && L.length < 3) L = [...L, this.tips.run];
      const P = this._put(L, a.x, a.y - 0.006, [0.062, 0.036, 0.028]);
      g.breath(a.x, a.y / R + 0.035 * this.z, this._r(P, 0.115, 0.25, 0.5), 0.95);
      g.write(P, { keep: true, drip: true });
    }
  }
  get seal() {
    const s = this.con.cur;
    return this.gate
      ? '启'
      : !s || !s.live
        ? SEAL.idle
        : s.state === 'run' && this.scene()?.inTunnel
          ? '隧'
          : SEAL[s.state];
  }
}
