// 挪威：一块松木符，字是刻进去的。从前人在木条上刻口子记账，底边刻了几道口子，就是改了几个文件
import { W, H, put, head, melt, paper, rule, dice, hm, cn, no, how, did, sent, ledger, WHO } from './tools.js';
import { star8 } from '../kits/draw.js';
import kit from '../kits/norway.js';
const RED = '#ad262c',
  M = {
    night: {
      ink: '#f3e6c8',
      dim: '#a9bbd6',
      line: 'rgba(196,214,226,.4)',
      hot: '#ff9089',
      lip: 'rgba(160,190,220,.5)',
      cut: '#0a1428',
      press: -0.7,
    },
    gold: {
      ink: '#371709',
      dim: '#6e3a20',
      line: 'rgba(96,42,20,.42)',
      hot: RED,
      lip: '#ffe0bd',
      cut: '#8a4a22',
      press: 0.45,
    },
    day: {
      ink: '#2a170b',
      dim: '#6d4b2e',
      line: 'rgba(110,70,34,.4)',
      hot: RED,
      lip: '#fffaf0',
      cut: '#a67a45',
      press: 0.6,
    },
  };
const GAP = 15,
  DEEP = 11;
const cuts = (t) => Math.min(t.files.length + (t.more || 0), 14);
export default {
  // 口子从左边刻起
  edge(g, t) {
    g.beginPath();
    g.moveTo(5, 0);
    g.lineTo(W - 5, 0);
    g.quadraticCurveTo(W, 0, W, 5);
    g.lineTo(W, H - 5);
    g.quadraticCurveTo(W, H, W - 5, H);
    for (let i = cuts(t) - 1; i >= 0; i--) {
      const x = 30 + i * GAP;
      g.lineTo(x + 5, H);
      g.lineTo(x + 0.6, H - DEEP);
      g.lineTo(x - 2.6, H);
    }
    g.lineTo(5, H);
    g.quadraticCurveTo(0, H, 0, H - 5);
    g.lineTo(0, 5);
    g.quadraticCurveTo(0, 0, 5, 0);
    g.closePath();
  },
  art: (t) => ({ pap: `art/norway/p_${t.mood}.webp` }),
  nip: [206, 225, 7.5],
  face(g, t, A) {
    const c = M[t.mood],
      R = dice(t.n + 'k');
    paper(g, A.pap, 460);
    // 画是一刀刀剔出来的：左边留着刀痕
    melt(g, A, 224, W - 224, [], 0.55, (n, w) => {
      n.fillStyle = '#000';
      n.fillRect(58, 0, w, H);
      for (let i = 0; i < 96; i++) {
        const y = ((i + R()) * H) / 96,
          l = 10 + 48 * R() ** 1.7;
        n.beginPath();
        n.moveTo(70, y - 2.4);
        n.quadraticCurveTo(58 - l * 0.5, y - 1.2, 58 - l, y);
        n.quadraticCurveTo(58 - l * 0.5, y + 1.2, 70, y + 2.6);
        n.fill();
      }
    });
    const x = 24,
      r = 242;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? RED : c.ink;
      g.fill(new Path2D(star8(x + 8 + i * 21, 25, 8)));
    }
    put(g, no(t.n), 212, 30, 12.6, c.dim, { a: 'r' });
    put(g, `自 ${t.project}`, x, 65, 16, c.ink, { w: 128, press: c.press });
    put(g, `${hm(t.t0)} 开`, r, 65, 13.6, c.dim, { a: 'r' });
    head(g, t.title, x, 105, 32, c.ink, { w: r - x, press: c.press, bold: 0.95, ls: 0.04 });
    put(g, `行${how(t.t1 - t.t0)}`, x, 132, 13.6, c.dim);
    put(g, `${hm(t.t1)} 到`, r, 132, 13.6, c.dim, { a: 'r' });
    put(g, `${cn(t.leg)}车 E席`, x, 170, 22, c.ink, { press: c.press, bold: 0.5 });
    put(g, WHO[t.kind], r - 14, 170, 14, c.dim, { a: 'r' });
    put(g, did(t), x, 195, 12.8, c.dim);
    put(g, sent(t), r - 14, 195, 12.8, t.commits.length ? c.dim : c.hot, { a: 'r' });
    this.lips(g, t, c, 1);
  },
  // 刻口的一面迎光
  lips(g, t, c, s) {
    for (let i = 0; i < cuts(t); i++) {
      const x = 30 + i * GAP,
        X = (v) => (s > 0 ? v : W - v);
      rule(g, X(x + 5.4), H, X(x + 0.6), H - DEEP - 0.6, c.lip, 1.1);
      rule(g, X(x - 3), H, X(x + 0.6), H - DEEP - 0.6, c.cut, 1.1);
    }
  },
  back(g, t, A) {
    const c = M[t.mood];
    paper(g, A.pap, 460, [150, 70]);
    ledger(g, t, {
      ...c,
      kit,
      y1: H - 21,
      // 一刀一道：加的竖着刻，删的斜着划掉
      mark(g, k, x, y) {
        if (k === 'o') return rule(g, x, y - 1.6, x, y + 1.6, c.line, 0.9);
        const w = 1.9,
          tilt = k === 'd' ? 3.2 : 0;
        g.beginPath();
        g.moveTo(x + tilt, y - 5.4);
        g.quadraticCurveTo(x + w, y, x - tilt, y + 5.4);
        g.quadraticCurveTo(x - w, y, x + tilt, y - 5.4);
        g.fillStyle = k === 'a' ? c.ink : c.hot;
        g.fill();
      },
    });
    this.lips(g, t, c, -1);
  },
};
