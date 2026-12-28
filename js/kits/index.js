// 行头：每条线都有自己的名签、立轴、帘子、坠子和印章，用当地的料子做。
// 样子写在js/kits/里各一份，这里管把它们换到页面上：颜色和料子进CSS变量，坠子换SVG，印章现画一方。
import fuji from './fuji.js';
import { hash } from '../audio.js';
const root = document.documentElement;
let now = fuji,
  tassel = null; // 日本那截流苏，写在index.html里
const had = new Set();
export const kit = () => now;
// 同一个字永远得到同一串随机数，重画也不会变样
export const dice = (s) => {
  let r = hash(s);
  return () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
};
// 印章画成一小张图，给CSS用。hollow：朱文，只留一圈边，字是红的
export function chop(k, w = 96, h = w, hollow = 0) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
    g = c.getContext('2d', { willReadFrequently: true });
  g.scale(w / 24, w / 24);
  k.seal(g, 0, 0, 24, (24 * h) / w);
  if (hollow) {
    const z = 1 - hollow * 2;
    g.globalCompositeOperation = 'destination-out';
    g.translate(12 * (1 - z), 12 * (1 - z));
    g.scale(z, z);
    k.seal(g, 0, 0, 24, 24);
  }
  return `url(${c.toDataURL()})`;
}
// 长卷的几样颜色，按时辰分
const MOOD = { night: '', gold: "[data-mood='gold']", day: "[data-mood='day']" };
let sheet = null;
export function dress(line) {
  const k = line?.kit || fuji;
  now = k;
  const cord = document.querySelector('#cord svg'),
    tas = document.querySelector('#tas svg');
  tassel ||= cord?.innerHTML;
  for (const v of had) root.style.removeProperty(v);
  had.clear();
  if (!k.id) delete root.dataset.line;
  else {
    root.dataset.line = k.id;
    const V = {
      ...k.css,
      '--cord': k.cord,
      '--chop': chop(k),
      '--chop2': chop(k, 96, 176),
      '--chop3': chop(k, 144, 144, 0.055),
      '--yinzi': k.sealInk,
      '--yz': k.sealFont || 0.76,
      '--yd': Math.max(0, -2 * (k.sealDrop || 0)),
    };
    for (const [a, b] of Object.entries(V)) {
      root.style.setProperty(a, b);
      had.add(a);
    }
  }
  sheet ||= document.head.appendChild(document.createElement('style'));
  sheet.textContent = Object.entries(k.scroll || {})
    .map(
      ([m, o]) =>
        `html[data-line] #hand.open${MOOD[m]}{${Object.entries(o)
          .map(([a, b]) => `--${a}:${b}`)
          .join(';')}}`,
    )
    .join('\n');
  // 两处各一份，渐变的名字不能重
  [cord, tas].forEach((s, i) => {
    if (s) s.innerHTML = (k.tassel || tassel).replace(/(id="|url\(#)(\w+)/g, `$1$2${i}`);
  });
}
