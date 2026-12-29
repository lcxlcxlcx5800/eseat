// 列车长：会话里发生什么，窗外就发生什么。
import { hash } from './audio.js';
import { sign, how, doing } from './words.js';
import { TYPE } from './type.js';
const MIN = 60e3,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  ease = (k, dt) => 1 - Math.exp(-dt * k);
export class Conductor {
  constructor(o) {
    Object.assign(
      this,
      { tunnelAfter: 8000, chimeMin: 45e3, coastFor: 45e3, hold: 10 * MIN, calm: 1, linger: 5600 },
      o,
    );
    this.sessions = [];
    this.cur = null;
    this.pinned = null; // 手动选的那一趟
    this.muster = false; // 鹤是不是都召到了窗前
    this.point = null; // 正指着哪一只
    this.ack = new Map(); // 看过、回过的那一次停车，和看过的时间
    this.arrQ = new Map();
    this.recent = [];
    this.marks = [];
    this.birds = new Map();
    this.busy = false;
    this.sb = { i: 0, t: 0 };
    this.reset();
  }
  reset() {
    this.webUntil = 0;
    this.rainAmt = 0;
    this.errAt = 0;
    this.fujiAt = 0;
    this.recent = [];
    this.boost = 0;
    this.herald = null;
    this.sb.i = 0;
  }
  counts() {
    const L = this.sessions.filter((s) => s.live && !s.sub);
    return { run: L.filter((s) => s.state === 'run').length, wait: L.filter((s) => s.state !== 'run').length, all: L };
  }
  seen(s) {
    const k = s && s.id + ':' + s.since;
    if (s && s.state !== 'run' && !this.ack.has(k)) this.ack.set(k, Date.now());
  }
  fresh(s, now) {
    return s.state !== 'run' && !this.ack.has(s.id + ':' + s.since) && now - s.since < this.hold;
  }
  // 除了眼前这一趟，线上还有哪几趟。按发车先后排，位置不跳；太多了只留最近有动静的
  get others() {
    const L = this.counts().all.filter((s) => s !== this.cur),
      keep = new Set([...L].sort((a, b) => (b.state !== 'run') - (a.state !== 'run') || b.last - a.last).slice(0, 8));
    return L.filter((s) => keep.has(s)).sort((a, b) => a.born - b.born);
  }
  _need(now, run) {
    return this.counts()
      .all.filter(
        (s) => s.state !== 'run' && !this.ack.has(s.id + ':' + s.since) && (!run || now - s.since < this.hold),
      )
      .sort((a, b) => b.since - a.since);
  }
  // 该看哪一趟：刚到站的优先；晾了十分钟还没人理，就让给还在跑的
  pick(now) {
    const L = this.counts().all,
      run = L.filter((s) => s.state === 'run').sort((a, b) => b.last - a.last),
      need = this._need(now, run.length);
    if (need.length)
      return this.cur && need.includes(this.cur) && this.cur.state !== 'run' && now - this.cur.since < MIN
        ? this.cur
        : need[0];
    if (run.length) return this.cur && run.includes(this.cur) && now - this.cur.last < 90e3 ? this.cur : run[0];
    return L.sort((a, b) => b.since - a.since)[0] || null;
  }
  look(s) {
    if (!s) return;
    if (s !== this.cur) this.seen(this.cur);
    this.pinned = s;
    this.muster = false;
    this.point = null;
    this.show(s);
  }
  // 立轴展开之前先把画铺好，不用淡入淡出
  turn(s) {
    if (!s) return;
    this.pinned = s;
    this.muster = false;
    this.point = null;
    this.herald = null;
    this.once = true;
    this.cur = s;
    this.build(s);
    if (this.scene) this.scene.fade = 1;
  }
  next(d = 1) {
    const L = this.counts().all.sort((a, b) => a.born - b.born);
    if (L.length < 2) return false;
    const i = L.indexOf(this.cur);
    this.look(L[(i + d + L.length) % L.length]);
    return true;
  }
  async show(s) {
    if (s === this.cur && s) return;
    const from = this.cur;
    this.cur = s;
    this.onshow && this.onshow(s);
    const sc = this.scene;
    if (!sc) return;
    if (from === null && !this.once) {
      this.once = true;
      this.build(s);
      if (!this.solo) sc.haze = 1.5; // 开场：云散开，露出山来
      return;
    }
    this.busy = true;
    await this._fade(0, 420);
    if (this.cur === s) this.build(s);
    await this._fade(1, 900);
    this.busy = false;
  }
  _fade(to, ms) {
    if (!this.scene) return Promise.resolve();
    return new Promise((r) => {
      const a = this.scene.fade,
        t0 = performance.now(),
        f = () => {
          const k = clamp((performance.now() - t0) / ms),
            e = k * k * (3 - 2 * k);
          if (this.scene) this.scene.fade = a + (to - a) * e;
          k < 1 ? setTimeout(f, 16) : r();
        };
      f();
    });
  }
  // 为一个会话铺出它的地：过去的事按先后钉在身后的里程上，往回拖就能看到
  build(s) {
    const sc = this.scene,
      now = Date.now();
    this.reset();
    if (!sc) return; // 显卡画不了的机器上，签和字照样有
    sc.world(s ? hash(s.sid || s.id) : hash('free' + new Date().toDateString()), 0);
    this.marks = [];
    if (!s) return;
    const T = s.tl.filter((e) => e.k !== 'read').slice(-160),
      out = [];
    let x = 46,
      pt = now;
    for (let i = T.length - 1; i >= 0; i--) {
      const e = T[i];
      x -= clamp(((pt - e.t) / 1000) * 5, 26, 260);
      pt = e.t;
      if (e.k === 'edit') {
        const it = sc.edit(e.l, x);
        out.push({ ...e, x: it.x, z: it.z });
      } else if (e.k === 'bash') {
        if (e.d > this.tunnelAfter) {
          const L = clamp((e.d / 1000) * 8, 90, 620);
          sc.tuns.unshift({ a: x - L, b: x });
          out.push({ ...e, x: x - Math.min(46, L / 2), z: 0 });
          x -= L + 16;
        }
      } else if (e.k === 'web') {
        sc.seas.unshift({ a: x - 620, b: x - 190 });
        out.push({ ...e, x: x - 330, z: 0 });
        x -= 640;
      } else out.push({ ...e, x, z: 0 });
    }
    this.marks = out.reverse();
    if (s.state === 'run' || s.state === 'idle') return;
    const fresh = now - s.since < 9000;
    if (fresh) sc.v = 11;
    if (s.state === 'wait') sc.arrive(sign(s));
    else sc.halt();
    if (!fresh) {
      sc.settle();
      sc.wait = (now - s.since) / 1000;
      sc.haze = clamp((now - s.since - 3 * MIN) / (22 * MIN)) * 0.8;
    }
  }
  mark(e, x, z = 0) {
    this.marks.push({ ...e, x, z });
    if (this.marks.length > 400) this.marks.shift();
  }
  // ── 实时事件 ──
  event(s, ev) {
    const now = Date.now();
    this.also?.event(s, ev);
    if (s.sub) return;
    if (ev.e === 'arrive') {
      this.arrQ.set(s, now);
      return;
    }
    if (ev.e === 'ask' || ev.e === 'err') {
      this._stop(s, ev);
      return;
    }
    if (ev.e === 'depart' || ev.resumed) {
      this.arrQ.delete(s);
      if (s === this.cur) {
        const sc = this.scene;
        if (sc && sc.mode !== 'run') {
          sc.depart();
          this.audio?.air();
        }
        this.fujiAt = 0;
      }
    }
    if (s !== this.cur || !this.scene || this.busy) return;
    const sc = this.scene,
      t = now,
      x = sc.cam;
    if (ev.e === 'tool') {
      const k = ev.k;
      this.recent.push(now);
      if (k.k === 'edit') {
        const it = sc.edit(k.label);
        this.mark({ t, k: 'edit', l: k.label }, it.x, it.z);
      } else if (k.k === 'web') {
        this.webUntil = now + this.coastFor;
        if (!sc.sea) this.boost = now + 7000;
        sc.coast(true);
        this.mark({ t, k: 'web', l: k.label }, x + 340);
      } else if (k.k === 'agent') {
        sc.meet();
        this.mark({ t, k: 'agent', l: k.label }, x);
      }
      if (k.commit) {
        sc.bloom();
        this.mark({ t, k: 'commit', l: k.label }, x);
      }
    } else if (ev.e === 'result') {
      this.recent.push(now);
      if (ev.err) {
        this.errAt = now;
        this.rainAmt = clamp(this.rainAmt + 0.5);
        this.mark({ t, k: 'err', l: ev.k?.label || '' }, x);
      }
      const m = [...this.marks].reverse().find((q) => q.k === 'bash' && !q.d);
      if (m && ev.ms) m.d = ev.ms;
    }
  }
  _stop(s, ev) {
    if (s === this.cur && this.scene) this.scene.halt();
    this.notify && this.notify(s, ev.e, ev);
  }
  _arrived(s) {
    const T = s.turns[s.turns.length - 1],
      d = T ? T.t1 - T.t0 : 0;
    if (s === this.cur && this.scene) {
      this.scene.arrive(sign(s));
      this.mark({ t: Date.now(), k: 'stop', l: T?.final || '' }, this.scene.goal ?? this.scene.cam + 60);
    }
    if (!s.headless && this.notify) this.notify(s, 'arrive', { ms: d, loud: d >= this.chimeMin });
  }
  tick(now = Date.now()) {
    for (const [s, t] of this.arrQ)
      if (now - t > 1300) {
        this.arrQ.delete(s);
        if (s.state === 'wait') this._arrived(s);
      }
    for (const s of this.sessions) s.settle(now);
    if (this.frozen) return;
    const was = this.cur;
    // 手动选的这一趟会一直看着，直到它收车，或者停在那儿没人理、别的又在跑。刚回过它的话，等它重新开起来
    let pin = this.pinned?.live ? this.pinned : null;
    if (
      pin &&
      pin.state !== 'run' &&
      (now - this.ack.get(pin.id + ':' + pin.since) > 9e4 || now - pin.since > this.hold) &&
      !this.quiet?.() &&
      this.counts().run
    )
      pin = null;
    this.pinned = pin;
    const want = pin || this.pick(now);
    if (pin && want === was) {
      // 别的车有事，鹤照样飞到窗边来叫，只是不替你换
      const c = this._need(now, 1).find((s) => s !== pin);
      if (!c) this.herald = null;
      else if (this.herald?.s !== c) this.herald = { s: c, t: now };
    } else if (want !== was && !this.busy && !(was?.live && this.scene?.parting)) {
      const calling = !pin && was && was.live && was.state === 'run' && want && want.state !== 'run';
      if (calling) {
        if (this.herald?.s !== want) this.herald = { s: want, t: now };
        else if (now - this.herald.t > this.linger && !this.quiet?.()) {
          this.herald = null;
          this.show(want);
        }
      } else if (!was || !was.live || was.state !== 'run' || now - was.last > 90e3) {
        this.herald = null;
        this.show(want);
      }
    } else if (want === was) this.herald = null;
    if (this.scene && !this.busy) this._drive(this.cur, this.scene, now);
  }
  _drive(s, sc, now) {
    if (!s || s.state === 'idle') {
      sc.vT = 9 * this.calm;
      sc.hazeT = this.shy ? 1.2 : 0;
      if (sc.mode !== 'run' && sc.mode !== 'brake') sc.depart();
      return;
    }
    if (s.state === 'run') {
      this.recent = this.recent.filter((t) => now - t < 30e3);
      const q = now - s.last,
        rate = this.recent.length / 30;
      sc.vT = (now < this.boost ? 27 : q > 25e3 ? 9.5 : 12.5 + clamp(rate * 20, 0, 8)) * this.calm;
      if (sc.mode === 'stop') sc.depart();
      const L = s.longest(now);
      if (L && L.ms > this.tunnelAfter) {
        if (!sc.wantTunnel) {
          sc.tunnel(true);
          const T = sc.tuns[sc.tuns.length - 1];
          this.mark({ t: L.t, k: 'bash', l: L.label, d: 0 }, T.a + 30);
        }
      } else if (sc.wantTunnel) sc.tunnel(false);
      if (sc.sea && now > this.webUntil) sc.coast(false);
      if (this.errAt && now - this.errAt > 15e3) this.rainAmt = clamp(this.rainAmt - 0.011);
      sc.rainT = this.rainAmt;
      sc.hazeT = 0;
      const T = s.turns[s.turns.length - 1],
        run = T ? now - T.t0 : 0,
        k = Math.floor(run / (40 * MIN));
      if (k > 0 && k !== this.fujiAt) {
        this.fujiAt = k;
        sc.fuji(true);
      }
    } else {
      const w = now - s.since;
      sc.hazeT = clamp((w - 3 * MIN) / (22 * MIN)) * 0.8;
      sc.rainT = 0;
      if (sc.mode === 'run' && !sc.sta && !sc.sig) s.state === 'wait' ? sc.arrive(sign(s)) : sc.halt();
    }
  }
  // ── 往回拖 ──
  scrub(d) {
    const n = this.marks.length;
    if (!n) return false;
    this.sb.i = clamp(this.sb.i + d, 0, n);
    this.sb.t = performance.now();
    return true;
  }
  get back() {
    return this.sb.i > 0.02 || (this.scene && Math.abs(this.scene.off) > 1.5);
  }
  _pos(k) {
    let x = this.scene.cam;
    for (let i = 1; i <= k; i++) {
      const m = this.marks[this.marks.length - i];
      if (!m) break;
      x = Math.min(x - 3, m.x + (m.z ? (0.13 * m.z) / 0.8 : 0));
    }
    return x;
  } // 越往回越靠后，不会来回跳
  get here() {
    const k = Math.round(this.sb.i);
    return k > 0 ? this.marks[this.marks.length - k] : null;
  }
  frame(dt, now) {
    const sc = this.scene;
    if (!sc) return;
    const p = performance.now(),
      B = this.sb;
    if (B.i > 0) {
      const idle = p - B.t;
      if (idle > 3400 && !this.quiet?.()) B.i = Math.max(0, B.i - dt * (1.2 + B.i * 1.6));
      else if (idle > 170) B.i += (Math.round(B.i) - B.i) * ease(9, dt);
      if (B.i < 0.004) B.i = 0;
    }
    const a = Math.floor(B.i),
      f = B.i - a,
      e = f * f * (3 - 2 * f),
      x = this._pos(a) + (this._pos(a + 1) - this._pos(a)) * e,
      to = B.i > 0 ? x - sc.cam : 0;
    sc.off += (to - sc.off) * ease(B.i > 0 ? 6.5 : 2.6, dt);
    if (B.i === 0 && Math.abs(sc.off) < 0.05) sc.off = 0;
    const s = this.cur,
      r = s && s.live ? s.left : 1,
      ph = 0.5 + (1 - r) * 0.475;
    sc.moon += (ph - sc.moon) * ease(0.7, dt);
    const tn = sc.inTunnel && sc.off === 0;
    sc.ra += ((tn ? (this.muster ? 0.3 : 0.95) : 0) - sc.ra) * ease(tn && !this.muster ? 1.6 : 7, dt);
    if (this.via && !tn && this.via.seen) this.via = null;
    if (tn && this.via) {
      // 换线的时候，倒影里写的是下一站
      if (!this.via.seen) this._sign((this.via.seen = this.via));
      this._ms = 0;
    } else if (tn && s) {
      const sec = Math.floor(now / 1000);
      if (sec !== this._ms) {
        this._ms = sec;
        this._mirror(s, now);
      }
    }
    this._flock(dt, now, p / 1000);
  }
  // 隧道里，玻璃成了镜子：上面一行小字，当中一行大字，底下一行更小的
  _mirror(s, now) {
    const L = s.longest(now),
      ms = L ? L.ms : now - s.last,
      m = Math.floor(ms / 60000),
      sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0'),
      t = m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${sec}` : `${m}:${sec}`,
      T = s.turns[s.turns.length - 1],
      fit = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
    this._sign({
      top: fit(L ? L.label : doing(s, now), 17),
      big: t,
      foot: `${fit(s.title, 14)}${T ? `　走了${how(now - T.t0)}` : ''}`,
    });
  }
  _sign({ top, big, foot, gap = 0.01, dim = 0.6 }) {
    const H = (1024 * this.scene.H) / this.scene.W;
    this.scene.glass.mirror((g) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      const line = (t, y, px, a, sp) => {
        g.font = `400 ${px}px ${TYPE}`;
        g.letterSpacing = px * sp + 'px';
        g.fillStyle = `rgba(244,216,158,${a})`;
        g.fillText(t, 78, y);
      };
      line(top, H * 0.5 - 56, 31, 0.92, 0.1);
      line(big, H * 0.5 + 62, 124, 0.97, gap);
      line(foot, H * 0.5 + 128, 22, dim, 0.09);
      g.letterSpacing = '0px';
    });
  }
  // 远处一起飞的鹤，是别的会话；有事的那只会飞到窗边
  _flock(dt, now, t) {
    const sc = this.scene,
      L = this.others,
      call = !this.solo && this.herald?.s && L.includes(this.herald.s) ? this.herald.s : null, // solo：外面已经挂了签，鹤不用再来叫
      k0 = this.scale || 1,
      W = new Map();
    if (this.muster) {
      // 召到窗前：排成一行，嘴里各衔一张名签
      const n = L.length,
        gap = Math.min(0.16 * k0, 0.92 / n),
        w = clamp(gap * 0.84, 0.066, 0.135 * k0);
      L.forEach((s, i) => {
        const on = s === this.point;
        W.set(s, {
          x: 0.5 + (i - (n - 1) / 2) * gap + w * 0.12,
          y: 0.236 + (i % 2 ? -0.013 : 0.007) + (on ? 0.006 : 0),
          w: w * (on ? 1.1 : 1),
          k: Math.min(k0, 1.2, gap / 0.1) * (on ? 1.08 : 1),
          sp: on ? 1.2 : 0.95,
          near: 1,
          i,
        });
      });
    } else {
      L.filter((s) => s.state === 'run')
        .slice(0, 9)
        .forEach((s, i) =>
          W.set(s, {
            x: 0.15 + i * 0.054 + (i % 2) * 0.01,
            y: 0.226 + i * 0.0125 + (i % 3) * 0.004,
            w: 0.036,
            sp: 1.15,
          }),
        );
      if (call) W.set(call, { x: 0.775, y: 0.196, w: 0.19, sp: 0.8, near: 1, k: 1.16 * Math.min(k0, 1.2) });
    }
    const held = [...W].filter(([, w]) => w.near).map(([s]) => s);
    for (const b of this.birds.values()) if (b.slip && b.open > 0.02 && !held.includes(b.s)) held.push(b.s); // 正收起来的那几张也还留着
    sc.slips.set(held);
    for (const [s, w] of W)
      if (!this.birds.has(s))
        this.birds.set(s, {
          x: w.near ? 1.1 + (w.i || 0) * 0.05 : 1.05,
          y: w.y + 0.03,
          w: w.w * (w.near ? 0.8 : 1),
          k: k0,
          ph: Math.random(),
          a: 0,
          open: 0,
          lit: 0,
          tilt: 0,
          s,
        });
    for (const [s, b] of this.birds) {
      const w = W.get(s),
        i = hash(s.id) % 97,
        x0 = b.x;
      if (w) {
        const k = ease(this.muster ? 3.4 : w.near ? 1.25 : 0.9, dt);
        b.x += (w.x + 0.01 * (this.muster ? 0.4 : 1) * Math.sin(t * 0.31 + i) - b.x) * k;
        b.y += (w.y + (w.near ? 0.006 : 0.0035) * Math.sin(t * 0.8 + i) - b.y) * k;
        b.w += (w.w - b.w) * k;
        b.k += ((w.k || k0) - b.k) * k;
        b.a = clamp(b.a + dt * (w.near ? 2.2 : 0.8));
        b.ph += dt * w.sp * (0.92 + 0.12 * Math.sin(t * 0.23 + i));
        const here = w.near && Math.abs(b.x - w.x) < 0.09 && b.w > w.w * 0.72;
        b.open += ((here ? 1 : 0) - b.open) * ease(here ? 5.5 : 9, dt);
        b.near = !!w.near || b.w > 0.06;
        b.slip = w.near || b.open > 0.02 ? s : null;
      } else {
        const go = s === this.cur; // 选中的这只从窗前掠过去，车就跟上它
        b.x -= dt * (go ? 0.85 : 0.1 + b.w * 0.5);
        b.y += dt * (go ? 0.05 : 0.012);
        b.w += go ? dt * 0.12 : 0;
        b.a = clamp(b.a - dt * (go ? 1.5 : 0.55));
        b.open -= b.open * ease(go ? 5 : 9, dt);
        b.ph += dt * (go ? 1.9 : 1.2);
        if (b.a <= 0 || b.x < -0.15) this.birds.delete(s);
      }
      b.lit += ((s === this.point ? 1 : 0) - b.lit) * ease(9, dt);
      b.tilt +=
        (0.05 + 0.032 * Math.sin(t * 1.7 + i) + clamp(((x0 - b.x) / Math.max(dt, 1e-3)) * 0.5, -0.3, 0.42) - b.tilt) *
        ease(4, dt);
    }
    const hide = (sc.inTunnel && !this.muster) || sc.off !== 0 ? 0 : 1;
    this.bk = (this.bk ?? 1) + (hide - (this.bk ?? 1)) * ease(5, dt);
    sc.fly = [...this.birds.values()].map((b) => ({ ...b, a: b.a * this.bk })).sort((a, b) => a.w - b.w);
  }
  get caller() {
    return this.herald && this.birds.get(this.herald.s)?.a > 0.4 ? this.herald.s : null;
  }
}
void how;
