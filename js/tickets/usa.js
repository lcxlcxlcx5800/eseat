// 美国：带存根的车票。日期不印字，列车长在月份和日子上各打一个孔。
// 从前每个列车长的剪子都不一样，看孔就知道是谁；这里看孔，知道是哪一家
import { W, H, put, head, cover, paper, rule, nip, hm, pad, cn, how, both, ledger, WHO } from './tools.js';
import kit from '../kits/usa.js';
const NAVY = '#24405e',
  RED = '#b5442c',
  CREAM = '#fbeed0',
  S = W - 84, // 撕开的那条线
  M = {
    night: { ink: '#f6e6be', dim: '#cbbd96', line: 'rgba(236,206,150,.42)', hot: '#ff9b76', stub: '#0f2136' },
    gold: { ink: '#3a1d14', dim: '#6f3a1b', line: 'rgba(110,48,24,.46)', hot: '#a02c18', stub: RED },
    day: { ink: '#22303f', dim: '#645a40', line: 'rgba(36,64,94,.42)', hot: '#b0391f', stub: NAVY },
  };
// 日历上那两个孔，正反两面都是同一处
const X0 = 18,
  X1 = S - 206,
  spot = (i, n, y) => [X0 + ((i + 0.5) * (X1 - X0)) / n, y + 6.6],
  holes = (t) => {
    const d = new Date(t.t1),
      q = d.getDate() - 1;
    return [spot(d.getMonth(), 12, 151), spot(q % 11, 11, 167.6 + Math.floor(q / 11) * 13.2)];
  };
export default {
  edge(g, t) {
    g.beginPath();
    g.roundRect(0, 0, W, H, 4);
    g.moveTo(S + 7, 0);
    g.arc(S, 0, 7, 0, Math.PI);
    g.moveTo(S + 7, H);
    g.arc(S, H, 7, 0, Math.PI, true);
  },
  art: (t) => ({ pap: `art/usa/p_${t.mood}.webp` }),
  nip: [W - 42, 15, 8],
  // 打穿
  bore(g, t, s) {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    for (const [x, y] of holes(t)) {
      nip(g, t.kind, s > 0 ? x : W - x, y, 5.2);
      g.fill();
    }
    g.restore();
  },
  face(g, t, A) {
    const c = M[t.mood],
      x = X0,
      r = X1;
    paper(g, A.pap, 420);
    cover(g, A.pic, S - 190, 0, 190, H, 0.5, 0.5);
    g.fillStyle = c.ink;
    g.fillRect(S - 192, 0, 2, H);
    g.fillStyle = c.stub;
    g.fillRect(S, 0, W - S, H);
    rule(g, S, 9, S, H - 9, 'rgba(255,250,235,.9)', 1.6, [3.4, 3.4]);
    put(g, '加州微风号', x, 31, 14, c.ink, { ls: 0.12 });
    rule(g, x, 39, r, 39, c.ink, 2);
    rule(g, x, 42.5, r, 42.5, c.ink, 0.7);
    put(g, `自 ${t.project}`, x, 64, 15, c.ink, { w: r - x });
    head(g, t.title, x, 98, 30, c.ink, { w: r - x, bold: 0.85, drop: 3 });
    put(g, `${hm(t.t0)}—${hm(t.t1)}`, x, 121, 13.6, c.dim);
    put(g, `行${how(t.t1 - t.t0)}`, x, 140, 13.6, c.dim);
    // 日历
    const cell = (n, i, y) => {
      const u = (r - x) / n;
      g.strokeStyle = c.line;
      g.lineWidth = 0.6;
      g.strokeRect(x + (i % n) * u, y, u, 13.2);
      put(g, i + 1, x + ((i % n) + 0.5) * u, y + 9.8, 8.4, c.dim, { a: 'c' });
    };
    for (let i = 0; i < 12; i++) cell(12, i, 151);
    for (let i = 0; i < 31; i++) cell(11, i, 167.6 + Math.floor(i / 11) * 13.2);
    put(g, both(t), x, 224.5, 12.2, t.commits.length || !t.files.length ? c.dim : c.hot, { w: r - x + 2 });
    // 存根
    const m = (S + W) / 2;
    put(g, 'E', m, 74, 62, CREAM, { a: 'c' });
    put(g, '席', m, 98, 17, CREAM, { a: 'c' });
    rule(g, S + 18, 112, W - 16, 112, 'rgba(255,240,210,.7)', 0.8);
    put(g, `${cn(t.leg)}车`, m, 136, 17, CREAM, { a: 'c' });
    put(g, WHO[t.kind], m, 157, 12.6, CREAM, { a: 'c', w: 72 });
    put(g, pad(t.n, 5), m, 214, 15, CREAM, { a: 'c', ls: 0.1 });
    this.bore(g, t, 1);
  },
  back(g, t, A) {
    const c = M[t.mood],
      e = W - S;
    paper(g, A.pap, 420, [90, 60]);
    // 存根的背面：两条粗杠，底下记着哪一趟
    g.save();
    g.globalAlpha = 0.9;
    g.fillStyle = c.stub;
    g.fillRect(0, 0, 9, H);
    g.restore();
    rule(g, e, 9, e, H - 9, c.line, 1.4, [3.4, 3.4]);
    g.save();
    g.translate(33, H / 2);
    g.rotate(-Math.PI / 2);
    put(g, t.project, 0, 0, 15, c.ink, { a: 'c', w: 190, ls: 0.04 });
    put(g, `${pad(t.n, 5)}　${WHO[t.kind]}`, 0, 20, 11.6, c.dim, { a: 'c', ls: 0.06 });
    g.restore();
    ledger(g, t, {
      ...c,
      kit,
      x0: e + 14,
      x1: W - 20,
      mid: e + 14 + 226,
      tight: 1,
      // 计数器上一格一格翻过去的
      mark(g, k, x, y) {
        g.fillStyle = k === 'a' ? c.ink : k === 'd' ? c.hot : c.line;
        if (k === 'o') return g.fillRect(x - 3, y + 3.4, 6, 0.9);
        g.beginPath();
        g.roundRect(x - 3.3, y - 5, 6.6, 10, 1.4);
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(x - 3.3, y - 0.4, 6.6, 0.8);
      },
    });
    this.bore(g, t, -1);
  },
};
