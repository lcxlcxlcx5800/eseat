// 走了好几轮的横卷：每多一轮，看画的人站高一层，走过的地方露成一片湖。
// 刚做完的那一轮在眼前，先前的一处处往湖那头退；八轮以前的，是对岸一排灯火。多少轮都是一幅画，画不变长，也没有接缝。
// 用的还是沿途那些东西，意思也都一样：改一个文件是一户亮着灯的人家，长命令是山包和从它后头开过去的车，
// 报错是那处村子头上的雨，查网页是湖里的鸟居和帆，提交是花火（白天是鹤），帮手是对岸的一列车。
import { hash } from './audio.js';
import { even } from './sessions.js';
import { LIT } from './scene.js';
const F = 0.8,
  W = 512,
  H = 256,
  TOP = Math.log(0.0075), // 湖图从地平线底下多远画起，画到多远（取对数）
  SPAN = Math.log(0.26) - TOP,
  FULL = 25.6; // 八轮的时候站多高，那时整片湖都在眼前
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  at = (v, sc) => (typeof v === 'function' ? v(sc) : v), // 有的随季节换
  // 1、-1、2、-2……从原地往两边找
  side = (i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2);
// 一趟车一副骰子：同样的号码掷出来总是同样的点数，哪天再展开，还是这一片湖
const dice =
  (seed) =>
  (a, b = 0, c = 0) => {
    let n = seed ^ Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 2147483589);
    n = Math.imul(n ^ (n >>> 15), 2246822519);
    n = Math.imul(n ^ (n >>> 13), 3266489917);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
// 从左到右经过这几个点的一条顺线，点和点之间不会冒出多余的弯
function curve(P) {
  const n = P.length - 1,
    h = [],
    d = [],
    m = [];
  for (let i = 0; i < n; i++) {
    h[i] = P[i + 1][0] - P[i][0];
    d[i] = (P[i + 1][1] - P[i][1]) / h[i];
  }
  for (let i = 0; i <= n; i++)
    m[i] = i === 0 ? d[0] : i === n ? d[n - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (x) => {
    let i = 0;
    while (i < n - 1 && x > P[i + 1][0]) i++;
    const t = clamp((x - P[i][0]) / h[i], -1, 2),
      t2 = t * t,
      t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * P[i][1] +
      (t3 - 2 * t2 + t) * h[i] * m[i] +
      (3 * t2 - 2 * t3) * P[i + 1][1] +
      (t3 - t2) * h[i] * m[i + 1]
    );
  };
}
// 日本这条线湖边有什么。别的线写在各自的js/lines/里，照这几样给
const N5 = [1, 2, 3, 4, 5],
  FUJI = {
    houses: ['ga', 'gb', 'gc', 'gd', 'ge'],
    firs: N5.map((i) => 'ced' + i), // 一棵棵尖尖的
    woods: [1, 2, 3].map((i) => 'grove' + i), // 远处一整片的
    // 岸上散着的：松树，和当季的杂树
    trees: (sc, r, q) =>
      r < 0.5
        ? ['pine' + (1 + Math.floor(q * 3))]
        : sc.winter
          ? ['bare' + (1 + Math.floor(q * 3))]
          : ['leaf' + (1 + Math.floor(q * 3)), sc._leaf(r * 2 - 1)],
    // 礁上长的，多大，偏左偏右几成：头三样在大的那块上，末一样在小的上头
    rock: [
      ['pine1', 1.45, -0.42],
      ['pine2', 1.25, 0],
      ['pine3', 1.05, 0.42],
      ['pine2', 1.015, 0],
    ],
    sight: { n: 'torii', sc: 2.35, y: -1.3 },
    sail: { n: 'sail', sc: 1.97 },
    whole: true, // 湖里那个月亮也要完整
  };
// 摆一片湖。sky：照那一刻的天气铺天。返回画上每件事在哪儿，鼠标指着看用
export function lake(sc, t, sky) {
  const L = { ...(sc.line?.lake || FUJI) },
    seed = hash(t.id),
    R = dice(seed),
    t1 = Math.max(t.t1, t.t0 + 60e3),
    N = Math.max(t.turns || 0, t.stops.length),
    M = N - t.stops.length, // 太早的那几轮，存根上只剩个数，就当是匀着走的
    gap = (t.stops[0][0] - t.t0) / (M || 1),
    rounds = [...Array.from({ length: M }, (_, i) => [t.t0 + i * gap, gap]), ...t.stops].map(([a, d]) => ({
      a,
      d: Math.max(d, 1e3),
      ev: [],
    }));
  // 每件事归到它那一轮
  for (const [s, k, l, d] of t.tl || []) {
    if (k === 'bash' ? d <= 20 : !/^(edit|err|web|agent|commit)$/.test(k)) continue;
    const at = t.t0 + s * 1000;
    let i = N - 1;
    while (i > 0 && rounds[i].a > at + 999) i--;
    rounds[i].ev.push({ t: at, k, l, d: d * 1000 });
  }
  // 什么也没留下的那几轮不占地方，只让人站得更高。最近的排在最前面，一轮最多十五户人家
  const full = rounds
      .filter((r) => r.ev.length)
      .reverse()
      .map((r) => ({
        ...r,
        ev: [
          ...even(
            r.ev.filter((e) => e.k === 'edit'),
            15,
          ),
          ...r.ev.filter((e) => e.k !== 'edit'),
        ],
      })),
    hc = N < 9 ? 7.6 * N ** 0.584 : FULL + 9 * (1 - Math.exp(-(N - 8) / 22)),
    up = Math.log(Math.min(hc, FULL) / FULL),
    LN = (d) => Math.log(d) + up; // 下面的远近都照八轮的时候量，轮数少，整片湖就还远
  sc.world(seed, 4000 + (seed % 9000));
  const hz = sc.hz + 0.083 * ss(1, 7, N),
    yh = 0.52 * hz,
    low = 0.6 * Math.log((sc.hz + 0.083) / 0.455); // 地平线低的线路，近岸往上提一点，脚下才留得出地
  sc.plain = true;
  sc.v = sc.vT = 0;
  sc.mode = 'stop';
  sc.ra = 0;
  sc.moon = 0.5 + (1 - clamp(t.left ?? 0.7)) * 0.475;
  const { XR } = sc,
    pts = [],
    // 横是画面几成，远近是离地平线多远的对数ld
    zOf = (ld) => (hc * F) / Math.exp(ld), // 那儿离眼睛多少米
    unit = (ld) => F / zOf(ld) / XR, // 那儿的一米，占画面横着几成
    big = hc / Math.min(hc, FULL); // 八轮以后还在往上站，压角的几样跟着放大，看上去一样

  // ── 湖 ── 远的那道岸和近的这道岸，右头合到一起。每一轮一个伸进水里的角，人家都在角上
  const vn = (x, s) => {
      const i = Math.floor(x),
        f = x - i;
      return mix(R(i, s), R(i + 1, s), f * f * (3 - 2 * f));
    },
    fbm = (x, s) => vn(x, s) * 0.6 + vn(x * 2.3, s + 1) * 0.28 + vn(x * 5.1, s + 2) * 0.12,
    wob = (x, s) => (fbm(x * 5.2, s) - 0.5) * 0.2 + (fbm(x * 17, s + 5) - 0.5) * 0.1,
    shore = (P) => curve(P.map(([x, d]) => [x, LN(d)])),
    far0 = shore([
      [-0.05, 0.041],
      [0.14, 0.0385],
      [0.3, 0.035],
      [0.46, 0.029],
      [0.62, 0.0265],
      [0.76, 0.032],
      [0.87, 0.047],
      [0.95, 0.074],
      [1.02, 0.112],
    ]),
    near0 = shore([
      [-0.05, 0.32],
      [0.34, 0.285],
      [0.5, 0.246],
      [0.64, 0.2],
      [0.78, 0.158],
      [0.9, 0.13],
      [1.02, 0.112],
    ]),
    foot = Math.min(LN(0.215), Math.log(0.226)) + low, // 画脚
    sill = Math.min(LN(0.226) + low, Math.log(yh * 0.955)), // 人家的门槛最低到哪儿：再低就给画边切掉了
    // 八个角：横在哪儿、多宽、伸出多远。头两个在近岸，后面的在对岸，从右往左一个比一个远
    capes = [
      [0.735, 0.105, 0.17],
      [0.905, 0.06, 0.13],
      [0.962, 0.04, 0.2],
      [0.85, 0.05, 0.28],
      [0.735, 0.05, 0.3],
      [0.62, 0.046, 0.28],
      [0.51, 0.044, 0.28],
      [0.405, 0.042, 0.26],
    ].map(([u, w, h], k) => ({
      u,
      near: k < 2,
      w: w * (0.9 + 0.3 * R(k, 1)),
      h: h * (0.85 + 0.4 * R(k, 2)),
    })),
    out = (x, near) =>
      capes.reduce((a, c) => {
        const v = Math.abs(x - c.u) / c.w;
        return c.near !== near || v > 1.9 ? a : a + Math.exp(-(v ** 2.4)) * c.h;
      }, 0),
    far = (x) => far0(x) + wob(x, 11) + out(x, false),
    near = (x) => near0(x) + low + wob(x, 29) * 0.55 - out(x, true),
    // 湖心一大一小两块礁。有的线立的是自己的岛，岛有自己的石头，湖图上就不用再留
    rocks = [
      { px: 0.555, d: 0.088, w: 0.031, h: 0.052 },
      { px: 0.609, d: 0.079, w: 0.013, h: 0.027 },
    ]
      .slice(0, L.isle?.length)
      .map((r, i) => ({ ...r, ...L.isle?.[i] }))
      .map((r) => ({ ...r, ld: LN(r.d), w: r.n ? (sc._map[r.n]?.[4] || 20) * r.sc * 0.5 * unit(LN(r.d)) : r.w })),
    map = new Float32Array(W * H),
    // 岸是斜的，离它多远要垂直着量
    edge = (f) =>
      Array.from({ length: W }, (_, i) => {
        const x = (i + 0.5) / W;
        return [f(x), Math.hypot(1, ((f(x + 0.002) - f(x - 0.002)) / 0.004) * (F / XR))];
      }),
    A = edge(far),
    B = edge(near);
  for (let j = 0; j < H; j++) {
    const ld = TOP + ((j + 0.5) / H) * SPAN;
    for (let i = 0; i < W; i++) {
      const x = (i + 0.5) / W;
      let v = Math.min((ld - A[i][0]) / A[i][1], (B[i][0] - ld) / B[i][1]);
      for (const r of L.isle ? [] : rocks) {
        const a = (x - r.px) / r.w,
          b = (ld - r.ld) / r.h;
        if (Math.abs(a) > 7 || Math.abs(b) > 9) continue; // 再远就管不着了
        // 礁石上下两道边各有各的高低，不是一个圆
        const k = 0.72 + 0.75 * vn(x * 62, b > 0 ? 17 : 18) + 0.3 * (vn(x * 160, b > 0 ? 19 : 20) - 0.5);
        v = Math.min(v, (Math.hypot(a, b / k) - 1) * r.h * 0.8);
      }
      map[j * W + i] = clamp(v, -0.5, 0.5) + 0.5;
    }
  }
  // 这一处离岸多远：水里为正
  const wet = (x, ld) => {
    const u = x * W - 0.5,
      v = ((ld - TOP) / SPAN) * H - 0.5,
      i = clamp(Math.floor(u), 0, W - 2),
      j = clamp(Math.floor(v), 0, H - 2),
      a = clamp(u - i),
      b = clamp(v - j),
      q = j * W + i;
    return (map[q] * (1 - a) + map[q + 1] * a) * (1 - b) + (map[q + W] * (1 - a) + map[q + W + 1] * a) * b - 0.5;
  };
  sc.rise({
    hc,
    hz,
    w: W,
    h: H,
    map: map.slice(),
    top: TOP,
    span: SPAN,
    moon: Math.min(0.452 - yh, L.whole ? yh - 0.036 : 1),
    glow: [],
  });
  sky(sc, new Date(t1)); // 一幅画一个光：到站的那一刻
  for (const k of ['woods', 'rock']) L[k] = at(L[k], sc); // 随季节换的，要等换好了季节再挑
  const lit = sc.night > LIT, // 夜里是花火，白天是鹤；有的线路夜里不放花火，放别的
    hold = lit && (L.hold || (sc.line?.hold && ((f) => sc.line.hold(f.px, f.s % 1000))));

  // ── 往上摆 ──
  const add = (n, px, ld, p) => {
      const z = zOf(ld),
        i = sc._it(n, sc.at(px, z), z, p);
      if (i) sc.ev.push(i);
      return i;
    },
    // 占了的地方：横、远近、多宽、是不是在眼前这道岸上、屋顶比地平线高多少
    used = [],
    free = (px, ld, w, gap = 0.16) =>
      !used.some((u) => Math.abs(u[0] - px) < (u[2] + w) / 2 && Math.abs(u[1] - ld) < gap),
    // ld那么远的一处，让眼前的屋顶挡住了没有
    hid = (px, w, ld) => used.some((u) => u[3] && Math.abs(u[0] - px) < (u[2] + w) / 2 && u[4] > -Math.exp(ld)),
    mark = (e, px, up, o) => pts.push({ ...e, px, y: (yh + up) / 0.52, ...o }), // 每件事在画上哪儿，指着看用
    // 一列车，n节
    train = (px, ld, n, k, back = 0) => {
      const z = zOf(ld) + back;
      for (let i = 0; i < n; i++) {
        const c = sc._it('car', sc.at(px, z) + (i - (n - 1) / 2) * 19.2 * k, z, { y: 1, nf: 0.6, li: 1.25, sc: k });
        if (c) sc.ev.push(c);
      }
    },
    // 对岸这一段都是岸的那条线：车不能开到水上去
    dry = (px, w) => Math.min(...[-0.5, -0.25, 0, 0.25, 0.5].map((q) => far(px + q * w))),
    pick = (A, r) => A[Math.floor(r * A.length) % A.length],
    // 给一户人家找块空地：从u往两边挪，一排满了往里退一排
    seat = (u, S, here, rows, { step = 0.34, lo = 0.345, gap = 0.13, pile = false } = {}) => {
      const w0 = 26 * S * unit(here ? near(u) + 0.1 : far(u) - 0.06);
      for (let i = 0; i < 90; i++) {
        const px = clamp(u + side(i) * w0 * step, lo, 0.982);
        if (px > 0.055 && px < 0.145) continue; // 让开等着的人
        for (const v of rows) {
          const ld = here ? near(px) + v : far(px) - v,
            w = 26 * S * unit(ld),
            y = wet(px, ld);
          if (ld > sill || (pile ? Math.abs(y) > 0.05 : y > -0.018)) continue;
          if (here ? !free(px, ld, w * 0.92, 9) : !free(px, ld, w * 0.92, gap) || hid(px, w, ld - 0.1)) continue;
          return [px, ld, w, here];
        }
      }
    },
    webs = [],
    hills = [],
    fire = [],
    rain = [];
  // 先前的几轮在对岸哪几个角上：轮数少就挑开阔的，别都躲到眼前的屋顶后头去
  const back = [[], [5], [5, 7], [3, 5, 7], [3, 5, 6, 7], [3, 4, 5, 6, 7], [2, 3, 4, 5, 6, 7]][
    clamp(full.length - 2, 0, 6)
  ];
  // 眼前那两轮的人家先挑地方，雨也先下；再摆山包，余下的照先后来
  const jobs = full.flatMap((r, age) => r.ev.map((e) => ({ r, age, e }))),
    first = ({ age, e }) => ((age < 2 && e.k === 'edit') || e.k === 'err' ? 0 : e.k === 'bash' ? 1 : 2),
    // 天上的东西最右到哪儿，w是它自己多宽的一半：有的线路右上角题着两行诗，别压在字上
    wall = (w) => (L.verse ? 1 - (0.18 + w) / XR : 0.96),
    // 那儿正下着雨没有。雨脚是斜的，越高越往左
    wetted = (px, y, w) => rain.some(([q]) => Math.abs((px - q) * XR + y * 0.22) < 0.115 + w);
  for (const { r, age, e } of [0, 1, 2].flatMap((k) => jobs.filter((q) => first(q) === k))) {
    const old = age > 7, // 太早的，不分村子了，沿着对岸散开
      k = old ? 7 : age < 2 ? age : back[age - 2],
      c = capes[k],
      dir = c.near ? 1 : -1,
      u0 = old ? mix(0.03, 0.93, R(age, 9)) : c.u,
      cw = old ? 0.1 : c.w,
      far8 = k / 7,
      grow = mix(1, 1.45, far8), // 越远越要画大些，不然只剩一粒
      id = hash(e.l + e.t),
      u = u0 + dir * (0.5 - clamp((e.t - r.a) / r.d)) * cw * 1.5; // 一轮里从右往左，照先后
    if (e.k === 'edit') {
      // 一户人家。人家多了就画小些，挤得下；眼前实在摆不下的，住到对岸去
      const n = pick(L.houses, R(id, 5)),
        edits = r.ev.filter((e) => e.k === 'edit').length,
        crowd = edits > 2 ? mix(0.93, 0.62, clamp((edits - 3) / 10)) : 1,
        pile = !!L.piles?.includes(n), // 立在桩上的，一半站在水里
        deep = [0.05, 0.11, 0.17, 0.24, 0.32],
        S0 = L.house || 1;
      let S =
          [1.42, 1.22, 0.92][Math.min(age, 2)] * S0 * grow * crowd * (old ? mix(0.86, 0.7, clamp((age - 8) / 30)) : 1),
        at = old
          ? seat(u, S, false, deep, { step: 0.8, lo: 0.015, gap: 0.05, pile })
          : seat(
              u,
              S,
              c.near,
              pile
                ? [-0.02, -0.035, 0]
                : !c.near
                  ? [0.05, 0.13, 0.21]
                  : age
                    ? [0.05, 0.12, 0.19]
                    : [0.13, 0.2, 0.07, 0.26],
              { pile },
            );
      if (!at) at = seat(u, (S = 0.98 * S0), false, deep, { step: 0.7, gap: 0.07 });
      if (!at) at = seat(u, (S = 0.8 * S0), false, deep, { step: 0.7, gap: 0.03, lo: 0.015 }); // 还摆不下就挨着挤一挤
      if (!at) continue;
      const nf = at[3] ? 0 : 0.62 * Math.max(far8, 0.3),
        h = add(n, at[0], at[1], {
          hs: 2,
          ac: 4,
          sd: 0,
          sea: pile ? 1 : 0,
          fl: (id >> 3) & 1,
          sc: S,
          born: -99,
          lb: e.l,
          nf,
        });
      used.push([...at, -Math.exp(at[1]) + ((h.h + h.y) * F) / h.z]);
      mark(e, at[0], -Math.exp(at[1]) + (h.h * 0.45 * F) / h.z);
      if (!old && id % 3 === 0) {
        // 屋边两棵杉
        const w = at[2] * (id & 1 ? 0.62 : -0.62),
          q = [at[0] + w, at[1] - 0.03];
        if (wet(...q) < -0.014)
          for (let j = 0; j < 2; j++)
            add(pick(L.firs, R(id, 6, j)), q[0] + j * 0.25 * w, q[1] - j * 0.01, {
              sc: (0.62 + 0.18 * R(id, 7, j)) * grow * (at[3] ? 1.2 : 1),
              nf: 0.3 * far8,
            });
      }
    } else if (e.k === 'bash') {
      // 对岸一座山包，车从它后头开过去。坡上一层层都是树
      if (hills.length > 4) continue;
      const S = clamp(0.95 + e.d / 900e3, 0.95, 1.5) * 1.45 * grow,
        w = 48 * S * unit(far(u) - 0.1),
        f = id & 1 ? -1 : 1,
        ok = (px) => !hills.some((q) => Math.abs(q - px) < 0.1) && !hid(px, w * 0.12, far(px) - 0.1),
        px = Array.from({ length: 60 }, (_, i) => clamp(u + side(i) * w * 0.14, 0.36, 0.95)).find(ok);
      if (px === undefined) continue;
      const ld = Math.min(far(px) - 0.1, dry(px, w * 1.9) - 0.02);
      hills.push(px);
      used.push([px, ld, w * 0.86]);
      train(px, ld, 5, S, 5);
      add('mound', px, ld, { sc: S, fl: id & 1, nf: 0.25, ac: L.knoll ?? 0 });
      mark(e, px, -Math.exp(ld) + (6 * S * F) / zOf(ld));
      for (let i = 0; i < 4; i++)
        add(pick(L.firs, R(id, 8, i)), px + [-0.2, -0.07, 0.05, 0.3][i] * f * 52 * S * unit(ld), ld + 0.002, {
          y: S * [8.4, 10.6, 10.4, 5][i] - 1,
          sc: ((0.42 + 0.1 * (i % 2)) * S) / 1.2,
          nf: 0.25,
        });
      for (let i = 0; i < 16; i++) {
        const v = (i + 0.5) / 16 - 0.5 + (R(id, i, 41) - 0.5) * 0.05,
          top = 11.2 * (1 - Math.abs(v * 2) ** 2.2);
        add(pick(L.firs, R(id, i, 40)), px + v * 47 * S * unit(ld), ld + 0.003 + 0.0006 * i, {
          y: S * top * (0.06 + 0.56 * R(id, i, 42) ** 1.3) - 0.8,
          sc: ((0.26 + 0.22 * R(id, i, 43)) * S) / 1.2,
          fl: R(id, i, 44) < 0.5,
          nf: 0.25,
        });
      }
    } else if (e.k === 'web') webs.push({ e, u: u0 - dir * cw * 0.2 });
    else if (e.k === 'agent' && !old) {
      // 对岸一列车，四节，挑一段空着的岸
      const S = 1.5,
        w = 19.2 * S * unit(far(0.6)) * 4,
        at = [0.5, 0.06].flatMap((g) => [0.68, 0.565, 0.79, 0.455, 0.575, 0.69, 0.345].map((q) => [q, g])),
        [px] = at.find(([q, g]) => free(q, far(q) - 0.045, w * 1.05, g) && !hid(q, w * 0.7, far(q) - 0.05)) || [0.565],
        ld = dry(px, w) - 0.03;
      train(px, ld, 4, S);
      used.push([px, ld, w]);
      mark(e, px, -Math.exp(ld) + (3 * F) / zOf(ld));
    } else if (e.k === 'commit') {
      // 天上一朵。越早的越小、越低，像是在湖那头放的
      if (fire.length > (hold ? 3 : 7)) continue;
      const q = Math.exp(-0.11 * age),
        r0 = (0.062 + (id % 20) / 1000) * mix(0.38, 1, q),
        w = lit ? r0 : 0.045, // 半边多宽。花火散得开，鹤和鱼灯小
        roof = 0.52 - yh, // 地平线到画顶
        y0 = roof * (lit ? mix(0.44, 0.7, q) : mix(0.52, 0.76, q)), // 都在山尖上头，衬着天才看得见
        b = c.near ? 0.03 : -0.02, // 一整群往上游的，从屋顶上头、对岸的水边起
        g = Math.min(mix(0.5, 1, q), (0.5 - yh - b) / 0.31),
        room = hold && L.room ? L.room * g : 0,
        hit = (px, y, k) =>
          fire.some((o) =>
            room ? Math.abs(o.px - px) * XR < o.room + room : Math.hypot((o.px - px) * XR, o.y - y) < (o.w + w) * k,
          ) || Math.hypot((px - sc.mx) * XR, y - sc.my) < (room || w) + 0.055;
      const most = wall(room || w),
        under = (y) => Math.min(y, roof - w - 0.004); // 别顶着画边
      let px = clamp(u, 0.3, Math.min(most, 0.94)),
        y = under(y0 + (fire.length % 2) * 0.012);
      // 先挑离别的几朵远些、也没在下雨的；天上挤了再挨近，还不行才飞进雨里
      for (let i = 0; i < 120 && (hit(px, y, i < 40 ? 1.5 : 1.08) || (i < 80 && wetted(px, y, w * 0.7))); i++) {
        px = clamp(u + side(i % 40) * 0.028, 0.3, most);
        y = under(y0 + (R(id, i) - 0.5) * 0.03);
      }
      const col = [
        [1, 0.78, 0.46],
        [1, 0.55, 0.52],
        [0.66, 0.82, 1],
      ][fire.length % 3];
      fire.push({
        px,
        y,
        r: r0,
        w,
        n: Math.round(mix(14, 26, q)),
        k: Math.round(mix(5, 9, q)),
        c: col,
        s: id,
        al: mix(0.5, 1, q),
        g,
        b,
        room,
      });
      mark(e, px, y, { r: r0 / XR / 1.6 });
    } else if (e.k === 'err' && !old && rain.length < 2) {
      const most = Math.min(0.95, wall(0.035));
      let px = clamp(u0, 0.36, most);
      // 云和雨脚都别遮着月亮。到月亮那么高，雨偏左一点
      if (Math.abs((px - sc.mx) * XR - 0.05) < 0.2) {
        px = sc.mx + 0.25 / XR;
        if (px > most) px = sc.mx - 0.15 / XR;
      }
      const d = Math.exp(c.near ? near(px) : far(px));
      rain.push([px, yh - d]);
      mark(e, px, 0.13, { r: 0.02, tall: 0.07 });
    }
  }
  // ── 湖里 ── 查过网页的那几轮，近旁水里立着鸟居，过两张帆。别压在近处的屋顶上，也别挨着礁石
  const rock = (px, w) => rocks.some((r) => Math.abs(r.px - px) < r.w + w),
    gates = [];
  for (const { e, u } of webs) {
    if (gates.length > 2) break;
    let at = null;
    for (let i = 0; i < 400 && !at; i++) {
      const px = clamp(u + side(i % 200) * 0.006, 0.37, 0.93),
        ld = Math.min(far(px) + 0.6, LN(0.074)),
        lone = i > 199 || !used.some((q) => !q[3] && Math.abs(q[0] - px) < q[2] / 2 + 0.014); // 身后最好也空着
      if (
        lone &&
        !hid(px, 0.06, ld) &&
        !rock(px, 0.035) &&
        !gates.some((q) => Math.abs(q - px) < 0.13) &&
        Math.min(...[0, -0.025, 0.025].map((d) => wet(px + d, ld))) > 0.03
      )
        at = [px, ld];
    }
    if (!at) continue;
    const [px, ld] = at,
      s = L.sight,
      g = add(s.n, px, ld, { sea: 1, sc: s.sc, y: s.y, nf: 0.7 });
    gates.push(px);
    mark(e, px, -Math.exp(ld) + (g.h * 0.5 * F) / g.z);
    for (const [dx, dv, fl] of [
      [-0.074, -0.26, 0],
      [0.06, -0.12, 1],
    ])
      if (wet(px + dx, ld + dv) > 0.03 && !hid(px + dx, 0.02, ld + dv) && !rock(px + dx, 0.012))
        add(L.sail.n, px + dx, ld + dv, { sea: 1, sc: L.sail.sc, bob: 1 + fl * 2, fl, nf: 0.7 });
  }
  // ── 树 ── 两岸疏疏落落，一丛一丛
  const T0 = LN(0.15),
    T1 = LN(0.03);
  for (let i = 0; i < 200; i++) {
    const px = 0.3 + 0.72 * R(i, 1),
      here = R(i, 2) < 0.22,
      v = R(i, 3) ** 1.6,
      ld = here ? near(px) + 0.03 + v * 0.3 : far(px) - 0.02 - v * 0.34,
      q = R(i, 4),
      k = ss(T0, T1, ld),
      S = mix(1, 1.35, k),
      nf = 0.35 * k;
    if (px > 1.01 || (here && px < 0.84) || ld < LN(0.0145) || wet(px, ld) > -0.014) continue;
    if (fbm(px * 6 + (here ? 9 : -9), 61) < 0.44 || !free(px, ld, 9 * unit(ld), 0.1)) continue;
    if (!here && q < 0.5) {
      add(pick(L.woods, R(i, 5)), px, ld - 0.02, { fl: R(i, 6) < 0.5, sc: (0.34 + 0.62 * R(i, 7)) * S, nf, dry: 1 });
      for (let j = 0; j < 2; j++)
        add(pick(L.firs, R(i, 14, j)), px + (R(i, 15, j) - 0.5) * 26 * unit(ld), ld - 0.012, {
          fl: j,
          sc: (0.55 + 0.45 * R(i, 16, j)) * S,
          nf,
        });
    } else if (q < 0.86) {
      const n = 1 + Math.floor(R(i, 8) * 3);
      for (let j = 0; j < n; j++)
        add(pick(L.firs, R(i, 9, j)), px + (j - 1) * 6 * unit(ld), ld + (R(i, 10, j) - 0.5) * 0.03, {
          fl: R(i, 6) < 0.5,
          sc: (0.48 + 0.4 * R(i, 11, j)) * S,
          nf,
        });
    } else {
      const [n, ac] = L.trees(sc, R(i, 5), R(i, 12));
      add(n, px, ld, { ac, fl: R(i, 7) < 0.5, sc: (0.8 + 0.4 * R(i, 8)) * S, nf });
    }
  }
  // 礁上的松
  rocks.forEach((r, i) => {
    if (r.n) return void add(r.n, r.px, r.ld, { sea: 1, sc: r.sc * big, y: r.y || 0, fl: r.fl, nf: r.nf ?? 0.5 });
    for (const [j, [n, k, x]] of (i ? L.rock.slice(3) : L.rock.slice(0, 3)).entries())
      add(n, r.px + x * r.w, r.ld + (i ? -1 : j - 1) * 0.006, { sc: k * big, fl: j % 2, nf: 0.4 });
  });
  // 右边近处几棵杉，压住画角
  for (const [px, k, s] of [
    [0.988, 0, 1],
    [0.966, 0.05, 0.74],
    [1.004, 0.1, 0.86],
    [0.945, 0.1, 0.5],
  ])
    add(pick(L.firs, R(3, Math.round(k * 20))), px, foot - k, { sc: s * big, fl: k > 0 });
  {
    const [n, ac] = L.trees(sc, 0.9, R(3, 90)),
      gap = (px) => Math.min(1, ...used.filter((u) => u[3]).map((u) => Math.abs(u[0] - px) - u[2] / 2)),
      px = [0.868, 0.82, 0.835, 0.85, 0.89, 0.905, 0.92].reduce((a, b) => (gap(b) > gap(a) + 0.008 ? b : a)); // 别挡着人家
    add(n, px, foot - 0.045, { sc: 1.25 * big, fl: 1, ac });
  }
  // 湖那头的山脚下，一片片林子
  for (let i = 0; i < 46; i++) {
    const px = -0.02 + 1.04 * R(i, 71),
      q = fbm(px * 7 + 3, 81);
    if (q < 0.34 + 0.2 * R(i, 74)) continue;
    const ld = far(px) - 0.24 - 0.26 * R(i, 72),
      S = (0.55 + 1.5 * R(i, 73) * q) * big,
      w = 40 * S * unit(ld),
      n = 2 + Math.floor(R(i, 77) * 3);
    for (let j = 0; j < n; j++) {
      const v = j / (n - 1) - 0.5;
      add(pick(L.woods, R(i, 75, j)), px + v * w * 1.15, ld - 0.012 * j, {
        fl: R(i, 76, j) < 0.5,
        sc: S * (1.12 - 1.05 * Math.abs(v) - 0.22 * R(i, 78, j)),
        nf: 0.1,
        dry: 1,
      });
    }
    if (R(i, 79) < 0.7)
      for (let j = 0; j < 3; j++)
        add(pick(L.firs, R(i, 80, j)), px + (R(i, 81, j) - 0.5) * w * 0.9, ld + 0.01, {
          sc: S * (0.85 + 0.45 * R(i, 82, j)),
          fl: R(i, 83, j) < 0.5,
          nf: 0.1,
          dry: 1,
        });
  }
  // ── 天上 ──
  sc.fw = hold ? fire.flatMap((f) => hold(f)) : [];
  sc.still = lit && !hold ? fire : null;
  sc.fly = lit
    ? []
    : fire.map((f, i) => ({
        x: f.px,
        y: f.y + 0.012,
        w: 0.046 * mix(0.55, 1, clamp(f.r / 0.075)),
        ph: R(f.s, i),
        a: 1,
      }));
  sc.showers = rain.map((q) => q[0]);
  Object.assign(sc.lake, { rain: rain.map((q) => q[1]), glow: lit ? (L.glow ? fire.flatMap(L.glow) : fire) : [] });
  if (t.long >= 40 * 60e3) {
    sc.fujiHold = true;
    sc.fujiA = 1;
    sc.fujiX = 0.58;
    sc.loading = Promise.all([sc.loading, sc.peak()]);
  }
  sc.terminal(0.1);
  return pts;
}
