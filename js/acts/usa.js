// 美国：穿风衣的旅人和他的狗。风一直吹着围巾；你一凑近，他回过头，抬抬帽檐，狗歪着头看你；
// 回了他，狗先跑，他提着红箱子跟上
import map from './usa.map.js';
import { mix, ss, hop, gone, hang, turn, reach } from '../act.js';

export default {
  map,
  near: 3.6,
  wide: 0.75,
  long: 7,
  walk: (g, c) => gone(g, 0.6, 0.5, c.vel),
  mate: (g, c) => [0.64 + gone(g, 0.42, 0.35, c.vel * 1.3), 0.4],
  pose(c) {
    const { t, g } = c,
      k = c.k * (1 - ss(0, 0.28, g)),
      br = Math.sin(t * 1.5) * 0.0035,
      gust = 0.7 + 0.3 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1);
    dog(c, t, g, k);
    // 围巾：两截，后一截慢半拍。d是-1就往左飘
    const scarf = (x, y, d = 1) => {
      const w = t * 7.4,
        r1 = (0.1 + 0.26 * Math.sin(w)) * gust + 0.08,
        r2 = (0.42 * Math.sin(w - 1.2) - 0.1) * gust,
        [ex, ey] = hang(x, y, 0.222 * d, 0.01, r1 * d);
      c.put('tail', ex, ey, r2 * d, 0.86 * d, 0.9);
      c.put('tail', x, y, r1 * d, d);
    };
    if (g < 0.44) {
      const spin = ss(0.3, 0.44, g),
        lift = k * (0.5 + 0.5 * ss(-0.3, 0.3, Math.sin(t * 1.9))), // 抬一抬，再抬一抬
        sw = 0.02 * Math.sin(t * 1.1);
      c.root(0, 0, 0.007 * Math.sin(t * 0.7), 1 - 0.5 * spin);
      c.put('leg', -0.11, 0.52);
      c.put('leg', 0.1, 0.52);
      const [bx, by] = hang(-0.205, 1.4 + br, -0.265, -0.6, sw);
      c.put('case', bx, by, sw * 0.6);
      c.put('coat', 0, 0, 0, 1, 1 + br);
      c.put('armL', -0.205, 1.4 + br, sw);
      scarf(0.1, 1.5 + br);
      c.put('wrap', 0, 1.47 + br);
      const [i, w] = turn(k, 0.5),
        up = 0.045 * lift,
        tip = -0.05 * k - 0.1 * lift;
      c.put(['head', 'turn'][i], 0, 1.55 + br - 0.012 * k, -0.05 * k, w);
      c.put('hat', -0.012 * k, 1.7 + br - 0.012 * k + up, tip);
      // 右手：平时垂着，抬起来捏住帽檐，胳膊肘朝外
      const [hx, hy] = hang(-0.012 * k, 1.7 + br - 0.012 * k + up, 0.3, 0.0, tip),
        [u, v] = reach(0.2, 1.4 + br, hx, hy, 0.27, 0.3, -1),
        r1 = mix(0.38, u, k) + sw,
        [ex, ey] = hang(0.2, 1.4 + br, 0, -0.27, r1);
      c.put('up', 0.2, 1.4 + br, r1);
      c.put('fore', ex, ey, mix(-0.04, v + Math.PI * 2, k ** 1.4));
    } else {
      const f = (c.w / c.pace) * Math.PI,
        go = ss(0.6, 1.1, g),
        s = Math.sin(f) * go,
        bob = (1 - Math.abs(Math.cos(f))) * -0.02 * go;
      c.root(c.w, bob, -0.03 * go, 0.5 + 0.5 * ss(0.44, 0.56, g));
      const a1 = -0.34 * s,
        [bx, by] = hang(-0.02, 1.38, 0.015, -0.57, a1);
      c.put('case', bx, by, a1 * 0.4);
      c.put('up', -0.02, 1.38, a1);
      const [e, h] = hang(-0.02, 1.38, 0, -0.27, a1);
      c.put('fore', e, h, a1);
      c.leg('shin', f + Math.PI, go, 0, 0.52 - bob);
      c.leg('shin', f, go, 0, 0.52 - bob);
      scarf(-0.09, 1.47, -1);
      c.put('side', 0, 0, 0.012 * s);
      c.put('face', 0.012, 1.55, 0.012 * s);
      c.put('hat', 0.024, 1.7, 0.035 + 0.012 * s);
      const a2 = 0.42 * s,
        [x2, y2] = hang(0, 1.38, 0, -0.27, a2);
      c.put('fore2', x2, y2, a2 + 0.2 + 0.22 * hop(f) * go);
      c.put('up2', 0, 1.38, a2);
    }
  },
};
function dog(c, t, g, k) {
  const wag =
    Math.sin(t * (k > 0.3 || g > 0 ? 17 : 11)) * (k > 0.3 || g > 0 ? 0.42 : 0.24 * ss(-0.2, 0.5, Math.sin(t * 0.9)));
  if (g < 0.3) {
    // 坐着：抬头看他；你来了，转过脸，歪一下，再歪一下
    const down = ss(0.2, 0.3, g);
    c.root(0.62, 0, 0, 1, 1 - 0.28 * down);
    c.put('dtail', 0.21, 0.07, wag);
    c.put('dsit', 0, 0, 0, 1, 1 + 0.006 * Math.sin(t * 3.1));
    const [i, w] = turn(k, 0.5),
      tilt = k * 0.34 * Math.sin(t * 1.3) ** 3;
    c.put(['dhead', 'dhead2'][i], i ? -0.055 : -0.06, 0.53, i ? tilt : 0.05 * Math.sin(t * 0.8), w);
  } else {
    // 站起来，朝右一溜小跑
    const w = gone(g, 0.42, 0.35, c.vel * 1.3),
      f = (w / (0.12 + 0.13 * c.vel)) * Math.PI,
      go = ss(0.42, 0.75, g),
      up = hop(f * 2 + 0.6) * 0.035 * go;
    c.root(0.66 + w, up, 0, 1, 0.72 + 0.28 * ss(0.3, 0.4, g));
    const L = (n, x, d) => c.put(n, x, 0.36, 0.55 * Math.sin(f + d) * go, 1, 1 - 0.14 * hop(f + d + 1.5) * go);
    L('dlegf', -0.235, Math.PI);
    L('dlegf', 0.225, 0);
    c.put('dtail', -0.3, 0.45, -0.75 + wag, -1);
    c.put('dstand', 0, 0);
    L('dleg', -0.27, 0);
    L('dleg', 0.19, Math.PI);
    c.put('dhead', 0.31, 0.56, 0.06 * Math.sin(f * 2), -1);
  }
}
