// 等你的人演起来。身子、头、胳膊、腿各是一片，绕着关节转，像纸偶；画法还是那条线自己的。
// 平时有点小动静；鼠标凑近，他就回头看你；回了他，他收拾好，上车，车才开。每条线一出，在js/acts/里。
// 只有停站的时候才有：进站时去取画，车开走二十秒就还掉
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  // 从a到b慢起慢收，走到几成
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  // 到了还往前多冲一点，再回来
  over = (a, b, x, k = 1.6) => {
    const t = clamp((x - a) / (b - a)) - 1;
    return 1 + t * t * ((k + 1) * t + k);
  },
  hop = (x) => Math.max(0, Math.sin(x)),
  // t0起步，dur秒走顺，一秒v米：到第g秒走出去多远
  gone = (g, t0, dur, v) => {
    const u = clamp((g - t0) / dur);
    return v * dur * (u * u * u - (u * u * u * u) / 2) + v * Math.max(0, g - t0 - dur);
  },
  // 挂在关节上的东西，关节转了r，它到了哪儿：(x, y)是关节，(dx, dy)是垂着的时候离关节多远
  hang = (x, y, dx, dy, r) => [x + dx * Math.cos(r) - dy * Math.sin(r), y + dx * Math.sin(r) + dy * Math.cos(r)],
  // 两节的胳膊去够一点：(x, y)肩，(tx, ty)手要到的地方，a、b两节多长，side肘往哪边拐。
  // 给出：上臂转多少，小臂转多少（垂着是0），肘在哪儿
  reach = (x, y, tx, ty, a, b, side = 1) => {
    const d = clamp(Math.hypot(tx - x, ty - y), Math.abs(a - b) + 1e-3, a + b - 1e-3),
      r = Math.atan2(tx - x, y - ty) + side * Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)),
      ex = x + Math.sin(r) * a,
      ey = y - Math.cos(r) * a;
    return [r, Math.atan2(tx - ex, ey - ty), ex, ey];
  },
  // 有膝盖的腿走路。f走到哪一步（一步是一个π），go迈开几成，a、b大腿小腿多长。
  // 给出两条腿各自大腿、小腿转多少，和胯离地多高脚才正好踩着地
  stride = (f, go, a, b, A = 0.4) => {
    const L = [f, f + Math.PI].map((p) => {
      const th = (A * Math.sin(p) + 0.05) * go,
        sh = th - (0.08 + 0.85 * Math.max(0, Math.cos(p)) ** 1.5) * go;
      return [th, sh, a * Math.cos(th) + b * Math.cos(sh)];
    });
    return [L[0], L[1], Math.max(L[0][2], L[1][2])];
  },
  // 隔一阵抖一下：耳朵、尾巴尖
  tick = (t, every, dur = 0.35, at = 0) => {
    const u = ((((t + at) % every) + every) % every) / dur;
    return u < 1 ? Math.sin(u * Math.PI) * Math.sin(u * 11) : 0;
  },
  // 转头：转到一半最窄，正好在那时候换一张
  turn = (k, w = 0.5) => [k < 0.5 ? 0 : 1, Math.abs(Math.cos(clamp(k) * Math.PI)) * (1 - w) + w];
const img = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('图没读到 ' + u));
    i.src = u;
  });

export class Act {
  // sc：窗外那一扇；fine：素材比画面细几倍就缩掉几级
  constructor(sc, fine) {
    this.sc = sc;
    this.fine = fine;
    this.I = sc.inst;
    this.reset();
  }
  reset() {
    this.t = 7 + Math.random() * 40; // 每回不从同一个姿势开始
    this.k = this.v = 0; // 看着你几成，变得多快
    this.n = 0; // 你凑近了几秒
    this.g = -1; // 动身以后过了几秒
    this.k0 = 0;
    this.end = null; // 演完是第几秒
    this.vel = 1.6; // 走多快，一步多长
    this.pace = 0.62;
    this.mate = [0, 0]; // 跟着他的那只在哪儿，影子多宽（半边，米）
    this.w = 0; // 走出去几米
    this.out = false; // 上了车，看不见了
    this.say = 0; // 你在写话：听着
  }
  // 画取来印好。窗换了大小、换了季节，照着重印
  async load() {
    const { sc } = this,
      id = sc.line?.id || 'fuji',
      gl = sc.gl,
      w = sc._want,
      lot = (this.lot = (this.lot || 0) + 1), // 第几回取
      [{ default: play }, im, ax] = await Promise.all([
        import(`./acts/${id}.js`),
        img(sc.base + 'act.webp'),
        sc.line ? img(sc.base + 'actx.webp') : null,
      ]);
    if (this.gone || lot !== this.lot || sc.gone || gl.isContextLost()) return;
    // 一条线有两出的（瑞士），只印用得着的那一出
    const use = play.cast?.(sc),
      map = use ? Object.fromEntries(Object.entries(play.map).filter(([k]) => use.has(k))) : play.map,
      a = sc.plates.sheet(im, ax, map, () => this.fine(1e4 / play.near / w.d), sc.line ? w.s : 1);
    this._free();
    this.tex = a.t;
    this.map = a.map;
    this.bytes = a.bytes;
    this.play = play;
  }
  _free() {
    if (this.tex) this.sc.gl.deleteTexture(this.tex);
    this.tex = null;
  }
  quit() {
    this.gone = true;
    this._free();
  }
  get ready() {
    return !!this.tex;
  }
  // 还没演完，车先别动
  get holds() {
    return this.g >= 0 && !this.out && this.g < (this.play?.long || 7);
  }
  leave() {
    if (this.g >= 0) return;
    this.g = 0;
    this.k0 = this.k; // 动身的时候正看着你几成
    // 离画外还有多远，走多快：不管哪种放法，两秒多都走得完
    this.vel = clamp((this._edge() + (this.play?.wide || 0.6)) / 2.4, 1.4, 2.5);
    this.pace = 0.4 + 0.14 * this.vel; // 走得快，步子也大
  }
  // 他站的地方离画面右边几米
  _edge() {
    const { sc } = this,
      q = sc.lens;
    return (sc.XR * ((q ? q.x + q.w : 1) - 0.5) * (sc.man?.z || 12)) / 0.8 - (sc.x - (sc.man?.x || 0));
  }
  // 头朝哪边：平时跟着k转；正看着你的时候动了身，就直接从正面转去侧面，不先转回去
  facing(k, w) {
    return this.g >= 0 && this.k0 > 0.5 ? [1, turn(this.k0, w)[1]] : turn(k, w);
  }
  step(dt) {
    const { sc, play } = this;
    if (!play || !sc.man) return;
    if (sc.calm) {
      if (this.g >= 0) this.out = true; // 不要动画的，说走就走
      return;
    }
    this.t += dt;
    // 看着你：弹一下就到，不晃
    const to = sc.near && this.g < 0 ? 1 : 0,
      w = to ? 9 : 6;
    this.v += (w * w * (to - this.k) - 2 * w * 0.86 * this.v) * dt;
    this.k = clamp(this.k + this.v * dt, -0.04, 1.06);
    this.n = to ? this.n + dt : 0;
    if (this.g < 0) return this._mate();
    this.g += dt;
    this.w = play.walk?.(this.g, this) || 0;
    // 最后一个的后脚跟也出去了
    if ((play.last ? play.last(this.g, this) : this.w - (play.wide || 0.6)) > this._edge()) this.out = true;
    if (!this.holds) this.end ??= this.g;
    this._mate();
  }
  _mate() {
    const { play } = this;
    if (play.mate) this.mate = play.mate(this.g, this);
  }
  // ── 画 ──
  // 一片一片往显卡要的那张表里填。put的x、y是关节在哪儿（米，从两脚中间量起，往右、往上是正），r逆时针
  begin(o) {
    const s = this.sc;
    this.m = 0;
    this.o = o;
    this.x0 = o.x - s.x;
    this.z = o.z;
    this.root(0, 0);
  }
  // 整个人挪到哪儿、歪多少、朝哪边（sx是负的就翻个面）、往窗边走近几米
  root(x, y, r = 0, sx = 1, sy = 1, nearer = 0) {
    this.R = { x, y, c: Math.cos(r), s: Math.sin(r), r, sx, sy };
    this.zz = this.o.z - nearer;
    this.dy = 0;
  }
  // 身上一点落在哪儿
  at(x, y) {
    const { R } = this,
      X = x * R.sx,
      Y = y * R.sy;
    return [R.x + X * R.c - Y * R.s, R.y + X * R.s + Y * R.c];
  }
  // 侧身走路的两条腿。f走到哪一步（一步是一个π），go迈开几成；先画远处那条，near再画近处那条
  leg(n, f, go, x, y, up = 0.07, w = 0.42, l = 0.36) {
    const a = w * Math.sin(f) * go,
      h = hop(f + Math.PI / 2) * up * go;
    this.put(n, x + Math.sin(a) * l, y + h + (1 - Math.cos(a)) * 0.2, a * 0.75 - h * 2.4);
  }
  // 连着的两节：上一节多长l，各转r1、r2。under是真的就先画下一节。回来的是中间那个关节
  chain(a, b, x, y, r1, r2, l, under = false) {
    const [ex, ey] = hang(x, y, 0, -l, r1);
    if (under) this.put(b, ex, ey, r2);
    this.put(a, x, y, r1);
    if (!under) this.put(b, ex, ey, r2);
    return [ex, ey];
  }
  put(n, x, y, r = 0, sx = 1, sy = 1, a = 1, li = 1) {
    const M = this.map[n],
      { R, I } = this;
    if (!M || a < 0.004) return;
    const [X, Y] = this.at(x, y),
      f = R.sx < 0 ? -1 : 1,
      q = R.r + r * f,
      kx = sx * R.sx,
      ky = sy * R.sy,
      bx = M[6] * kx,
      by = M[7] * ky,
      c = Math.cos(q),
      s = Math.sin(q),
      i = this.m++ * 20,
      N = this.sc.night,
      L = this.sc.pal[20];
    I[i] = this.x0 - (X + bx * c - by * s);
    I[i + 1] = this.zz;
    I[i + 2] = this.o.y + Y + bx * s + by * c;
    I[i + 3] = M[4] * Math.abs(kx);
    I[i + 4] = M[5] * Math.abs(ky);
    I[i + 5] = M[0];
    I[i + 6] = M[1];
    I[i + 7] = M[2];
    I[i + 8] = M[3];
    I[i + 9] = kx < 0 ? 1 : 0;
    I[i + 10] = 0;
    I[i + 11] = this.o.sd;
    I[i + 12] = L[0];
    I[i + 13] = L[1];
    I[i + 14] = L[2];
    I[i + 15] = li * mix(0.55, 1, N);
    I[i + 16] = a;
    I[i + 17] = q;
    I[i + 18] = this.o.ac;
    I[i + 19] = 1;
  }
  // 一团光，或者（dark）一团影子、一粒雪
  glow(x, y, w, h, c, a, dark = 0) {
    const [X, Y] = this.at(x, y),
      { I } = this,
      i = this.m++ * 20;
    I.fill(0, i, i + 20);
    I.set([this.x0 - X, this.zz, this.o.y + Y - h / 2, w, h], i);
    I[i + 10] = 3;
    I.set([c[0], c[1], c[2], a, 1, 0, 0, dark], i + 12);
  }
  // 伞：着色器现画的一把圆锥。x、y是伞顶；ax、ay伞柄往哪儿指（往屏幕外那一份自己算）；al张多开；sp转到哪儿；sn积了几成雪
  brolly(x, y, ax, ay, al, sp, sn, a = 1) {
    const [X, Y] = this.at(x, y),
      { I } = this,
      i = this.m++ * 20;
    I.fill(0, i, i + 20);
    I.set(
      [this.x0 - X, this.zz, this.o.y + Y - 0.8, 1.6, 1.6, ax, ay, al, sp, 0, 1, this.o.sd, sn, 0, 0, 0, a, 0, 5, 1],
      i,
    );
  }
  draw(o) {
    this.begin(o);
    this.play.pose(this);
    return this.m;
  }
}
