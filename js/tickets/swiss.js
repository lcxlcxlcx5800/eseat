// 瑞士：海报上那样，大块的色、粗的线，到站的时刻放到最大。底下那道山，是这一趟忙闲的起伏
import { W, H, put, head, cover, paper, hm, cn, no, how, both, ledger, WHO } from './tools.js';
import kit from '../kits/swiss.js';
const RED = '#c8262c',
  K = '#17191f',
  PIC = 186,
  M = {
    night: { ink: '#fdf3d8', dim: '#b9cde6', line: 'rgba(220,226,240,.4)', hot: '#ff8f86', hill: '#0b1c40' },
    gold: { ink: '#2b1614', dim: '#7f4430', line: 'rgba(110,40,34,.4)', hot: RED, hill: '#8c1d20' },
    day: { ink: K, dim: '#565e6a', line: 'rgba(23,39,74,.32)', hot: RED, hill: '#1f4781' },
  };
// 忙闲：改文件最高，看东西最低，一处处堆起来
const busy = (t, n = 36) => {
  const d = Math.max(1, (t.t1 - t.t0) / 1000),
    P = Array(n).fill(0);
  for (const [s, k] of t.tl)
    for (let j = 0; j < n; j++)
      P[j] +=
        Math.exp(-(((j - Math.min(1, s / d) * (n - 1)) / 1.6) ** 2)) * (k === 'edit' ? 1 : k === 'read' ? 0.35 : 0.7);
  const m = Math.max(...P, 0.01);
  return P.map((v) => v / m);
};
const edge = (g) => {
  g.beginPath();
  g.roundRect(0, 0, W, H, 9);
};
export default {
  edge,
  art: (t) => ({ pap: `art/swiss/p_${t.mood}.webp` }),
  nip: [320, 15.5, 8],
  face(g, t, A) {
    const c = M[t.mood],
      x = PIC + 20,
      r = W - 18;
    paper(g, A.pap, 380);
    cover(g, A.pic, 0, 0, PIC, H, 0.12, 0.5);
    g.fillStyle = K;
    g.fillRect(PIC, 0, 3, H);
    g.fillStyle = RED;
    g.fillRect(PIC + 3, 0, W, 31);
    put(g, '冰川快车', x, 21.5, 15, '#fff', { ls: 0.14 });
    put(g, `${cn(t.leg)}车 E席`, r, 21.5, 15, '#fff', { a: 'r' });
    put(g, hm(t.t0), x, 56, 16, c.dim);
    put(g, t.project, x + 52, 56, 16, c.dim, { w: 130 });
    put(g, hm(t.t1), x - 2, 107, 54, c.ink, { bold: 0.9 });
    put(g, how(t.t1 - t.t0), r, 89, 13, c.dim, { a: 'r' });
    put(g, WHO[t.kind], r, 107, 13, c.dim, { a: 'r' });
    head(g, t.title, x, 139, 25, c.ink, { w: r - x, bold: 0.5, two: 0.66, drop: 6 });
    // 山：一段折线，迎光的一面再压一层
    const P = busy(t),
      X = (j) => PIC + 3 + ((W - PIC - 3) * j) / (P.length - 1),
      Y = (j) => H - 25 - 42 * P[j];
    g.beginPath();
    g.moveTo(PIC + 3, H);
    P.forEach((_, j) => g.lineTo(X(j), Y(j)));
    g.lineTo(W, H);
    g.closePath();
    g.fillStyle = c.hill;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = 'rgba(255,255,255,.16)';
    for (let j = 1; j < P.length - 1; j++)
      if (P[j] > P[j - 1] && P[j] >= P[j + 1] && P[j] > 0.2) {
        g.beginPath();
        g.moveTo(X(j), Y(j) - 1);
        g.lineTo(X(j) - 30 * P[j], Y(j) + 46 * P[j]);
        g.lineTo(X(j) + 3, Y(j) + 30 * P[j]);
        g.lineTo(X(j) - 3, Y(j) + 14 * P[j]);
        g.fill();
      }
    g.restore();
    put(g, both(t), x, H - 9.5, 12.8, '#fff');
    put(g, no(t.n), r, H - 9.5, 12.8, '#fff', { a: 'r' });
  },
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 380, [60, 90]);
    g.fillStyle = RED;
    g.fillRect(0, 0, 9, H);
    g.fillStyle = K;
    g.fillRect(9, 0, 2, H);
    ledger(g, t, {
      ...c,
      kit,
      x0: 28,
      // 平平整整的方块
      mark(g, k, x, y) {
        g.fillStyle = k === 'a' ? c.ink : k === 'd' ? c.hot : c.line;
        k === 'o' ? g.fillRect(x - 4, y - 0.6, 8, 1.2) : g.fillRect(x - 4.2, y - 4.6, 8.4, 9.2);
      },
    });
  },
};
