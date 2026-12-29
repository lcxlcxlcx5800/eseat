// 瑞士有两出，都带着圣伯纳。冬天：背着包的滑雪客看着雪山，你一凑近，他转过来举起雪杖，回了他就把雪板往肩上一扛；
// 别的季节：老人吹着长号，音符从喇叭口里飘出来，你来了他停下来脱帽，回了他就扛着长号走，喇叭口高高地跟在后头
import map from './swiss.map.js';
import { mix, ss, hop, gone, hang, turn, reach, stride, tick } from '../act.js';

const UP = 0.255,
  FORE = 0.25,
  DOG = 'dtail dsit keg dfront tongue dear dhead dwalk dleg dlegf',
  SKI = 'legs body upL foreL upR foreR skis poles back front thigh shin side face',
  ALP = 'horn stand legs2 body2 upL2 foreL2 upR2 foreR2 play front2 hat2 thigh2 shin2 side2 note',
  // 狗等他走过去再跟上，跑得比他快
  dogT = (c) => 0.62 + 1.5 / c.vel,
  dogW = (g, c) => gone(g, dogT(c), 0.35, c.vel * 1.4);
export default {
  map,
  cast: (sc) => new Set((DOG + ' ' + (sc.winter ? SKI : ALP)).split(' ')),
  near: 3.6,
  long: 8,
  walk: (g, c) => gone(g, 0.62, 0.5, c.vel),
  mate: (g, c) => [0.75 + dogW(g, c), 0.44],
  last: (g, c) => Math.min(c.w - (c.map.horn ? 1.1 : 0.9), 0.75 + dogW(g, c) - 0.7),
  pose(c) {
    const { t, g } = c,
      k = c.k * (1 - ss(0, 0.3, g)),
      br = Math.sin(t * 1.5) * 0.0035;
    dog(c, t, g, k);
    c.map.horn ? alp(c, t, g, k, br) : ski(c, t, g, k, br);
  },
};
function ski(c, t, g, k, br) {
  if (g < 0.44) {
    const tilt = ss(0.16, 0.44, g);
    c.root(0, 0, 0.005 * Math.sin(t * 0.7), 1 - 0.5 * ss(0.3, 0.44, g));
    c.put('skis', -0.46, 1.34, 0.012 * Math.sin(t * 0.8) - 0.03 * k + 0.16 * tilt);
    c.put('legs', 0, 0);
    // 右手：垂着，两根雪杖拄在脚边；举起来晃一晃
    const wave = k * Math.sin(t * 6.2) * (0.35 + 0.65 * ss(-0.2, 0.6, Math.sin(t * 1.4))),
      [u, v] = reach(0.205, 1.38 + br, 0.42 + 0.07 * wave, 1.76, UP, FORE, -1),
      r1 = mix(0.38, u, k),
      r2 = mix(-0.02, v < 0 ? v + Math.PI * 2 : v, k ** 1.2),
      [ex, ey] = hang(0.205, 1.38 + br, 0, -UP, r1),
      [hx, hy] = hang(ex, ey, 0, -FORE, r2);
    c.put('poles', hx, hy, 0.05 * k + 0.1 * wave + 0.02 * Math.sin(t * 0.9));
    c.chain('upR', 'foreR', 0.205, 1.38 + br, r1, r2, UP);
    c.put('body', 0, 0, 0, 1, 1 + br);
    const [p1, p2] = reach(-0.205, 1.38 + br, -0.42, 1.31, UP, FORE, 1);
    c.chain('upL', 'foreL', -0.205, 1.38 + br, p1, p2, UP);
    const [i, w] = c.facing(k, 0.5);
    c.put(['back', 'front'][i], 0, 1.5 + br, 0.05 * k * Math.sin(t * 1.4), w);
    return;
  }
  const f = (c.w / c.pace) * Math.PI,
    m = ss(0.62, 1.1, g),
    s = Math.sin(f) * m,
    [l1, l2, h] = stride(f, m, 0.4, 0.42, 0.38),
    q = ss(0.44, 0.82, g), // 雪板上肩
    hx = mix(-0.02, 0.27, q),
    hy = mix(1.34, 1.28, q) + 0.008 * Math.abs(s),
    r = mix(0.12, 1.02, q) + 0.02 * s,
    [sx, sy] = hang(hx, hy, 0, mix(0, 0.74, q), r);
  c.root(c.w, h - 0.82, -0.025 * m, 0.5 + 0.5 * ss(0.44, 0.56, g));
  const a1 = -0.34 * s - 0.05,
    [ex, ey] = hang(-0.02, 1.37, 0, -UP, a1),
    [px, py] = hang(ex, ey, 0, -FORE, a1 + 0.25);
  c.put('poles', px, py, -0.5 + 0.3 * s);
  c.chain('upR', 'foreR', -0.02, 1.37, a1, a1 + 0.25, UP);
  c.chain('thigh', 'shin', -0.01, 0.82, l2[0], l2[1], 0.4, true);
  c.chain('thigh', 'shin', 0, 0.82, l1[0], l1[1], 0.4, true);
  c.put('side', 0, 0, 0.01 * s);
  c.put('face', 0.012, 1.5, 0.012 * s);
  c.put('skis', sx, sy, r);
  const [b1, b2] = reach(0, 1.38, hx, hy, UP, FORE, -1);
  c.chain('upL', 'foreL', 0, 1.38, b1, b2, UP);
}
function alp(c, t, g, k, br) {
  if (g < 0.44) {
    // 吹一口长的，歇一歇
    const u = (t / 7) % 1,
      blow = ss(0.02, 0.08, u) * (1 - ss(0.72, 0.8, u)) * (1 - ss(0, 0.3, Math.max(k, g))),
      up = ss(0.12, 0.44, g),
      mx = -0.1 - 0.05 * k + 0.22 * up,
      my = 1.47 - 0.24 * k * (1 - up) + br - 0.1 * up,
      r = mix(Math.atan2(my - 0.3, mx + 1.92), -0.3, up),
      on = (d, o = 0) => hang(mx, my, -d, o, r); // 长号上离吹嘴多远的地方
    notes(c, t, blow);
    c.root(0, 0, 0.004 * Math.sin(t * 0.7) + 0.012 * blow, 1 - 0.5 * ss(0.3, 0.44, g));
    c.put('stand', -1.91, 0, 0, 1, 1 - ss(0.1, 0.22, g));
    c.put('legs2', 0, 0);
    c.put('body2', 0, 0, 0, 1, 1 + br * 2);
    const [i, w] = c.facing(k, 0.5),
      lift = k * ss(-0.5, 0.5, Math.sin(t * 1.3 + 1)),
      hatX = 0.01,
      hatY = 1.71 + br + 0.13 * lift,
      tip = -0.05 * k - 0.24 * lift;
    c.put(['play', 'front2'][i], 0, 1.5 + br, (1 - k) * (0.03 * blow - 0.02), w * (1 + 0.012 * blow * Math.sin(t * 9)));
    c.put('horn', mx, my, r);
    c.put('hat2', hatX, hatY, tip + 0.02 * blow);
    const [lx, ly] = on(0.42),
      [p1, p2] = reach(-0.18, 1.38 + br, lx, ly - 0.02, UP, FORE, 1);
    c.chain('upL2', 'foreL2', -0.18, 1.38 + br, p1, p2, UP);
    // 右手：扶着吹嘴，换到帽檐上去
    const [rx, ry] = on(0.17),
      [q1, q2] = reach(0.18, 1.38 + br, rx, ry, UP, FORE, 1),
      [bx, by] = hang(hatX, hatY, 0.23, 0.01, tip),
      [v1, v2] = reach(0.18, 1.38 + br, bx, by, UP, FORE, -1);
    c.chain(
      'upR2',
      'foreR2',
      0.18,
      1.38 + br,
      mix(q1, v1, k),
      mix(q2 < 0 ? q2 + Math.PI * 2 : q2, v2 < 0 ? v2 + Math.PI * 2 : v2, k),
      UP,
    );
    return;
  }
  const f = (c.w / c.pace) * Math.PI,
    m = ss(0.62, 1.1, g),
    s = Math.sin(f) * m,
    [l1, l2, h] = stride(f, m, 0.4, 0.42, 0.38),
    q = ss(0.44, 0.8, g);
  c.root(c.w, h - 0.82, -0.02 * m, 0.5 + 0.5 * ss(0.44, 0.56, g));
  const a1 = -0.36 * s;
  c.chain('upR2', 'foreR2', -0.02, 1.37, a1, a1 + 0.2, UP);
  c.chain('thigh2', 'shin2', -0.01, 0.82, l2[0], l2[1], 0.4, true);
  c.chain('thigh2', 'shin2', 0, 0.82, l1[0], l1[1], 0.4, true);
  c.put('side2', 0, 0, 0.01 * s);
  c.put('play', 0.012, 1.5, 0.012 * s, -1);
  c.put('hat2', 0.02, 1.71, 0.02 + 0.012 * s, -1);
  const mx = mix(0.12, 0.44, q),
    my = mix(1.37, 1.32, q),
    r = mix(-0.3, -0.36, q) + 0.018 * Math.sin(f * 2) * m,
    [hx, hy] = hang(mx, my, -0.16, 0, r);
  c.put('horn', mx, my, r);
  const [b1, b2] = reach(0, 1.38, hx, hy, UP, FORE, -1);
  c.chain('upL2', 'foreL2', 0, 1.38, b1, b2, UP);
}
// 音符：一个接一个从喇叭口里出来，晃着往上，淡掉
function notes(c, t, blow) {
  if (c.g > 0.6) return;
  c.root(-2.42, 0.52);
  for (let i = 0; i < 4; i++) {
    const u = (t / 3.4 + i / 4) % 1,
      born = ((((t - u * 3.4) / 7) % 1) + 1) % 1, // 生出来的时候他在吹
      a = born > 0.05 && born < 0.74 ? ss(0, 0.12, u) * (1 - ss(0.6, 1, u)) * (1 - ss(0, 0.5, c.g)) : 0,
      x = -0.1 - 0.42 * u + 0.09 * Math.sin(u * 7 + i * 2);
    c.put(
      'note',
      x,
      0.05 + 1.5 * u ** 0.85,
      0.22 * Math.sin(u * 8 + i),
      (0.55 + 0.6 * u) * (i & 1 ? 1 : 0.86),
      0.55 + 0.6 * u,
      a,
    );
  }
}
function dog(c, t, g, k) {
  const pant = 0.6 + 0.4 * Math.sin(t * 11);
  if (g < 0.36) {
    const wag = Math.sin(t * (k > 0.3 ? 15 : 8)) * (k > 0.3 ? 0.3 : 0.2 * ss(-0.2, 0.5, Math.sin(t * 0.8))),
      down = ss(0.24, 0.36, g),
      [i, w] = turn(k, 0.5),
      tilt = i ? k * 0.26 * Math.sin(t * 1.15) ** 3 : 0.05 * Math.sin(t * 0.7);
    c.root(0.72, 0, 0, 1, 1 - 0.25 * down);
    c.put('dtail', 0.39, 0.06, wag);
    c.put('dsit', 0, 0, 0, 1, 1 + 0.006 * Math.sin(t * 2.7));
    c.put('keg', -0.085, 0.64, 0.05 * Math.sin(t * 1.7) + tilt * 0.4);
    if (i) {
      const X = -0.085,
        Y = 0.68;
      for (const d of [1, -1]) {
        const [x, y] = hang(X, Y, 0.137 * d * w, 0.22, tilt);
        c.put('dear', x, y, tilt + d * (0.05 + 0.1 * Math.abs(tilt)) + 0.3 * tick(t, 4.3, 0.4, d), d * w);
      }
      c.put('dfront', X, Y, tilt, w);
      const [x, y] = hang(X, Y, 0.003, 0.004, tilt);
      c.put('tongue', x, y, tilt, w, 0.75 + 0.4 * pant);
    } else c.put('dhead', -0.02, 0.7, tilt, w);
    return;
  }
  // 站起来，等他走过去，跟在后头
  const w = dogW(g, c),
    t0 = dogT(c),
    f = (w / (0.14 + 0.13 * c.vel)) * Math.PI,
    m = ss(t0, t0 + 0.3, g),
    up = hop(f * 2 + 0.6) * 0.03 * m,
    L = (n, x, d) => c.put(n, x, 0.38, 0.48 * Math.sin(f + d) * m, 1, 1 - 0.12 * hop(f + d + 1.5) * m);
  c.root(0.75 + w, up, 0, 1, 0.75 + 0.25 * ss(0.36, 0.46, g));
  c.put('dtail', -0.4, 0.52, -0.5 + 0.35 * Math.sin(t * 15), -1);
  L('dlegf', -0.27, Math.PI);
  L('dlegf', 0.29, 0);
  c.put('dwalk', 0, 0);
  L('dleg', -0.33, 0);
  L('dleg', 0.24, Math.PI);
  const look = (1 - ss(t0 - 0.4, t0, g)) * 0.14; // 他走过来的时候抬头看他
  c.put('keg', 0.44, 0.545, 0.12 * Math.sin(f * 2) * m);
  c.put('dhead', 0.385, 0.6, look + 0.05 * Math.sin(f * 2) * m, -1);
}
