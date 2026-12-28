// 名签：竖着写会话名。签头一个字是它的来历，要你处理的，签尾盖一方印。用什么料子做，看走的是哪条线（js/kits/）。
import { WHO } from './sessions.js';
import { SEAL } from './words.js';
import { kit, dice } from './kits/index.js';
import { TYPE } from './type.js';
export const CELL = { w: 44, h: 132, n: 8 }; // 一格的大小（窗宽620时的像素），一共几格
const S = 3,
  FS = 12.4,
  LONG = 78; // 一列最长写到哪儿
const cjk = (ch) => /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch);

// 西文顺着签身横过来写：先在旁边写正，再整片转过去。直接转着写的话，Safari的内核会让后面那个字也跟着歪
const aside = document.createElement('canvas');
export function lay(g, t, x, y, k, stroke) {
  const w = g.measureText(t).width + 8,
    h = parseFloat(g.font.match(/([\d.]+)px/)[1]) * 2,
    q = aside.getContext('2d', { willReadFrequently: true });
  aside.width = Math.ceil(w * k);
  aside.height = Math.ceil(h * k);
  q.scale(k, k);
  for (const p of ['font', 'fillStyle', 'strokeStyle', 'lineWidth', 'textBaseline']) q[p] = g[p];
  q.textAlign = 'center';
  q.fillText(t, w / 2, h / 2);
  if (stroke) q.strokeText(t, w / 2, h / 2);
  g.save();
  g.translate(x, y);
  g.rotate(Math.PI / 2);
  g.drawImage(aside, -w / 2, -h / 2, aside.width / k, aside.height / k);
  g.restore();
}

export class Slips {
  constructor(k = S, n = CELL.n) {
    this.k = k; // 画得多细
    this.n = n;
    this.c = document.createElement('canvas');
    this.g = this.c.getContext('2d', { willReadFrequently: true }); // 要当贴图，也要存成图片
    this.at = new Map(); // 会话 → { i, k, w, h }
    this.free();
  }
  // 用的时候才摊开，用完就收
  free() {
    this.c.width = this.c.height = 1;
    this.at.clear();
    this.dirty = false;
  }
  // 要显示的几趟：各占一格，字没变就不重画
  set(list) {
    const L = list.slice(0, CELL.n),
      free = new Set([...Array(CELL.n).keys()]);
    for (const [s, q] of this.at) {
      if (L.includes(s)) free.delete(q.i);
      else this.at.delete(s);
    }
    for (const s of L) {
      const k = [s.title, s.kind, s.state].join('|');
      let q = this.at.get(s);
      if (q?.k === k) continue;
      if (!q) {
        const i = free.values().next().value;
        free.delete(i);
        this.at.set(s, (q = { i }));
      }
      Object.assign(q, { k }, this._paint(q.i, s));
      this.dirty = true;
    }
  }
  // 把名字拆成一列或两列：汉字正着，西文顺着签身横过来
  _cols(t, COL) {
    const g = this.g,
      out = [[]],
      parts = [];
    for (const m of String(t).matchAll(
      /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]|[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]+|\s+/g,
    )) {
      const x = m[0];
      if (!x.trim()) parts.push({ t: ' ', l: FS * 0.3 });
      else if (cjk(x)) parts.push({ t: x, l: FS * 1.04, up: 1 });
      else
        for (const y of x.match(/[^\-_/.]+[\-_/.]*|[\-_/.]+/g)) parts.push({ t: y, l: g.measureText(y).width + 0.6 });
    }
    let l = 0;
    for (const p of parts) {
      let c = out[out.length - 1];
      if (l + p.l > COL && c.length) {
        if (out.length === 2) {
          while (c.length && l + FS * 0.8 > COL) l -= c.pop().l;
          c.push({ t: '…', l: FS * 0.8 });
          break;
        }
        out.push((c = []));
        l = 0;
      }
      if (p.t === ' ' && !c.length) continue;
      while (p.l > COL && p.t.length > 2) {
        p.t = p.t.replace(/…$/, '').slice(0, -1) + '…';
        p.l = g.measureText(p.t).width;
      }
      c.push(p);
      l += p.l;
    }
    return out;
  }
  _paint(i, s, K = kit()) {
    const g = this.g;
    if (this.c.width < 2) {
      this.c.width = CELL.w * this.n * this.k;
      this.c.height = CELL.h * this.k;
    }
    g.save();
    g.setTransform(this.k, 0, 0, this.k, i * CELL.w * this.k, 0);
    g.clearRect(0, 0, CELL.w, CELL.h);
    g.beginPath();
    g.rect(0, 0, CELL.w, CELL.h);
    g.clip();
    g.font = `400 ${FS}px ${TYPE}`;
    const Q = K.slip,
      C = this._cols(s.title, Q.long || LONG),
      two = C.length > 1,
      need = s.state !== 'run',
      len = Math.max(...C.map((c) => c.reduce((a, p) => a + p.l, 0))),
      w = Q.w[+two],
      top = 7,
      h = Q.head + len + Q.foot[+need],
      x = (CELL.w - w) / 2,
      cx = CELL.w / 2;
    const from = s.mark || WHO[s.kind]?.[1] || '';
    Q.paper(g, { x, w, h, cx, top, two, need, from, k: this.k, R: dice(s.id + s.title) });
    // 来历
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = Q.from;
    g.font = `400 8.6px ${TYPE}`;
    g.fillText(from, cx, top + Q.mark);
    // 名字
    g.fillStyle = g.strokeStyle = Q.ink;
    g.lineWidth = 0.2;
    g.font = `400 ${FS}px ${TYPE}`;
    C.forEach((c, n) => {
      const X = two ? cx + (n ? -7.4 : 7.4) : cx;
      let y = top + Q.head;
      for (const p of c) {
        if (p.up) {
          g.fillText(p.t, X, y + p.l / 2 + 0.3);
          g.strokeText(p.t, X, y + p.l / 2 + 0.3);
        } else if (p.t !== ' ') lay(g, p.t, X - 0.2, y + p.l / 2, this.k, true);
        y += p.l;
      }
    });
    // 印
    if (need) {
      const a = Q.seal,
        y = top + h - a - (Q.lift ?? 3.8);
      K.seal(g, cx - a / 2, y, a);
      g.fillStyle = g.strokeStyle = K.sealInk;
      g.lineWidth = 0.32;
      g.font = `400 ${a * (K.sealFont || 0.78)}px ${TYPE}`;
      g.fillText(SEAL[s.state] || '', cx, y + a / 2 + 0.35 + a * (K.sealDrop || 0));
      g.strokeText(SEAL[s.state] || '', cx, y + a / 2 + 0.35 + a * (K.sealDrop || 0));
    }
    g.restore();
    return { w, h: top + h };
  }
}
