// 一张拿得起来的票：平时插在窗角，指到就往上抽一点；点开拿到眼前，再点翻面，光跟着手走。
// 你回了话，它被剪一个口，收进票夹
import { draw, small, W, H } from './ticket.js';
import { nip } from './tickets/tools.js';
const CSS = `
.piao { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.piao .mu { position: absolute; inset: 0; background: rgba(5, 8, 18, .62); opacity: 0; transition: opacity .38s; }
.piao.big .mu { opacity: 1; pointer-events: auto; }
.piao.fore { z-index: 9; }
#zhou .piao .mu { inset: 26px 0 14px; }
.piao button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
.piao .yi { position: absolute; left: 0; top: 0; width: calc(${W}px * var(--z, 1)); height: calc(${H}px * var(--z, 1)); margin: calc(${-H / 2}px * var(--z, 1)) 0 0 calc(${-W / 2}px * var(--z, 1)); pointer-events: auto; will-change: transform;
  outline: none; -webkit-tap-highlight-color: transparent; }
.piao .yi::before { content: ''; position: absolute; inset: calc(5px * var(--z, 1)) calc(4px * var(--z, 1)) calc(1px * var(--z, 1)); border-radius: calc(5px * var(--z, 1)); transform: scale(var(--sx, 1), var(--sh, 1)); box-shadow: 0 var(--sy, 10px) var(--sb, 22px) rgba(2, 4, 12, var(--sa, .6)); }
.piao.big.jian .yi:focus-visible .ye { outline: 1px solid rgba(243, 220, 164, .5); outline-offset: 5px; border-radius: 4px; }
.piao .ye, .piao .ye > b { display: block; position: absolute; inset: 0; }
/* 转到侧面的那一下，换另一面露出来，再接着转平：哪一面都不用反着摆。
   不靠backface-visibility：高清屏上，苹果的网页引擎等它停稳，会把正面的反字压到背面上头；别的浏览器里背面也发毛 */
.piao .ye.fan > b, .piao .ye > .bei { visibility: hidden; }
.piao .ye.fan > .bei { visibility: inherit; }
.piao canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.piao .ye i { position: absolute; inset: 0; opacity: var(--lo, 0); -webkit-mask: var(--m) 0 0 / 100% 100%; mask: var(--m) 0 0 / 100% 100%;
  background: linear-gradient(104deg, transparent 36%, rgba(255, 250, 232, .05) 43%, rgba(255, 250, 232, .24) 48.4%, rgba(255, 250, 232, .07) 52%, transparent 58%) var(--lx, 50%) 0 / 280% 100%; }
.piao .bei i { transform: scaleX(-1); }
/* 插稳了就平铺在底下那层上，不单独占图层：不然连同压在它上面的东西，都要各备一张整扇窗那么大的面 */
.piao.luo .yi { will-change: auto; }
.piao.luo :is(.bei, .ye i) { display: none; }
.piao .xie { position: absolute; left: 0; top: 0; width: 26px; height: 26px; margin: -13px; opacity: 0; }
.piao .lan { position: absolute; left: 0; top: 0; margin: 0; padding: 0 17px 1px; display: flex; gap: 21px; translate: -50% 0; white-space: nowrap; border-radius: 20px;
  background: rgba(7, 10, 20, .7); box-shadow: 0 0 0 .5px rgba(243, 220, 164, .3); font: 400 13.5px/24px var(--zi, serif); letter-spacing: .1em;
  color: #efdfb8; opacity: 0; transition: opacity .25s; }
.piao.big .lan { opacity: .94; pointer-events: auto; transition: opacity .4s .3s; }
.piao .lan button:hover { color: #fff6dc; }
.piao .lan button:focus-visible { outline: 1px solid #f3dca4; outline-offset: 3px; border-radius: 2px; }
.piao .lan [hidden] { display: none; }`;
const T = () => performance.now(),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  ROUGH = 1.3, // 先草草画一张顶上，几倍大
  // 斜着的东西，Chrome只按它摆着多大来印，摆小了再放大，字就发毛：得照拿到眼前那么大摆。苹果的引擎没有这一出，摆小的，省内存
  APPLE = globalThis.CSS.supports('font', '-apple-system-body');
// 等下一帧。窗被别的挡严实了，系统会停发，就自己走，不然票停在半空
const next = (f) => {
  let id = 0;
  const go = () => {
    cancelAnimationFrame(id);
    clearTimeout(t);
    f();
  };
  const t = setTimeout(go, 150);
  id = requestAnimationFrame(go);
};
// 一根弹簧：p在哪儿，v多快，t要去哪儿
const pull = (o, K, C, dt) => {
  o.v += ((o.t - o.p) * K - o.v * C) * dt;
  o.p += o.v * dt;
};
export class Card {
  // host()：插在谁身上，{ el, w, h, tuck: [x, y, 几度, 几倍], up, big, cut: 插着的时候这条线以下看不见 }
  // act(做什么, 票)：save存成图、book翻票夹；still不要动画；grown()占的地方变了；
  // home(票)它在票夹里躺在哪儿，ride(要不要)往回放的路上，搁到票夹里去跟着一起滚：回话是这一换往上挪了多少，搁不进去就回空的；
  // gone(票, 还差多少)放回去了，shade()躺着的票影子多浓
  constructor(o) {
    Object.assign(this, { still: false }, o);
    if (!document.getElementById('piao-css'))
      document.head.append(Object.assign(document.createElement('style'), { id: 'piao-css', textContent: CSS }));
    const el = (this.el = document.createElement('div'));
    el.className = 'piao keep';
    el.hidden = true;
    el.innerHTML =
      '<i class="mu"></i><button type="button" class="yi"><span class="ye"><b><canvas></canvas><canvas class="xiao"></canvas><i></i></b><b class="bei"><canvas></canvas><i></i></b></span></button><canvas class="xie"></canvas><p class="lan"></p>';
    const $ = (q) => el.querySelector(q);
    this.yi = $('.yi');
    this.ye = $('.ye');
    this.cv = [$('.ye > b > canvas'), $('.bei canvas')];
    this.xiao = $('.xiao');
    this.xie = $('.xie');
    this.lan = $('.lan');
    // 底下那几个字
    for (const [k, t] of this.menu || [
      ['turn', '翻面'],
      ['save', '存成图'],
      ['book', '票夹'],
    ]) {
      // prettier-ignore
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t });
      b.dataset.k = k;
      this.lan.append(b);
    }
    this.t = null;
    this.fan = false; // 露着哪一面
    this.made = [0, 0]; // 两面各按多大画好了
    this.doing = [null, null]; // 正画着的
    this.at = 'off'; // 收着off、插着tuck、抽出一点up、拿在眼前big
    this.q = {};
    for (const k of ['x', 'y', 'r', 'k', 'f', 'a', 'b', 'l']) this.q[k] = { p: 0, v: 0, t: 0 };
    this.yi.onclick = () => (this.at === 'big' ? this.flip() : this.open());
    this.yi.onpointerenter = (e) => {
      if (e.pointerType !== 'mouse') return;
      this.over = true;
      if (this.done) return;
      if (this.at === 'tuck') this._go('up');
      if (!this.cv[0].width) this._side(0, ROUGH);
      this._fine();
    };
    this.yi.onpointerleave = () => {
      this.over = false;
      if (this.at === 'up' && !this.done) this._go('tuck');
      this._tilt(0, 0, 0);
      this._later();
    };
    this.yi.onpointermove = (e) => {
      if (this.at !== 'big' || e.pointerType !== 'mouse') return;
      const b = this.yi.getBoundingClientRect();
      this._tilt((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5, 1);
    };
    $('.mu').onclick = () => this.close();
    this.lan.onclick = (e) => {
      const k = e.target.dataset?.k;
      if (k === 'turn') this.flip();
      else if (k) this.act?.(k, this.t);
    };
  }
  get on() {
    return this.at !== 'off';
  }
  get big() {
    return this.at === 'big';
  }
  _tilt(u, v, l) {
    if (this.still) return;
    this.q.a.t = -v * 13;
    this.q.b.t = u * 17;
    this.q.l.t = l;
    this._run();
  }
  // 递出来：从窗沿底下升上来，露出一多半
  async put(t) {
    if (this.t === t && !this.done) return;
    const id = (this.id = Symbol());
    this._clear();
    this.t = t;
    this.done = false;
    this.clean = !t.nip; // 还没剪过
    this.at = 'tuck';
    const c = await draw(t, 'face', 2);
    if (this.id !== id) return;
    const O = this._host();
    if (this.el.parentNode !== O.el) O.el.append(this.el);
    this._mini(c);
    this.yi.setAttribute('aria-label', `车票：${t.title}。点开看`);
    const q = this.q,
      [x, , r, k] = O.tuck;
    q.f.p = q.f.t = q.a.p = q.b.p = q.l.p = 0;
    Object.assign(q.x, { p: x, v: 0 });
    Object.assign(q.y, { p: O.cut + H * k * 0.7, v: 0 });
    Object.assign(q.r, { p: r * 2.6, v: 0 });
    Object.assign(q.k, { p: k, v: 0 });
    this.el.hidden = false;
    this._go('tuck');
  }
  // 从票夹里拿起一张：from是它躺着的地方[x, y, 几度, 几倍]，看完放回那儿。手里已经有一张，就换成这一张，way往哪边翻。
  // pic是它在票夹里的那张小的：先拿它起身，一点就动；落定了再换成清楚的
  async lift(t, from, way = 0, pic = null) {
    const id = (this.id = Symbol()),
      was = this.big,
      q = this.q;
    if (was)
      this._stale(); // 旧的那面先留着，新的画好了再换
    else this._clear();
    this.t = t;
    this.clean = false;
    this.from = from;
    const O = this._host();
    if (this.el.parentNode !== O.el) O.el.append(this.el);
    if (pic?.width) this._lay(0, pic, pic.width, pic.height);
    else await this._side(0, ROUGH);
    if (this.id !== id) return;
    this.yi.setAttribute('aria-label', `车票：${t.title}`);
    Object.assign(q.f, { p: 0, v: 0, t: 0 });
    if (was) {
      this.cv[1].width = this.cv[1].height = 0; // 背面还是上一张的，不能露出来
      q.x.p += way * 64;
      if (!this.still) this.ye.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 190, easing: 'ease-out' });
      this._go('big');
      this._fine();
      return;
    }
    ['x', 'y', 'r', 'k'].forEach((k, i) => Object.assign(q[k], { p: from[i], v: 0 }));
    for (const k of ['a', 'b', 'l']) Object.assign(q[k], { p: 0, v: 0, t: 0 });
    this.el.hidden = false;
    this.at = 'tuck';
    this._step(0);
    this.el.offsetWidth; // 先落在原处，再动身
    this.open();
  }
  // 插着的时候只要一小张，大的看完就还掉
  _mini(c) {
    const n = Math.max(120, Math.round(W * this.O.up[3] * (this.O.z || 1) * Math.min(3, devicePixelRatio || 1))),
      s = small(c, Math.min(n, c.width)),
      x = this.xiao;
    x.width = s.width;
    x.height = s.height;
    x.getContext('2d').drawImage(s, 0, 0);
    if (s !== c) s.width = s.height = 0;
    c.width = c.height = 0;
  }
  // 画一面：按拿到眼前那么大，或者先草草画一张。i：0正面，1背面；k几倍大
  _side(i, k = this._k()) {
    const { t, id } = this,
      on = this.doing[i];
    if (!t || this.made[i] >= k) return Promise.resolve();
    if (on?.id === id && on.k >= k) return on.p;
    const p = draw(t, i ? 'back' : 'face', k)
      .then((c) => {
        if (this.id === id && this.made[i] < k) this._lay(i, c, c.width, c.height, k);
        c.width = c.height = 0;
      })
      .catch((e) => console.warn(e))
      .finally(() => this.doing[i]?.p === p && (this.doing[i] = null));
    this.doing[i] = { p, k, id };
    return p;
  }
  _k() {
    const O = this.O || this.host();
    return Math.min(4, Math.max(1.5, O.big[3] * (O.z || 1) * (devicePixelRatio || 1)));
  }
  _lay(i, c, w, h, k = w / W) {
    const to = this.cv[i];
    to.width = w;
    to.height = h;
    to.getContext('2d').drawImage(c, 0, 0, w, h);
    this.made[i] = k;
    if (!i && !this.masked) this._mask(c, w, h);
  }
  // 差不多停稳了：剩下的那点动静，眼睛看不出来
  get calm() {
    const { x, y, k, f } = this.q,
      ok = (o, d, v) => Math.abs(o.t - o.p) < d && Math.abs(o.v) < v;
    return !this.go || (ok(x, 2, 40) && ok(y, 2, 40) && ok(k, 0.02, 0.2) && ok(f, 3, 40));
  }
  // 两面都备好。画一张清楚的要占住一会儿，等它停稳了再动笔，别卡在半空；露着的那面先画
  async _fine() {
    clearTimeout(this.rest);
    const id = this.id;
    for (const i of this.fan ? [1, 0] : [0, 1]) {
      for (let n = 0; !this.calm && n < 30; n++) await wait(30);
      if (this.id !== id) return;
      await this._side(i);
      if (this.id !== id) return;
      await wait(16);
    }
  }
  // 大的那两张，放下以后过一会儿就还掉
  _later() {
    clearTimeout(this.rest);
    this.rest = setTimeout(() => this.big || this.over || this._free(), 15e3);
  }
  // 画布全空了：露着的照样重画
  again() {
    const { t, id } = this;
    if (!t || this.el.hidden) return;
    this._stale();
    if (!this.from)
      draw(t, 'face', 2)
        .then((c) => this.id === id && this._mini(c))
        .catch((e) => console.warn(e));
    if (this.big || this.over) this._fine();
  }
  _stale() {
    this.made = [0, 0];
    this.doing = [null, null];
    this.masked = false;
  }
  // 反光只落在纸上，剪掉的缺口里没有
  _mask(c, w = c.width, h = c.height) {
    this.masked = true;
    const s = Object.assign(document.createElement('canvas'), { width: 440, height: Math.round((440 * h) / w) });
    s.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, s.width, s.height);
    const m = small(s, 220),
      g = m.getContext('2d');
    s.width = s.height = 0;
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#000';
    g.fillRect(0, 0, m.width, m.height);
    this.el.style.setProperty('--m', `url(${m.toDataURL()})`);
    m.width = m.height = 0;
  }
  // 眼下插在谁身上，摆多大
  _host() {
    const O = (this.O = this.host()),
      z = APPLE ? 1 : +O.big[3].toFixed(3);
    if (z !== this.z) this.el.style.setProperty('--z', (this.z = z));
    return O;
  }
  _go(at) {
    const O = this._host(),
      q = this.q,
      was = this.at;
    this.at = at;
    const [x, y, r, k] = at === 'big' ? [O.big[0], O.big[1], 0, O.big[3]] : at === 'off' ? this._gone(O) : O[at];
    Object.assign(q.x, { t: x });
    Object.assign(q.y, { t: y });
    Object.assign(q.r, { t: r });
    Object.assign(q.k, { t: k });
    if (at !== 'big') q.f.t = Math.round(q.f.p / 360) * 360;
    this.el.classList.toggle('big', at === 'big');
    this.el.classList.toggle('fore', at === 'big' || (this.el.classList.contains('fore') && was === 'big'));
    this.lan.inert = at !== 'big';
    this._run();
  }
  _gone(O) {
    if (this.from) return this.from;
    const [x, , r, k] = O.tuck;
    return [x, O.cut + H * k * 0.7, r * 2, k];
  }
  // 拿到眼前
  open() {
    if (!this.t || this.done || this.big) return;
    this._go('big');
    if (!this.cv[0].width) this._side(0, ROUGH);
    this._fine();
    this.grown?.(true);
    const [x, y, , k] = this.O.big;
    this.lan.style.left = x + 'px';
    this.lan.style.top = y + (H / 2) * k + (this.O.gap ?? 7) + 'px';
    this.lan.style.fontSize = (this.O.fs || 13.5) + 'px';
    const b = this.lan.querySelector('[data-k=book]');
    if (b) b.hidden = !this.book?.();
    this.yi.focus({ preventScroll: true });
    this.onopen?.();
  }
  async flip() {
    if (!this.big) return;
    const id = this.id,
      to = Math.round(this.q.f.t / 180) % 2 ? 0 : 1;
    // 那一面还没画，先草草画一张：翻过去就得有字
    if (!this.cv[to].width) await this._side(to, ROUGH);
    if (this.id !== id || !this.big) return;
    this.q.f.t += this.q.b.p >= 0 || this.still ? 180 : -180; // 往手那边翻
    this._run();
    this._fine();
  }
  // 插回去：先提到沿上，再落下去
  close() {
    if (!this.big) return;
    if (this.from) return this._back();
    this._go('up');
    this.grown?.(false);
    clearTimeout(this.ct);
    this.ct = setTimeout(() => this.at === 'up' && !this.over && !this.done && this._go('tuck'), this.still ? 0 : 340);
    this._later();
    this.onclose?.();
  }
  _back() {
    this.id = Symbol(); // 下一张还没画好就放下了：不再拿起来
    this._ride(true);
    this.from = this.home?.(this.t) || this.from; // 看的工夫里翻过页，它躺的地方也挪了
    this._go('off');
    this.onclose?.(this.t);
  }
  _ride(on) {
    const dy = this.ride?.(on) ?? null;
    this.rides = on && dy !== null;
    this.q.y.p += dy || 0;
  }
  // 正往票夹里放着
  get homing() {
    return this.at === 'off' && !!this.from && !this.el.hidden;
  }
  // 半路上又点了它：不等放好，就从那儿接着拿回眼前
  retake() {
    if (!this.homing) return false;
    this._ride(false);
    this.open();
    this._step(0); // 罩子换回去了，票在窗上还是那个地方
    return true;
  }
  // 半路上去拿别的了：这张先交回去，剩下的路它自己走完
  land() {
    if (this.homing) this._home();
  }
  // 离原处还差多少：横、竖、斜几度、大几成
  _left() {
    const { x, y, r, k } = this.q;
    return [x.p - x.t, y.p - y.t, r.p - r.t, k.p / k.t];
  }
  _home() {
    this.gone?.(this.t, this._left());
    this._clear();
  }
  _free() {
    this._stale();
    for (const c of this.cv) c.width = c.height = 0;
  }
  // 存图存得怎么样，写在那几个字的地方，过一会儿换回来
  note(s, k = 'save') {
    const b = this.lan.querySelector(`[data-k=${k}]`),
      was = (b.was ??= b.textContent);
    b.textContent = s;
    clearTimeout(b.t);
    b.t = setTimeout(() => (b.textContent = was), 2600);
  }
  // 按键：空格、回车翻面，Esc插回去
  key(e) {
    if (!this.big) return false;
    if (e.key === 'Tab') this.el.classList.add('jian'); // 用键盘一样样走的，才圈出走到哪儿了
    if (e.key === 'Escape') this.close();
    else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('.lan')) this.flip();
    else if (/^Arrow(Left|Right)$/.test(e.key)) this.turn ? this.turn(e.key === 'ArrowLeft' ? -1 : 1) : this.flip();
    else return false;
    return true;
  }
  // 剪票：提起来，咔的一下，票边掉下一小片纸，然后收走
  async punch() {
    if (this.done || !this.on) return;
    const { t, id } = this;
    this.done = true;
    const near = this.big;
    if (!near) this._go('up');
    else if (Math.round(this.q.f.t / 180) % 2) this.flip(); // 先翻回正面
    await wait(this.still ? 10 : near ? 420 : 330);
    if (this.id !== id) return;
    const c = await draw({ ...t, nip: 1 }, 'face', near ? Math.max(2, this.made[0]) : 2);
    if (this.id !== id) return;
    this._bit(t);
    if (near) {
      this._lay(0, c, c.width, c.height);
      this._mask(c);
    } else this._free(); // 没剪的那张还垫在底下，口子就看不出来
    this.made = [9, 9]; // 剪过口了，别再拿没剪的盖上
    this._mini(c);
    this.q.k.v -= this.O[near ? 'big' : 'up'][3] * 1.5;
    this.q.r.v += 46;
    this._run();
    await wait(this.still ? 500 : near ? 900 : 760);
    if (this.id === id) this.away();
  }
  // 剪下来的那一小片，形状就是剪子的形状
  async _bit(t) {
    const { nip: at } = (await import(`./tickets/${t.line}.js`)).default,
      { x, y, k, r } = this.q,
      z = k.p,
      a = (r.p * Math.PI) / 180,
      dx = (at[0] - W / 2) * z,
      dy = (at[1] - H / 2) * z,
      c = this.xie,
      n = 52,
      g = c.getContext('2d'),
      from = this.big ? this.cv[0] : this.xiao,
      f = from.getContext('2d'),
      q = Math.max(1, Math.round((at[2] * from.width) / W)),
      p = f.getImageData(
        Math.max(0, Math.round((at[0] / W) * from.width - q)),
        Math.max(0, Math.round((at[1] / H) * from.height - q * 1.4)),
        1,
        1,
      ).data;
    if (this.still) return;
    c.width = c.height = n;
    g.clearRect(0, 0, n, n);
    g.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`;
    nip(g, t.kind, n / 2, n / 2, n * 0.4);
    g.fill();
    const X = x.p + dx * Math.cos(a) - dy * Math.sin(a),
      Y = y.p + dx * Math.sin(a) + dy * Math.cos(a),
      s = (at[2] * z) / (26 * 0.4);
    c.animate(
      [
        { transform: `translate(${X}px,${Y}px) scale(${s})`, opacity: 1 },
        { transform: `translate(${X + 5}px,${Y + 16 * z + 9}px) scale(${s}) rotate(150deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${X - 3}px,${Y + 46 * z + 26}px) scale(${s}) rotate(330deg)`, opacity: 0 },
      ],
      { duration: 780, easing: 'cubic-bezier(.4,.1,.8,.6)' },
    ).onfinish = () => (c.width = c.height = 0);
  }
  // 收走
  away() {
    if (!this.on) return;
    if (this.big) this.grown?.(false);
    this.done = true;
    this._go('off');
  }
  // 立轴要卷起来了：马上不见
  hide() {
    const was = this.big;
    this.id = Symbol();
    this._clear();
    if (was) this.grown?.(false);
  }
  _clear() {
    clearTimeout(this.rest);
    clearTimeout(this.ct);
    if (this.from) this._ride(false);
    this.at = 'off';
    this.t = this.from = null;
    this.done = false;
    this.over = false;
    this.el.hidden = true;
    this.el.classList.remove('big', 'fore', 'jian', 'luo');
    this._free();
    this.xiao.width = this.xiao.height = 0;
    this.el.style.removeProperty('--m');
  }
  // 窗换了大小：照新的地方摆
  lay() {
    if (!this.on || this.el.hidden) return;
    this._go(this.at);
    if (this.big) this._fine();
  }
  _run() {
    if (this.go) return;
    this.go = true;
    this.el.classList.remove('luo');
    let was = T();
    const f = () => {
      const now = T(),
        dt = Math.min(0.034, (now - was) / 1000);
      was = now;
      let more = false;
      try {
        more = this._step(dt);
      } catch (e) {
        console.warn(e); // 这一帧没摆成，别把后面的也堵住
      }
      if (more) return next(f);
      this.go = false;
      if (this.big || this.el.hidden) return;
      const { x, y, r, k } = this.q;
      this.el.classList.add('luo');
      this.yi.style.transform = `translate(${x.p.toFixed(2)}px,${y.p.toFixed(2)}px) rotate(${r.p.toFixed(3)}deg) scale(${(k.p / this.z).toFixed(4)})`;
      this.ye.style.transform = 'none';
    };
    f();
  }
  _step(dt) {
    const { q, O, z } = this;
    if (!O || this.el.hidden) return false;
    let e = 0;
    const slow = this.at === 'big' || this.el.classList.contains('fore'),
      back = this.homing;
    // 票夹这会儿也许正滚着：原处挪到哪儿，票跟到哪儿，飞的路照旧。不跟着的话，别的票都走了，就它还钉在窗上。
    // 应用里它和票夹搁在一处，自己就跟着滚（rides），这一句用不上；网页上搁不进去，才靠这一句一帧帧追
    const to = back && this.home?.(this.t);
    if (to) {
      q.x.p += to[0] - q.x.t;
      q.y.p += to[1] - q.y.t;
      [q.x.t, q.y.t, q.r.t, q.k.t] = this.from = to;
    }
    for (const [k, K, C, unit] of [
      ['x', slow ? 120 : 170, slow ? 19 : 21, 1],
      ['y', slow ? 120 : 150, slow ? 19 : 19, 1],
      ['r', 130, 15, 6],
      ['k', 120, 19, 260],
      ['f', back ? 140 : 88, back ? 21 : 15.5, 1],
      ['a', 190, 23, 4],
      ['b', 190, 23, 4],
      ['l', 90, 17, 20],
    ]) {
      const o = q[k];
      if (this.still) Object.assign(o, { p: o.t, v: 0 });
      else for (let i = 0; i < 2; i++) pull(o, K, C, dt / 2);
      e = Math.max(e, (Math.abs(o.t - o.p) + Math.abs(o.v) * 0.05) * unit);
    }
    if (e <= 0.12) for (const k in q) Object.assign(q[k], { p: q[k].t, v: 0 }); // 停就停正，差一丝也是斜的
    const lift = 1 + 0.05 * Math.abs(Math.sin((q.f.p * Math.PI) / 180)),
      low = this.from?.[3] ?? O.tuck[3],
      far = clamp((q.k.p - low) / (O.big[3] - low), 0, 1);
    this.yi.style.transform = `translate3d(${q.x.p.toFixed(2)}px,${q.y.p.toFixed(2)}px,0) rotate(${q.r.p.toFixed(3)}deg) scale(${((q.k.p * lift) / z).toFixed(4)})`;
    const turn = q.f.p + q.b.p,
      half = Math.round(turn / 180), // 过了几个侧面，单数就是背面朝外
      fan = half % 2 !== 0;
    this.ye.style.transform = `perspective(${(1150 * z).toFixed(0)}px) rotateX(${q.a.p.toFixed(2)}deg) rotateY(${(turn - half * 180).toFixed(2)}deg)`;
    if (fan !== this.fan) this.ye.classList.toggle('fan', (this.fan = fan));
    const s = this.el.style;
    s.setProperty('--lo', q.l.p.toFixed(3));
    s.setProperty('--lx', ((q.b.p < 0 ? 20 : 80) - q.b.p * 7).toFixed(1) + '%'); // 平着看没有反光，斜过来才扫过去
    // 影子：插着的贴着玻璃，拿起来就远了。票夹里的贴得更紧，和躺着的那些一样，交回去的时候影子才不跳
    const flat = this.from ? 1 - far : 0;
    s.setProperty('--sy', ((11 - far * 1 - flat * 6.5 + 6 * (lift - 1) * 20) * z).toFixed(1) + 'px');
    // 斜着的时候远的那一头缩得快，影子的框也跟着收，不然框里空着的那一块就从票边上露出来，像一道亮边
    const tilt = ((turn - half * 180) * Math.PI) / 180,
      less = 1 / (1 + (Math.abs(Math.sin(tilt)) * W) / 2 / 1150);
    s.setProperty('--sx', Math.max(0.03, Math.cos(tilt) * less).toFixed(3));
    s.setProperty('--sh', less.toFixed(3));
    s.setProperty('--sb', ((17 + far * 13 - flat * 7) * z).toFixed(1) + 'px');
    s.setProperty('--sa', (0.6 - flat * (0.6 - (this.shade?.() ?? 0.6))).toFixed(3));
    this.xiao.style.opacity = this.from ? 0 : this.cv[0].width ? clamp(1.6 - far * 5, 0, 1) : 1;
    // 插着的时候，下半截在沿后面
    if (!this.from && this.el.classList.contains('fore') && this.at !== 'big' && q.y.p < O.cut && far < 0.12)
      this.el.classList.remove('fore');
    if (!this.from)
      s.clipPath = this.el.classList.contains('fore')
        ? ''
        : `inset(-600px -600px ${(O.h - O.cut).toFixed(1)}px -600px)`;
    // 快到了就交回给原处那张。跟着一起滚的，差得眼睛看不出来了再交；一帧帧追的，追得再紧也慢半拍，
    // 还差几点就交，剩下的一小段它自己走完：它就在票夹里，滚得再快也不会掉队
    const d = this._left(),
      w = this.rides ? 0.4 : 9,
      near =
        back &&
        Math.hypot(d[0], d[1]) < w &&
        Math.abs(d[3] - 1) < w / 130 &&
        Math.abs(q.f.p - q.f.t) < 3 &&
        Math.abs(q.a.p) + Math.abs(q.b.p) < 2;
    if (e > 0.12 && !near) return true;
    if (this.at === 'off') this._home();
    return false;
  }
}
