// 横着一年，竖着一天：一条线一扇长窗，四格是同一处的春夏秋冬，同一座山从夏天横到秋天；从上往下，天从亮走到黑。
// 指到哪一格，底下说那时候窗外有什么；点一下，就过去看
import { lineAt } from './index.js';
const SEASON = ['春', '夏', '秋', '冬'],
  MON = [3, 6, 9, 0];
// 线，时辰，四格各是几点（从零点起的分钟），窗外有什么
const YEAR = [
  [
    'fuji',
    '破晓',
    [349, 313, 403, 442],
    [
      '樱花开了，水田里映着一轮红日。',
      '远山上了青绿，田也绿了。',
      '富士山染成赭石，一树枫红。',
      '雪落在金笺上，屋顶都白了。',
    ],
  ],
  [
    'china',
    '上午',
    [600, 600, 600, 600],
    [
      '油菜花黄到江边，杏花落在水上。',
      '满田新绿，江湾里开着荷花。',
      '稻子黄了，村口的树红了。',
      '雪不用画，纸空着就是雪，只点几树红梅。',
    ],
  ],
  [
    'swiss',
    '正午',
    [760, 760, 760, 760],
    ['苹果花开，低处还剩几片雪。', '草场一直绿到山脚。', '落叶松黄了。', '全埋在雪里，只有湖还蓝着。'],
  ],
  [
    'norway',
    '午后',
    [880, 880, 880, 880],
    ['雪往山上退，桦树发了新芽。', '草绿到水边，屋顶上也长着草。', '山坡红透，桦树金黄。', '两岸全白，桦树只剩枝子。'],
  ],
  [
    'france',
    '傍晚',
    [1067, 1102, 1012, 971],
    ['杏花开在青麦田里。', '薰衣草一垄一垄，麦子黄了。', '葡萄园红了，白杨金黄。', '霜盖住田垄。'],
  ],
  [
    'portugal',
    '入暮',
    [1127, 1167, 1073, 1038],
    ['釉里添一点锰紫，坡上开着花。', '铜绿，是葡萄叶。', '锑黄，葡萄叶也黄了。', '只用一种蓝。'],
  ],
  [
    'usa',
    '夜里',
    [1330, 1330, 1330, 1330],
    ['荒原上开满野花。', '河边的杨树绿着。', '杨树黄了，叶子漂在河上。', '红岩底下一片雪。'],
  ],
];
// 画有多大，一格多大，格子之间空多少
const W = 2000,
  H = 2454,
  w = 495.5,
  h = 330,
  gx = 6,
  gy = 24,
  pc = (a, b) => ((a / b) * 100).toFixed(3) + '%';
const CSS = `
.year figure { margin: 0; }
.year .sheet { position: relative; margin: 62px 0 0 34px; }
.year img { display: block; width: 100%; height: auto; }
.year .sheet i { position: absolute; white-space: nowrap; font: 400 21px/1.2 var(--zi); letter-spacing: 0; color: var(--soft); transition: color .3s; }
.year .sheet .m { top: -35px; translate: -50%; }
.year .sheet .t { right: calc(100% + 11px); writing-mode: vertical-rl; letter-spacing: .12em; translate: 0 -50%; }
.year .sheet i.on { color: var(--hot); }
.year button { position: absolute; padding: 0; border: 0; background: none; cursor: pointer; transition: background .35s; }
.year .sheet:hover button:not(:hover) { background: color-mix(in srgb, var(--room) 38%, transparent); }
.year button:focus-visible { outline: 2px solid var(--hot); outline-offset: 2px; }
.year figcaption { min-height: 3.3em; margin: 18px 0 0 34px; font-size: 17px; line-height: 1.65; color: var(--soft); }
.year figcaption b { margin-right: .8em; font: 400 21px/1.4 var(--zi); letter-spacing: .1em; color: var(--ink); }
@media (hover: none) { .year .sheet:hover button:not(:hover) { background: none; } }
@media (max-width: 700px) { .year .sheet, .year figcaption { margin-left: 22px; } .year .sheet i { font-size: 15px; } .year .sheet .t { right: calc(100% + 6px); } .year .sheet .m { top: -27px; } .year figcaption { min-height: 5em; } }`;
export function year(el, { go, base = '' }) {
  if (!document.getElementById('year-css'))
    document.head.append(Object.assign(document.createElement('style'), { id: 'year-css', textContent: CSS }));
  el.classList.add('year');
  const make = (tag, o = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    at = (e, x, y, a, b) => {
      Object.assign(e.style, { left: pc(x, W), top: pc(y, H) });
      if (a) Object.assign(e.style, { width: pc(a, W), height: pc(b, H) });
      return e;
    },
    head = '指到哪一格，就说那时候窗外有什么；点一下，过去看。',
    text = make('figcaption', { textContent: head, ariaLive: 'polite' }),
    sheet = make(
      'div',
      { className: 'sheet' },
      make('img', { src: `${base}prints/year.webp`, alt: '', loading: 'lazy', width: W, height: H }),
    ),
    M = SEASON.map((s, i) => at(make('i', { className: 'm', textContent: s }), i * (w + gx) + w / 2, 0)),
    T = YEAR.map(([, t], j) => at(make('i', { className: 't', textContent: t }), 0, j * (h + gy) + h / 2)),
    lit = (i, j) => {
      M.forEach((m, k) => m.classList.toggle('on', k === i));
      T.forEach((t, k) => t.classList.toggle('on', k === j));
    };
  let here = -1;
  for (const m of M) m.style.top = '';
  for (const t of T) t.style.left = '';
  sheet.append(...M, ...T);
  YEAR.forEach(([id, t, tod, say], j) =>
    SEASON.forEach((s, i) => {
      const l = lineAt(id),
        b = at(make('button', { type: 'button' }), i * (w + gx), j * (h + gy), w, h),
        r = [i ? 0 : 1, i === 3 ? 1 : 0].map((k) => (k ? `${pc(44, w)} / ${pc(44, h)}` : 0));
      b.setAttribute('aria-label', `${l.name}，${s}天的${t}，${say[i]}`);
      b.dataset.line = id;
      b.dataset.m = MON[i];
      b.style.borderStartStartRadius = b.style.borderEndStartRadius = r[0];
      b.style.borderStartEndRadius = b.style.borderEndEndRadius = r[1];
      b.onpointerenter = b.onfocus = () => {
        lit(i, j);
        text.replaceChildren(make('b', { textContent: `${l.name}·${s}天的${t}` }), say[i]);
      };
      b.onpointerleave = b.onblur = () => {
        lit(-1, here);
        text.textContent = head;
      };
      b.onclick = () => go(id, [MON[i], tod[i]], `${l.name}，${s}天的${t}。${say[i]}`);
      sheet.append(b);
    }),
  );
  el.append(make('figure', {}, sheet, text));
  return (id) => {
    here = YEAR.findIndex((y) => y[0] === id);
    lit(-1, here);
  };
}
