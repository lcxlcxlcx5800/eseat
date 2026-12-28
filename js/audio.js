// 声音：全部现场合成，没有音频文件。
// 车厢底噪跟着速度走；停车时噪声退去，那一下安静本身就是提醒。每个项目有自己的到站旋律。
import { TONES } from './tones.js';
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

function noiseBuf(c, sec, brown) {
  const n = Math.floor(c.sampleRate * sec),
    b = c.createBuffer(2, n, c.sampleRate),
    X = Math.floor(c.sampleRate * 0.5);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch),
      r = prng(11 + ch * 97);
    let l = 0,
      m = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      if (brown) {
        l = (l + 0.02 * w) / 1.02;
        d[i] = l * 3.4;
      } else {
        m = 0.97 * m + 0.03 * w;
        d[i] = (w * 0.35 + m * 2.2) * 0.5;
      }
    }
    for (let i = 0; i < X; i++) {
      const k = i / X;
      d[i] = d[i] * Math.sqrt(k) + d[n - X + i] * Math.sqrt(1 - k);
    }
  }
  return [b, sec - 0.5];
}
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
    this.next = 0;
    this.lvl = 0;
  }
  get ready() {
    return !!this.c && this.c.state === 'running';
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
    const g = (v = 0) => {
        const x = c.createGain();
        x.gain.value = v;
        return x;
      },
      bq = (t, f, q = 0.7, gain) => {
        const x = c.createBiquadFilter();
        x.type = t;
        x.frequency.value = f;
        x.Q.value = q;
        if (gain) x.gain.value = gain;
        return x;
      };
    this.master = g(0);
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -9;
    lim.ratio.value = 8;
    lim.attack.value = 0.004;
    lim.release.value = 0.18;
    this.master.connect(lim).connect(c.destination);
    this.bus = g(1);
    this.bus.connect(this.master);
    this.wet = c.createConvolver();
    this.wet.buffer = reverb(c, 2.4, 0.25);
    this.wet.connect(this.master);
    this.tw = c.createConvolver();
    this.tw.buffer = reverb(c, 1.1, 0.12);
    this.twg = g(0);
    this.tw.connect(this.twg).connect(this.master);
    this.amb = g(1);
    this.amb.connect(this.bus);
    this.amb.connect(this.tw);
    const loop = ([b, L], out, rate = 1) => {
        const s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.loopStart = 0;
        s.loopEnd = L;
        s.playbackRate.value = rate;
        s.connect(out);
        s.start();
        return s;
      },
      br = noiseBuf(c, 9, true),
      wh = noiseBuf(c, 7, false);
    this.rf = bq('lowpass', 210, 0.6);
    this.rg = g();
    loop(br, this.rf);
    this.rf.connect(this.rg).connect(this.amb); // 轮轨滚动
    this.hf = bq('bandpass', 95, 1.1);
    this.hg = g();
    loop(br, this.hf, 0.83);
    this.hf.connect(this.hg).connect(this.amb); // 车体低鸣
    this.wf = bq('bandpass', 820, 0.55);
    this.wg = g();
    loop(wh, this.wf);
    this.wf.connect(this.wg).connect(this.amb); // 风
    const lf = c.createOscillator(),
      lg = g(0.18);
    lf.frequency.value = 0.11;
    this.wm = g(1);
    lf.connect(lg).connect(this.wm.gain);
    lf.start();
    this.wg.disconnect();
    this.wg.connect(this.wm).connect(this.amb);
    this.nf = bq('highpass', 2600, 0.5);
    const nl = bq('lowpass', 9000, 0.5);
    this.ng = g();
    loop(wh, this.nf, 1.1);
    this.nf.connect(nl).connect(this.ng).connect(this.amb); // 雨
    this.m1 = c.createOscillator();
    this.m2 = c.createOscillator();
    this.mg = g();
    this.m1.type = 'triangle';
    this.m2.type = 'sine';
    this.m1.frequency.value = 60;
    this.m2.frequency.value = 180;
    const m2g = g(0.22);
    this.m1.connect(this.mg);
    this.m2.connect(m2g).connect(this.mg);
    this.mg.connect(this.amb);
    this.m1.start();
    this.m2.start(); // 电机
    this.br = bq('peaking', 340, 1.4, 1);
    this.master.gain.setTargetAtTime(this.vol, c.currentTime, 0.4);
  }
  // 好一阵没人听：整个收掉，用的时候再搭
  quit() {
    const c = this.c;
    if (!c) return;
    this.c = null;
    this.next = 0;
    for (const k of 'master bus wet tw twg amb rf rg hf hg wf wg wm nf ng m1 m2 mg br pb'.split(' ')) this[k] = null;
    c.close().catch(() => {});
  }
  // 每帧喂一次窗外状态
  update(o) {
    if (!this.ready) return;
    const c = this.c,
      t = c.currentTime,
      k = clamp(o.v / 32),
      on = this.noise && !this.muted ? 1 : 0,
      T = o.tunnel ? 1 : 0,
      set = (p, v, s = 0.35) => p.setTargetAtTime(v, t, s);
    set(this.master.gain, this.muted ? 0 : this.vol, 0.25);
    set(this.amb.gain, this.near, this.near > 0.5 ? 0.5 : 1.1);
    set(this.rg.gain, on * Math.pow(k, 1.1) * (0.62 + 0.5 * T));
    set(this.rf.frequency, 150 + 190 * k + 170 * T);
    set(this.hg.gain, on * k * 0.85);
    set(this.wg.gain, on * k * k * (0.052 + 0.05 * T));
    set(this.wf.frequency, 520 + 620 * k + 260 * T);
    set(this.ng.gain, on * (o.rain || 0) * (T || o.roof ? 0.012 : 0.06));
    set(this.twg.gain, T * 0.3 + (o.roof ? 0.1 : 0), 0.5);
    const mk = clamp(o.v / 30);
    set(this.m1.frequency, 34 + 92 * mk, 0.2);
    set(this.m2.frequency, 118 + 330 * mk, 0.2);
    set(this.mg.gain, on * (o.v > 0.3 ? 0.016 + 0.018 * clamp(o.acc || 0) : 0), 0.3);
    if (on && o.v > 2) {
      if (this.next < t) this.next = t + 0.05;
      while (this.next < t + 0.35) {
        const gap = 25 / o.v;
        this._thump(this.next, 0.055 * Math.sqrt(k) * (o.bridge ? 2.1 : 1), o.bridge);
        this._thump(this.next + Math.min(0.16, 2.5 / o.v), 0.042 * Math.sqrt(k) * (o.bridge ? 2.1 : 1), o.bridge);
        this.next += gap * (0.985 + Math.random() * 0.03);
      }
    }
  }
  _thump(t, g, metal) {
    const c = this.c,
      s = c.createOscillator(),
      v = c.createGain();
    s.frequency.setValueAtTime(metal ? 150 : 96, t);
    s.frequency.exponentialRampToValueAtTime(metal ? 78 : 44, t + 0.07);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(g * 2.4, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, t + (metal ? 0.22 : 0.11));
    s.connect(v).connect(this.amb);
    s.start(t);
    s.stop(t + 0.3);
  }
  pass() {
    if (!this.ready || this.muted || !this.noise) return;
    const c = this.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      v = c.createGain(),
      p = c.createStereoPanner();
    s.buffer = this.pb || (this.pb = noiseBuf(c, 4, false)[0]);
    f.type = 'bandpass';
    f.Q.value = 0.5;
    f.frequency.setValueAtTime(1500, t);
    f.frequency.exponentialRampToValueAtTime(420, t + 2.4);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.55, t + 0.1);
    v.gain.setValueAtTime(0.5, t + 1.6);
    v.gain.exponentialRampToValueAtTime(0.001, t + 2.7);
    p.pan.setValueAtTime(-0.7, t);
    p.pan.linearRampToValueAtTime(0.7, t + 2.2);
    s.connect(f).connect(v).connect(p).connect(this.bus);
    s.start(t);
    s.stop(t + 3);
    this._thump(t + 0.02, 0.34);
  }
  air() {
    if (!this.ready || this.muted) return;
    const c = this.c,
      t = c.currentTime,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      v = c.createGain();
    s.buffer = this.pb || (this.pb = noiseBuf(c, 4, false)[0]);
    f.type = 'highpass';
    f.frequency.setValueAtTime(1800, t);
    f.frequency.linearRampToValueAtTime(5200, t + 0.55);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.1, t + 0.03);
    v.gain.exponentialRampToValueAtTime(0.0005, t + 0.62);
    s.connect(f).connect(v).connect(this.bus);
    s.start(t);
    s.stop(t + 0.8);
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
