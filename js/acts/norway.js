// 挪威：提马灯的人和他的驯鹿。平时他看着峡湾，驯鹿隔一阵拱一下他的手套；你一凑近，他转过来举高马灯照一照你，
// 驯鹿也正过脸来。回了他，他拍拍驯鹿的脖子走了，驯鹿不上车，扭着头一直看他
import map from './norway.map.js';
import { mix, ss, gone, hang, turn, reach, stride, tick } from '../act.js';

const UP = 0.255,
  FORE = 0.25; // 肘到手
export default {
  map,
  near: 3.6,
  wide: 0.75,
  long: 7,
  walk: (g, c) => gone(g, 0.5, 0.5, c.vel),
  mate: () => [1.28, 0.72],
  pose(c) {
    const { t, g } = c,
      k = c.k * (1 - ss(0, 0.3, g)),
      br = Math.sin(t * 1.5) * 0.0035,
      u = (t / 9) % 1,
      nz = ss(0.5, 0.6, u) * (1 - ss(0.84, 0.95, u)) * (1 - ss(0, 0.4, Math.max(k, g))), // 拱手套
      poke = nz * Math.sin(t * 7) ** 2,
      go = g < 0 ? 0 : c.w;
    const [bx, by] = deer(c, t, g, k, nz, poke, go);
    const scarf = (x, y, d) => {
      const w = t * 5.2,
        r1 = 0.02 + 0.2 * Math.sin(w),
        r2 = 0.34 * Math.sin(w - 1.2) - 0.06,
        [ex, ey] = hang(x, y, 0.222 * d, 0, r1 * d);
      c.put('tail', ex, ey, r2 * d, 0.86 * d, 0.9);
      c.put('tail', x, y, r1 * d, d);
    };
    // 缰绳：两头都牵着的时候绷在中间，松了手就荡下去
    const rope = (hx, hy) => {
      const drop = ss(0.02, 0.4, g),
        a0 = Math.atan2(0.08, -0.27),
        a = mix(Math.atan2(hy - by, hx - bx), Math.PI * 1.5 + 0.3 * Math.sin(g * 9) * Math.exp(-g * 2.2), drop);
      c.put('rope', bx, by, (a < 0 ? a + Math.PI * 2 : a) - a0, mix(Math.hypot(hx - bx, hy - by) / 0.282, 0.8, drop));
    };
    if (g < 0.44) {
      const sw = 0.07 * Math.sin(t * 1.25) * (1 - 0.6 * k),
        lean = 0.006 * Math.sin(t * 0.7);
      // 牵绳的手
      c.root(0, 0, 0);
      const h2 = [0.415 - 0.02 * poke, 0.88 + 0.03 * poke];
      rope(...h2);
      c.root(0, 0, lean, 1 - 0.5 * ss(0.3, 0.44, g));
      c.put('legs', 0, 0);
      const [p1, p2] = reach(0.205, 1.38 + br, ...h2, UP, FORE, 1);
      c.chain('upR', 'foreR', 0.205, 1.38 + br, p1, p2, UP);
      c.put('body', 0, 0, 0, 1, 1 + br);
      // 提灯的手：抬到脸旁边
      const lx = mix(-0.455, -0.5, k),
        ly = mix(0.975, 1.74, k) + 0.012 * k * Math.sin(t * 2.1),
        [q1, q2] = reach(-0.205, 1.38 + br, lx - 0.1 * Math.sin(k * 3), ly, UP, FORE, -1 + 2 * ss(0.35, 0.65, k)),
        [ex, ey] = hang(-0.205, 1.38 + br, 0, -UP, q1),
        [hx, hy] = hang(ex, ey, 0, -FORE, q2);
      c.chain('upL', 'foreL', -0.205, 1.38 + br, q1, q2, UP);
      c.put('lamp', hx, hy, sw - 0.02 * c.v);
      scarf(0.1, 1.49 + br, 1);
      const [i, w] = c.facing(k, 0.5);
      c.put(['back', 'front'][i], 0, 1.5 + br, 0.03 * k * Math.sin(t * 1.1), w);
      shine(c, hx, hy - 0.33, k);
    } else {
      const f = (c.w / c.pace) * Math.PI,
        m = ss(0.5, 1, g),
        s = Math.sin(f) * m,
        [l1, l2, h] = stride(f, m, 0.4, 0.42),
        pat = ss(0.02, 0.2, c.w) * (1 - ss(0.62, 0.86, c.w));
      c.root(0, 0, 0);
      rope(0, 0);
      c.root(c.w, h - 0.82, -0.02 * m, 0.5 + 0.5 * ss(0.44, 0.56, g));
      // 远处的手把灯举在前头照路
      const [q1, q2] = reach(-0.02, 1.37, 0.4, 1.3 + 0.012 * s, UP, FORE, -1);
      c.put('lamp', 0.4, 1.3 + 0.012 * s, 0.1 * Math.sin(f - 0.8) * m + 0.08 * Math.sin(t * 2));
      c.chain('upR', 'foreR', -0.02, 1.37, q1, q2, UP);
      c.chain('thigh', 'shin', -0.01, 0.82, l2[0], l2[1], 0.4, true);
      c.chain('thigh', 'shin', 0, 0.82, l1[0], l1[1], 0.4, true);
      scarf(-0.1, 1.49, -1);
      c.put('side', 0, 0, 0.01 * s);
      c.put('face', 0.012, 1.5, 0.012 * s);
      // 近处的手：路过的时候在驯鹿脖子上拍两下
      const [a1, a2] = reach(0, 1.38, 0.66 - c.w, 1.13 + 0.035 * Math.abs(Math.sin(g * 14)), UP, FORE, -1),
        b1 = -0.36 * s;
      c.chain('upL', 'foreL', 0, 1.38, mix(b1, a1, pat), mix(b1 + 0.22, a2, pat), UP);
      shine(c, 0.4, 0.97, 0);
    }
  },
};
// 灯光落在人身上的一团暖
function shine(c, x, y, k) {
  const N = c.sc.night;
  if (N > 0.05) c.glow(x, y, 0.9 + 0.5 * k, 0.9 + 0.5 * k, c.sc.pal[20], N * (0.2 + 0.16 * k));
}
function deer(c, t, g, k, nz, poke, w) {
  c.root(0.02, 0, 0);
  const past = ss(0.62, 0.95, w), // 他走过去了：扭头看
    r =
      0.3 * nz + 0.07 * poke - 0.1 * k + 0.1 * ss(0.05, 0.3, w) * (1 - past) - 0.52 * past + 0.012 * Math.sin(t * 0.9),
    [nx, ny] = hang(0.9, 0.86, -0.26, 0.34, r),
    wag = 0.5 * tick(t, 3.7, 0.5);
  c.put('dtail', 1.68, 0.96, wag);
  c.put('deer', 0, 0, 0, 1, 1 + 0.004 * Math.sin(t * 1.9));
  const ear = 0.5 * tick(t, 2.9, 0.4, 1),
    side = (d, sx = 1) => {
      const q = d * (0.1 * nz + 0.05 * Math.sin(t * 0.6)) + (g > 0 ? 0.04 * Math.sin(t * 5) : 0);
      c.put('dhead', nx, ny, q, sx * d);
      const [x, y] = hang(nx, ny, 0.02 * d, 0.09, q);
      c.put('ear', x, y, q + ear * d, sx * d);
    };
  c.put('neck', 0.9, 0.86, r);
  if (past > 0) {
    const [i, s] = turn(past, 0.4);
    side(i ? -1 : 1, s);
  } else {
    const [i, s] = turn(k, 0.5);
    if (i) c.put('dfront', nx - 0.03, ny + 0.02, 0.09 * k * Math.sin(t * 1.2 + 1) + ear * 0.12, s);
    else side(1, s);
  }
  return hang(0.92, 0.86, -0.2, -0.06, r); // 缰绳拴在哪儿
}
