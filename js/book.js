// 票夹：攒下来的票，按日子翻，按项目翻。同一趟车到了几回，就拿回形针别成一摞；点一张，拿到眼前
import { draw, felt, W, H } from './ticket.js';
import { Card } from './card.js';
import { cn, cq, how, dayCn } from './words.js';
import { lineAt } from './lines/index.js';
import { blank } from './lookout.js';
const DAY = 864e5,
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  frame = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), wait(60)]), // 让出一帧；窗被挡住了，系统不发，就自己走
  CSS = `
.jia { --ink: #efdfb8; --dim: #a29469; --hair: rgba(214, 178, 106, .27); --gold: #d9b56c; --red: #c9402f; --sh: rgba(0, 0, 0, .55); --cloth: #161b26;
  position: relative; color: var(--ink); background: var(--cloth) var(--felt) 0 0 / 64px; font: 400 14px/1.6 Zhuque, STFangsong, 'Songti SC', serif; font-synthesis: none; }
.jia.liang { --ink: #33291c; --dim: #857450; --hair: rgba(112, 84, 36, .32); --gold: #94702c; --red: #b3352a; --sh: rgba(70, 48, 14, .34); --cloth: #ded5c4; }
.jia button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
.jia > header { position: sticky; z-index: 3; top: 0; display: flex; align-items: baseline; gap: 30px; padding: var(--top, 44px) 38px 15px 34px;
  background: linear-gradient(var(--cloth) 74%, transparent); }
.jia h2 { margin: 0; font-size: 25px; line-height: 1.1; font-weight: 400; letter-spacing: .14em; }
.jia .qie { display: flex; gap: 20px; }
.jia .qie button { position: relative; padding: 2px 1px; font-size: 16px; letter-spacing: .08em; color: var(--dim); transition: color .2s; }
.jia .qie button:hover { color: var(--ink); }
.jia .qie [aria-selected='true'] { color: var(--ink); }
.jia .qie [aria-selected='true']::after { content: ''; position: absolute; left: 0; right: .08em; bottom: -2px; height: 1.6px; border-radius: 1px; background: var(--red); }
.jia .zong { margin: 0 0 0 auto; font-size: 13.5px; color: var(--dim); letter-spacing: .04em; }
.jia :is(.qie button, .fen):focus-visible { outline: 1px solid var(--gold); outline-offset: 4px; border-radius: 2px; }
/* 一天、一个项目，占一页：左边一条书脊，竖着写 */
.jia .ye1 { display: grid; grid-template-columns: 44px minmax(0, 1fr); column-gap: 30px; padding: 0 38px 34px 34px; }
.jia .ji { position: sticky; top: calc(var(--top, 44px) + 54px); align-self: start; margin: 1px 0 0; writing-mode: vertical-rl; display: flex; align-items: center; gap: 13px; font-size: 21px; line-height: 44px; font-weight: 400; letter-spacing: .13em; white-space: nowrap; max-height: 330px; }
.jia .ji b { font-weight: 400; overflow: hidden; text-overflow: ellipsis; }
.jia .ji small { font-size: 13px; letter-spacing: .1em; color: var(--dim); }
.jia .ji u { writing-mode: horizontal-tb; flex: none; display: grid; place-items: center; width: 22px; height: 22px; font-size: 15.5px; line-height: 1; letter-spacing: 0; text-decoration: none; color: #fbf1e2; background: var(--red); border-radius: 2.5px; margin-bottom: -3px; }
.jia .hang { display: flex; align-items: center; gap: 18px; height: 25px; color: var(--dim); font-size: 13.5px; letter-spacing: .03em; }
.jia .gui { position: relative; flex: 1; height: 13px; }
.jia .gui::before { content: ''; position: absolute; left: 0; right: 0; top: 6px; border-top: 1px solid var(--hair); }
.jia .gui i { position: absolute; top: 5px; height: 3px; min-width: 3px; border-radius: 2px; background: var(--gold); opacity: .78; transition: opacity .2s, box-shadow .2s; }
.jia .gui i.on { opacity: 1; box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--gold) 34%, transparent); }
.jia .gui u { position: absolute; top: 3px; height: 7px; border-left: 1px solid var(--hair); }
.jia .ge { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(var(--fw, 272px), 100%), 1fr)); gap: 25px 24px; margin-top: 13px; }
/* 一份：最上头是最近那张 */
.jia .fen { position: relative; scroll-margin: calc(var(--top, 44px) + 54px) 0 22px; aspect-ratio: ${W} / ${H}; rotate: var(--r, 0deg); transition: translate .32s cubic-bezier(.2, .8, .3, 1), rotate .32s; }
.jia .fen:hover { translate: 0 -5px; rotate: 0deg; }
.jia .fen.qu { translate: none; rotate: var(--r, 0deg); } /* 拿走了，空着的地方不跟着手动，放回来才对得准 */
.jia .fen canvas { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity .35s; }
.jia .fen i { position: absolute; inset: 3px 2px 1px; border-radius: 4px; box-shadow: 0 4px 9px var(--sh), 0 1px 2px var(--sh); }
.jia .fen.on canvas { opacity: 1; }
/* 还没印上画的，先是一张空白的纸；画浮上来了再收走，不然剪过的口子里也是纸 */
.jia .fen i::after { content: ''; position: absolute; inset: -3px -2px -1px; border-radius: 3.5px; background: var(--pa); }
.jia .fen.on i::after { opacity: 0; transition: opacity 0s .4s; }
.jia .fen.qu i::after { opacity: 0; transition: none; }
.jia .fen .di, .jia .fen.kuai canvas { transition: none; }
.jia .fen .di.a { translate: 4px 3.5px; rotate: 1.7deg; }
.jia .fen .di.b { translate: -4px 5px; rotate: -1.5deg; }
.jia .fen.qu > .mian, .jia .fen.qu:not(.duo) > i { opacity: 0; transition: none; }
.jia .fen svg { position: absolute; left: 7%; top: -9px; width: 15px; height: 39px; overflow: visible; rotate: -4deg; opacity: 0; transition: opacity .35s; }
.jia .fen.on svg { opacity: 1; }
.jia .kong { padding: 9vh 0 16vh; text-align: center; color: var(--dim); font-size: 16px; letter-spacing: .06em; }
.jia .kong i { display: block; width: 264px; aspect-ratio: ${W} / ${H}; margin: 0 auto 26px; border: 1.2px dashed var(--hair); border-radius: 4px; rotate: -1.4deg; }
.shou { position: fixed; z-index: 60; inset: 0; pointer-events: none; }
/* 往回放的路上，从钉在窗上换成搁在页面里。底下那层暗的退完了，它也就到了，该从页头底下过 */
.shou.sui { position: absolute; inset: auto 0; z-index: 2; transition: z-index 0s .38s; }
.shou.sui .mu { position: fixed; }
.shou .mu { background: rgba(6, 8, 14, .72); }
.shou .piao:not(.big) .yi { pointer-events: none; } /* 正放回去的那张不挡手，点得着底下的 */
@media (max-width: 720px) {
  .jia .ye1 { grid-template-columns: 30px minmax(0, 1fr); column-gap: 16px; padding: 0 18px 28px 14px; }
  .jia .ji { font-size: 17px; line-height: 30px; }
  .jia > header { flex-wrap: wrap; gap: 6px 22px; padding-inline: 18px; }
  .jia .zong { flex-basis: 100%; margin: 0; }
}
@media (prefers-reduced-motion: reduce) { .jia * { transition: none !important; } }`,
  // 回形针
  CLIP = `<svg viewBox="0 0 15 39" fill="none" stroke-linecap="round" aria-hidden="true"><path id="p" d="M3 12V30.5a4.6 4.6 0 0 0 9.2 0V7.2a3.5 3.5 0 0 0-7 0V28a2.2 2.2 0 0 0 4.4 0V12.4" stroke="rgba(0,0,0,.38)" stroke-width="1.7" transform="translate(.9 1.2)"/><path d="M3 12V30.5a4.6 4.6 0 0 0 9.2 0V7.2a3.5 3.5 0 0 0-7 0V28a2.2 2.2 0 0 0 4.4 0V12.4" stroke="#b9924a" stroke-width="1.5"/><path d="M3 12V30.5a4.6 4.6 0 0 0 9.2 0V7.2a3.5 3.5 0 0 0-7 0V28a2.2 2.2 0 0 0 4.4 0V12.4" stroke="#f6e3b0" stroke-width=".5" transform="translate(-.35 -.3)"/></svg>`;
const el = (tag, cls, ...kids) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.append(...kids);
    return e;
  },
  // 这一份画出来是什么样，全看这几样。没变，就不必重画
  keyOf = (S) => S.length + '|' + JSON.stringify({ ...S[0], pic: 0 }),
  ymd = (t) => {
    const d = new Date(t);
    return d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate();
  },
  midnight = (t) => new Date(t).setHours(0, 0, 0, 0),
  sum = (L, f) => L.reduce((a, t) => a + f(t), 0),
  // 一句总账
  tally = (L) => {
    const n = sum(L, (t) => t.commits.length);
    return [`${cq(L.length)}张`, `走了${how(sum(L, (t) => t.t1 - t.t0))}`, n ? `提交${cq(n)}回` : '']
      .filter(Boolean)
      .join('，');
  };
export class Book {
  // list：票；pic(t)：它的画在哪儿，没有就给空的；develop(t)：没留影的，照着那一刻现画一张；
  // act(做什么, 票)：save存图、run抄续跑命令；tab：先按什么翻；room：能滚动的是谁；roomy：装在哪儿
  constructor(root, o) {
    Object.assign(this, { list: [], tab: 'day', still: false, stage: null }, o);
    if (!document.getElementById('jia-css'))
      document.head.append(Object.assign(document.createElement('style'), { id: 'jia-css', textContent: CSS }));
    this.root = root;
    root.classList.add('jia');
    this.qie = el('div', 'qie');
    this.qie.setAttribute('role', 'tablist');
    for (const [k, t] of [
      ['day', '按日子'],
      ['work', '按项目'],
    ]) {
      const b = el('button', '', t);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.k = k;
      b.onclick = () => this.by(k);
      this.qie.append(b);
    }
    this.zong = el('p', 'zong');
    this.body = el('div', 'ce');
    root.replaceChildren(el('header', '', el('h2', '', '票夹'), this.qie, this.zong), this.body);
    this.hand = el('div', 'shou');
    (this.stage || root).append(this.hand);
    this.card = new Card({
      still: this.still,
      menu: [['turn', '翻面'], ['save', '存成图'], ...(this.run === false ? [] : [['run', '抄续跑命令']])],
      host: () => this._host(),
      act: (k, t) => this._act(k, t),
      home: (t) => this._at(t.raw || t),
      ride: (on) => this._ride(on),
      gone: (t, d) => this._down(d),
      shade: () => (this.root.classList.contains('liang') ? 0.32 : 0.52),
      turn: (d) => this.step(d),
    });
    this.eyes = new IntersectionObserver((L) => L.forEach((e) => this._see(e.target, e.isIntersecting)), {
      root: this.room || null,
      rootMargin: '420px 0px',
    });
    this.now = new IntersectionObserver(
      (L) => {
        for (const e of L) e.target.near = e.isIntersecting;
        this._darkroom();
      },
      { root: this.room || null },
    );
    this.jobs = [];
    this.moved = this.pace = 0; // 上一回滚动是什么时候，滚得多快（一毫秒几个点）
    let top = 0;
    (this.room || window).addEventListener(
      'scroll',
      () => {
        const y = (this.room || document.scrollingElement).scrollTop,
          t = performance.now();
        this.pace = Math.abs(y - top) / Math.max(8, t - this.moved);
        [top, this.moved] = [y, t];
      },
      { passive: true },
    );
    this.dye();
    addEventListener('keydown', (e) => this.card.big && this.card.key(e) && e.preventDefault());
    addEventListener('resize', () => this._fit());
    // 挪到更细的那块屏上了，也照着重画
    const sharp = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => (this._fit(), sharp()), { once: true }); // prettier-ignore
    sharp();
    blank(() => this.again());
    this.show();
  }
  // 深浅跟着系统
  dye(dark = this.dark ?? matchMedia('(prefers-color-scheme: dark)').matches) {
    this.root.classList.toggle('liang', !dark);
    this.root.style.setProperty('--felt', `url(${felt(dark).toDataURL()})`);
  }
  set(list) {
    const y = (this.room || document.scrollingElement).scrollTop;
    this.list = list;
    if (this.want) this.want = list.find((t) => t.id === this.want.id) || this.want;
    this.show();
    (this.room || document.scrollingElement).scrollTop = y;
  }
  // 翻到某一张，拿起来
  find(id) {
    const f = this._fen({ id });
    if (!f) return;
    f.scrollIntoView({ block: 'center' });
    setTimeout(() => {
      const f = this._fen({ id }); // 这一眨眼里，也许又添了一张
      if (f)
        this.pick(
          f,
          f.S.find((t) => t.id === id),
        );
    }, 260);
  }
  by(k) {
    if (k === this.tab) return;
    this.tab = k;
    this.ontab?.(k);
    this.show();
    (this.room || document.scrollingElement).scrollTo?.(0, 0);
  }
  // 分成一页一页：按日子，或者按项目；每一页里，同一趟车的别在一起
  pages() {
    const M = new Map(),
      day = this.tab === 'day';
    for (const t of [...this.list].sort((a, b) => b.t1 - a.t1)) {
      const k = day ? ymd(t.t1) : t.project;
      if (!M.has(k)) M.set(k, new Map());
      const S = M.get(k),
        q = t.sid || t.id || t.title;
      if (!S.has(q)) S.set(q, []);
      S.get(q).push(t);
    }
    return [...M].map(([k, S]) => ({ k, piles: [...S.values()] }));
  }
  show() {
    // 没变过的那几份接着用，画也还在：不然每到一站，整本都要白一下重画
    const was = (this.was = new Map((this.fens || []).map((f) => [f.key, f])));
    this.eyes.disconnect();
    this.now.disconnect();
    this.fens = [];
    for (const b of this.qie.children) b.setAttribute('aria-selected', b.dataset.k === this.tab);
    const L = this.list,
      P = this.pages();
    this.flat = P.flatMap((p) => p.piles.flat());
    this.zong.textContent = L.length
      ? `${cq(L.length)}张，${cq(new Set(L.map((t) => t.project)).size)}个项目，${cq(new Set(L.map((t) => ymd(t.t1))).size)}天`
      : '';
    this.body.replaceChildren(
      ...(L.length
        ? P.map((p) => this._page(p))
        : [el('div', 'kong', el('i'), '还没有票。哪趟车到站，票就夹在这儿。')]),
    );
    this.was = null;
    for (const f of was.values()) {
      f.want = f.near = false;
      this._free(f);
    }
    this.jobs = this.jobs.filter((f) => f.want);
    for (const f of this.fens) {
      this.eyes.observe(f);
      this.now.observe(f);
    }
    // 正拿在手里的、正放回去的那张，原处还空着
    if (this.held && (this.card.big || this.card.homing)) {
      this.held = this._fen(this.want);
      this.held?.classList.add('qu');
    }
  }
  _fen(t) {
    return t && this.fens.find((f) => f.S.some((x) => x.id === t.id));
  }
  _page({ k, piles }) {
    const L = piles.flat(),
      day = this.tab === 'day',
      t = L[0].t1,
      ago = Math.round((midnight(Date.now()) - midnight(t)) / DAY),
      ji = el('h3', 'ji');
    if (day)
      ji.append(
        el('b', '', dayCn(t)),
        ...(ago === 0
          ? [el('u', '', '今')]
          : [el('small', '', ago === 1 ? '昨天' : '周' + '日一二三四五六'[new Date(t).getDay()])]),
      );
    else
      ji.append(
        el('b', '', k),
        el('small', '', ago === 0 ? '今天还在走' : ago === 1 ? '昨天走过' : `${cq(ago)}天前走过`),
      );
    const gui = el('div', 'gui'),
      [a, b] = day ? [midnight(t), midnight(t) + DAY] : [midnight(Math.min(...L.map((t) => t.t0))), midnight(t) + DAY], // 一个项目：从头一天到最近一天
      at = (x) => Math.max(0, Math.min(100, ((x - a) / (b - a)) * 100));
    // 行车图：一天是二十四个钟头，一个项目是这些日子，哪一段在跑就落一笔
    if (day) for (const h of [6, 12, 18]) gui.append(Object.assign(el('u'), { style: `left:${at(a + h * 36e5)}%` }));
    const bars = new Map();
    for (const t of L) {
      const i = el('i');
      i.style.left = at(t.t0) + '%';
      i.style.width = at(t.t1) - at(t.t0) + '%';
      gui.append(i);
      bars.set(t, i);
    }
    const ge = el('div', 'ge', ...piles.map((S) => this._pile(S, bars)));
    return el('section', 'ye1', ji, el('div', '', el('div', 'hang', gui, el('span', '', tally(L))), ge));
  }
  _pile(S, bars) {
    const t = S[0],
      key = keyOf(S),
      old = this.was?.get(key);
    if (old) {
      this.was.delete(key);
      Object.assign(old, { S, bars });
      this.fens.push(old);
      return old;
    }
    const f = el('button', 'fen' + (S.length > 1 ? ' duo' : ''));
    f.type = 'button';
    Object.assign(f, { key, S, bars, k: 0 }); // k：画了几倍大，0是还没画
    f.setAttribute('aria-label', `${t.title}，${t.project}${S.length > 1 ? `，一摞${cq(S.length)}张` : ''}`);
    f.style.setProperty(
      '--r',
      (
        ((([...(t.id || t.title)].reduce((a, c) => (a * 31 + c.charCodeAt()) | 0, 7) >>> 0) % 100) / 100 - 0.5) *
        2.1
      ).toFixed(2) + 'deg',
    );
    f.style.setProperty('--pa', lineAt(t.line).paper[t.mood]);
    if (S.length > 2) f.append(el('canvas', 'di b'));
    if (S.length > 1) f.append(el('canvas', 'di a'));
    f.append(el('i'), el('canvas', 'mian'));
    f.cv = [...f.querySelectorAll('canvas')];
    if (S.length > 1) f.insertAdjacentHTML('beforeend', CLIP);
    f.onclick = () => this.pick(f);
    const lit = (on) => f.S.forEach((t) => f.bars.get(t)?.classList.toggle('on', on));
    f.onpointerenter = f.onfocus = () => lit(true);
    f.onpointerleave = f.onblur = () => lit(false);
    this.fens.push(f);
    return f;
  }
  // ── 画 ──快翻到了才画，翻远了就放掉。画好的画布直接摆上去，不压成图再解开：压好的、解开的都要等回收，翻一阵就攒出几百兆
  _see(f, on) {
    f.want = on;
    if (!on) this._free(f);
    else if (!f.k) this._line(f);
  }
  _line(f) {
    if (!this.jobs.includes(f)) this.jobs.push(f);
    this._work();
  }
  _free(f) {
    if (!f.k) return;
    f.k = 0;
    f.classList.remove('on');
    for (const c of f.cv) c.width = c.height = 0;
  }
  // 画布全空了：摆着的、手里的，照样重画
  again() {
    this.era = (this.era || 0) + 1;
    for (const f of this.fens) {
      if (!f.k) continue;
      f.k = 0;
      f.classList.remove('on');
      this._line(f);
    }
    this.card.again();
  }
  _k(f) {
    return Math.min(3, ((f.offsetWidth || 280) / W) * (devicePixelRatio || 1) * 1.04);
  }
  // 窗拉大了，或者挪到更细的屏上：摆着的那几张重画一遍，不然是糊的
  _fit() {
    this.card.lay();
    clearTimeout(this.ft);
    this.ft = setTimeout(() => {
      for (const f of this.fens) if (f.want && f.k && this._k(f) > f.k * 1.05) this._line(f);
    }, 260);
  }
  async _work() {
    if (this.busy) return;
    this.busy = true;
    for (;;) {
      // 滚得飞快，一闪就过去的不画：看不清，还白白占着内存。慢下来，眼前的先画。手里那张正飞着，也先等等，不然它会卡在半空
      while ((this.pace > 3 && performance.now() - this.moved < 100) || !this.card.calm || this.fall) await wait(40);
      this.jobs = this.jobs.filter((f) => f.want && f.isConnected && !(f.k > this._k(f) / 1.05));
      const f = this.jobs.find((f) => f.near) || this.jobs[0];
      if (!f) break;
      this.jobs.splice(this.jobs.indexOf(f), 1);
      // 哪一张出了岔子，过一会儿再画一回；都不许把后面的堵住
      await Promise.race([this._paint(f), wait(8000).then(() => Promise.reject(new Error('画得太久')))]).catch((e) => {
        console.warn(e);
        if ((f.bad = (f.bad || 0) + 1) < 3) setTimeout(() => f.want && !f.k && this._line(f), 1200 * f.bad);
      });
      await frame();
    }
    this.busy = false;
    this._darkroom();
  }
  async _paint(f, t = f.S[0]) {
    const era = this.era,
      pic = (await this.pic?.(t)) || null,
      k = this._k(f),
      c = await draw({ ...t, pic }, 'face', k);
    if (era !== this.era)
      this._line(f); // 画到一半全空了，这张不算
    else if (f.want && f.isConnected) {
      for (const to of f.cv) {
        to.width = c.width;
        to.height = c.height;
        const g = to.getContext('2d', { willReadFrequently: true }); // 不单占图层，也不占显存
        g.drawImage(c, 0, 0);
        // 垫在底下的压暗一点。不用滤镜：那样每一张都要单占一层
        if (to !== f.cv.at(-1)) {
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = `rgba(0,0,0,${to.classList.contains('a') ? 0.14 : 0.26})`;
          g.fillRect(0, 0, c.width, c.height);
        }
      }
      f.cv.at(-1).getContext('2d').getImageData(0, 0, 1, 1); // 等它真画好了再画下一张，不然全堆到同一帧里，滚着就卡
      f.k = k;
      f.bad = 0;
      f.classList.toggle('kuai', performance.now() - this.moved < 150); // 正滚着，就不用慢慢浮上来了
      f.classList.add('on');
    }
    c.width = c.height = 0;
  }
  // 暗房：没留影的，趁闲着一张张冲出来，换上去。正翻着、手里的票正动着，都先不换，免得卡一下
  async _darkroom() {
    if (this.dev || !this.develop) return;
    this.dev = true;
    const done = (this.tried ||= new Set()),
      next = () => this.fens.find((f) => f.near && f.k && !f.S[0].shot && !done.has(f.S[0].id))?.S[0],
      idle = async (ms) => {
        while (this.busy || this.card.go || performance.now() - this.moved < ms) await wait(80);
      };
    for (let t; await idle(1500), (t = next()); await wait(30)) {
      done.add(t.id);
      if (!(await this.develop(t).catch((e) => console.warn(e)))) continue;
      await idle(300);
      const f = this._fen(t), // 冲的工夫里，这一页也许重排过
        x = f?.S.find((x) => x.id === t.id);
      if (!x) continue;
      x.shot = 1;
      f.key = keyOf(f.S);
      if (x === f.S[0] && f.want) await this._paint(f).catch((e) => console.warn(e));
    }
    this.dev = false;
  }
  // ── 拿起来看 ──
  _host() {
    const { clientWidth: w, clientHeight: h } = this.room ? this.hand : document.documentElement, // 往回放的路上，罩子没有高矮
      k = Math.min((0.82 * w) / W, (0.72 * h) / H, 2.3);
    return {
      el: this.hand,
      h,
      cut: h,
      tuck: [0, 0, 0, 0.6],
      up: [0, 0, 0, 0.6],
      big: [w / 2, h / 2 - 12, 0, k],
      gap: 17,
      fs: 14.5,
    };
  }
  // 它躺在哪儿：中心、斜几度、几倍大
  _at(t) {
    const f = this._fen(t);
    if (!f?.isConnected) return null;
    const b = f.getBoundingClientRect(),
      h = this.hand.getBoundingClientRect(),
      r = parseFloat(getComputedStyle(f).rotate) || 0;
    return [b.left + b.width / 2 - h.left, b.top + b.height / 2 - h.top, r, f.offsetWidth / W];
  }
  // 往回放的路上，票和别的票一起滚，一帧也不差：罩子原地换成搁在页面里的。嵌在别人的页面里时，罩子比票夹还大，搁不进去
  _ride(on) {
    if (this.room) return null;
    const top = () => this.hand.getBoundingClientRect().top,
      was = top();
    this.hand.classList.toggle('sui', on);
    this.hand.style.top = on ? -this.root.getBoundingClientRect().top + 'px' : '';
    return was - top();
  }
  async pick(f, t = f.S[0], way = 0) {
    if (this.held === f && this.want.id === t.id && this.card.retake()) return;
    this.card.land();
    if (way) f.scrollIntoView({ block: 'nearest' }); // 用键盘翻到的，也许在窗外头；用手点的就在眼前，别叫票夹跳一下
    const from = this._at(t);
    this._down();
    this.held = f;
    this.want = t; // 按得快的时候，照最后要的那张
    const pic = (await this.pic?.(t)) || null;
    if (this.want.id !== t.id) return;
    const top = f.S[0].id === t.id && f.classList.contains('on') && f.querySelector('.mian'),
      go = this.card.lift({ ...t, pic, raw: t }, from, way, top || null);
    this._say(f, t);
    await go;
    if (this.held === f && this.card.big) f.classList.add('qu');
  }
  // 这一摞里的第几张
  _say(f, t) {
    let s = this.card.lan.querySelector('span');
    if (!s) {
      s = el('span', '');
      this.card.lan.append(s);
    }
    s.hidden = f.S.length < 2;
    s.textContent = `${cn(f.S.findIndex((x) => x.id === t.id) + 1)}／${cn(f.S.length)}`;
  }
  // d：放回来的时候还差多少，横、竖、斜几度、大几成。差得看得出来，这一段由它自己走完。
  // 一帧帧自己摆，不用现成的动画：那样苹果的引擎要给它现搭图层，放稳的那一下就要停三四十毫秒
  _down(d) {
    const f = this.held;
    for (const f of this.fens) {
      if (!f.classList.contains('qu')) continue;
      f.classList.add('kuai'); // 马上就在，不用慢慢浮上来，不然原处要空一下
      f.classList.remove('qu');
    }
    this.held = null;
    if (!d || !f?.k || this.still || Math.hypot(d[0], d[1]) < 0.5) return;
    this.fall?.();
    const L = f.S.length > 1 ? [f.cv.at(-1)] : [f.querySelector('i'), f.cv.at(-1)],
      a = (-parseFloat(f.style.getPropertyValue('--r')) * Math.PI) / 180, // 它自己就斜着，横竖要照它的来
      x = d[0] * Math.cos(a) - d[1] * Math.sin(a),
      y = d[0] * Math.sin(a) + d[1] * Math.cos(a),
      put = (k) => {
        for (const e of L)
          e.style.transform = k
            ? `translate(${x * k}px, ${y * k}px) rotate(${d[2] * k}deg) scale(${1 + (d[3] - 1) * k})`
            : '';
        f.style.zIndex = k ? 2 : '';
      },
      t0 = performance.now(),
      end = (this.fall = () => {
        put(0);
        if (this.fall === end) this.fall = null;
      }),
      go = () => {
        if (this.fall !== end) return;
        const u = (performance.now() - t0) / 260;
        if (u >= 1) return end();
        put(Math.exp(-2.86 * u) * (1 - u)); // 一开头和飞过来的时候一样快
        frame().then(go);
      };
    go();
  }
  step(d) {
    const i = this.flat.findIndex((t) => t.id === this.want?.id),
      n = i >= 0 && this.flat[i + d];
    if (n) this.pick(this._fen(n), n, d);
  }
  async _act(k, t) {
    const r = await this.act?.(k, t.raw || t);
    if (typeof r === 'string') this.card.note(r, k);
  }
}
