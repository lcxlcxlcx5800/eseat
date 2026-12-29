// 七条线的车轨声：坐的什么车，钢轨怎么接的。都是现算出来的，没有录音；停下来就一点声音都没有。
// 一节钢轨多长、一节车多长、前后两副转向架隔多远、一副里两根轴隔多远，过缝的节奏就是这几个数算出来的，所以条条线不一样。
const R = Math.random,
  SR = 24000; // 滚动和风到不了一万二千赫以上，存一半的采样就够

// ── 几样家伙 ──
// 调一个旋钮；没变多少就不去碰它，省得声卡那边记一长串
export const turn = (p, v, t, s = 0.35) => {
  if (p.to !== undefined && Math.abs(p.to - v) <= Math.abs(p.to) * 0.01 + 1e-6) return;
  p.to = v;
  p.setTargetAtTime(v, t, s);
};
export const gain = (c, v = 0) => {
  const g = c.createGain();
  g.gain.value = v;
  return g;
};
export const pass = (c, type, f, q = 0.7) => {
  const b = c.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  return b;
};
export const pan = (c, x) => {
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, x));
  return p;
};
const seed = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// 杂音：棕的是滚动，白的是风和雨。首尾接成一个圈：开头那半秒里，把末尾的化进来
export function noise(c, sec, brown) {
  const n = Math.floor(SR * sec),
    X = SR * 0.5,
    b = c.createBuffer(2, n, SR);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch),
      r = seed(11 + ch * 97);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      l += (w - l) * (brown ? 0.0385 : 0.059);
      d[i] = brown ? l * 2.4 : (w * 0.35 + l * 2.2) * 0.354;
    }
    for (let i = 0; i < X; i++) {
      const a = (i / X) * (Math.PI / 2);
      d[i] = d[i] * Math.sin(a) + d[n - X + i] * Math.cos(a);
    }
  }
  return b;
}
// 一直转着的，都登记在那趟车名下（src），下车的时候一起停
export const loop = ({ c, src }, b, out, rate = 1) => {
  const s = c.createBufferSource();
  s.buffer = b;
  s.loop = true;
  s.loopEnd = b.duration - 0.5;
  s.playbackRate.value = rate;
  s.connect(out);
  s.start(0, R() * s.loopEnd);
  src.push(s);
  return s;
};
export const osc = ({ c, src }, type, f) => {
  const s = c.createOscillator();
  s.type = type;
  s.frequency.value = f;
  s.start();
  src.push(s);
  return s;
};

// ── 过缝 ──
// 你坐在一副转向架上头。脚下这两根轴最响；同一节车后头那副、前头那节车的最后一副，隔着车厢传过来，轻一些、闷一些
// 每一根轴：[比脚下第一根轴晚多少米过缝, 多响, 左右, 远不远]。side：左右两根轨的缝错开半节，另一根轨上再来一遍
export const beats = ({ gap, car: [long, bogies, axles], side }) =>
  (side
    ? [
        [0, 1, -0.32],
        [gap / 2, side, 0.32],
      ]
    : [[0, 1, 0]]
  ).flatMap(([x, g, p]) =>
    [
      [x, g, p, 0],
      [x + bogies, g * 0.62, p + 0.5, 1],
      ...(long ? [[x + bogies - long, g * 0.7, p - 0.5, 1]] : []),
    ].flatMap(([x, g, p, far]) => [
      [x, g, p, far],
      [x + axles, g * 0.76, p, far],
    ]),
  );
// 第n道缝自己的脾气，0到1：前头那副轮子过的时候响，后头那副过的时候也响
export const mood = (n) => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};

// ── 轨上多出来的那一样 ──
// 高铁：钢轨焊成一整根，没有缝。轨枕一根根过得太快，连成一个嗡嗡的音；底下是桥，一孔三十二米七，过一孔轻轻起伏一下
const viaduct = (hum, wave) => (o) => {
  const { c } = o,
    a = pass(c, 'bandpass', 90, 11),
    b = pass(c, 'bandpass', 180, 14),
    v = gain(c),
    span = osc(o, 'sine', 0.4),
    low = pass(c, 'bandpass', 150, 0.6),
    lift = gain(c, 0.5),
    w = gain(c);
  loop(o, o.brown, a, 1.7);
  loop(o, o.brown, b, 2.1);
  a.connect(v);
  b.connect(gain(c, 1.3)).connect(v);
  v.connect(o.amb);
  loop(o, o.brown, low, 1.23);
  span.connect(gain(c, 0.5)).connect(lift.gain);
  low.connect(lift).connect(w).connect(o.amb);
  return (t, k, v0) => {
    turn(a.frequency, 40 + v0 * 5, t, 0.5);
    turn(b.frequency, 80 + v0 * 10, t, 0.5);
    turn(v.gain, hum * Math.pow(k, 1.1), t);
    turn(span.frequency, v0 / 32.7, t, 0.5);
    turn(w.gain, wave * k, t);
  };
};
// 齿轨：爬坡的那一段，齿轮咬着铁轨当中那根齿条，嗒嗒嗒连成一片
const cog = (g) => (o) => {
  const { c } = o,
    s = osc(o, 'sawtooth', 40),
    body = pass(c, 'bandpass', 290, 0.7),
    ring = pass(c, 'bandpass', 860, 1.2),
    am = gain(c, 0.4),
    d = gain(c, -0.4),
    v = gain(c);
  s.connect(gain(c, 0.32)).connect(body).connect(v);
  loop(o, o.white, ring);
  ring.connect(am).connect(gain(c, 1.7)).connect(v);
  s.connect(d).connect(am.gain); // 每个齿响一下，马上收
  v.connect(o.amb);
  let up = false,
    at = 0,
    lit = 0;
  return (t, k, v0) => {
    if (!at || (k && !lit && !up)) at = t + 6 + 6 * R(); // 凑近了，没一会儿就上坡
    lit = k;
    if (t > at) {
      up = !up;
      at = t + (up ? 15 + 9 * R() : 42 + 40 * R());
      if (k > 0.2) o.thump(t + 0.05, 0.3 * k, 128, 60, 0.12); // 咬上、松开，都咯噔一下
    }
    turn(s.frequency, 14 + v0 * 1.5, t, 0.4);
    turn(v.gain, up ? g * Math.sqrt(k) : 0, t, up ? 0.5 : 0.25);
  };
};

// ── 七趟车 ──
// roll 轮轨滚动：[多响, 随车速涨得多陡, 停着时到多高, 再加多少]；body 车体低鸣；air 贴着车身的风；whirr 电机
// rail：gap 一节钢轨多长；car [一节车多长, 两副转向架隔多远, 两根轴隔多远]，单节跑的车头一个数写0；rough 缝有多不匀
// thud、tok、clack 是一下里头的三层，咚、嗒、铁皮的脆响：前两样写[从多高, 落到多低, 响多久, 多响]，脆响写[多高, 响多久, 多响]
export const CARS = {
  // 日本：二十五米一节的旧钢轨。脚下两声重的，隔一会儿，后头、前头各答两声轻的
  fuji: {
    trim: 1,
    roll: [0.62, 1.1, 150, 190],
    body: [95, 0.85],
    air: [0.052, 520, 620],
    whirr: 0.016,
    rail: {
      gap: 25,
      car: [20, 13.8, 2.1],
      rough: 0.2,
      thud: [96, 44, 0.13, 0.4],
      tok: [250, 190, 0.08, 0.34],
      clack: [640, 0.05, 1.5],
    },
  },
  // 中国：高铁。没有咔嗒，只有风、一层稳稳的嗡声，和过桥时一起一伏
  china: {
    trim: 0.8,
    roll: [0.5, 0.9, 210, 330],
    body: [70, 0.55],
    air: [0.25, 430, 420, 1.2],
    whirr: 0.006,
    more: viaduct(0.95, 0.56),
  },
  // 瑞士：窄轨小火车，车身轻，缝也密，碎碎的；爬坡那几段咬着齿轨走
  swiss: {
    trim: 1,
    roll: [0.43, 1, 190, 230],
    body: [118, 0.5],
    air: [0.05, 560, 600],
    whirr: 0.02,
    rail: {
      gap: 15,
      car: [18.5, 12.8, 1.8],
      rough: 0.15,
      thud: [124, 66, 0.1, 0.36],
      tok: [340, 260, 0.06, 0.28],
      clack: [900, 0.04, 1.7],
    },
    more: cog(0.22),
  },
  // 挪威：运铁矿的重载线。钢轨长，矿车短，前后三副轮子挨着过去，咚咚、咚咚、咚咚，再静上好一会儿
  norway: {
    trim: 1,
    roll: [0.66, 1.15, 115, 130],
    body: [68, 0.9],
    air: [0.05, 420, 460],
    whirr: 0.012,
    rail: {
      gap: 34,
      car: [10.3, 6.8, 1.8],
      rough: 0.2,
      thud: [70, 33, 0.24, 0.46],
      tok: [150, 104, 0.14, 0.66],
      clack: [430, 0.08, 2.6],
    },
  },
  // 法国：乡下的单节小车，十八米一节的轨。前后两副轮子隔得差不多正好一节轨，几乎一起过缝，嗒啦嗒啦一串，像马小跑
  france: {
    trim: 1,
    roll: [0.4, 1.05, 160, 200],
    body: [104, 0.52],
    air: [0.055, 540, 620],
    whirr: 0,
    rail: {
      gap: 18,
      car: [0, 19.2, 2.3],
      rough: 0.3,
      thud: [112, 56, 0.11, 0.38],
      tok: [300, 230, 0.065, 0.34],
      clack: [1150, 0.055, 2.4],
    },
  },
  // 葡萄牙：十二米一节的短轨，贴着河走，路修得不平，一声重一声轻
  portugal: {
    trim: 1,
    roll: [0.4, 1.05, 165, 190],
    body: [88, 0.54],
    air: [0.065, 500, 560],
    whirr: 0,
    rail: {
      gap: 12,
      car: [19.5, 13.6, 2.5],
      rough: 0.6,
      thud: [104, 50, 0.11, 0.34],
      tok: [270, 205, 0.065, 0.3],
      clack: [820, 0.05, 2.2],
    },
  },
  // 美国：双层大车。左右两根轨的缝错开着，左一下、右一下，匀匀地往前滚
  usa: {
    trim: 1,
    roll: [0.47, 1.1, 130, 170],
    body: [78, 0.75],
    air: [0.05, 460, 520],
    whirr: 0,
    rail: {
      gap: 23.8,
      car: [0, 18.1, 2.6],
      side: 0.7,
      rough: 0.25,
      thud: [90, 42, 0.14, 0.46],
      tok: [225, 160, 0.09, 0.38],
      clack: [560, 0.06, 2],
    },
  },
};
