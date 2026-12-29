// 日本：撑红伞的人。平时慢慢捻着伞；你一凑近，她把伞斜到肩上，回过头来；
// 回了她，她收了伞，伞上的雪落下来，提着箱子往车门走，半路又回头看一眼
import map from './fuji.map.js';
import { mix, ss, gone, hang, turn } from '../act.js';

const OPEN = 1.274, // 张满的时候，伞骨和伞柄成七十三度
  LONG = 0.83; // 手到伞顶
export default {
  map,
  near: 3.6,
  wide: 0.7,
  long: 7,
  walk: (g, c) => gone(g, 0.92, 0.58, c.vel),
  pose(c) {
    const { t, g } = c,
      snow = c.sc.winter ? ss(45, 110, c.sc.wait) : 0,
      k = c.k * (1 - ss(0, 0.3, g)),
      br = Math.sin(t * 1.6) * 0.0035; // 喘气
    if (g < 0.82) {
      // ── 背影 ──
      const shut = ss(0.12, 0.62, g),
        spin = ss(0.66, 0.82, g), // 转身：先窄下去
        q = ss(0.12, 0.6, g);
      c.root(0, 0, 0.01 * Math.sin(t * 0.83) - 0.012 * k, 1 - 0.5 * spin);
      const hx = mix(0.085, 0.175, k),
        hy = 1.213 + 0.03 * q + br,
        // 平时伞搭在肩后；看你的时候往右一斜，露出脸来；收伞的时候举直
        ax = mix(mix(-0.02, 0.81, k), 0.2, q),
        ay = mix(mix(0.78, 0.49, k), 0.95, q),
        X = hx + ax * LONG,
        Y = hy + ay * LONG,
        sw = 0.05 * Math.sin(t * 0.9) + 0.05 * k;
      c.put('leg', -0.085, 0.5);
      c.put('leg', 0.06, 0.5);
      const [bx, by] = hang(-0.165, 1.32 + br, -0.165, -0.585, sw * 0.4);
      c.put('bag', bx, by, sw * 0.5);
      c.put('body', 0, 0, 0, 1, 1 + br);
      c.put('armL', -0.165, 1.32 + br, sw * 0.4);
      const [i, w] = c.facing(k, 0.45);
      c.put(['head', 'turn'][i], 0.004 - 0.012 * k, 1.452 + br, -0.05 * k, w);
      c.put('stick', hx, hy, Math.atan2(-ax, ay), 1, Math.hypot(ax, ay));
      c.put('armR', 0.15, 1.32 + br, mix(-0.26, 0.1, k) + 0.5 * q);
      c.brolly(X, Y, ax, ay, mix(OPEN, 0.09, shut), t * 0.42 - 2.4 * q, snow * (1 - ss(0.12, 0.34, g)));
    } else {
      // ── 侧身往右走 ──
      const f = (c.w / c.pace) * Math.PI,
        go = ss(0.92, 1.5, g),
        s = Math.sin(f) * go,
        spin = ss(0.82, 0.96, g),
        bob = (1 - Math.abs(Math.cos(f))) * -0.02 * go + br * (1 - go),
        look = ss(1.95, 2.15, g) * (1 - ss(2.75, 2.95, g)); // 回头看一眼
      c.root(c.w, bob, -0.02 * go, 0.5 + 0.5 * spin);
      c.leg('shin', f + Math.PI, go, 0, 0.5 - bob);
      // 远处那只手提着箱子
      const a1 = -0.3 * s,
        [bx, by] = hang(-0.015, 1.325, -0.01, -0.55, a1);
      c.put('bag', bx, by, a1 * 0.35);
      c.put('arm', -0.015, 1.325, a1);
      c.leg('shin', f, go, 0, 0.5 - bob);
      c.put('side', 0, 0, 0.012 * s);
      const [i, w] = turn(look);
      c.put(['face', 'turn'][i], 0.006, 1.452, 0.012 * s, w);
      // 近处这只手拿着收好的伞，伞尖朝下
      const down = ss(0.82, 1.15, g),
        a2 = 0.16 + 0.2 * s,
        [hx, hy] = hang(0, 1.325, -0.01, -0.55, a2),
        th = mix(1.2, -1.95 + 0.1 * s, down),
        ax = Math.cos(th) * 0.985,
        ay = Math.sin(th) * 0.985;
      c.put('stick', hx, hy, Math.atan2(-ax, ay), 1, 0.985);
      c.brolly(hx + ax * LONG, hy + ay * LONG, ax, ay, 0.09, 0.3, 0);
      c.put('arm', 0.0, 1.325, a2);
    }
    if (snow > 0.02 && g > 0.14 && g < 2.2) fall(c, g, snow);
  },
};
// 伞一收，托不住了：积着的雪一块块滑下来，后头跟着一片粉，落到地上扑起一层
const any = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function fall(c, g, snow) {
  c.root(0, 0);
  const C = c.sc.pal[14];
  for (let i = 0; i < 84; i++) {
    const big = i < 26, // 前头这些是整块的，两粒挨着才像一块
      n = big ? i >> 1 : i,
      two = big && i % 2,
      t0 = 0.13 + any(n, 1) * 0.22 + (big ? 0 : 0.04 + any(n, 2) * 0.1),
      e = g - t0;
    if (e < 0) continue;
    // 滑脱那一刻，伞还张着几成，伞顶在哪儿；从两边落，不砸着她
    const q = ss(0.12, 0.6, t0),
      al = mix(OPEN, 0.09, ss(0.12, 0.62, t0)),
      u = (any(n, 3) < 0.5 ? -1 : 1) * (0.38 + 0.62 * any(n, 4)),
      a = big ? 2.7 : 1 + 0.5 * any(n, 5),
      top = mix(1.86, 2.03, q) - Math.abs(u) * 0.7 * Math.cos(al) + (two ? 0.045 : 0),
      end = (Math.sqrt(0.06 + 4 * a * top) - 0.245) / (2 * a), // 几秒落地
      x =
        mix(0.07, 0.27, q) +
        u * 0.7 * Math.sin(al) +
        u * (big ? 0.14 : 0.4 * any(n, 6)) * Math.min(e, end) +
        (two ? 0.05 * (any(n, 7) - 0.5) * 2 : 0),
      s = big ? 0.08 + 0.085 * any(i, 8) : 0.022 + 0.034 * any(i, 8) ** 2;
    if (e < end) c.glow(x, top - 0.245 * e - a * e * e, s, s * (big ? 1.2 : 1), C, snow, 1);
    else {
      const v = (e - end) / (big ? 0.6 : 0.3);
      if (v < 1 && !two)
        c.glow(
          x + u * 0.1 * v,
          0.02 + 0.07 * v,
          s * (2 + 4 * v),
          s * (0.7 + 1.3 * v),
          C,
          snow * 0.65 * (1 - v) ** 1.4,
          1,
        );
    }
  }
}
