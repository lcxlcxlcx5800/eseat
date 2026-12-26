// 立轴：从屏幕顶上垂下来的一幅。上面是这趟车的窗外，下面一张纸，写着它的话，也写你的回话。
import { letter, SEAL } from './words.js';
import { hash } from './audio.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  T = () => performance.now(),
  soft = (k) => 1 - (1 - k) ** 3;
export const ART = {
  w: 276,
  h: 318,
  W: 572,
  H: 415,
  cut: { x: 0.438, y: 0.082, w: 276 / 572, h: 318 / 415 },
  lantern: 0.74,
}; // 画心多大，按多大一幅取景，红灯笼停在哪儿才在画里
export const BOX = { w: 340, h: 664 }; // 整幅展开以后的大小，连两头的轴
export class Hang {
  constructor(o) {
    Object.assign(this, { k: 1 }, o);
    const $ = (q) => this.el.querySelector(q);
    this.up = false; // 正挂着，或者正要挂出来
    this.pin = false; // 点过了，移开也不收
    this.o = 0; // 展开到几成
    this.s = null;
    this.art = $('.hua');
    this.pen = $('.pen');
    this.mo = $('.mo');
    this.p = { name: $('.qian'), when: $('.when'), body: $('.body'), trail: $('.trail'), seal: $('.yin') };
    this._bind();
    this._fleck($('.gold'));
  }
  // 纸上洒金
  _fleck(c) {
    const g = c.getContext('2d'),
      W = (c.width = 552),
      H = (c.height = 400);
    let r = hash('立轴');
    const R = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let n = 0; n < 190; n++) {
      const v = R(),
        y = H * (v < 0.7 ? 1 - v * v * 0.5 : (1 - v) * 0.4),
        s = 1.1 + R() * R() * 5.4;
      g.fillStyle = `rgba(${186 + R() * 30},${142 + R() * 26},${66 + R() * 20},${0.14 + R() * 0.38})`;
      g.save();
      g.translate(R() * W, y);
      g.rotate(R() * 3);
      g.fillRect(-s / 2, -s / 2, s, s * (0.5 + R() * 0.7));
      g.restore();
    }
  }
  _bind() {
    const a = this.art,
      p = this.pen;
    let d = null;
    a.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      d = { x: e.clientX, lx: e.clientX, far: 0 };
      a.setPointerCapture(e.pointerId);
    });
    a.addEventListener('pointermove', (e) => {
      if (!d) return;
      d.far = Math.max(d.far, Math.abs(e.clientX - d.x));
      if (d.far > 5) this.con().scrub(((d.lx - e.clientX) / a.clientWidth) * 4);
      d.lx = e.clientX;
    });
    a.addEventListener('pointerup', () => {
      if (d && d.far <= 5 && this.s) this.jump(this.s);
      d = null;
    });
    a.addEventListener('pointercancel', () => (d = null));
    a.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.s) this.jump(this.s);
    });
    this.el.addEventListener(
      'wheel',
      (e) => {
        const q = e.deltaMode ? 24 : 1,
          x = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * q;
        if (Math.abs(x) > Math.abs(e.shiftKey ? 0 : e.deltaY) && this.con().scrub(x / 150)) e.preventDefault();
      },
      { passive: false },
    );
    this.el.addEventListener('pointerdown', () => {
      this.hold();
      this.key?.();
    });
    this.p.seal.onclick = () => this.unroll && this.unroll(this.s);
    // 点纸上哪儿都能写；正在选字、点朱印的不算
    this.el.querySelector('.shi').addEventListener('click', (e) => {
      if (e.target !== this.p.seal && !String(getSelection())) this.focus();
    });
    p.addEventListener('input', () => this._grow());
    p.addEventListener('focus', () => this.hold());
    p.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close(true);
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._send();
      } else if (!p.value && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        this.next && this.next(e.key === 'ArrowUp' ? -1 : 1);
      }
    });
  }
  // 点过、写过，就一直挂着，不再跟着鼠标收
  hold() {
    if (this.up) this.pin = true;
  }
  get busy() {
    return this.up && (this.pin || !!this.pen.value.trim());
  }
  _grow() {
    const p = this.pen;
    p.style.height = 'auto';
    p.style.height = Math.min(p.scrollHeight, 82) + 'px';
    this.el.classList.toggle('wrote', !!p.value.trim());
    this._tall();
  }
  _tall() {
    const h = this.mo.offsetHeight;
    if (h > 100 && h !== this.th) this.el.style.setProperty('--H', (this.th = h) + 'px');
  }
  // 挂出一幅。how：peek只是看看，pin是要写
  async open(s, how = 'peek') {
    if (this.up && this.s === s) {
      if (how === 'pin') this.focus();
      return;
    }
    const turning = this.up && this.o > 0.5;
    this.up = true;
    this.pin = how === 'pin' || (turning && this.pin);
    const id = (this.id = Symbol());
    if (turning) {
      await this._roll(0, 260, id);
      if (this.id !== id) return;
    }
    this.s = s;
    this.at = T();
    this.said = '';
    this.memo = null;
    this.pen.value = '';
    this._grow();
    this.el.classList.remove('sent', 'fail');
    await this.ready(s); // 窗口先长到够大，画先铺好
    if (this.id !== id) return;
    this._text(true);
    this.el.classList.add('on');
    this.el.inert = false;
    if (this.pin) this.focus(); // 等窗口的工夫里点下来的，也算
    await this._roll(1, 640, id);
  }
  focus() {
    this.pin = true;
    this.key?.(); // 独立版：先把键盘要过来
    if (this.el.inert) return;
    // 刚从藏着变成露出来，Safari的内核要过一两帧才认它能聚焦，所以多试几次
    const id = this.id;
    let n = 0;
    const go = () => {
      const to = this.can(this.s) === true ? this.pen : this.art;
      if (this.id !== id || document.activeElement === to) return;
      to.focus({ preventScroll: true });
      if (document.activeElement !== to && ++n < 20) requestAnimationFrame(go);
    };
    go();
  }
  // by：是按键收的，不是鼠标移开收的
  async close(by) {
    if (!this.up) return;
    if (by) this.shun?.();
    this.up = false;
    this.pin = false;
    const id = (this.id = Symbol());
    this.pen.blur();
    this.el.inert = true;
    await this._roll(0, 380, id);
    if (this.id !== id) return;
    this.el.classList.remove('on');
    this.was = this.s;
    this.s = null;
    this.gone && this.gone();
  }
  // 卷开、卷起：底下那根轴带着画走
  _roll(to, ms, id) {
    const from = this.o,
      t0 = T();
    this.to = to;
    if (this.still) ms = 1;
    return new Promise((r) => {
      const f = () => {
        if (this.id !== id) return r();
        const k = clamp((T() - t0) / ms);
        this.o = from + (to - from) * (to ? soft(k) : k * k * (3 - 2 * k));
        this.el.style.setProperty('--o', this.o.toFixed(4));
        this.moved && this.moved();
        k < 1 ? requestAnimationFrame(f) : r();
      };
      f();
    });
  }
  // 纸上临时插一句，过几秒换回来
  note(t, ms = 5000) {
    this.said = '';
    this.memo = { t, until: T() + ms };
    this._text(true);
  }
  // 每秒两次：纸上的字
  tick() {
    if (this.up && this.s) this._text();
  }
  _text(hard) {
    const s = this.s,
      c = this.con(),
      now = Date.now(),
      here = c.cur === s && c.back ? c.here : null,
      L = letter(s, now, here),
      m = this.memo && T() < this.memo.until ? this.memo.t : (this.memo = null),
      can = this.can(s),
      k = JSON.stringify([s.title, s.state, L, can, m]);
    if (k === this.said && !hard) return;
    this.said = k;
    const P = this.p;
    P.name.textContent = s.title;
    P.when.textContent = L.when;
    P.body.textContent = L.body;
    const n = [...L.body].length;
    P.body.className = 'body' + (n > 66 ? ' l' : n > 40 ? ' m' : '');
    P.trail.textContent = m || L.trail;
    P.seal.textContent = SEAL[s.state] || '行';
    this.el.dataset.s = here ? 'back' : s.state;
    this.pen.placeholder =
      can === true ? (s.state === 'run' ? '写一句给它，回车寄出' : '写一句回它，回车寄出') : can || '';
    this.pen.disabled = can !== true;
    this.el.setAttribute('aria-label', `${s.title}。${L.when}，${L.body}`);
    this._tall();
  }
  async _send() {
    const t = this.pen.value.trim();
    if (!t || this.sending) return;
    this.sending = true;
    this.el.classList.add('sending');
    const r = await this.send(this.s, t);
    this.sending = false;
    this.el.classList.remove('sending');
    if (r.ok) {
      this.el.classList.add('sent');
      setTimeout(() => {
        if (this.el.classList.contains('sent')) this.close(true);
      }, 1150);
      return;
    }
    this.el.classList.add('fail');
    this.p.trail.textContent = (r.lines || ['没能送到']).join('，');
  }
}
