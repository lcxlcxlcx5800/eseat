// 七曲屏风：一曲一条线，各挂着当地的名签。指到哪一曲，哪一曲就展宽；点一下，就走那条线
import { LINES, lineAt } from './index.js';
import { Slips, CELL } from '../slips.js';
import { TYPE } from '../type.js';
import { blank } from '../lookout.js';
import fuji from '../kits/fuji.js';
import china from '../kits/china.js';
import swiss from '../kits/swiss.js';
import norway from '../kits/norway.js';
import france from '../kits/france.js';
import portugal from '../kits/portugal.js';
import usa from '../kits/usa.js';
export const KIT = { fuji, china, swiss, norway, france, portugal, usa };
const CSS = `
.ping { display: flex; height: var(--ph, 340px); padding: 7px; gap: 0; border-radius: 5px;
  background: linear-gradient(#3a2a1c, #1d130b); box-shadow: 0 0 0 1px rgba(214,178,106,.55), 0 14px 34px rgba(4,8,22,.34); }
.ping button { position: relative; flex: 1 1 0; min-width: 0; height: 100%; overflow: hidden; padding: 0; border: 0; border-radius: 1px;
  background: var(--card) var(--eye) 50% / cover; transition: flex-grow .7s cubic-bezier(.22,.8,.2,1); cursor: pointer; }
.ping button + button { box-shadow: -1px 0 0 rgba(214,178,106,.6); }
.ping button::after { content: ''; position: absolute; inset: 0; pointer-events: none; transition: opacity .6s;
  background: linear-gradient(90deg, rgba(4,8,20,.42), rgba(4,8,20,.05) 26%, rgba(255,255,255,.05) 70%, rgba(255,255,255,.12)); }
.ping button:nth-child(even)::after { background: linear-gradient(270deg, rgba(4,8,20,.42), rgba(4,8,20,.05) 26%, rgba(255,255,255,.05) 70%, rgba(255,255,255,.12)); }
.ping button[aria-pressed='true'] { flex-grow: 2.5; }
.ping:hover button[aria-pressed='true'] { flex-grow: 1.7; }
.ping button:hover, .ping:hover button[aria-pressed='true']:hover, .ping button:focus-visible { flex-grow: 2.9; }
.ping button:hover::after, .ping button[aria-pressed='true']::after { opacity: .35; }
.ping button:focus-visible { outline: 2px solid #f3dca4; outline-offset: -4px; }
.ping canvas { position: absolute; z-index: 1; top: 0; right: calc(var(--tz, 1) * 1px); width: calc(var(--tz, 1) * 55px); height: calc(var(--tz, 1) * 165px);
  transform-origin: 50% 0; transition: rotate .5s; rotate: var(--tilt); }
.ping button:hover canvas { animation: ping 1.5s ease-out; }
@keyframes ping { 0% { rotate: var(--tilt) } 22% { rotate: 5deg } 48% { rotate: -3.4deg } 74% { rotate: 1.8deg } 100% { rotate: var(--tilt) } }
@media (max-width: 700px) {
  .ping { flex-wrap: wrap; height: auto; }
  .ping button { flex: 1 1 24%; height: 236px; }
  .ping button:nth-child(n + 5) { flex-basis: 32%; }
  .ping button[aria-pressed='true'], .ping:hover button[aria-pressed='true'], .ping button:hover, .ping button:focus-visible { flex-grow: 1.7; }
}
@media (prefers-reduced-motion: reduce) { .ping button, .ping canvas { transition: none; animation: none !important; } }`;
export function screen(el, { pick, hover, base = '' }) {
  if (!document.getElementById('ping-css'))
    document.head.append(Object.assign(document.createElement('style'), { id: 'ping-css', textContent: CSS }));
  el.classList.add('ping');
  let at = '';
  const B = LINES.map((l, i) => {
    const b = document.createElement('button'),
      c = Object.assign(document.createElement('canvas'), { width: CELL.w * 5, height: CELL.h * 5 });
    b.type = 'button';
    b.dataset.line = l.id;
    b.setAttribute('aria-label', `${l.name}，${l.route}，${l.art}`);
    b.style.setProperty('--card', `url(${base}art/cards/${l.id}.webp)`);
    b.style.setProperty('--eye', l.eye + '%');
    b.style.setProperty('--tilt', [-1.1, 0.8, -0.5, 1.2, -0.9, 0.6, -1.2][i] + 'deg');
    b.append(c);
    b.onclick = () => pick(l.id);
    b.onpointerenter = b.onfocus = () => hover?.(l);
    b.onpointerleave = b.onblur = () => hover?.(lineAt(at));
    el.append(b);
    return { l, b, c };
  });
  // 名签：各用各的料子写。正在走的那条，签尾盖着印
  const paint = () => {
    for (const { l, c } of B) {
      const S = new Slips(5, 1);
      S._paint(0, { id: l.id, title: l.route, mark: l.mark, state: l.id === at ? 'go' : 'run' }, KIT[l.id]);
      const g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(S.c, 0, 0);
    }
  };
  document.fonts?.load(`40px ${TYPE}`, '行').then(paint, paint);
  blank(paint);
  return (id) => {
    if (id === at) return;
    at = id;
    for (const { l, b } of B) b.setAttribute('aria-pressed', l.id === at);
    paint();
    hover?.(lineAt(at));
  };
}
