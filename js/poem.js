// 题画诗：车一停，画就算画完了，在天上空着的地方题两句，盖一方小印。哪两句，看它停在哪儿（行头里的words.poem）
import { kit } from './kits/index.js';
const MO = '#22292c', // 墨
  FEN = '#e9eee6', // 粉
  lum = (c) => 0.05 + c.reduce((s, v, i) => s + [0.213, 0.715, 0.072][i] * v ** 2.2, 0),
  hex = (t) => [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16) / 255),
  ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
// 用墨写还是用粉写：诗从画的上头一直题到四成高，看那一段天有多亮，哪样都看得清就用哪样。
// 立轴的画裁矮了（brow，上头裁掉几成），诗就落到更低的地方，那儿也更亮
export function quill(sc, brow = 0) {
  const { y, h } = sc.lens || { y: 0, h: 1 },
    [T, M, H] = sc.pal,
    L = [0.06, 0.22, 0.38].map((v) => {
      const k = (sc.A * (1 - y - h * (brow + v)) - sc.yh) / (sc.A - sc.yh),
        [a, b, q] = k > 0.4 ? [M, T, ss(0.4, 1.06, k)] : [H, M, ss(-0.02, 0.4, k)];
      return lum(a.map((c, i) => c + (b[i] - c) * q));
    }),
    worst = (t) => Math.min(...L.map((l) => Math.max(l / lum(hex(t)), lum(hex(t)) / l)));
  return worst(MO) > worst(FEN) ? MO : FEN;
}
export function inscribe(el, k) {
  const L = (k && kit().words?.poem?.[k]) || null,
    id = L ? L.join() : '';
  if ((el.dataset.t || '') === id) return;
  el.dataset.t = id;
  clearTimeout(el.off);
  el.classList.toggle('on', !!L);
  if (!L) {
    el.off = setTimeout(() => el.replaceChildren(), 900); // 先淡下去，再擦掉
    return;
  }
  // 一个字一个字写上去；末了才盖印
  const out = [];
  let i = 0;
  const add = (tag, t) => {
    const e = document.createElement(tag);
    e.textContent = t;
    e.style.setProperty('--i', i++);
    out.push(e);
  };
  L.forEach((l, n) => {
    if (n) out.push(document.createElement('br'));
    for (const c of l) add('b', c);
  });
  i += 2;
  add('i', '席');
  el.replaceChildren(...out);
}
