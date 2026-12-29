// 中国：骑水牛的牧童。平时吹着笛子，牛甩甩尾巴、动动耳朵，挑着的鱼灯自己游；你一凑近，他放下笛子冲你招手，
// 牛也正过脸来。回了他，他不上车：又把笛子横起来，骑着牛跟着车走，送你一程
import map from './china.map.js';
import { mix, ss, gone, hang, turn, tick } from '../act.js';

const STEP = 0.52;
export default {
  map,
  near: 3.6,
  long: 0.7, // 起步就让车开
  after: 3.4, // 送上一程再说
  walk: (g) => -gone(g, 0.3, 0.8, 1.15),
  pose(c) {
    const { t, g, w } = c,
      k = c.k * (1 - ss(0, 0.5, g)),
      f = (-w / STEP) * Math.PI,
      m = ss(0.3, 1.1, g),
      bob = 0.012 * m * Math.sin(f * 2),
      br = 0.004 * Math.sin(t * 1.1);
    c.root(w, 0);
    // 四条腿，对角的一起迈
    const leg = (n, x, y, d) => {
      const s = Math.sin(f + d) * m;
      c.put(n, x, y + bob, 0.27 * s, 1, 1 - 0.09 * Math.max(0, -Math.cos(f + d)) * m);
    };
    leg('legfa', -0.4, 0.7, Math.PI * 0.75);
    leg('leghb', 0.72, 0.7, Math.PI * 0.25);
    c.root(w, bob, 0.008 * m * Math.sin(f));
    c.put('tail', 1.22, 1.12, 0.16 * Math.sin(t * 1.3) + 0.5 * tick(t, 4.1, 0.9));
    c.put('body', 0, 0, 0, 1, 1 + br);
    c.root(w, 0);
    leg('legfb', -0.6, 0.74, 0);
    leg('legha', 0.98, 0.84, Math.PI * 1.5);
    c.root(w, bob, 0.008 * m * Math.sin(f));
    // 牛头：低着，隔一阵再低一低；看你的时候抬起来，正过脸
    const dip = ss(0.3, 0.8, Math.sin(t * 0.43)) * (1 - k) * (1 - m),
      r = 0.02 * Math.sin(t * 1.05) + 0.14 * dip - 0.1 * k + 0.05 * m * Math.sin(f + 0.6),
      [nx, ny] = hang(-0.7, 1.2, -0.32, 0.06, r),
      ear = 0.5 * tick(t, 3.3, 0.45),
      [i, s] = turn(k, 0.5);
    c.put('neck', -0.7, 1.2, r);
    if (i) c.put('nfront', nx - 0.02, ny + 0.02, 0.05 * k * Math.sin(t * 1.1 + 1) + 0.12 * ear, s);
    else {
      const q = r + 0.05 * dip;
      c.put('head', nx, ny, q, s);
      if ((t + 1) % 4.7 < 0.16) c.put('lid', ...hang(nx, ny, -0.215 * s, -0.075, q), q, s);
      c.put('ear', ...hang(nx, ny, 0.07 * s, 0.07, q), q + ear, s);
    }
    c.put('rein', 0, 0, 0, 1, 1, 1 - ss(0.3, 0.5, k));
    // 牧童，跟着牛背一颠一颠
    const sway = 0.022 * Math.sin(t * 1.35) * (1 - k) + 0.03 * m * Math.sin(f + 1);
    c.root(w, bob + br, sway);
    const pr = 0.02 * Math.sin(t * 0.9) + 0.03 * m * Math.sin(f * 2 + 0.5),
      [px, py] = hang(0.1, 1.4, 1.02, 1.31, pr),
      fr = 0.09 * Math.sin(t * 1.6) + 0.1 * m * Math.sin(f - 0.4),
      swim = Math.sin(t * (k > 0.3 ? 6.5 : 3.6));
    c.put('pole', 0.1, 1.4, pr);
    c.put(
      'fisht',
      ...hang(px, py, 0.158, -0.37, fr),
      fr + 0.14 * swim,
      0.86 + 0.16 * Math.cos(t * (k > 0.3 ? 6.5 : 3.6)),
    );
    c.put('fish', px, py, fr);
    c.put('shin', 0.06, 1.42, 0.07 * Math.sin(t * 1.9) + 0.08 * m * Math.sin(f));
    // 招手的那只胳膊，平时在身后头
    if (k > 0.02)
      c.put(
        'wave',
        0.2,
        1.86,
        mix(-2.9, -0.42 + 0.3 * Math.sin(t * 7.5) * (0.4 + 0.6 * ss(-0.3, 0.5, Math.sin(t * 1.5))), k),
      );
    c.put('sash', 0.28, 1.64, 0.1 * Math.sin(t * 2.1) + 0.12 * m * Math.sin(f - 1));
    c.put('shirt', 0.08, 1.46);
    const [h, hw] = turn(k, 0.5),
      hr = h ? 0.09 * k * Math.sin(t * 1.2) : 0.04 * Math.sin(t * 1.35 + 0.6);
    c.put(['bhead', 'bface'][h], -0.04, 2.0, hr, hw);
    if (h && (t + 2) % 3.9 < 0.14) c.put('wink', -0.04, 2.0, hr, hw);
    c.put('arm', 0, 1.88, mix(0.012 * Math.sin(t * 3.1), 0.95, k));
  },
};
