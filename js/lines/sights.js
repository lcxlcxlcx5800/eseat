// 沿途十景：一景一扇长窗，七格是七条线，同一根电线从左拉到右。指到哪一格，底下说那条线上怎么样；点一下，就过去看
import { LINES } from './index.js';
import { KIT } from './screen.js';
import { TEN } from '../demo.js';
// [动作, 画题, 说明, 画里是几月几点（从零点起的分钟）]
const SIGHTS = [
  [
    'edit',
    '沿路添灯',
    '每改一个文件，路边多亮起一户人家。从左往右，灯一格比一格多，月亮一格比一格细，那是上下文在用掉。',
    [0, 1290],
  ],
  ['tunnel', '长隧照影', '命令跑得久，车就进隧道。玻璃成了镜子，映着命令和秒数，跑完才出来。', [9, 1010]],
  ['rain', '车窗骤雨', '出错就下雨，顺上一阵子才放晴。从左往右，雨一格一格停下来。', [6, 1180]],
  ['sea', '临水归帆', '它去查网页，窗外就开到水边。七处水，各有各的船。', [9, 1044]],
  ['commit', '满天灯火', '提交代码，夜里满天都亮：花火，鱼灯，极光，纸灯。白天惊起一群鸟。', [6, 1400]],
  ['meet', '暮野来车', '派出子agent，远处开过一列亮着灯的车。这一列七节车厢，七条线各画一节。', [9, 1078]],
  ['fuji', '云开见山', '一口气跑满40分钟，平时看不见的会自己出来。', [0, 442]],
  ['crane', '信使叩窗', '天上飞的是别的会话。哪一只有事，就带着名签飞到窗边。', [3, 850]],
  ['arrive', '小站候人', '跑完了，停在以它命名的小站，有人在等你。', [0, 1290]],
  ['ask', '红灯问路', '有事要你定，车就停在一盏写着“候”的灯前。', [9, 1082]],
];
const CSS = `
.sights { display: grid; gap: clamp(14px, 2.6vh, 26px); margin-top: 30px; }
.sights figure { margin: 0; }
.sights .long { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.sights img { grid-area: 1 / 1 / 2 / 8; display: block; width: 100%; height: auto; }
.sights button { position: relative; grid-row: 1; margin: 0 .5%; padding: 0; border: 0; background: none; cursor: pointer; transition: background .35s; }
.sights button:first-of-type { margin-left: 0; border-radius: 18.4% 0 0 18.4% / 9.6% 0 0 9.6%; }
.sights button:last-of-type { margin-right: 0; border-radius: 0 18.4% 18.4% 0 / 0 9.6% 9.6% 0; }
.sights .long:hover button:not(:hover) { background: color-mix(in srgb, var(--room) 50%, transparent); }
.sights button:focus-visible { outline: 2px solid var(--hot); outline-offset: 2px; }
.sights button::after { content: ''; position: absolute; left: 50%; bottom: -9px; width: 16px; height: 2px; margin-left: -8px; border-radius: 1px; background: var(--hot); opacity: 0; transition: opacity .5s; }
.sights button[aria-current]::after { opacity: 1; }
.sights figcaption { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 18px; align-items: baseline; margin-top: 16px; }
.sights b { font: 400 21px/1.4 var(--zi); letter-spacing: .1em; }
.sights small { min-height: 3.3em; font-size: 16px; line-height: 1.65; color: var(--soft); }
.sights small i { margin-right: .8em; font-style: normal; color: var(--ink); }
@media (hover: none) { .sights .long:hover button:not(:hover) { background: none; } }
@media (max-width: 700px) { .sights figcaption { grid-template-columns: 1fr; } .sights small { min-height: 5em; } }`;
export function sights(el, { go, base = '' }) {
  if (!document.getElementById('sights-css'))
    document.head.append(Object.assign(document.createElement('style'), { id: 'sights-css', textContent: CSS }));
  el.classList.add('sights');
  const make = (tag, o = {}, ...kids) => {
      const e = Object.assign(document.createElement(tag), o);
      e.append(...kids);
      return e;
    },
    all = [];
  for (const [k, name, say, when] of SIGHTS) {
    const text = make('small', { textContent: say }),
      long = make(
        'div',
        { className: 'long' },
        make('img', { src: `${base}prints/${k}.webp`, alt: '', loading: 'lazy', width: 2000, height: 540 }),
      );
    LINES.forEach((l, i) => {
      const own = KIT[l.id].words?.ten?.[k] || TEN.find((x) => x[0] === k).slice(1),
        b = make('button', { type: 'button' });
      b.setAttribute('aria-label', `${l.name}，${own[0]}`);
      b.dataset.line = l.id;
      b.style.gridColumn = i + 1;
      b.onpointerenter = b.onfocus = () =>
        text.replaceChildren(make('i', { textContent: `${l.name}·${own[0]}` }), own[2]);
      b.onpointerleave = b.onblur = () => (text.textContent = say);
      b.onclick = () => go(k, l.id, when);
      long.append(b);
      all.push(b);
    });
    el.append(make('figure', {}, long, make('figcaption', {}, make('b', { textContent: name }), text)));
  }
  return (id) => {
    for (const b of all)
      b.dataset.line === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current');
  };
}
