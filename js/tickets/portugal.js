// 葡萄牙：画在花砖上，再烧出来的一张票。河上几条运酒的船，就是改了几个文件
import { W, H, put, head, melt, paper, rule, box, hm, cn, no, how, did, sent, ledger, WHO } from './tools.js';
import kit from '../kits/portugal.js';
const Y = '#e8ac2e',
  U = W / 7, // 一块砖多宽
  M = {
    night: {
      ink: '#f6f7fb',
      dim: '#c9d7f7',
      line: 'rgba(230,238,255,.42)',
      hot: '#ffc56b',
      rim: '#dfe8ff',
      leaf: '#13307c',
      glaze: 'rgba(26,58,140,.5)',
    },
    gold: {
      ink: '#1c3a86',
      dim: '#54597c',
      line: 'rgba(35,71,156,.36)',
      hot: '#b03a1e',
      rim: '#23479c',
      leaf: '#23479c',
      glaze: 'rgba(255,246,214,.55)',
    },
    day: {
      ink: '#1b3a86',
      dim: '#54699c',
      line: 'rgba(35,71,156,.32)',
      hot: '#b8431f',
      rim: '#23479c',
      leaf: '#23479c',
      glaze: 'rgba(250,252,255,.66)',
    },
  };
// 砖：角上一片叶子
const corner = (g, x, y, sx, sy, c) => {
  g.save();
  g.translate(x, y);
  g.scale(sx, sy);
  g.beginPath();
  g.moveTo(3, 3);
  g.quadraticCurveTo(20, 3, 20, 20);
  g.quadraticCurveTo(3, 20, 3, 3);
  g.fillStyle = Y;
  g.fill();
  g.strokeStyle = c.leaf;
  g.lineWidth = 1.1;
  g.stroke();
  g.beginPath();
  g.moveTo(5, 5);
  g.quadraticCurveTo(13, 8, 17.4, 17.4);
  g.moveTo(9, 6.6);
  g.quadraticCurveTo(13.4, 6, 16, 7.6);
  g.moveTo(6.8, 9.4);
  g.quadraticCurveTo(6.4, 13, 8, 16);
  g.stroke();
  g.restore();
};
// 一块写字的大砖：底子铺匀，砖缝只隐隐透出来，字才看得清
function panel(g, c, x, y, w, h, seal) {
  g.fillStyle = c.glaze;
  g.beginPath();
  g.roundRect(x, y, w, h, 6);
  g.fill();
  box(g, x, y, w, h, c.rim, 2, 6);
  box(g, x + 4.5, y + 4.5, w - 9, h - 9, c.rim, 0.7, 3);
  corner(g, x, y, 1, 1, c);
  corner(g, x + w, y, -1, 1, c);
  corner(g, x, y + h, 1, -1, c);
  if (!seal) corner(g, x + w, y + h, -1, -1, c); // 那个角要盖印
}
// 釉面：每块砖左上亮，右下沉
function glaze(g) {
  g.save();
  g.globalAlpha = 0.16;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const G = g.createLinearGradient(i * U, j * U, i * U + U, j * U + U);
      G.addColorStop(0, '#fff');
      G.addColorStop(0.3, 'rgba(255,255,255,0)');
      G.addColorStop(0.8, 'rgba(0,0,0,0)');
      G.addColorStop(1, 'rgba(0,20,80,.6)');
      g.fillStyle = G;
      g.fillRect(i * U, j * U, U, U);
    }
  g.restore();
}
// 运酒的船：平底，翘着尾巴，一片方帆，舱里码着酒桶
function boat(g, x, y, c, i) {
  g.save();
  g.translate(x, y);
  g.fillStyle = c.ink;
  g.beginPath();
  g.moveTo(-13, -4.4);
  g.quadraticCurveTo(-8, 0.6, 0, 1.2);
  g.quadraticCurveTo(8, 1, 13.6, -6);
  g.lineTo(11.4, -1.4);
  g.quadraticCurveTo(7, 4.2, 0, 4.4);
  g.quadraticCurveTo(-9, 4.2, -13, -4.4);
  g.fill();
  rule(g, 0.4, -20, 0.4, 1, c.ink, 1);
  g.beginPath();
  g.moveTo(-6.4, -18.6);
  g.quadraticCurveTo(0.4, -20.4, 7.4, -18.6);
  g.quadraticCurveTo(9.4, -12, 7.6, -5.8);
  g.quadraticCurveTo(0.6, -3.4, -6.2, -5.8);
  g.quadraticCurveTo(-4.2, -12, -6.4, -18.6);
  g.fillStyle = i % 2 ? Y : '#fbfbf6';
  g.fill();
  g.strokeStyle = c.leaf;
  g.lineWidth = 0.9;
  g.stroke();
  for (const q of [-7.4, 9.6]) {
    g.beginPath();
    g.arc(q, -1.2, 2, 0, 7);
    g.fillStyle = Y;
    g.fill();
    g.stroke();
  }
  g.restore();
}
export default {
  art: (t) => ({ pap: `art/portugal/p_${t.mood}.webp` }),
  nip: [122, 9, 8.5],
  face(g, t, A) {
    const c = M[t.mood],
      x = 28,
      r = 216;
    paper(g, A.pap, U * 4);
    melt(g, A, 226, W - 226, [0, 30], 0.62);
    panel(g, c, 9, 9, 226, H - 18);
    put(g, no(t.n), (x + r) / 2, 34, 12, c.dim, { a: 'c', ls: 0.1 });
    put(g, `自 ${t.project}`, x, 62, 16, c.ink, { w: 116 });
    put(g, `${hm(t.t0)} 开`, r, 62, 13.2, c.dim, { a: 'r' });
    head(g, t.title, x, 100, 28, c.ink, { w: r - x, bold: 0.75, ls: 0.03 });
    put(g, `行${how(t.t1 - t.t0)}`, x, 123, 13.2, c.dim);
    put(g, `${hm(t.t1)} 到`, r, 123, 13.2, c.dim, { a: 'r' });
    // 河和船
    const n = Math.min(t.files.length + (t.more || 0), 7),
      y = 153;
    g.strokeStyle = c.ink;
    g.lineWidth = 1.1;
    for (let j = 0; j < 2; j++) {
      g.beginPath();
      for (let X = x; X <= r; X += 2) g.lineTo(X, y + 2 + j * 4 + Math.sin(X / 6 + j * 2) * 1.3);
      g.stroke();
    }
    for (let i = 0; i < n; i++) boat(g, n === 1 ? (x + r) / 2 : x + 14 + (i * (r - x - 28)) / (n - 1), y - 0.4, c, i);
    put(g, `${cn(t.leg)}车 E席`, x, 185, 21, c.ink, { bold: 0.45 });
    put(g, WHO[t.kind], r, 185, 13.6, c.dim, { a: 'r' });
    put(g, did(t), x + 4, 206.5, 12.6, c.dim);
    put(g, sent(t), r - 4, 206.5, 12.6, t.commits.length ? c.dim : c.hot, { a: 'r' });
    glaze(g);
  },
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, U * 4);
    panel(g, c, 9, 9, W - 18, H - 18, true);
    ledger(g, t, {
      ...c,
      kit,
      x0: 30,
      x1: W - 30,
      y0: 25,
      y1: H - 25,
      // 一块小花砖：加的描青，删的描黄，空着的只有个框
      mark(g, k, x, y) {
        box(g, x - 4, y - 4, 8, 8, k === 'o' ? c.line : k === 'a' ? c.ink : '#b87a12', 0.8, 1);
        if (k === 'o') return;
        g.fillStyle = k === 'a' ? c.ink : Y;
        for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.beginPath();
          g.moveTo(x + i * 3.4, y + j * 3.4);
          g.quadraticCurveTo(x + i * 3.2, y + j * 0.2, x, y);
          g.quadraticCurveTo(x + i * 0.2, y + j * 3.2, x + i * 3.4, y + j * 3.4);
          g.fill();
        } // prettier-ignore
      },
    });
    glaze(g);
  },
};
