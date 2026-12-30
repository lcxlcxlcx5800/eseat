// 车票：到站给一张。正面是这一趟的画和起讫，背面是实账：你说了什么，它改了哪些文件，提交没有。
// 每条线的票照当地的样子做，画法在js/tickets/里各一份
import { W, H, sheet, punch, dice } from './tickets/tools.js';
export { W, H };
const got = new Map(),
  pics = new Map();
let rest = 0;
const open = (u) =>
    new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => no(new Error(u));
      i.src = u;
    }),
  drop = (i) => i?.removeAttribute('src'), // 摘掉它，解开来的那一大块当场就还，不等回收
  load = (u) => {
    // 纸样、花样用过一会儿就放掉，不占着
    clearTimeout(rest);
    rest = setTimeout(() => {
      for (const p of pics.values()) p.then(drop, () => {});
      pics.clear();
    }, 12e3);
    if (!pics.has(u)) pics.set(u, open(u));
    return pics.get(u);
  };
// 没留下影的，先用这条线这个时辰的一张
export const stock = (t) => `art/tickets/${t.line}-${t.mood}.webp`;
// t一张票，side正面face反面back，k几倍大
export async function draw(t, side = 'face', k = 2) {
  if (!got.has(t.line)) got.set(t.line, import(`./tickets/${t.line}.js`));
  const L = (await got.get(t.line)).default,
    A = { k },
    need = L.art?.(t) || {},
    face = side === 'face',
    own = face && t.pic ? await open(t.pic).catch(() => null) : null; // 一张票一幅，画完就用不着了
  for (const n in need) if (need[n]) A[n] = await load(need[n]).catch(() => null);
  if (face) A.pic = own || (await load(stock(t)).catch(() => null));
  const [c, g] = sheet(W, H, k);
  // 票边：背面是翻过来的，缺口也跟着换边
  g.save();
  if (!face) g.transform(-1, 0, 0, 1, W, 0);
  L.edge ? L.edge(g, t) : (g.beginPath(), g.roundRect(0, 0, W, H, 3));
  g.restore();
  g.clip('evenodd');
  L[side](g, t, A);
  if (t.nip) {
    const [x, y, r] = L.nip;
    punch(g, t.kind, face ? x : W - x, y, r);
  }
  drop(own);
  return c;
}
// 缩小：一回只缩一半，字和细线才不毛
export function small(c, w) {
  let s = c;
  for (;;) {
    const n = Math.max(w, Math.ceil(s.width / 2)),
      d = Object.assign(document.createElement('canvas'), { width: n, height: Math.round((n * c.height) / c.width) }),
      g = d.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(s, 0, 0, d.width, d.height);
    if (s !== c) s.width = s.height = 0;
    if (n <= w) return d;
    s = d;
  }
}
// 垫票的那块布：深的是呢子，浅的是麻布。一小块，铺开看不出接缝
export function felt(dark = true, n = 128) {
  const [c, g] = sheet(n, n, 1),
    R = dice('呢子'),
    I = g.createImageData(n, n),
    [r, q, b, k] = dark ? [22, 27, 38, 9] : [222, 213, 196, 13];
  const v = Float32Array.from({ length: n * n }, () => R() - 0.5);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // 横竖两道线交着织，再乱一点
      const at = (a, b) => v[((y + b + n) % n) * n + ((x + a + n) % n)],
        w = (at(0, 0) + at(1, 0) + at(2, 0)) * 0.5 + (at(0, 0) + at(0, 1) + at(0, 2)) * 0.5,
        l = (dark ? w : w * 0.7 + ((x + y) % 2 ? 0.16 : -0.16)) * k,
        i = (y * n + x) * 4;
      I.data.set([r + l, q + l, b + l * 1.1, 255], i);
    }
  g.putImageData(I, 0, 0);
  return c;
}
// 存成图片叫什么
export const title = (t) =>
  `车票 ${String(t.title)
    .replace(/[\\/:*?"<>|\n]/g, ' ')
    .slice(0, 60)} 第${t.n}号.png`;
// 存成一张图：正面在上，背面在下，搁在呢子上
export async function poster(t) {
  const k = 2.2,
    m = 54,
    w = W + m * 2,
    h = H * 2 + m * 2 + 34,
    [c, g] = sheet(w, h, k),
    P = g.createPattern(felt(), 'repeat'),
    R = dice(t.id || t.n);
  P.setTransform(new DOMMatrix().scale(1 / k));
  g.fillStyle = P;
  g.fillRect(0, 0, w, h);
  const V = g.createRadialGradient(w / 2, h * 0.42, 60, w / 2, h * 0.5, w * 0.95);
  V.addColorStop(0, 'rgba(255,255,255,.05)');
  V.addColorStop(1, 'rgba(0,0,0,.34)');
  g.fillStyle = V;
  g.fillRect(0, 0, w, h);
  for (const [i, side] of ['face', 'back'].entries()) {
    const q = await draw(t, side, k * 1.2);
    g.save();
    g.translate(w / 2, m + H / 2 + i * (H + 34));
    g.rotate(((R() - 0.5) * 1.6 * Math.PI) / 180);
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 26 * k;
    g.shadowOffsetY = 9 * k;
    g.drawImage(q, -W / 2, -H / 2, W, H);
    g.restore();
    q.width = q.height = 0;
  }
  return c;
}
