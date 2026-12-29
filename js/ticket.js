// 车票：到站给一张。正面是这一趟的画和起讫，背面是实账：你说了什么，它改了哪些文件，提交没有。
// 每条线的票照当地的样子做，画法在js/tickets/里各一份
import { W, H, sheet, punch } from './tickets/tools.js';
export { W, H };
const got = new Map(),
  pics = new Map();
const load = (u) => {
  if (!pics.has(u))
    pics.set(
      u,
      new Promise((ok, no) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => no(new Error(u));
        i.src = u;
      }),
    );
  return pics.get(u);
};
// t一张票，side正面face反面back，k几倍大
export async function draw(t, side = 'face', k = 2) {
  if (!got.has(t.line)) got.set(t.line, import(`./tickets/${t.line}.js`));
  const L = (await got.get(t.line)).default,
    A = { k },
    need = { ...L.art?.(t), ...(side === 'face' ? { pic: t.pic } : {}) };
  for (const n in need) if (need[n]) A[n] = await load(need[n]).catch(() => null);
  const [c, g] = sheet(W, H, k);
  // 票边：背面是翻过来的，缺口也跟着换边
  g.save();
  if (side !== 'face') g.transform(-1, 0, 0, 1, W, 0);
  L.edge ? L.edge(g, t) : (g.beginPath(), g.roundRect(0, 0, W, H, 3));
  g.restore();
  g.clip('evenodd');
  L[side](g, t, A);
  if (t.nip) {
    const [x, y, r] = L.nip;
    punch(g, t.kind, side === 'face' ? x : W - x, y, r);
  }
  return c;
}
