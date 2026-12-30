// 朱笔那一层：几条选项的序号上，圈一笔一笔画出来，笔尖跟着鼠标在几条之间滑。立轴的纸上、车窗的云上都用它
import { kit } from './kits/index.js';
import { ring, dab, tip, wash, PEN } from './ring.js';
import { blank } from './lookout.js';
const T = () => performance.now();
export const R = 14.4; // 圈多大
export class Ink {
  // cv：画在哪张画布上；still：不要动画；dark：底下是不是暗的，是就换亮一点的墨
  constructor(cv, o = {}) {
    this.cv = cv;
    Object.assign(this, o);
    this.rest();
    blank(() => (wash(), this.go())); // 圈好的照样再圈上
  }
  // 还掉画布，不占着
  rest() {
    if (this.cv.width) wash();
    this.cv.width = this.cv.height = 0;
    this.mid = [];
    this.marks = [];
    this.dot = { i: 0, y: 0, to: 0, d: 0, on: false, v: 0 };
  }
  // mid：每个序号的中心；w、h：多大一块；k：一个CSS像素合几个点；r：圈多大
  lay(mid, w, h, k, r = R) {
    const c = this.cv,
      W = Math.round(w * k),
      H = Math.round(h * k);
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
      c.style.width = w + 'px';
      c.style.height = h + 'px';
    }
    this.k = k;
    this.r = r;
    this.mid = mid;
    while (this.marks.length < mid.length) this.marks.push({ p: 0, d: 1, on: false });
    this.marks.length = mid.length;
    if (this.dot.on) this.dot.to = this.dot.y = mid[this.dot.i]?.[1] ?? 0;
    this.go();
  }
  // 圈着的是哪几条。now：不用一笔一笔画，直接摆上
  press(S, now) {
    this.marks.forEach((m, i) => {
      if (S.has(i) && !m.on) m.at = T();
      m.on = S.has(i);
      if (now) Object.assign(m, { p: m.on ? 1 : 0, d: 1 });
    });
    this.go();
  }
  // 圈还没画完。机器忙的时候画得慢，寄之前等它合上；真画不动了，也只等三秒
  get wet() {
    return this.marks.some((m) => m.on && m.p < 1 && T() - m.at < 3000);
  }
  // 笔尖停在第几条上，-1是提起来
  over(j) {
    const D = this.dot;
    if (j < 0) D.on = false;
    else {
      const fresh = !D.on && D.d < 0.05;
      D.on = true;
      D.i = j;
      D.to = this.mid[j]?.[1] ?? 0;
      if (fresh) D.y = D.to;
    }
    this.go();
  }
  go() {
    if (this.busy || !this.cv.width) return;
    this.busy = true;
    let t = T();
    const f = () => {
      const now = T(),
        dt = this.still ? 9 : Math.min(0.05, (now - t) / 1000);
      t = now;
      if (this._draw(dt) && !this.still) requestAnimationFrame(f);
      else this.busy = false;
    };
    this.still ? f() : requestAnimationFrame(f);
  }
  _draw(dt) {
    const { cv, k, r, mid, dot: D } = this;
    if (!cv.width) return false;
    const o = { ...PEN, ...kit().brush },
      ink = this.dark?.() ? o.night : o.color,
      g = cv.getContext('2d');
    let busy = false;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    this.marks.forEach((m, i) => {
      const c = mid[i];
      if (!c) return;
      if (m.on) {
        if (m.d < 1) Object.assign(m, { p: 0, d: 1 });
        m.p = Math.min(1, m.p + dt / 0.44);
      } else if (m.p > 0) {
        m.d -= dt / 0.24;
        if (m.d <= 0) Object.assign(m, { p: 0, d: 1 });
      }
      if (m.p <= 0) return;
      const e = m.p < 1 ? m.p * m.p * (3 - 2 * m.p) * 0.35 + (1 - (1 - m.p) ** 2) * 0.65 : 1;
      ring(g, k, c[0], c[1], r, e, ink, o, i + 3, m.d);
      if ((m.on && m.p < 1) || !m.on) busy = true;
    });
    const c = mid[D.i];
    D.d += ((D.on && !this.marks[D.i]?.on ? 1 : 0) - D.d) * (1 - Math.exp(-dt * 16));
    const was = D.y;
    D.y += (D.to - D.y) * (1 - Math.exp(-dt * 24));
    D.v = (D.y - was) / 9;
    if (c && D.d > 0.02) {
      const [a, b] = tip(r, o, D.i + 3);
      dab(g, c[0] + a, D.y + b, ink, o, D.d * 0.92, D.v);
    }
    return busy || Math.abs(D.to - D.y) > 0.1 || (D.d > 0.02 && D.d < 0.98);
  }
}
