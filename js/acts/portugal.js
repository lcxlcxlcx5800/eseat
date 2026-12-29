// 葡萄牙：头顶一筐葡萄的姑娘，闭着眼哼歌；你一凑近，她睁开眼，从筐里摸一串递过来，公鸡伸长脖子打个鸣。
// 回了她，她丢一颗给公鸡，顶着筐走了。公鸡是陶的，底座上一蹦一蹦地跟着
import map from './portugal.map.js';
import { clamp, mix, ss, hop, gone, hang, reach } from '../act.js';

const UP = 0.235,
  FORE = 0.3,
  JUMP = 0.32, // 公鸡一蹦多久。等她走过去再跟上，一蹦多远看她走多快
  cockT = (c) => 0.5 + 1.75 / c.vel,
  cockAt = (g, c) => {
    const u = Math.max(0, g - cockT(c)) / JUMP,
      i = Math.floor(u),
      f = u - i;
    return u > 0
      ? [(i + ss(0.12, 0.88, f)) * c.vel * 0.38, Math.sin(clamp((f - 0.12) / 0.76) * Math.PI), f]
      : [0, 0, 0];
  };
export default {
  map,
  near: 3.6,
  long: 8,
  walk: (g, c) => gone(g, 0.5, 0.5, c.vel),
  mate: (g, c) => [0.94 + cockAt(g, c)[0], 0.44],
  last: (g, c) => Math.min(c.w - 0.5, 0.92 + cockAt(g, c)[0] - 0.65),
  pose(c) {
    const { t, g } = c,
      k = c.k * (1 - ss(0.12, 0.42, g)),
      br = Math.sin(t * 1.7) * 0.0035,
      blink = (t % 4.3) / 0.13 < 1;
    cock(c, t, g, k);
    if (g < 0.56) {
      const sway = Math.sin(t * 1.15) * (1 - 0.6 * k) * (1 - ss(0, 0.3, g)),
        hum = (1 - k) * Math.sin(t * 2.3),
        lean = 0.016 * sway,
        tilt = 0.035 * sway - 0.06 * k * Math.sin(t * 0.9 + 1);
      c.root(0, 0, lean, 1 - 0.5 * ss(0.4, 0.56, g));
      c.put('feet', 0, 0);
      c.put('skirt', 0, 1, -0.03 * Math.sin(t * 1.15 - 0.7) * (1 - 0.5 * k));
      c.put('apron', 0, 1, -0.045 * Math.sin(t * 1.15 - 1) * (1 - 0.5 * k));
      // 右手：扶着筐；从筐里摸一串，递过来
      const top = 1.47 + br,
        [bx, by] = hang(0, top, 0, 0.295, tilt), // 筐底
        [hx, hy] = hang(bx, by, 0.26, 0.1, tilt),
        u = 1 - k,
        px = u * u * hx + 2 * u * k * 0.56 + k * k * 0.5,
        py = u * u * hy + 2 * u * k * 1.62 + k * k * (1.3 + 0.012 * Math.sin(t * 2.4)),
        [r1, r2] = reach(0.165, 1.34 + br, px, py, UP, FORE, -1),
        give = ss(0.12, 0.42, k);
      c.put('bust', 0, 0, 0, 1, 1 + br);
      const [l1, l2] = reach(-0.165, 1.34 + br, -0.2, 1.045, UP, FORE, -1);
      c.chain('up', 'fore', -0.165, 1.34 + br, l1, l2, UP);
      c.put('head', 0, top, tilt);
      c.put(k > 0.4 && !blink ? 'open' : 'shut', 0, top + (k > 0.4 && blink ? 0.004 : 0), tilt);
      c.put('basket', bx, by, tilt + 0.012 * hum);
      if (give > 0) {
        const s = mix(0.4, 1, give);
        c.put(
          'bunch',
          px,
          py - 0.02,
          0.1 * Math.sin(t * 2.6) + 0.35 * Math.sin(c.n * 7) * Math.exp(-c.n * 1.8),
          s,
          s,
          give,
        );
      }
      c.chain('up', 'fore', 0.165, 1.34 + br, r1, r2, UP);
      // 丢一颗给公鸡
      const e = (g - 0.04) / 0.36;
      if (e > 0 && e < 1) {
        c.root(0, 0);
        c.put('grape', mix(0.5, 0.545, e), 1.2 + 1.25 * e - 1.62 * e * e, e * 5);
      }
      return;
    }
    const f = (c.w / (c.pace - 0.1)) * Math.PI,
      m = ss(0.5, 1, g),
      s = Math.sin(f) * m,
      bob = (1 - Math.abs(Math.cos(f))) * -0.014 * m;
    c.root(c.w, bob, -0.015 * m, 0.5 + 0.5 * ss(0.56, 0.68, g));
    const top = 1.47,
      tilt = 0.02 * Math.sin(f + 0.6) * m,
      [bx, by] = hang(-0.012, top, 0, 0.295, tilt),
      [hx, hy] = hang(bx, by, 0.2, 0.12, tilt),
      [r1, r2] = reach(0.0, 1.34, hx, hy, UP, FORE, -1);
    c.chain('up', 'fore', 0.0, 1.34, r1, r2, UP);
    for (const d of [Math.PI, 0]) {
      const a = 0.42 * Math.sin(f + d) * m,
        h = hop(f + d + Math.PI / 2) * 0.05 * m;
      c.put('foot', 0.01 + 0.36 * Math.sin(a), 0.3 + h - bob, a * 0.5 - h * 3);
    }
    c.put('skirt2', 0, 1, 0.05 * s, 1 + 0.05 * Math.abs(s), 1);
    c.put('bust2', 0, 0, 0.01 * s);
    c.put('head2', 0, top, tilt);
    c.put('basket', bx, by, tilt);
    const [l1, l2] = reach(-0.02, 1.34, 0.035, 1.05, UP, FORE, -1);
    c.chain('up', 'fore', -0.02, 1.34, l1 + 0.04 * s, l2, UP);
  },
};
function cock(c, t, g, k) {
  const [w, up, f] = cockAt(g, c),
    go = g > cockT(c),
    face = g < 0.7 ? 1 : -1, // 她一走就掉过头来
    flip = g > 0 ? 1 - 0.8 * Math.sin(clamp((g - 0.6) / 0.2) * Math.PI) : 1,
    land = go ? (1 - ss(0, 0.18, f)) * 0.08 : 0,
    p = ((t / 5.2) % 1) * 5.2, // 啄两下
    peck =
      (p < 1.1 ? Math.sin(p * 2 * Math.PI * (2 / 1.1) - Math.PI / 2) * 0.5 + 0.5 : 0) *
      (1 - ss(0, 0.2, Math.max(k, g))),
    q = c.n % 7,
    crow = k * ss(0.22, 0.4, q) * (1 - ss(1.35, 1.6, q)),
    gulp = g > 0.3 && g < 0.62 ? Math.sin(((g - 0.3) / 0.32) * Math.PI) : 0,
    r = 1.08 * peck - 0.5 * crow - 0.35 * gulp + 0.04 * Math.sin(t * 1.3) + (go ? 0.14 * (0.5 - up) : 0),
    sh = crow * 0.03 * Math.sin(t * 38); // 打鸣的时候发颤
  c.root(
    0.92 + w,
    0.13 * up,
    go ? -0.1 * Math.sin(f * Math.PI * 2) * 0.8 : 0.03 * crow,
    face * flip,
    1 - land + 0.03 * up,
  );
  c.put(
    'rtail',
    0.1,
    0.46,
    0.05 * Math.sin(t * 1.9) + 0.12 * crow - 0.12 * up + (go ? 0.1 * Math.sin(f * 12) * (1 - up) : 0),
  );
  c.put('rbody', 0, 0);
  const y = 0.58 + 0.03 * crow;
  c.put('rhead', -0.13, y, r + sh, 1, 1 + 0.1 * crow);
  const [x1, y1] = hang(-0.13, y, -0.19, 0.325 * (1 + 0.1 * crow), r + sh);
  c.put('beak', x1, y1, r + sh - 0.42 * crow * (0.75 + 0.25 * Math.sin(t * 38)));
}
