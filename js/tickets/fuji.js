// 日本：硬券。左边一道朱红写着指定席，两站之间那根线上，一个点是改了一回文件，小旗是一次提交；检票的剪子在底边铰一个口
import {
  W,
  H,
  put,
  head,
  down,
  melt,
  paper,
  rule,
  box,
  hm,
  sheet,
  cn,
  no,
  how,
  did,
  sent,
  ledger,
  WHO,
} from './tools.js';
import { dayCn } from '../words.js';
import kit from '../kits/fuji.js';
const RED = '#b5382a',
  M = {
    night: {
      ink: '#f2dcaa',
      dim: '#c9ab72',
      line: 'rgba(222,186,116,.6)',
      hot: '#ff9a7c',
      dot: '#0f1d40',
      press: -0.5,
    },
    gold: { ink: '#2b1c12', dim: '#66451f', line: 'rgba(92,56,24,.58)', hot: '#9c2c1f', dot: '#e9c67e', press: 0.35 },
    day: { ink: '#23272c', dim: '#5d6467', line: 'rgba(40,44,48,.42)', hot: '#a8321d', dot: '#f3f1ea', press: 0.7 },
  };
// 地纹：麻叶，细得要凑近才看见
const leaf = (g, A, ink, a) => {
  if (!A.leaf) return;
  const [q, h] = sheet(W, H, A.k);
  paper(h, A.leaf, 52);
  h.globalCompositeOperation = 'source-in';
  h.fillStyle = ink;
  h.fillRect(0, 0, W, H);
  g.save();
  g.globalAlpha = a;
  g.drawImage(q, 0, 0, W, H);
  g.restore();
  q.width = 0;
};
const frame = (g, c) => {
  box(g, 7.5, 7.5, W - 15, H - 15, c.line, 1);
  box(g, 10.5, 10.5, W - 21, H - 21, c.line, 0.5);
};
const flag = (g, x, y, ink) => {
  rule(g, x, y, x, y - 12.5, ink, 0.9);
  g.beginPath();
  g.moveTo(x, y - 12.5);
  g.lineTo(x + 8.5, y - 9.7);
  g.lineTo(x, y - 6.9);
  g.fillStyle = RED;
  g.fill();
};
export default {
  art: (t) => ({ pap: `art/p_${t.mood}.webp`, leaf: 'art/stitch.webp' }),
  nip: [300, H - 1.5, 10],
  face(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 400);
    leaf(g, A, c.line, 0.32);
    melt(g, A, 226, W - 226, [0, 78], 0.46);
    frame(g, c);
    // 左边那道朱红
    g.fillStyle = RED;
    g.fillRect(14, 14, 25, H - 28);
    box(g, 16.5, 16.5, 20, H - 33, 'rgba(251,238,224,.55)', 0.6);
    down(g, '指定席', 26.5, 40, 15.5, '#fbeee0', 1.5);
    put(g, 'E', 26.5, H - 36, 24, '#fbeee0', { a: 'c' });
    down(g, '席', 26.5, H - 26, 10.5, '#fbeee0');
    const x = 54,
      r = 252;
    put(g, dayCn(t.t0) + (new Date(t.t0).getDate() < 11 ? '日' : ''), x, 34, 12.6, c.dim, { ls: 0.08 });
    put(g, no(t.n), r, 34, 12.6, c.dim, { a: 'r', ls: 0.06 });
    rule(g, x, 42.5, r, 42.5, c.line, 0.7);
    put(g, `自 ${t.project}`, x, 67, 16, c.ink, { w: 128, press: c.press });
    put(g, `${hm(t.t0)} 开`, r, 67, 13.6, c.dim, { a: 'r' });
    head(g, t.title, x, 106, 31, c.ink, { w: r - x, ls: 0.05, press: c.press, bold: 0.35 });
    // 两站之间
    const y = 129,
      d = Math.max(1, (t.t1 - t.t0) / 1000);
    rule(g, x + 3, y, r - 6, y, c.ink, 1.1);
    for (const [s, k] of t.tl) {
      const X = x + 8 + (r - x - 22) * Math.min(1, s / d);
      if (k === 'edit') {
        g.beginPath();
        g.arc(X, y, 2.2, 0, 7);
        g.fillStyle = c.ink;
        g.fill();
      } else if (k === 'commit') flag(g, X, y, c.ink);
      else if (k === 'err') {
        rule(g, X - 2.5, y - 2.5, X + 2.5, y + 2.5, c.hot, 1.2);
        rule(g, X + 2.5, y - 2.5, X - 2.5, y + 2.5, c.hot, 1.2);
      }
    }
    g.beginPath();
    g.arc(x + 3.4, y, 3.4, 0, 7);
    g.fillStyle = c.dot;
    g.fill();
    g.strokeStyle = c.ink;
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.arc(r - 5, y, 4.6, 0, 7);
    g.fillStyle = RED;
    g.fill();
    g.lineWidth = 1;
    g.stroke();
    put(g, `行${how(t.t1 - t.t0)}`, x, 152, 13.6, c.dim);
    put(g, `${hm(t.t1)} 到`, r, 152, 13.6, c.dim, { a: 'r' });
    rule(g, x, 165.5, r, 165.5, c.line, 0.7);
    put(g, `${cn(t.leg)}车 E席`, x, 193, 21, c.ink, { press: c.press });
    put(g, WHO[t.kind], r, 193, 14, c.dim, { a: 'r' });
    put(g, did(t), x, 215, 12.8, c.dim);
    put(g, sent(t), r, 215, 12.8, t.commits.length ? c.dim : c.hot, { a: 'r' });
  },
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 400, [90, 40]);
    leaf(g, A, c.line, 0.2);
    frame(g, c);
    ledger(g, t, {
      ...c,
      kit,
      // 泥金点子：加的是实心，删的是空心，没用上的只留一点
      mark(g, k, x, y) {
        g.beginPath();
        g.arc(x, y, k === 'o' ? 0.9 : 3.3, 0, 7);
        g.fillStyle = k === 'a' ? c.ink : c.line;
        if (k !== 'd') return g.fill();
        g.strokeStyle = c.hot;
        g.lineWidth = 1.1;
        g.stroke();
      },
    });
  },
};
