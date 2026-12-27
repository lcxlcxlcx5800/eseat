// 到站旋律用什么乐器：日本是站台上的金属音条；别的线换成当地的，都是现算出来的声音，没有录音
const plucked = new WeakMap();
// 拨弦：一小段波形在一根弦那么长的圈里转，越转越软
function string(c, f, { sec = 1.8, soft = 0.5, damp = 0.996, pick = 0.18 }) {
  const cache = plucked.get(c) || plucked.set(c, new Map()).get(c),
    key = [Math.round(f * 10), sec, soft, damp].join();
  if (cache.has(key)) return cache.get(key);
  const sr = c.sampleRate,
    N = Math.max(2, Math.floor(sr / f - 0.5)),
    n = Math.floor(sr * sec),
    b = c.createBuffer(1, n, sr),
    d = b.getChannelData(0),
    r = new Float32Array(N);
  // 拨的那一下：一根弦上十几个泛音，拨的位置决定哪几个响
  const K = Math.min(16, Math.floor(sr / 2.4 / f));
  for (let k = 1; k <= K; k++) {
    const a = (Math.sin(Math.PI * k * pick) / k ** (0.7 + soft)) * (k % 2 ? 1 : -1),
      w = (2 * Math.PI * k) / N;
    for (let i = 0; i < N; i++) r[i] += a * Math.sin(w * i + k * 0.7);
  }
  let m = 0;
  for (let i = 0, p = 0; i < n; i++) {
    const a = r[p],
      e = r[(p + 1) % N];
    d[i] = a;
    m = Math.max(m, Math.abs(a));
    r[p] = damp * ((1 - 0.5 * soft) * a + 0.5 * soft * e);
    if (++p === N) p = 0;
  }
  for (let i = 0; i < n; i++) d[i] *= (0.9 / m) * Math.min(1, (n - i) / (sr * 0.08), i / (sr * 0.0012));
  cache.set(key, b);
  return b;
}
const seat = (c, out, f) => {
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-0.5, Math.min(0.5, Math.log2(f / 600) * 0.4));
  p.connect(out);
  return p;
};
const pluck = (c, out, t, f, g, o) => {
  const s = c.createBufferSource(),
    v = c.createGain();
  s.buffer = string(c, f, o);
  v.gain.value = g;
  s.connect(v).connect(seat(c, out, f));
  s.start(t);
};
// 一组正弦：[几倍频, 多响, 响多久]
const bars = (c, out, t, f, g, L, rise = 0.002) => {
  const o = seat(c, out, f);
  for (const [m, a, d] of L) {
    if (f * m > c.sampleRate * 0.45) continue;
    const s = c.createOscillator(),
      v = c.createGain();
    s.frequency.value = f * m;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(a * g, t + rise);
    v.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(v).connect(o);
    s.start(t);
    s.stop(t + d + 0.05);
  }
};
// 管子和簧片：锯齿波过一道低通，慢慢起，慢慢收
const reed = (c, out, t, f, g, { sec, rise, fall, cut, det = [0], type = 'sawtooth' }) => {
  const lp = c.createBiquadFilter(),
    v = c.createGain();
  lp.type = 'lowpass';
  lp.Q.value = 0.6;
  lp.frequency.setValueAtTime(f * cut * 0.5, t);
  lp.frequency.linearRampToValueAtTime(f * cut, t + rise * 2);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(g, t + rise);
  v.gain.setValueAtTime(g, t + sec);
  v.gain.linearRampToValueAtTime(0, t + sec + fall);
  lp.connect(v).connect(seat(c, out, f));
  for (const d of det) {
    const s = c.createOscillator();
    s.type = type;
    s.frequency.value = f;
    s.detune.value = d;
    s.connect(lp);
    s.start(t);
    s.stop(t + sec + fall + 0.05);
  }
};
// 竹笛：起音带一口气，稳住以后微微地颤；笛膜把高处的几个泛音打毛一点
const flute = (c, out, t, f, g, sec, long) => {
  const o = seat(c, out, f),
    v = c.createGain(),
    lfo = c.createOscillator(),
    dep = c.createGain(),
    T = t + sec;
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(g, t + 0.055);
  v.gain.linearRampToValueAtTime(g * 0.82, t + 0.16);
  v.gain.setValueAtTime(g * 0.82, Math.max(t + 0.17, T));
  v.gain.linearRampToValueAtTime(0, T + (long ? 0.6 : 0.14));
  v.connect(o);
  lfo.frequency.value = 5.2;
  dep.gain.setValueAtTime(0, t);
  dep.gain.linearRampToValueAtTime(long ? 11 : 3, t + 0.4);
  lfo.connect(dep);
  for (const [m, a] of [
    [1, 1],
    [2, 0.34],
    [3, 0.17],
    [4, 0.05],
    [5, 0.035],
  ]) {
    if (f * m > c.sampleRate * 0.45) continue;
    const s = c.createOscillator(),
      q = c.createGain();
    s.frequency.setValueAtTime(f * m * 0.985, t);
    s.frequency.linearRampToValueAtTime(f * m, t + 0.06);
    q.gain.value = a;
    dep.connect(s.detune);
    s.connect(q).connect(v);
    s.start(t);
    s.stop(T + 0.7);
  }
  lfo.start(t);
  lfo.stop(T + 0.7);
  // 气声
  const n = Math.floor(c.sampleRate * (sec + 0.2)),
    b = c.createBuffer(1, n, c.sampleRate),
    d = b.getChannelData(0),
    s = c.createBufferSource(),
    bp = c.createBiquadFilter(),
    w = c.createGain();
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  bp.type = 'bandpass';
  bp.frequency.value = f * 2.1;
  bp.Q.value = 1.4;
  w.gain.setValueAtTime(g * 0.3, t);
  w.gain.exponentialRampToValueAtTime(g * 0.06, t + 0.1);
  w.gain.linearRampToValueAtTime(0.0001, T + 0.12);
  s.buffer = b;
  s.connect(bp).connect(w).connect(o);
  s.start(t);
};
export const TONES = {
  // 中国：牧童的竹笛，五声；底下几点古琴的泛音，末了一声磬
  china: {
    scale: [0, 2, 4, 4, 7, 9, 9],
    down: 0,
    slow: 1.25,
    note(c, o, t, f, g, soft, end) {
      if (soft) return pluck(c, o, t, f, g * 0.6, { sec: 2.4, soft: 0.6, damp: 0.9945, pick: 0.5 });
      flute(c, o, t, f, g * 0.3, end ? 1.2 : 0.28, end);
      if (end)
        bars(c, o, t + 0.5, f * 2, 0.16, [
          [1, 0.5, 2.8],
          [2.72, 0.16, 1.5],
          [5.1, 0.05, 0.6],
        ]);
    },
  },
  // 瑞士：阿尔卑斯长号，底下几声牛铃
  swiss: {
    scale: [0, 2, 4, 6, 7, 9, 10],
    down: 17,
    slow: 1.35,
    note(c, o, t, f, g, soft, end) {
      if (soft)
        return bars(c, o, t + 0.05, f * 3.1, g * 0.34, [
          [1, 0.4, 0.5],
          [1.48, 0.3, 0.42],
          [2.41, 0.16, 0.24],
          [3.6, 0.08, 0.12],
        ]);
      reed(c, o, t, f, g * 0.2, { sec: end ? 1.1 : 0.2, rise: 0.05, fall: end ? 0.7 : 0.16, cut: 3.4, det: [0, 3] });
    },
  },
  // 挪威：朗格莱克琴，一根弦走调子，几根弦一直嗡着
  norway: {
    scale: [0, 2, 4, 6, 7, 9, 11],
    down: 7,
    note(c, o, t, f, g, soft, end) {
      if (soft) return pluck(c, o, t, f, g * 0.7, { sec: 3, soft: 0.5, damp: 0.9985, pick: 0.3 });
      pluck(c, o, t, f, g * 0.55, { sec: end ? 2.6 : 1.7, soft: 0.34, damp: 0.9975, pick: 0.22 });
      pluck(c, o, t + 0.012, f * 1.003, g * 0.3, { sec: 1.7, soft: 0.4, damp: 0.9975, pick: 0.35 });
    },
  },
  // 法国：手风琴，三片簧稍稍错开
  france: {
    scale: [0, 2, 4, 5, 7, 9, 11],
    down: 2,
    note(c, o, t, f, g, soft, end) {
      if (soft) return reed(c, o, t, f, g * 0.18, { sec: 0.16, rise: 0.02, fall: 0.12, cut: 3, det: [0, 6] });
      reed(c, o, t, f, g * 0.16, {
        sec: end ? 0.85 : 0.12,
        rise: 0.022,
        fall: end ? 0.4 : 0.09,
        cut: 5.5,
        det: [-11, 0, 12],
      });
    },
  },
  // 葡萄牙：葡萄牙吉他，弦都是成双的；小调
  portugal: {
    scale: [0, 2, 3, 5, 7, 8, 11],
    down: 3,
    note(c, o, t, f, g, soft, end) {
      if (soft) return pluck(c, o, t, f, g * 0.6, { sec: 2.4, soft: 0.62, damp: 0.998 });
      const n = end ? 7 : 1;
      for (let i = 0; i < n; i++) {
        const k = end ? 0.44 - i * 0.035 : 0.5;
        pluck(c, o, t + i * 0.075, f, g * k, { sec: 1.5, soft: 0.26, damp: 0.9965, pick: 0.1 });
        pluck(c, o, t + i * 0.075 + 0.009, f * 1.0025, g * k * 0.7, { sec: 1.5, soft: 0.3, damp: 0.9965, pick: 0.14 });
      }
    },
  },
  // 美国：餐车开饭的木琴
  usa: {
    scale: [0, 2, 4, 4, 7, 9, 9],
    down: 0,
    note(c, o, t, f, g, soft) {
      if (soft)
        return bars(
          c,
          o,
          t,
          f,
          g * 0.7,
          [
            [1, 0.5, 0.9],
            [4, 0.07, 0.2],
          ],
          0.003,
        );
      bars(c, o, t, f, g, [
        [1, 0.46, 0.75],
        [3.93, 0.17, 0.26],
        [9.6, 0.06, 0.07],
        [2, 0.03, 0.4],
      ]);
    },
  },
};
