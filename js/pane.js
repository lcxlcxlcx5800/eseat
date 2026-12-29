// 这扇窗上的所有动作：凑近，云来题字；指到天上，召鹤换车；直接打字，写在云上；两指横划，往回看；点一下，去那个会话；抓住了拖，挪窗。
import { verse, doing, how, note, SEAL, cn, cq } from './words.js';
import { Sheet } from './ask.js';
import { Ink } from './ink.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  T = () => performance.now(),
  SKY = 0.3, // 玻璃上沿往下这么多，算是天上
  LOW = 0.6; // 鹤召来以后，名签垂到这里
export class Pane {
  constructor(o) {
    Object.assign(this, o);
    this.on = false;
    this.writing = false;
    this.text = '';
    this.mode = '';
    this.down = null;
    this.wy = 0;
    this.tips = {};
    this.mv = 0;
    this.off = 0;
    this.hi = Infinity; // 几时自己报名字
    this.quiz = null; // 它正问着的那一问，圈到哪儿了
    this.opt = -1; // 指着第几条
    this.bi = Object.assign(document.createElement('canvas'), { className: 'bi' }); // 云上也用朱笔圈
    this.el.append(this.bi);
    this.ink = new Ink(this.bi, { still: this.still, dark: () => this.dark?.() });
    this._bind();
  }
  get x() {
    return this.scene()?.xia;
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
      // 按了多久，用事件自己带的时间算；画面卡一下，也不会把点一下当成按住
      const d = { u, v, x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0, type: e.pointerType, lx: e.clientX };
      this.down = d;
      clearTimeout(this.hold);
      const long = () => {
        if (this.down !== d || d.far >= 6) return;
        d.held = true;
        this.write();
      };
      if (!this.gate && !this.writing && this.live()) this.hold = setTimeout(() => (this.hold = setTimeout(long)), 420); // 多等一拍，抬手的消息可能还排在后面
    });
    el.addEventListener('pointermove', (e) => {
      const [u, v] = e.pointerType === 'mouse' ? near(e) : this.uv(e),
        d = this.down;
      if (!d) return;
      d.far = Math.max(d.far, Math.hypot(e.clientX - d.x, e.clientY - d.y));
      if (d.far < 6) return;
      clearTimeout(this.hold);
      if (!d.cap) {
        d.cap = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {}
      }
      // 装好以后，抓住玻璃拖，挪的是窗；要往回看，用两指横划
      if (this.carry && d.type === 'mouse') {
        this.down = null;
        if (d.held && !this.text.trim()) this.close(); // 先按了一会儿才拖的，不是要写字
        this.carry(e);
        return;
      }
      if (!this.live() || this.gate) return;
      if (!this.writing) this.swipe(((d.lx - e.clientX) / Math.max(1, el.clientWidth)) * 5.4);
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
      if (d.far >= 6 || d.held || e.type === 'pointercancel' || e.timeStamp - d.t > 420) return;
      if (this.gate) {
        this.gate.act();
        return;
      }
      if (!this.live()) return;
      const b = this._bird(d.u, d.v),
        q = b || !this.quiz?.up ? -1 : this.x.which(d.u * el.clientWidth, d.v * el.clientHeight);
      if (q >= 0 && this.choose(q)) return;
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
      if (this.key4(e)) return (e.preventDefault(), e.stopPropagation());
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
    if (ok) this.touch && this.touch();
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
      c = this.con,
      q = !b && this.quiz?.up ? this.x.which(u * this.el.clientWidth, v * this.el.clientHeight) : -1;
    if (q !== this.opt) {
      this.opt = q;
      this.ink.over(this.quiz && q < this.quiz.n ? q : -1);
      this.tk = 0;
    }
    this.el.classList.toggle('pick', !!b || q >= 0);
    if (b === c.point) return;
    c.point = b;
    this.tk = 0;
  }
  // ── 它问你的时候 ──选项也题在云上。写不下的、要批准命令的，还是过去看
  _quiz(s, now) {
    const A = s.state === 'ask' && this.ask?.(s),
      k = A?.k;
    if (k?.kind !== 'pick') return this._drop();
    const key = s.sid + s.since + k.qs.map((q) => q.key).join('|');
    if (this.quiz?.key !== key) {
      this._drop();
      this.quiz = { key, s, sheet: new Sheet(k), up: false, n: 0 };
    }
    const z = this.quiz,
      { sheet } = z,
      d = now - s.since;
    sheet.k = k;
    z.way = A.way;
    let L;
    if (z.bond) {
      z.n = 2;
      L = [
        { t: '要在这儿替你答，得先在Claude Code的设置里加个钩子', z: 17, wrap: 1 },
        { t: '往后它问你选哪个，点一条就答过去；E席的设置里随时能撤', z: 12.5, a: 0.8 },
        { t: '一　加上', z: 15.5, opt: 0 },
        { t: '二　先不用', z: 15.5, opt: 1 },
      ];
    } else {
      const { q, multi, opts } = sheet.q,
        n = (z.n = opts.length),
        S = sheet.set,
        p = k.qs.length > 1 ? `一共${cq(k.qs.length)}问，这是第${cn(sheet.i + 1)}问` : '',
        at = this.opt >= 0 && this.opt < n ? this.opt : -1;
      L = [
        { t: q, z: 17, wrap: 1 },
        { t: `${s.title}　${p || `${d < 60e3 ? '刚刚' : how(d) + '前'}停下来问你`}`, z: 13 },
        ...opts.map((o, i) => ({
          t: `${cn(i + 1)}　${o.t}`,
          z: 15.5,
          opt: i,
          a: S.size && !multi ? (S.has(i) ? 1 : 0.5) : at < 0 || at === i || S.has(i) ? 1 : 0.7,
        })),
        ...(multi && S.size ? [{ t: sheet.last ? '圈好了，寄出去' : '圈好了，下一问', z: 14, opt: n }] : []),
        {
          t:
            (at >= 0 && opts[at].d) ||
            (z.way === 'there' ? '点一下，去那边选' : multi ? '可以圈几条' : '点一条，就替你答过去'),
          z: 12.5,
          a: 0.76,
        },
      ];
    }
    if (!this.x.whole(L, this.top)) return this._drop();
    return L;
  }
  // 收起来：选项答过了，或者云散了
  _drop() {
    if (!this.quiz) return null;
    clearTimeout(this.quiz.due);
    this.quiz = null;
    this.opt = -1;
    this.ink.rest();
    return null;
  }
  // 朱笔那一层对准云上的几条
  _lay2() {
    const z = this.quiz,
      x = this.x,
      H = x.heads.slice(0, z.n);
    if (!H.length) return;
    const k = x.k,
      m = 22 * k,
      x0 = H[0][0] - m,
      y0 = H[0][1] - m,
      key = [x0, y0, H.length, H[H.length - 1][1], z.sheet.i, !!z.bond].join();
    if (key === z.laid) return;
    z.laid = key;
    this.bi.style.left = x0 + 'px';
    this.bi.style.top = y0 + 'px';
    this.ink.lay(
      H.map(([x, y]) => [x - x0, y - y0]),
      m * 2,
      H[H.length - 1][1] - y0 + m,
      Math.min(3, devicePixelRatio || 1),
      12.3 * k,
    );
    this.ink.press(z.bond ? new Set() : z.sheet.set, true);
  }
  // 数字键直接圈
  key4(e) {
    return !this.writing && !e.metaKey && !e.ctrlKey && /^[1-9]$/.test(e.key) && this.choose(+e.key - 1);
  }
  choose(j) {
    const z = this.quiz;
    if (!z?.up || z.done || j < 0) return false;
    const { sheet } = z;
    clearTimeout(z.due);
    this.touch && this.touch();
    this.tk = 0;
    if (z.bond) {
      this.ink.press(new Set([j]));
      z.done = true;
      setTimeout(async () => {
        const r = j ? this.decline?.() : await this.join();
        z.bond = z.done = false;
        sheet.set.clear();
        this.tk = 0;
        if (!j) this.tell(r.ok ? ['加好了', '下一问起，在这儿点就行；这一问，点一下过去选'] : ['没加上', r.t], 7000);
      }, 520);
      return true;
    }
    if (z.way === 'there') return false; // 这一问只能过去选
    if (j === sheet.q.opts.length) return (this._next(), true);
    if (j > sheet.q.opts.length) return false;
    const on = sheet.tap(j),
      go = () => (this.ink.wet ? (z.due = setTimeout(go, 50)) : this._next());
    this.ink.press(sheet.set);
    if (on && z.way === 'join')
      z.due = setTimeout(() => {
        z.bond = true;
        z.up = false;
        this.tk = 0;
      }, 560);
    else if (on && !sheet.q.multi) z.due = setTimeout(go, 820);
    return true;
  }
  async _next() {
    const z = this.quiz;
    if (!z || z.done || !z.sheet.full) return;
    this.tk = 0;
    if (!z.sheet.last) {
      z.sheet.turn(1);
      this.opt = -1;
      this.ink.rest();
      return;
    }
    z.done = true;
    const r = await this.answer(z.s, z.sheet.k, z.sheet.json);
    if (r.ok) {
      this.scene()?.mail(); // 字化成金粉，跟着车走
      this.x?.none();
      this.quiet = T() + 1900;
      this.mode = '';
    } else this.tell(r.lines || ['没递过去', '点一下，去那边答'], 6000);
    this._drop();
  }
  // 指到天上，鹤就飞近；离开这片天，又飞回远处
  _call(p) {
    const c = this.con,
      n = c.others.length,
      free = n && this.live() && !this.gate && !this.writing && !c.back && !this.down?.cap,
      up =
        this.on &&
        (this.v ?? 1) < (c.muster ? LOW : SKY) &&
        !this.hem &&
        (c.muster || !this.x?.hit(this.u * this.el.clientWidth, this.v * this.el.clientHeight)); // 指着云上的字，不算指着天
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
  // ── 写字 ──写到哪儿，云就长到哪儿
  write(seed = '') {
    if (this.writing) return true;
    this.clear?.(); // 正拿在眼前看的，先放下
    if (!this.x || !this.live() || this.gate) return false;
    const no = this.canWrite();
    if (no) {
      this.tell(no, 3600);
      return false;
    }
    this.writing = true;
    this.msg = null;
    this.mode = '';
    this.text = seed;
    if (this.pen.value !== seed) this.pen.value = seed;
    this.el.classList.add('writing');
    this.pen.focus({ preventScroll: true });
    this.born = T();
    this.hint = false;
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
    this.x?.none();
    this.off = T();
    this.quiet = T() + (sent ? 1900 : 650);
    this.onwrite && this.onwrite(false);
  }
  _lay() {
    if (!this.writing || !this.x) return;
    const put = this.pen.style,
      p = this.x.type(this.text, {
        side: 'l',
        top: this.top,
        solid: this.wide,
        hint: this.hint && !this.text ? this.tips.write : '',
      });
    put.left = p.x + 'px';
    put.top = p.y + 'px';
    put.fontSize = Math.max(16, p.fs) + 'px';
  }
  async _send() {
    const t = this.text.trim();
    if (!t) {
      this.close();
      return;
    }
    if (this.sending) return;
    // 它问着呢，都不合适，自己写的就是答案
    if (this.quiz && this.con.cur === this.quiz.s && this.quiz.s.state === 'ask') {
      this.quiz.sheet.write(t);
      this.close();
      this.quiet = 0;
      return this._next();
    }
    this.sending = true;
    const r = await this.send(t);
    if (r.ok) {
      this.scene()?.mail();
      this.close(true);
    } else {
      this.close();
      this.quiet = 0;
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
  // 刚换了一趟车，或者窗刚被唤出来：不等人凑近，先自己报一声名字
  greet(wait = 0) {
    this.hi = T() + wait;
  }
  // 云从哪边来：月亮在这边，就从那边来；有鹤来叫，把右边让给它
  get side() {
    const s = this.con.cur,
      sc = this.scene();
    if (this.wide) return 'l';
    if (this.con.caller) return 'l';
    if (s?.live && (s.state === 'ask' || s.state === 'err')) return sc.lx > 0.6 ? 'l' : 'r';
    return sc.mx > 0.5 ? 'l' : 'r';
  }
  // 头一行离上沿多远。整张桌面太大，云就从鼠标那么高的地方来
  get top() {
    return this.wide ? this.perch : 33;
  }
  // ── 每帧决定云上该题什么 ──
  frame(now) {
    const x = this.x,
      p = T(),
      c = this.con;
    if (!x) return;
    if (this.writing) {
      const h = !!this.tips.write && !this.text && p - this.born > 700;
      if (h !== this.hint) {
        this.hint = h;
        if (!this.text) this._lay();
      }
      return;
    }
    this._call(p);
    if (this.quiz?.done && !this.quiz.bond) return; // 正递过去，字先留着
    const near = this.on && !this.down?.cap && p - this.mv < 9000 && p - this.mv > 130;
    let want = '';
    if (this.gate) want = 'gate' + this.gate.key;
    else if (!this.live() || p < (this.quiet || 0)) want = '';
    else if (this.msg && p < this.msg.until) want = 'msg' + this.msg.key;
    else if (c.back) want = c.here ? 'back' + c.here.t + c.here.k + c.here.l : '';
    else if (this.hem)
      want = this.veil > 0.15 ? '' : 'hem'; // 拉起来以后，云让开
    else if (c.point) want = 'sky' + c.point.id;
    else if (c.muster) want = this.tips.sky ? 'tip' : '';
    else if (
      near ||
      (this.mode === 'hover' && (this.on ? p - this.mv < 9000 : p - this.off < 260)) ||
      p < (this.peek || 0) ||
      (p > this.hi && p < this.hi + 4800)
    )
      want = this.scene().inTunnel ? '' : 'hover'; // 隧道里，倒影中已经写着了
    if (want !== this.mode) {
      this.mode = want;
      const h = this.el.clientHeight;
      this.perch = Math.round(
        clamp((this.on ? this.v * h : 0) - 50, (this.roof || 0) + 40, h * (this.scene().sta ? 0.24 : 0.36)) / x.k,
      );
      this.tk = 0;
      if (!want) x.none();
      if (want !== 'hover') this._hide();
    }
    if (!want || p < (this.tk || 0)) return;
    this.tk = p + 200;
    const w0 = want.slice(0, 3),
      o = { side: this.side, top: this.top, solid: this.wide };
    if (w0 === 'gat') {
      const [a, ...b] = this.gate.lines;
      return x.say([{ t: a, z: 24 }, ...b.map((t, i) => ({ t, z: i ? 12.5 : 14.5, a: i ? 0.72 : 1 }))], o);
    }
    if (w0 === 'msg') {
      const [a, ...b] = this.msg.lines;
      return x.say([{ t: a, z: 19, wrap: 1 }, ...b.map((t) => ({ t, z: 13.5 }))], o);
    }
    if (w0 === 'bac') {
      const [t, a] = note(c.here);
      return x.say(
        [
          { t: a, z: 19, wrap: 1 },
          { t, z: 13 },
        ],
        o,
      );
    }
    if (w0 === 'hem')
      return x.say(
        [
          { t: '往下一拉，就不打扰你', z: 19 },
          { t: '画面停住，铃声和通知也不响', z: 13 },
        ],
        o,
      );
    if (w0 === 'sky' || w0 === 'tip') {
      // 名签上写了是谁，云低低地从地上过，只补一句它在做什么
      const s = c.point,
        V = s && verse(s, now);
      return x.say([{ t: s ? `${s.agent}　${s.state === 'run' ? V[1] : V[0]}` : this.tips.sky, z: 14.5 }], {
        side: 'l',
        front: 1,
        foot: this.wide ? 96 : 40,
      });
    }
    const s = c.cur;
    if (!s?.live) {
      const [a, b] = this.idle();
      return x.say([{ t: a, z: 20 }, ...(b ? [{ t: b, z: 13.5 }] : [])], o);
    }
    const Q = this._quiz(s, now);
    if (Q) {
      x.say(Q, o);
      this.quiz.up = true;
      this._lay2();
      this.bi.classList.add('on');
      return;
    }
    const [a, b] = verse(s, now),
      run = s.state === 'run';
    if (s.state === 'wait' && x.lines({ t: a, z: 18, wrap: 1 }) > 1) o.side = 'l'; // 三行字会碰到右边的灯
    const shy = !near && p > this.hi && p < this.hi + 4800 && !(p < (this.peek || 0)), // 自己报名字的时候，不教人怎么用
      tip = shy
        ? ''
        : run
          ? this.tips.run
          : s.state !== 'ask'
            ? this.tips.stop
            : s.box && s.box.kind !== 'pick'
              ? '点一下，去那边定'
              : this.tips.ask;
    const own = tip && (run || b.length > 9); // 第二行已经不短了，提示就另起一行
    x.say(
      [
        { t: a, z: run ? 22 : 18, wrap: !run },
        { t: tip && !own ? `${b}　${tip}` : b, z: 13.5 },
        ...(own ? [{ t: tip, z: 12.5, a: 0.66 }] : []),
      ],
      o,
    );
  }
  // 云散了，圈好的先不丢，朱笔跟着藏起来
  _hide() {
    this.bi.classList.remove('on');
    if (this.quiz) {
      this.quiz.up = false;
      this.quiz.laid = '';
      this.ink.over(-1);
    }
    this.opt = -1;
    if (!this.quiz?.sheet.set.size) this.ink.rest();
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
