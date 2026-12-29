// 法国：画布上的一张票。画是一笔一笔压过来的；挤在布上的几坨颜料，就是改了几个文件；
// 边上那行紫字，是上车前自己塞进打票机里压的
import { W, H, put, head, melt, paper, rule, dice, hm, pad, cn, how, did, sent, ledger, WHO } from './tools.js';
import kit from '../kits/france.js';
const M = {
    night: {
      ink: '#fdf0c0',
      dim: '#c6caf2',
      line: 'rgba(244,214,130,.4)',
      hot: '#ff9fb0',
      stamp: '#e6b3de',
      press: -0.3,
    },
    gold: { ink: '#23306e', dim: '#5b4320', line: 'rgba(70,52,20,.4)', hot: '#a3283a', stamp: '#6b2f86', press: 0.3 },
    day: { ink: '#23306e', dim: '#545f84', line: 'rgba(70,84,140,.36)', hot: '#a3283a', stamp: '#6b2f86', press: 0.5 },
  },
  PAINT = [
    '#e6ab2c',
    '#2c4fa3',
    '#c0402e',
    '#4d8a4a',
    '#8a63b0',
    '#e07a2c',
    '#3f9aa8',
    '#d8c24a',
    '#b5456e',
    '#6b7f2e',
  ];
// 颜料和布一个色就看不见：夜里的蓝布上，蓝的掺了白；黄布、白布上，黄的换成深的
const SWAP = {
    night: { '#2c4fa3': '#8fb2f0' },
    gold: { '#e6ab2c': '#fbf3d6', '#d8c24a': '#8f2438' },
    day: { '#d8c24a': '#c79a12' },
  },
  paint = (t, i) => {
    const p = PAINT[(i + t.n) % 10];
    return SWAP[t.mood][p] || p;
  };
const tone = (hex, k) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) * (1 + k) + (k > 0 ? k * 40 : 0)))))})`;
// 一笔颜料：笔毛一根根拖过去，起头堆得厚，收尾拖出毛边
function dab(g, R, x, y, w, h, a, hex) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.lineCap = 'round';
  const n = 11;
  for (let i = 0; i < n; i++) {
    const v = (i + 0.5) / n - 0.5,
      e = Math.sqrt(Math.max(0, 1 - v * v * 3.4));
    g.beginPath();
    g.moveTo((-w / 2) * e + R() * 1.6, v * h);
    g.quadraticCurveTo(0, v * h + (R() - 0.5) * 1.6, (w / 2) * e - R() * w * 0.22, v * h + (R() - 0.5) * 1.4);
    g.strokeStyle = tone(hex, (R() - 0.5) * 0.34 - v * 0.24);
    g.lineWidth = (h / n) * (1.3 + R() * 0.6);
    g.stroke();
  }
  // 厚处的一道反光
  g.beginPath();
  g.moveTo(-w * 0.34, -h * 0.24);
  g.quadraticCurveTo(-w * 0.05, -h * 0.4, w * 0.2, -h * 0.26);
  g.strokeStyle = 'rgba(255,255,255,.4)';
  g.lineWidth = 0.9;
  g.stroke();
  g.restore();
}
export default {
  art: (t) => ({ pap: `art/france/p_${t.mood}.webp` }),
  nip: [190, H - 1.5, 10],
  face(g, t, A) {
    const c = M[t.mood],
      R = dice(t.n + 'f'),
      x = 40,
      r = 230;
    paper(g, A.pap, 400);
    // 画的左边是一笔笔的头
    melt(g, A, 214, W - 214, [], 0.6, (n, w) => {
      n.fillStyle = '#000';
      n.fillRect(66, 0, w, H);
      n.lineCap = 'round';
      for (let i = 0; i < 170; i++) {
        const y = R() * H,
          u = R() ** 2,
          X = 74 - u * 50,
          l = 14 + R() * 20,
          a = R() - 0.5;
        n.lineWidth = 5 + R() * 5;
        n.beginPath();
        n.moveTo(X, y);
        n.quadraticCurveTo(X + l * 0.5, y + a * 5, X + l, y + a * 9);
        n.stroke();
      }
    });
    put(g, `自 ${t.project}`, x, 43, 16, c.ink, { w: 116, press: c.press });
    put(g, `${hm(t.t0)} 开`, r - 8, 43, 13.6, c.dim, { a: 'r' });
    head(g, t.title, x, 84, 32, c.ink, { w: r - x, press: c.press, bold: 0.5, ls: 0.04 });
    put(g, `行${how(t.t1 - t.t0)}`, x, 110, 13.6, c.dim);
    put(g, `${hm(t.t1)} 到`, r - 8, 110, 13.6, c.dim, { a: 'r' });
    // 挤在布上的颜料
    const n = Math.min(10, t.files.length + (t.more || 0)),
      step = Math.min(27, 178 / Math.max(1, n - 1));
    for (let i = 0; i < n; i++)
      dab(g, R, x + 12 + i * step, 137 + (i % 2) * 4 - 2, 21, 13, -0.3 + R() * 0.5, paint(t, i));
    put(g, `${cn(t.leg)}车 E席`, x, 183, 22, c.ink, { press: c.press, bold: 0.35 });
    put(g, WHO[t.kind], r - 8, 183, 14, c.dim, { a: 'r' });
    put(g, did(t), x, 208, 12.8, c.dim);
    put(g, sent(t), r - 8, 208, 12.8, t.commits.length ? c.dim : c.hot, { a: 'r' });
    this.stamp(g, t, c, 19);
  },
  stamp(g, t, c, x) {
    const d = new Date(t.t1);
    g.save();
    g.translate(x, H - 16);
    g.rotate(-Math.PI / 2 + 0.012);
    put(
      g,
      `普罗旺斯　${pad(d.getDate())}·${pad(d.getMonth() + 1)}·${String(d.getFullYear()).slice(2)}　${hm(t.t1)}　${pad(t.n, 5)}`,
      0,
      0,
      11,
      c.stamp,
      { ls: 0.14 },
    );
    g.restore();
  },
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 400, [170, 60]);
    ledger(g, t, {
      ...c,
      kit,
      // 加的是一笔颜料，删的是刮刀刮过，只剩一点底色
      mark(g, k, x, y, i) {
        const R = dice(t.n + 'm' + i),
          hex = paint(t, Math.floor(i / 5));
        if (k === 'a') dab(g, R, x, y, 9.6, 9.4, -1.2 + R() * 0.4, hex);
        else if (k === 'd') {
          for (let j = 0; j < 4; j++)
            rule(g, x - 3 + j * 2, y - 4 + R() * 2, x - 3.6 + j * 2, y + 3 + R() * 2, tone(hex, 0.1), 0.9);
        } else rule(g, x - 1.6, y, x + 1.6, y, c.line, 1);
      },
    });
  },
};
