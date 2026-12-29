// 声音：全部现场合成，没有音频文件。
// 车轨声跟着速度走，每条线坐的车、走的轨不一样；停车时退下去，那一下安静本身就是提醒。每个项目有自己的到站旋律。
import { TONES } from './tones.js';
import { CARS, beats, mood, noise, loop, osc, gain, pass, pan, turn } from './cars.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const hash = (s) => {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const prng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function reverb(c, sec, damp) {
  const n = Math.floor(c.sampleRate * sec),
    b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch),
      r = prng(5 + ch * 31);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        k = damp + (1 - damp) * (1 - t);
      lp += (r() * 2 - 1 - lp) * k * 0.7;
      d[i] = lp * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1);
    }
  }
  return b;
}

// 到站旋律：几种起伏 × 调性 × 节奏，由项目名决定，同一个项目永远同一句
const SHAPES = [
  [0, 2, 4, 7, 5, 4, 7],
  [4, 2, 0, 4, 7, 6, 7],
  [2, 4, 5, 4, 8, 7, 4],
  [0, 4, 2, 5, 4, 7, 9],
  [7, 5, 4, 2, 4, 5, 7],
  [4, 7, 9, 7, 5, 4, 7],
  [0, 1, 2, 4, 7, 5, 4],
  [9, 7, 4, 5, 2, 4, 7],
  [2, 0, 4, 2, 7, 4, 9],
  [4, 5, 7, 9, 7, 11, 9],
  [0, 4, 7, 4, 9, 7, 11],
  [7, 4, 5, 2, 4, 0, 4],
];
const SCALES = [
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 4, 6, 7, 9, 11],
  [0, 2, 4, 5, 7, 9, 10],
  [0, 2, 3, 5, 7, 9, 10],
];
const TIMES = [
  [0, 1, 2, 3, 4.5, 5.5, 6],
  [0, 1, 2, 4, 5, 6, 7],
  [0, 0.5, 1, 2, 3, 4, 5.5],
  [0, 1.5, 2, 3, 4, 5, 6],
  [0, 1, 1.5, 2, 3.5, 4, 6],
];
export function motif(name, T) {
  const r = prng(hash(name)),
    sh = SHAPES[Math.floor(r() * SHAPES.length)],
    sc = SCALES[Math.floor(r() * SCALES.length)],
    tm = TIMES[Math.floor(r() * TIMES.length)],
    root = 67 + Math.floor(r() * 9) - (T?.down || 0),
    beat = (0.145 + r() * 0.04) * (T?.slow || 1),
    own = T?.scale || sc;
  const f = (d) => 440 * 2 ** ((root + own[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7) - 69) / 12);
  const n = sh.map((d, i) => ({
    t: tm[i] * beat * 1.55,
    f: f(d),
    g: i === sh.length - 1 ? 1 : 0.72 + r() * 0.2,
    end: i === sh.length - 1,
  }));
  const last = n[n.length - 1].t;
  n.push(
    { t: last, f: f(0) / 2, g: 0.55, soft: 1 },
    { t: last + 0.02, f: f(4) / 2, g: 0.42, soft: 1 },
    { t: 0, f: f(sh[0] > 5 ? 4 : 0) / 2, g: 0.38, soft: 1 },
  );
  return n;
}

function bell(c, out, t, f, g, soft) {
  // 金属音条：基频+两个非谐泛音
  const o = c.createGain();
  o.gain.value = 1;
  const pan = c.createStereoPanner();
  pan.pan.value = clamp(Math.log2(f / 700) * 0.5, -0.6, 0.6);
  o.connect(pan).connect(out);
  for (const [m, a, d] of soft
    ? [
        [1, 0.5, 1.9],
        [2, 0.12, 0.9],
        [3, 0.03, 0.4],
      ]
    : [
        [1, 0.42, 1.7],
        [2.756, 0.13, 0.55],
        [5.404, 0.055, 0.2],
        [2, 0.07, 1.0],
      ]) {
    const fr = f * m;
    if (fr > c.sampleRate * 0.45) continue;
    const s = c.createOscillator(),
      v = c.createGain();
    s.frequency.value = fr;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(a * g, t + (soft ? 0.02 : 0.0025));
    v.gain.exponentialRampToValueAtTime(0.0001, t + d * (soft ? 1.3 : 1));
    s.connect(v).connect(o);
    s.start(t);
    s.stop(t + d * 1.4 + 0.1);
  }
}
function playMotif(c, dry, wet, t, name, vol, T) {
  const b = c.createGain();
  b.gain.value = vol;
  b.connect(dry);
  const s = c.createGain();
  s.gain.value = 0.42;
  b.connect(s).connect(wet);
  for (const n of motif(name, T)) (T?.note || bell)(c, b, t + n.t, n.f, n.g, n.soft, n.end);
}
function playAsk(c, dry, wet, t, vol, T) {
  const b = c.createGain();
  b.gain.value = vol * (T ? 1.4 : 1);
  b.connect(dry);
  const s = c.createGain();
  s.gain.value = 0.4;
  b.connect(s).connect(wet);
  [
    [0, 880, 0.8],
    [0.17, 698.5, 0.8],
    [0.62, 880, 0.8],
    [0.79, 698.5, 0.9],
  ].forEach(([x, f, g]) => (T?.note || bell)(c, b, t + x, f, g));
}

export class Cabin {
  constructor() {
    this.c = null;
    this.vol = 0.55;
    this.noise = true;
    this.near = 1;
    this.muted = false;
    this.line = 'fuji';
  }
  get ready() {
    return !!this.c && this.c.state === 'running';
  }
  // 走哪条线：旋律换乐器，车也换一趟坐
  get tone() {
    return this.line;
  }
  set tone(id) {
    if (id === this.line) return;
    this.line = id;
    if (this.c) this._board(this.c);
  }
  async start() {
    if (!this.c) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return false;
      const c = (this.c = new A({ latencyHint: 'playback' }));
      this._build(c);
    }
    if (this.c.state !== 'running') {
      try {
        await Promise.race([this.c.resume(), new Promise((r) => setTimeout(r, 400))]);
      } catch {}
    }
    return this.ready;
  }
  _build(c) {
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 8;
    lim.attack.value = 0.004;
    lim.release.value = 0.18;
    this.master = gain(c);
    this.master.connect(lim).connect(c.destination);
    this.bus = gain(c, 1);
    this.bus.connect(this.master);
    this.wet = c.createConvolver();
    this.wet.buffer = reverb(c, 2.4, 0.25);
    this.wet.connect(this.master);
    this.tw = c.createConvolver();
    this.tw.buffer = reverb(c, 1.1, 0.12);
    this.twg = gain(c);
    this.tw.connect(this.twg).connect(this.master);
    this.amb = gain(c, 1);
    this.amb.connect(this.bus); // 隧道里的回声要用才接上，不然它一直在白算
    this.bore = 0;
    this.brown = noise(c, 9, true);
    this.white = noise(c, 7, false);
    this.src = [];
    const nf = pass(c, 'highpass', 2600, 0.5);
    this.ng = gain(c);
    loop(this, this.white, nf, 1.1);
    nf.connect(pass(c, 'lowpass', 9000, 0.5))
      .connect(this.ng)
      .connect(this.amb); // 雨
    this._board(c);
    this.master.gain.setTargetAtTime(this.vol, c.currentTime, 0.4);
  }
  // 坐上这条线的车；正坐着别的，那边慢慢退掉
  _board(c) {
    const t = c.currentTime,
      old = this.k,
      car = CARS[this.line] || CARS.fuji,
      { roll, body, air, more, rail } = car,
      K = (this.k = { car, src: [], x: 0, to: 0, t, beats: rail ? beats(rail) : [] }),
      o = { c, src: K.src, brown: this.brown, white: this.white };
    if (old) {
      for (const s of old.src) s.stop(t + 1.6);
      old.amb.gain.setTargetAtTime(0, t, 0.25);
      setTimeout(() => old.amb.disconnect(), 2500);
    }
    K.amb = o.amb = gain(c, old ? 0 : 1);
    if (old) K.amb.gain.setTargetAtTime(1, t + 0.3, 0.5);
    K.amb.connect(this.amb);
    const lay = (b, f, g, rate) => {
      loop(o, b, f, rate);
      f.connect(g).connect(K.amb);
    };
    lay(this.brown, (K.rf = pass(c, 'lowpass', roll[2], 0.6)), (K.rg = gain(c))); // 轮轨滚动
    lay(this.brown, pass(c, 'bandpass', body[0], 1.1), (K.hg = gain(c)), 0.83); // 车体低鸣
    K.wm = gain(c, 1);
    K.wm.connect(K.amb);
    osc(o, 'sine', 0.11).connect(gain(c, 0.18)).connect(K.wm.gain);
    K.wf = pass(c, 'bandpass', air[1], 0.55);
    K.wg = gain(c);
    loop(o, this.white, K.wf);
    K.wf.connect(K.wg).connect(K.wm); // 风
    K.mg = gain(c);
    K.mg.connect(K.amb);
    K.m1 = osc(o, 'triangle', 60);
    K.m2 = osc(o, 'sine', 180);
    K.m1.connect(K.mg);
    K.m2.connect(gain(c, 0.22)).connect(K.mg); // 电机
    o.thump = (...a) => this._thump(...a);
    // 前头的、后头的、左边那根轨、右边那根轨，各有各的位置
    const at = new Map([[0, K.amb]]);
    K.side = (x) => {
      if (!at.has(x)) {
        const p = pan(c, x);
        p.connect(K.amb);
        at.set(x, p);
      }
      return at.get(x);
    };
    K.more = more?.(o);
  }
  // 没人凑近听，先停下不算；再凑近，start()接着来
  rest() {
    if (this.ready) this.c.suspend().catch(() => {});
  }
  // 好一阵没人听：整个收掉，用的时候再搭
  quit() {
    const c = this.c;
    if (!c) return;
    this.c = this.k = null;
    for (const k of 'master bus wet tw twg amb brown white src ng'.split(' ')) this[k] = null;
    c.close().catch(() => {});
  }
  // 每帧喂一次窗外状态。snow：雪积了多厚，雪地吃声音
  update(o) {
    if (!this.ready) return;
    const c = this.c,
      K = this.k,
      { trim, roll, body, air, whirr, rail } = K.car,
      t = c.currentTime,
      k = clamp(o.v / 32),
      on = this.noise && !this.muted ? 1 : 0,
      T = o.tunnel ? 1 : 0,
      soft = 1 - (T ? 0 : 0.12 * (o.snow || 0)),
      set = (p, v, s = 0.35) => turn(p, v, t, s);
    set(this.master.gain, this.muted ? 0 : this.vol, 0.25);
    set(this.amb.gain, this.near, this.near > 0.5 ? 0.5 : 1.1);
    const g = on * trim;
    set(K.rg.gain, g * Math.pow(k, roll[1]) * (roll[0] + 0.5 * T));
    set(K.rf.frequency, (roll[2] + roll[3] * k) * soft + 170 * T);
    set(K.hg.gain, g * k * body[1]);
    set(K.wg.gain, g * (Math.pow(k, air[3] || 2) * air[0] * soft + k * k * 0.05 * T));
    set(K.wf.frequency, air[1] + air[2] * k + 260 * T);
    set(this.ng.gain, on * (o.rain || 0) * (T ? 0.012 : 0.06));
    if (T && !this.bore) this.amb.connect(this.tw);
    if (T) this.bore = t + 4;
    else if (this.bore && t > this.bore) {
      this.amb.disconnect(this.tw);
      this.bore = 0;
    }
    set(this.twg.gain, T * 0.3, 0.5);
    const mk = clamp(o.v / 30);
    set(K.m1.frequency, 34 + 92 * mk, 0.2);
    set(K.m2.frequency, 118 + 330 * mk, 0.2);
    set(K.mg.gain, g * (o.v > 0.3 ? whirr * (1 + 1.1 * clamp(o.acc || 0)) : 0), 0.3);
    const near = on && this.near > 0.02;
    K.more?.(t, near ? k : 0, o.v);
    // 走到哪儿了（米）。往前看三分之一秒，这一段里哪根轴要过哪道缝，先排好
    K.x += o.v * (t - K.t);
    K.t = t;
    if (!near || !rail || o.v < 2) return;
    const { gap, rough } = rail,
      from = Math.max(K.to, K.x + o.v * 0.03),
      to = K.x + o.v * 0.35,
      loud = trim * Math.pow(k, 0.75) * soft;
    for (const [x, a, p, far] of K.beats)
      for (let n = Math.ceil((from - x) / gap); n * gap + x < to; n++) {
        const m = mood(n), // 这一道缝松不松、量得准不准
          at = n * gap + x + (m - 0.5) * 0.03 * gap;
        this._joint(
          Math.max(t, t + (at - K.x) / o.v),
          loud * a * (1 - rough * m) * (0.94 + 0.12 * Math.random()),
          rail,
          p,
          far,
        );
      }
    K.to = Math.max(from, to);
  }
  // 车轮过一道缝：底下沉的一声咚，车厢地板嗒一下，再带一点铁皮的脆响。远处的隔着车厢传过来，脆响钝了，轻了
  _joint(t, g, { thud, tok, clack }, x, far) {
    const c = this.c,
      out = this.k.side(x);
    this._thump(t, g * thud[3], thud[0], thud[1], thud[2], out);
    this._thump(t, g * tok[3] * (far ? 0.8 : 1), tok[0], tok[1], tok[2], out);
    const f = clack[0] * (far ? 0.62 : 1) * (0.9 + 0.2 * Math.random()),
      L = clack[1] * (far ? 1.4 : 1),
      a = clack[2] * (far ? 0.5 : 1),
      n = c.createBufferSource(),
      b = pass(c, 'bandpass', f, 1.1),
      v = c.createGain();
    n.buffer = this.white;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g * a, t + 0.003);
    v.gain.exponentialRampToValueAtTime(g * a * 0.001, t + L);
    n.connect(b).connect(v).connect(out);
    n.start(t, Math.random() * 6, L + 0.01);
  }
  // 闷闷的一声：从多高落到多低，响多久
  _thump(t, g, f0 = 96, f1 = 44, long = 0.11, out = this.k.amb) {
    const c = this.c,
      s = c.createOscillator(),
      v = c.createGain();
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(f1, t + 0.07);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(v).connect(out);
    s.start(t);
    s.stop(t + long + 0.05);
  }
  // 从那段白噪里取几秒，头尾渐起渐收
  _gust(sec) {
    const s = this.c.createBufferSource();
    s.buffer = this.white;
    s.start(this.c.currentTime, Math.random() * (6.4 - sec), sec);
    return s;
  }
  pass() {
    if (!this.ready || this.muted || !this.noise) return;
    const c = this.c,
      t = c.currentTime,
      f = pass(c, 'bandpass', 1500, 0.5),
      v = c.createGain(),
      p = c.createStereoPanner();
    f.frequency.setValueAtTime(1500, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 2.4);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.55, t + 0.1);
    v.gain.setValueAtTime(0.5, t + 1.6);
    v.gain.exponentialRampToValueAtTime(0.001, t + 2.7);
    p.pan.setValueAtTime(-0.7, t);
    p.pan.linearRampToValueAtTime(0.7, t + 2.2);
    this._gust(3).connect(f).connect(v).connect(p).connect(this.bus);
    this._thump(t + 0.02, 0.8);
  }
  air() {
    if (!this.ready || this.muted) return;
    const c = this.c,
      t = c.currentTime,
      f = pass(c, 'highpass', 1800, 0.7),
      v = c.createGain();
    f.frequency.setValueAtTime(1800, t);
    f.frequency.linearRampToValueAtTime(5200, t + 0.55);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.1, t + 0.03);
    v.gain.exponentialRampToValueAtTime(0.0005, t + 0.62);
    this._gust(0.8).connect(f).connect(v).connect(this.bus);
  }
  chime(name, ask) {
    if (!this.ready || this.muted) return false;
    const t = this.c.currentTime + 0.05;
    const T = TONES[this.tone];
    ask ? playAsk(this.c, this.bus, this.wet, t, 0.62, T) : playMotif(this.c, this.bus, this.wet, t, name, 0.62, T);
    return true;
  }
  // 页面还没被点过、浏览器不让出声时，交给系统播放器放这一段
  static async wav(name, ask, tone, rate = 44100, sec = 4.6) {
    const c = new OfflineAudioContext(2, rate * sec, rate),
      m = c.createGain();
    m.gain.setValueAtTime(0.5, 0);
    m.gain.setValueAtTime(0.5, sec - 0.45); // 存成文件的，末尾收干净，不要咔的一下
    m.gain.linearRampToValueAtTime(0, sec - 0.02);
    m.connect(c.destination);
    const w = c.createConvolver();
    w.buffer = reverb(c, 2.4, 0.25);
    w.connect(m);
    const T = TONES[tone];
    ask ? playAsk(c, m, w, 0.05, 0.8, T) : playMotif(c, m, w, 0.05, name, 0.8, T);
    return wavBytes(await c.startRendering());
  }
}
export function wavBytes(b) {
  const n = b.length,
    ch = b.numberOfChannels,
    o = new Uint8Array(44 + n * ch * 2),
    v = new DataView(o.buffer),
    s = (p, x) => {
      for (let i = 0; i < x.length; i++) v.setUint8(p + i, x.charCodeAt(i));
    };
  s(0, 'RIFF');
  v.setUint32(4, 36 + n * ch * 2, true);
  s(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, b.sampleRate, true);
  v.setUint32(28, b.sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true);
  s(36, 'data');
  v.setUint32(40, n * ch * 2, true);
  const D = [];
  for (let c = 0; c < ch; c++) D.push(b.getChannelData(c));
  let p = 44;
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      v.setInt16(p, Math.max(-1, Math.min(1, D[c][i])) * 32767, true);
      p += 2;
    }
  return o;
}
