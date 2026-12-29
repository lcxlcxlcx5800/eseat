// 法国：背画架的画家和驮薰衣草的毛驴。平时他看着花田；你一凑近，他转过身，把刚画完的那幅举到胸前给你看，
// 毛驴也探过脸来。回了他，他夹着画走了，毛驴不上车：等他走远，扭头就吃自己筐里的薰衣草
import map from './france.map.js';
import { mix, ss, gone, hang, turn, reach, stride, tick } from '../act.js';

const UP = 0.255,
  FORE = 0.255;
export default {
  map,
  near: 3.6,
  wide: 0.75,
  long: 7,
  walk: (g, c) => gone(g, 0.5, 0.5, c.vel),
  pose(c) {
    const { t, g } = c,
      k = c.k * (1 - ss(0, 0.3, g)),
      br = Math.sin(t * 1.5) * 0.0035;
    donkey(c, t, g, k);
    const scarf = (x, y, d) => {
      const w = t * 4.6,
        r1 = 0.16 + 0.16 * Math.sin(w),
        [ex, ey] = hang(x, y, 0.225 * d, 0, r1 * d);
      c.put('scarf', ex, ey, (0.26 * Math.sin(w - 1.2) + 0.1) * d, 0.84 * d, 0.9);
      c.put('scarf', x, y, r1 * d, d);
    };
    if (g < 0.44) {
      // 整个人转过来：背着的画架跟着转到身后去
      const [i, w] = c.facing(k, 0.42),
        sw = 0.03 * Math.sin(t * 1.1) * (1 - k),
        s = br + 0.004 * Math.sin(t * 0.7),
        px = mix(-0.455, 0, k),
        py = mix(0.875, 1.4, k) + 0.008 * k * Math.sin(t * 1.9),
        tilt = sw + 0.05 * k * Math.sin(t * 1.3);
      c.root(0, 0, 0.005 * Math.sin(t * 0.7), w * (1 - 0.5 * ss(0.3, 0.44, g)));
      if (i) c.put('easel', 0, br, 0, -1);
      c.put('legs', 0, 0);
      if (!i) back('R');
      c.put('body', 0, 0, 0, 1, 1 + br);
      if (!i) c.put('easel', 0, br);
      c.put(['back', 'front'][i], 0, 1.5 + s, 0.04 * k * Math.sin(t * 1.1));
      // 两只手：左手提着画，右手捏着笔；举起来的时候一边扶一只
      const [ax, ay] = hang(px, py, -0.31, -0.3, tilt),
        [bx, by] = hang(px, py, 0.31, -0.3, tilt),
        L = reach(-0.205, 1.38 + br, mix(-0.455, ax, k), mix(0.875, ay, k), UP, FORE, -1);
      c.put('pic', px, py, tilt);
      c.chain('upL', 'foreL', -0.205, 1.38 + br, L[0], L[1], UP);
      if (i) back('R');
      function back(n) {
        const [r1, r2] = reach(
            0.205,
            1.38 + br,
            mix(0.26, px + 0.31, k),
            mix(0.9, py - 0.3, k) + 0.012 * Math.sin(t * 1.3),
            UP,
            FORE,
            1,
          ),
          [ex, ey] = hang(0.205, 1.38 + br, 0, -UP, r1),
          [hx, hy] = hang(ex, ey, 0, -FORE, r2);
        c.put('pens', hx, hy, r2 + 0.1 - 0.5 * k);
        c.chain('up' + n, 'fore' + n, 0.205, 1.38 + br, r1, r2, UP);
      }
    } else {
      const f = (c.w / c.pace) * Math.PI,
        m = ss(0.5, 1, g),
        s = Math.sin(f) * m,
        [l1, l2, h] = stride(f, m, 0.4, 0.42),
        a1 = -0.38 * s,
        a2 = 0.1 * s + 0.04;
      c.root(c.w, h - 0.82, -0.02 * m, 0.5 + 0.5 * ss(0.44, 0.56, g));
      c.put('easel2', -0.16, 1.2, 0.02 * s);
      const [ex, ey] = hang(-0.02, 1.37, 0, -UP, a1),
        [px, py] = hang(ex, ey, 0, -FORE, a1 + 0.25);
      c.put('pens', px, py, a1 + 0.5);
      c.chain('upR', 'foreR', -0.02, 1.37, a1, a1 + 0.25, UP);
      c.chain('thigh', 'shin', -0.01, 0.82, l2[0], l2[1], 0.4, true);
      c.chain('thigh', 'shin', 0, 0.82, l1[0], l1[1], 0.4, true);
      scarf(-0.1, 1.49, -1);
      c.put('side', 0, 0, 0.01 * s);
      c.put('face', 0.012, 1.5, 0.012 * s);
      const [hx, hy] = hang(...hang(0, 1.38, 0, -UP, a2), 0, -FORE, a2 + 0.06);
      c.put('pic', hx, hy, 0.08 * Math.sin(f - 0.7) * m);
      c.chain('upL', 'foreL', 0, 1.38, a2, a2 + 0.06, UP);
    }
  },
};
function donkey(c, t, g, k) {
  c.root(0, 0);
  const w = c.w,
    eat = ss(1.15, 1.75, w), // 人走远了
    lift = eat * ss(-0.1, 0.5, Math.sin(g * 1.7 - 3.6)), // 叼一枝，抬起头来嚼
    chew = eat * Math.sin(t * 11),
    sniff = (1 - eat) * (1 - k) * ss(0.2, 0.8, Math.sin(t * 0.55)),
    r = 0.13 * sniff + 0.012 * Math.sin(t * 0.9) - 0.98 * eat + 0.26 * lift,
    [nx, ny] = hang(0.98, 0.9, -0.28, 0.36, r),
    f1 = 0.4 * tick(t, 3.1, 0.45),
    f2 = 0.4 * tick(t, 3.9, 0.45, 1.6);
  c.put('dtail', 1.77, 0.94, 0.1 * Math.sin(t * 1.6) + 0.5 * tick(t, 4.7, 0.8, 2));
  c.put('donk', 0, 0);
  const side = (d, sx) => {
    const q = d * (0.05 * Math.sin(t * 0.7) - 0.12 * sniff) + (d < 0 ? 0.1 + 0.42 * lift + 0.05 * chew : 0),
      ear = (n, x, y, e) => c.put(n, ...hang(nx, ny, x * d * Math.abs(sx), y, q), q + e * d, sx * d);
    if (lift > 0.3 && d < 0)
      c.put('sprig', ...hang(nx, ny, 0.27, -0.27, q), q - 0.5 + 0.12 * chew, 1, 1, ss(0.3, 0.5, lift));
    ear('ear2', 0.11, 0.07, f2);
    ear('ear1', -0.005, 0.1, f1);
    c.put('dhead', nx, ny, q, sx * d);
  };
  c.put('neck', 0.98, 0.9, r);
  if (eat > 0) {
    const [i, s] = turn(eat, 0.4);
    side(i ? -1 : 1, s);
  } else {
    const [i, s] = turn(k, 0.5);
    if (!i) return side(1, s);
    const q = 0.08 * k * Math.sin(t * 1.15 + 1),
      x = nx - 0.05,
      y = ny - 0.02;
    c.put('ear1', ...hang(x, y, -0.07 * s, 0.13, q), q + 0.42 + f1, s);
    c.put('ear1', ...hang(x, y, 0.07 * s, 0.13, q), q - 0.42 - f2, -s);
    c.put('dfront', x, y, q, s);
  }
}
