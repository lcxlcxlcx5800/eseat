// 鹤衔的名签：一条泥金纸，竖着写会话名。签头一个字是它的来历，要你处理的，签尾盖一枚朱印。
import { WHO } from './sessions.js';
import { SEAL } from './words.js';
import { hash } from './audio.js';
import { TYPE } from './type.js';
export const CELL = { w: 44, h: 132, n: 8 }; // 一格的大小（窗宽620时的像素），一共几格
const S = 3,
  FS = 12.4,
  COL = 78;
const cjk = (ch) => /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch);

// 西文顺着签身横过来写：先在旁边写正，再整片转过去。直接转着写的话，Safari的内核会让后面那个字也跟着歪
const aside = document.createElement('canvas');
export function lay(g, t, x, y, k, stroke) {
  const w = g.measureText(t).width + 8,
    h = parseFloat(g.font.match(/([\d.]+)px/)[1]) * 2,
    q = aside.getContext('2d');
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
  constructor() {
    this.c = Object.assign(document.createElement('canvas'), { width: CELL.w * CELL.n * S, height: CELL.h * S });
    this.g = this.c.getContext('2d');
    this.at = new Map(); // 会话 → { i, k, w, h }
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
  _cols(t) {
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
  _paint(i, s) {
    const g = this.g;
    g.save();
    g.setTransform(S, 0, 0, S, i * CELL.w * S, 0);
    g.clearRect(0, 0, CELL.w, CELL.h);
    g.beginPath();
    g.rect(0, 0, CELL.w, CELL.h);
    g.clip();
    g.font = `400 ${FS}px ${TYPE}`;
    const C = this._cols(s.title),
      two = C.length > 1,
      need = s.state !== 'run',
      len = Math.max(...C.map((c) => c.reduce((a, p) => a + p.l, 0))),
      w = two ? 36 : 22,
      top = 7,
      h = 19 + len + (need ? 19 : 8),
      x = (CELL.w - w) / 2,
      cx = CELL.w / 2,
      cut = 3.5,
      edge = (d) => {
        g.beginPath();
        g.moveTo(x + cut + d * 0.4, top + d);
        g.lineTo(x + w - cut - d * 0.4, top + d);
        g.lineTo(x + w - d, top + cut + d * 0.4);
        g.lineTo(x + w - d, top + h - d);
        g.lineTo(x + d, top + h - d);
        g.lineTo(x + d, top + cut + d * 0.4);
        g.closePath();
      };
    // 纸
    g.shadowColor = 'rgba(10,14,34,.5)';
    g.shadowBlur = 3.4 * S;
    g.shadowOffsetY = 1.2 * S;
    const P = g.createLinearGradient(0, top, 0, top + h);
    P.addColorStop(0, '#f4e7c6');
    P.addColorStop(0.55, '#efdfb8');
    P.addColorStop(1, '#e6d1a0');
    g.fillStyle = P;
    edge(0);
    g.fill();
    g.shadowColor = 'transparent';
    // 洒金
    let r = hash(s.id + s.title);
    const R = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
    g.save();
    edge(0);
    g.clip();
    for (let n = 0; n < 46; n++) {
      const v = R(),
        y = top + h * (v < 0.62 ? 1 - v * v * 0.62 : (1 - v) * 0.4),
        z = 0.5 + R() * R() * 2.1;
      g.fillStyle = `rgba(${186 + R() * 30},${142 + R() * 26},${66 + R() * 20},${0.3 + R() * 0.5})`;
      g.save();
      g.translate(x + R() * w, y);
      g.rotate(R() * 3);
      g.fillRect(-z / 2, -z / 2, z, z * (0.5 + R() * 0.7));
      g.restore();
    }
    g.restore();
    g.strokeStyle = '#a5803f';
    g.lineWidth = 0.7;
    edge(1.9);
    g.stroke();
    // 结绳
    g.strokeStyle = '#b5382a';
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(cx, 0);
    g.lineTo(cx, top + 3);
    g.stroke();
    g.fillStyle = '#b5382a';
    g.beginPath();
    g.arc(cx, top + 3.2, 1.7, 0, 7);
    g.fill();
    // 来历
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#8b6428';
    g.font = `400 8.6px ${TYPE}`;
    g.fillText(WHO[s.kind]?.[1] || '', cx, top + 11.2);
    // 名字
    g.fillStyle = g.strokeStyle = '#221c1a';
    g.lineWidth = 0.2;
    g.font = `400 ${FS}px ${TYPE}`;
    C.forEach((c, n) => {
      const X = two ? cx + (n ? -7.4 : 7.4) : cx;
      let y = top + 18;
      for (const p of c) {
        if (p.up) {
          g.fillText(p.t, X, y + p.l / 2 + 0.3);
          g.strokeText(p.t, X, y + p.l / 2 + 0.3);
        } else if (p.t !== ' ') lay(g, p.t, X - 0.2, y + p.l / 2, S, true);
        y += p.l;
      }
    });
    // 朱印
    if (need) {
      const a = 12.4,
        y = top + h - a - 3.8;
      g.fillStyle = '#b8352a';
      g.beginPath();
      g.roundRect(cx - a / 2, y, a, a, 1.7);
      g.fill();
      g.fillStyle = g.strokeStyle = '#fbf1e2';
      g.lineWidth = 0.32;
      g.font = `400 9.7px ${TYPE}`;
      g.fillText(SEAL[s.state] || '', cx, y + a / 2 + 0.35);
      g.strokeText(SEAL[s.state] || '', cx, y + a / 2 + 0.35);
    }
    g.restore();
    return { w, h: top + h };
  }
}
