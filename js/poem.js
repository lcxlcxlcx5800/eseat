// 题画诗：车一停，画就算画完了，在天上空着的地方题两句，盖一方小印。哪两句，看它停在哪儿（行头里的words.poem）
import { kit } from './kits/index.js';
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
