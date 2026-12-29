// 中国：照高铁车票的摆法，写在笺纸上。红杠是老硬板票的规矩，一道快车，两道特快，慢车没有；
// 右下角本该印二维码的地方，是一方徽州漏窗，一趟一个样
import { W, H, put, head, melt, paper, rule, hm, pad, dice, how, did, sent, ledger, WHO } from './tools.js';
import kit from '../kits/china.js';
const RED = '#b5371f',
  M = {
    night: {
      ink: '#eaf0e8',
      dim: '#a9c0c0',
      line: 'rgba(168,196,200,.42)',
      hot: '#ff9d78',
      no: '#ff8a66',
      press: -0.4,
    },
    gold: { ink: '#2a2022', dim: '#73543f', line: 'rgba(92,60,38,.4)', hot: RED, no: RED, press: 0.5 },
    day: { ink: '#22292c', dim: '#5f6a68', line: 'rgba(64,92,98,.38)', hot: RED, no: RED, press: 0.7 },
  };
// 漏窗：砖条搭的，横竖都对称
function lattice(g, x, y, a, seed, ink) {
  const R = dice(seed),
    n = 9,
    u = a / n,
    to = (i, d) => Math.min(4.5, i + d),
    go = (i, j, k, l) => {
      for (const [p, q, r, s] of [
        [i, j, k, l],
        [j, i, l, k],
      ])
        for (const [fx, fy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          g.moveTo((fx ? n - p : p) * u, (fy ? n - q : q) * u);
          g.lineTo((fx ? n - r : r) * u, (fy ? n - s : s) * u);
        }
    };
  g.save();
  g.translate(x, y);
  g.strokeStyle = ink;
  g.lineWidth = u * 0.42;
  g.beginPath();
  g.rect(u * 0.2, u * 0.2, a - u * 0.4, a - u * 0.4);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const v = R();
      if (j < i) continue;
      if (v < 0.42) go(i, j, to(i, 1), j);
      else if (v < 0.74) go(i, j, i, to(j, 1));
    }
  g.stroke();
  g.restore();
}
// 一笔：起头重，收尾飞出去
const stroke = (g, x0, y0, x1, y1, w, ink) => {
  g.beginPath();
  g.moveTo(x0, y0 - w * 0.5);
  g.quadraticCurveTo(x0 - w, y0, x0, y0 + w * 0.5);
  g.lineTo(x1, y1 + w * 0.12);
  g.lineTo(x1, y1 - w * 0.12);
  g.closePath();
  g.fillStyle = ink;
  g.fill();
};
export default {
  art: (t) => ({ pap: `art/china/p_${t.mood}.webp` }),
  nip: [205, H - 1.5, 10],
  face(g, t, A) {
    const c = M[t.mood],
      x = 229,
      r = W - 18,
      d = new Date(t.t0),
      pace = t.steps / Math.max(1, (t.t1 - t.t0) / 6e4);
    paper(g, A.pap, 420);
    melt(g, A, 0, 236, [236, 142], 0.44);
    put(g, `E${pad(t.n, 6)}`, 16, 27, 16.5, c.no, { ls: 0.06 });
    put(g, '自', x, 25, 10.6, c.dim);
    put(g, t.project, x, 46, 17, c.ink, { w: 78, press: c.press });
    // 两站当中那支箭，一笔拖过去
    const y = 41.5;
    g.strokeStyle = c.ink;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + 88, y);
    g.quadraticCurveTo(x + 130, y - 1.5, r - 7, y);
    g.stroke();
    g.beginPath();
    g.moveTo(r, y);
    g.lineTo(r - 11, y - 3.6);
    g.quadraticCurveTo(r - 7, y, r - 11, y + 3.2);
    g.fillStyle = c.ink;
    g.fill();
    put(g, `E${pad(t.leg)}${pad(t.n % 100)}次`, (x + 88 + r) / 2, y - 6, 15, c.ink, { a: 'c' });
    put(g, '至', x, 66, 10.6, c.dim);
    head(g, t.title, x, 103, 30, c.ink, { w: r - x, ls: 0.05, press: c.press, bold: 0.35, drop: 1 });
    g.globalAlpha = 0.9;
    for (let i = pace > 1.2 ? 2 : pace > 0.5 ? 1 : 0; i--;)
      stroke(g, W + 4, 114.5 + i * 4.6, x - 26 - i * 14, 114.5 + i * 4.6, 2.5, RED);
    g.globalAlpha = 1;
    put(g, `${d.getFullYear()}年${pad(d.getMonth() + 1)}月${pad(d.getDate())}日 ${hm(t.t0)}开`, x, 140, 13.8, c.ink);
    put(g, `${pad(t.leg)}车 E席 靠窗`, x, 162, 13.8, c.ink);
    put(g, WHO[t.kind], r, 162, 12.6, c.dim, { a: 'r' });
    put(g, `行${how(t.t1 - t.t0)}，${hm(t.t1)}到`, x, 184, 12.6, c.dim, { w: 130 });
    put(g, [did(t), sent(t)].filter(Boolean).join('，'), x, 203, 12.6, c.dim, { w: 130 });
    put(g, '限乘当日当次车', x, 222, 10.8, c.dim, { ls: 0.12 });
    lattice(g, r - 51, 173, 51, t.n + t.title, c.ink);
  },
  // 背面是一页账：朱丝栏，数目用朱笔点过
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 420, [120, 60]);
    g.globalAlpha = 0.5;
    g.strokeStyle = RED;
    for (const [i, w] of [[9, 1.3], [12.5, 0.5]]) { g.lineWidth = w; g.strokeRect(i, i, W - i * 2, H - i * 2); } // prettier-ignore
    g.globalAlpha = 1;
    ledger(g, t, {
      ...c,
      kit,
      line: t.mood === 'night' ? 'rgba(230,110,84,.5)' : 'rgba(181,55,31,.42)',
      // 加的是一撇浓墨，删的是一撇朱
      mark(g, k, x, y, i) {
        if (k === 'o') return rule(g, x - 1, y + 1, x + 1, y - 1, c.line, 1);
        const q = dice(t.n + 'p' + i)() * 1.4 - 0.7;
        g.beginPath();
        g.moveTo(x + 3.4, y - 5 + q);
        g.quadraticCurveTo(x + 2.6, y + 1.4, x - 3.6, y + 4.6 + q * 0.4);
        g.quadraticCurveTo(x - 0.6, y - 0.4, x + 0.6, y - 4.4 + q);
        g.closePath();
        g.fillStyle = k === 'a' ? c.ink : t.mood === 'night' ? '#f0704e' : RED;
        g.fill();
      },
    });
  },
};
