// 把窗外、玻璃、横卷、声音和这台Mac接到一起。
import { Scene } from './scene.js';
import { LINES, lineAt, lineOf, today as turn } from './lines/index.js';
import { dress, kit } from './kits/index.js';
import { inscribe, quill } from './poem.js';
import { Slips } from './slips.js';
import { Cabin, hash } from './audio.js';
import { ROOM, room, css } from './palette.js';
import { weather, air } from './weather.js';
import { PIC, square } from './darkroom.js';
import { Conductor } from './conductor.js';
import { Pane } from './pane.js';
import { Scroll } from './scroll.js';
import { Hang, ART, BOX, crop } from './hang.js';
import { Tags } from './tags.js';
import { Press } from './press.js';
import { Halo } from './halo.js';
import { blank, look } from './lookout.js';
import { Strain } from './strain.js';
import { Desk, PANE, store, trayIcon, dockIcon } from './desk.js';
import { absent, totals, Session } from './sessions.js';
import { cq, cn, how, say } from './words.js';
import { Codex } from './codex.js';
import { Demo, samples, TEN } from './demo.js';
import { Till, tidy } from './till.js';
import { Card } from './card.js';
import { poster, title } from './ticket.js';

const $ = (s) => document.querySelector(s),
  root = document.documentElement,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hall = $('#hall'),
  hand = $('#hand'),
  glass = $('#glass'),
  halo = new Halo($('#glow')),
  sealEl = $('#seal'),
  cord = $('#cord'),
  still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let view = $('#view'),
  scene = null,
  line = null, // 走的哪条线；日本那条是空的
  here = 'fuji',
  scene2 = null, // 桌面形式里，立轴的画心是另外一幅
  con2 = null,
  form = 'pane',
  desk = null,
  demo = null,
  mode = 'web',
  pageOn = true,
  shell = false,
  riding = false,
  keyed = false,
  scan = null;
const may = {},
  WALL = /[?&]role=wall/.test(location.search), // 独立版里，桌面那一扇只管画
  PRESS = /[?&]role=press/.test(location.search); // 还有一扇看不见的，只给小组件印画
let N = null, // 独立版App多出来的几样
  cover = { open: 1, power: 'ac', box: null };
const set = {
  top: store.get('top', true),
  size: store.get('size', 1),
  sound: store.get('sound', null),
  noise: store.get('noise', true),
  bells: store.get('bells', true),
  voice: store.get('voice', false),
  note: store.get('note', true),
  spaces: store.get('spaces', true),
  wrote: store.get('wrote', 0),
  hopped: store.get('hopped', 0),
  form: store.get('form', 'pane'), // 放在哪儿：车窗、名签、桌面
  line: store.get('line', 'fuji'), // 走哪条线
  tour: store.get('tour', false), // 每天换一国
  season: store.get('season', null), // 窗外留在哪个季节（从零数的月份）；没留就跟着日子走
  rackX: store.get('rackX', 0.72), // 名签架挂在屏幕横向的什么位置
  tuck: store.get('tuck', false), // 没事时连流苏也收起来
  every: store.get('every', false), // 桌面形式：每块屏幕都画
  screen: store.get('screen', null), // 名签挂在哪块屏幕
  bond: store.get('bond', null), // 在立轴上直接答：没问过，答应了，还是说了先不用
  codex: store.get('codex', true), // Codex问的，也在立轴上答
  tickets: store.get('tickets', true), // 到站给一张车票
};
const put = (k, v) => {
  set[k] = v;
  store.set(k, v);
};

// ── 时间和天气 ──
const W = { tod: null, mon: set.season },
  clock = () => {
    const d = new Date();
    if (W.mon !== null) {
      d.setDate(mode === 'app' ? Math.min(d.getDate(), 28) : 15); // 网页上每天看到的都一样；装好的那份，天气还是一天一个样
      d.setMonth(W.mon);
    }
    if (W.tod !== null) d.setHours(Math.floor(W.tod / 60), W.tod % 60, 0, 0);
    return d;
  };
let shift = 0,
  dark = null;
function sky(hard, at) {
  if (!scene) return;
  for (const sc of [scene, scene2]) if (sc) breeze(sc, hard, at);
  lamp();
}
const breeze = (sc, hard, at) => air(sc, at || new Date(+clock() + shift), weather(at || clock(), W.mon === 0), hard);
function lamp() {
  const e = Math.round(scene.elev * 4);
  if (e === dark) return;
  dark = e;
  room(scene.elev, line?.kit.room).forEach((c, i) => root.style.setProperty('--' + ROOM[i], css(c)));
  hand.dataset.mood = scene.elev < -2 ? 'night' : scene.elev < 11 ? 'gold' : 'day';
  web.book?.dye(hand.dataset.mood === 'night');
  root.style.setProperty('--tc', quill(scene)); // 题在天上的字：天暗了就换成粉写的
} // 屋里的颜色跟着窗外的纸走

// ── 窗外 ──
// least：印小组件的那一扇，三种大小共用一副版，照最细的那张印
const ask = (l = line) => ({
  date: clock(),
  seed: 21,
  lantern: form === 'tags' && ART.lantern,
  line: l,
  least: PRESS ? 950 : 0,
});
// by：刚才歇着的那扇，它的笔还能用
function build(by) {
  try {
    scene = new Scene(view, { ...ask(), by });
  } catch (e) {
    scene = con.scene = null;
    console.warn('窗外画不出来', e);
    // 是显卡还没缓过来，不是这条线的错：过一会儿再画
    if (view.getContext('webgl2')?.isContextLost() ?? true) return (redo(), false);
    return line ? detour() : false;
  }
  con.scene = scene;
  if (WALL && cover.open < 0.35 && cover.box) scene.box = cover.box;
  if (!by) watch();
  sky(true);
  fit();
  const sc = scene;
  (sc.loading || Promise.resolve()).then(() => {
    if (scene === sc && sc.lost && line) {
      detour(); // 素材没取到
      sc.quit();
      return;
    }
    view.classList.add('on');
    last = 0;
    if (ghost && scene === sc) setTimeout(bare, 1300, ghost);
  });
  return true;
}
// 新的画还没好，先顶着的那张照片。画好了，慢慢露出来，再撤它
let ghost = null;
function bare(p = ghost) {
  if (!p) return;
  p.remove();
  URL.revokeObjectURL(p.src);
  if (p === ghost) ghost = null;
}
// 这条线在这台机器上画不出来，先走日本那条，别空着一扇窗。日本那条也不行，就是这台机器不会画，行头照旧
function detour() {
  const was = [line, here];
  [line, here] = [null, 'fuji'];
  if (!rebuild()) {
    [line, here] = was;
    return false;
  }
  sick.add(was[1]);
  setTimeout(sorry, 2500, was[1]);
  attire();
  label();
  return true;
}
// 显卡把画弄丢了，过一会儿重画。头一回多半它还没缓过来，就隔得越来越久地再试，直到画出来，别空着一扇窗等人来重开
let late = 0,
  tries = 0,
  born = 0, // 眼下这幅是什么时候画起来的
  saved = 0; // 上一回请本机收掉那个进程是什么时候
function redo() {
  if (born && Date.now() - born > 30e3) tries = 0; // 好好画了一阵才断的，从头数
  born = 0;
  let ms = Math.min(60e3, 900 * 1.7 ** tries++);
  // 连着两回没成：多半是系统里画画的那个进程坏了，再试多少回都一样。请本机收掉它，另起一个；半分钟里只收一回
  if (tries > 2 && N?.revive) {
    const left = 31e3 - (Date.now() - saved);
    if (left > 0) ms = Math.min(ms, left);
    else {
      saved = Date.now();
      tries = 1;
      ms = 900;
      N.revive().catch(() => {});
    }
  }
  clearTimeout(late);
  late = setTimeout(() => {
    if (scene || parked) return;
    if (idleView() && !PRESS)
      parked = { pic: null }; // 眼下没人在看，等有人看了再画
    else rebuild();
  }, ms);
}
function watch() {
  const cv = view;
  cv.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      if (scene?.cv === cv) sever();
    },
    { once: true },
  );
}
// 断了：这一幅不要了，重画
function sever() {
  const sc = scene;
  scene = con.scene = null;
  sc.quit();
  redo();
  setTimeout(look, 300); // 平铺的那些画布，多半也跟着空了
}
function rebuild(by) {
  // 歇着的时候换了线，或者显卡把它弄丢了，那支笔就用不上了
  if (by && (by.line !== line || by.gl.isContextLost())) by = by.quit();
  if (!by) {
    const n = view.cloneNode(false);
    view.replaceWith(n);
    view = n;
  }
  const ok = build(by);
  if (ok) {
    born = Date.now();
    scroll.on ? scroll.repaint() : con.build(con.cur && con.cur.live ? con.cur : null);
    if (bound() !== here) setTimeout(travel, 1500); // 正换着线，显卡把画弄丢了：接着换
  }
  return ok;
} // 睡眠唤醒、切换显卡后重画
// ── 歇着 ──好一阵没人看：窗被盖住、帘子拉着、立轴收着、桌面全被挡住。这时候显卡里的东西全放掉，只留一张照片；
// 再看的时候照片先顶上，新的画好了慢慢换下来
let parked = null,
  offAt = 0;
const REST = 60e3, // 看不见多久就歇
  WARM = 40e3; // 猜你要看、先备好的画，这么久还没人来展开，就先收了
let boarding = false; // 刚打开，还没决定放在哪儿：是名签就用不着先画一扇窗
// 眼下有没有人在看窗外
const idleView = () =>
  boarding ||
  !awake() ||
  dnd() ||
  (form === 'tags' && !scroll.on && !hang.up && hang.o < 0.01) ||
  (WALL && !cover.open);
async function park() {
  const sc = scene;
  if (parked || !sc?.ready || change.busy || con.frozen || con.busy || scroll.on || scroll.busy) return;
  parked = { pic: null };
  scene = con.scene = null;
  if (form !== 'tags' && !PRESS) {
    sc.box = null;
    sc.render();
    const c = sc.photo();
    if (c) {
      const pic = (parked.pic = new Image());
      pic.className = 'view on';
      pic.alt = '';
      view.before(pic);
      c.toBlob(
        (b) => {
          if (b) pic.src = URL.createObjectURL(b);
          c.width = c.height = 1;
        },
        'image/jpeg',
        0.92,
      );
    }
    bare();
  }
  // 没人在看，不用慢慢隐下去；画布还要接着用，别让下回醒得早的人看见它还黑着
  view.style.transition = 'none';
  view.classList.remove('on');
  view.offsetWidth;
  view.style.transition = '';
  sc.quit(true);
  parked.by = sc;
}
function wake() {
  if (!parked) return;
  const { pic, by } = parked;
  parked = null;
  offAt = 0;
  bare();
  ghost = pic;
  if (rebuild(by) && !pic) view.style.transition = 'none'; // 没有照片可换的，画好就在，不用慢慢显
}
setInterval(() => {
  if (PRESS) return; // 印小组件的那扇，印完自己会歇
  if (!idleView()) offAt = 0;
  else if (!parked) {
    offAt ||= Date.now();
    if (Date.now() - offAt > REST) park();
  }
}, 5000);
// 签垂下来了，或者鼠标刚碰到签，多半就要展开：画先备好
function warm() {
  wake();
  offAt = Math.max(offAt, Date.now() - REST + WARM);
}
document.addEventListener('visibilitychange', () => {
  if (parked && !idleView()) wake();
});
// 平铺的画布全空了：名签、纸上的底子、窗边漏出来的光、插着的票，照样重画。窗外的画有它自己的接法
blank(() => {
  tags.repaint();
  if (hang.up) hang._fleck();
  if (halo.last) halo.paint(halo.last, halo.fade);
  card.again();
});

// 该走哪条：自己选的，或者每天换一国。sick是在这台机器上画不出来的
const bound = () => (set.tour ? turn() : lineAt(set.line).id),
  sick = new Set();
async function travel() {
  const to = bound(),
    l = lineAt(to);
  if (!WALL) N?.bus({ line: to });
  if (to === here || sick.has(to) || travel.to === to) return;
  travel.to = to;
  for (let i = 0; i < 2 && here !== to && bound() === to; i++) {
    if (i) await wait(1200); // 头一回没画出来，歇一会儿再试一回
    await change(to);
  }
  if (travel.to === to) travel.to = '';
  if (bound() !== to) return; // 半路又改主意了
  if (here !== to) sorry(to);
  else if (form === 'tags' || !con.via) tell(`${l.name}　${l.route}`, l.art); // 停在站里换的，没有隧道可过
}
function tell(a, b) {
  if (WALL) return;
  if (form === 'tags') mode === 'app' && tags.memo(a);
  else pane.tell([a, b], 4600);
}
function sorry(id) {
  sick.add(id);
  tell(`${lineAt(id).name}这条线没画出来`, `先走${lineAt(here).name}这条`);
}
// 换一条线：旧的那扇窗暗下来，进了隧道；出来的时候，外面已经是另一个国家
async function change(id, quick) {
  const k = (change.k = Symbol()),
    to = lineAt(id),
    L = await lineOf(to.id);
  if (change.k !== k || (!L && to.id !== 'fuji')) return;
  if (!scene) {
    line = L;
    here = to.id;
    attire();
    label();
    return parked ? undefined : rebuild(); // 歇着的，等有人看了再画
  }
  change.busy = (change.busy || 0) + 1;
  try {
    await bore(k, to, L, quick);
  } finally {
    change.busy--;
  }
}
async function bore(k, to, L, quick) {
  const old = scene,
    was = view,
    box = view.parentNode,
    cv = view.cloneNode(false);
  cv.classList.remove('on');
  was.before(cv); // 先垫在底下，画好了再换上来
  let nx = null;
  const drop = (sc, c) => {
    sc?.quit();
    c.remove();
  };
  try {
    nx = new Scene(cv, ask(L));
    nx.vista = old.vista;
    if (old.sz) nx.resize(...old.sz); // 先说好多大，版才印得正好
    await nx.loading;
    if (nx.lost) throw new Error('素材没取到');
  } catch (e) {
    console.warn('这条线画不出来', e);
    drop(nx, cv);
    return;
  }
  if (change.k !== k || scene !== old) return drop(nx, cv);
  box.classList.add('bore');
  if (!quick) await wait(still ? 10 : 460);
  if (scroll.on) await scroll.close();
  strike();
  line = L;
  here = to.id;
  scene = con.scene = nx;
  view = cv;
  old.cv.id = '';
  drop(old, was);
  watch();
  attire();
  label();
  dark = null;
  sky(true);
  fit();
  con.build(con.cur && con.cur.live ? con.cur : null);
  if (!quick && !still) {
    con.via = { top: '下一站', big: to.name, foot: `${to.route}　${to.art}`, gap: 0.08, dim: 0.86 };
    scene.emerge(3);
    scene.ra = 0.5;
  }
  last = 0;
  nudge();
  view.classList.add('on');
  if (!PRESS) setTimeout(sweep, 9000);
  await wait(60);
  box.classList.remove('bore');
}
// 名签、立轴、帘子、坠子、印章跟着换
function attire() {
  dress(line);
  cabin.tone = here;
  tags.repaint();
  hang._fleck();
  if (hang.up && hang.s) hang._text(true); // 展着的时候换线：题的诗只有中国那条有
  rest();
}
// 网页上那十个词，还有屏风上盖着印的那一曲
function label() {
  web.fold?.(here);
  web.ten?.(here);
  web.year?.(here);
  for (const [k, t] of scenic()) {
    const b = $(`#ten [data-k='${k}']`);
    if (b) b.textContent = t;
  }
}
// 帘子上挂的那张“请勿打扰”，就是这条线自己的名签
function rest() {
  if (!line) return;
  const p = new Slips(8, 1);
  p._paint(0, { id: '帘子', title: '请勿打扰', kind: '', state: 'nap' });
  root.style.setProperty('--rest', `url(${p.c.toDataURL()})`);
}
const strain = new Strain();
let px = devicePixelRatio;
const EDGE = 34,
  hq = /[?&]hq/.test(location.search);
function fit() {
  const w = root.clientWidth,
    h = innerHeight;
  let s = 1;
  if (scroll.on) {
    const edge = mode === 'web' ? (w < 700 ? 14 : 30) : EDGE,
      sh = mode === 'web' ? clamp(w * 0.18, 200, 256) : Math.floor((h - edge * 2) / 1.3);
    hall.classList.toggle('slide', mode === 'web' && w < 900);
    hand.style.setProperty('--edge', edge + 'px');
    if (hand.style.getPropertyValue('--sh') !== sh + 'px') {
      hand.style.setProperty('--sh', sh + 'px');
      scroll.lay();
    }
  } else {
    s =
      mode === 'web'
        ? Math.min((w - (w < 700 ? 28 : 90)) / PANE.w, Math.max(0.5, (h * 0.6) / PANE.h), 2)
        : shell
          ? (w - Desk.PAD * 2) / PANE.w
          : Math.min((w - 60) / PANE.w, (h - 60) / PANE.h);
    hand.style.setProperty('--s', Math.max(0.4, s).toFixed(4));
  }
  const W0 = glass.clientWidth,
    H0 = glass.clientHeight,
    dpr = Math.min(devicePixelRatio || 1, 2) * strain.q;
  con.scale = pane.k;
  if (form === 'pane' && !scroll.on) halo.size(W0, H0, W0 / PANE.w, shell ? Desk.PAD : (46 * W0) / PANE.w);
  if (!scene) return;
  scene.vista = form === 'desk' && !scroll.on;
  if (form === 'tags' && !scroll.on) scene.resize(ART.W * hang.k, ART.H * hang.k, dpr, crop(scene.hz));
  else if (W0 > 10) scene.resize(W0, H0, form === 'desk' ? Math.min(dpr, 2200 / W0) : dpr);
  if (scroll.on) scroll.sized();
  scene2?.resize(ART.W * hang.k, ART.H * hang.k, Math.min(devicePixelRatio || 1, 2), crop(scene2.hz));
}
const cabin = new Cabin(),
  con = new Conductor({ audio: cabin });
let asleep = 0,
  shade = 0,
  hover = false,
  last = 0,
  bat = null,
  gk = 0;
try {
  navigator
    .getBattery?.()
    .then((b) => (bat = b))
    .catch(() => {});
} catch {}
const dnd = () => shade > 0.96,
  awake = () => document.visibilityState === 'visible' && (pageOn || form !== 'pane');
// 整张桌面有多费电，看它露出来多少：全露着三十帧，只剩一条边就慢慢画，电池供电时再慢一档
function pace() {
  const o = cover.open;
  if (!o) return 1e9;
  const a = o > 0.35 ? 30 : o > 0.08 ? 46 : 78;
  return cover.power === 'low' ? Math.max(120, a * 2) : cover.power === 'battery' ? a * 1.5 : a;
}
// 没有画要画的时候，别让浏览器一秒空转六十次
let doze = 0;
function nudge() {
  if (!doze) return;
  clearTimeout(doze);
  doze = 0;
  requestAnimationFrame(frame);
}
// 鼠标凑近了，等着的人就回过头来。车窗里，落在玻璃上就算；整张桌面都是窗外，得走到他跟前
const near = () => (form === 'desk' ? pane.on && scene.beside(pane.u, pane.v) : hover || pane.on || pane.writing);
// 看不见的那段时间里发生的事，回来时按先后重新铺在身后
function frame(t) {
  if (idleView()) {
    last = 0;
    asleep ||= t;
    doze = setTimeout(() => {
      doze = 0;
      requestAnimationFrame(frame);
    }, 240);
    return;
  }
  requestAnimationFrame(frame);
  strain.tick(t);
  if (parked) wake();
  if (asleep) {
    const g = t - asleep;
    asleep = 0;
    if (g > 15e3 && scene && !con.frozen && !con.busy) {
      con.build(con.cur && con.cur.live ? con.cur : null);
      if (form === 'pane') pane.greet(300);
    }
  }
  const rest = scene && scene.mode === 'stop' && !pane.on && !pane.writing && !scene.parting,
    due = WALL ? pace() : hover || pane.writing || mode === 'web' ? 12 : (bat && !bat.charging) || rest ? 39 : 30;
  if (last && t - last < due) return;
  if (px !== devicePixelRatio) {
    px = devicePixelRatio; // 拖到另一块屏幕上，点的粗细变了，重新量一遍
    fit();
  }
  const gap = last ? t - last : 16;
  last = t;
  const dt = Math.min(0.1, gap / 1000),
    now = Date.now();
  if (!scene) return;
  if (!con.frozen) {
    con.frame(dt, now);
    pane.frame(now);
    const m = con.back && con.here,
      to = m ? m.t - now : 0;
    if (Math.abs(to - shift) > 800) {
      shift += (to - shift) * (1 - Math.exp(-dt * 3));
      if (!m && Math.abs(shift) < 800) shift = 0;
      scene.setClock(new Date(+clock() + shift));
      lamp();
    }
  } // 往回看时，天色也跟着退回那一刻
  if (scroll.on) scroll.frame(dt);
  else if (form === 'pane' && ++gk % 4 === 0) halo.paint(scene.tint(), scene.fade);
  scene.brow = form === 'tags' ? hang.brow : 0;
  scene.near = form === 'tags' ? hang.near : near();
  scene.calm = still;
  scene.step(dt);
  scene.render();
  if (scene2 && (hang.up || hang.o > 0.01)) {
    scene2.brow = hang.brow;
    scene2.near = hang.near;
    scene2.calm = still;
    con2.frame(dt, now);
    scene2.step(dt);
    scene2.render();
    if (scene2.gl.isContextLost() || scene2.stuck()) mend();
  }
  if (scene.gl.isContextLost() || scene.stuck()) return void sever();
  if (!hq && strain.frame(gap, due, Math.min(devicePixelRatio || 1, 2))) {
    fit();
    scene.render(); // 画布换了大小就空了，马上补一张，不闪
  }
}

// ── 声音 ──（车轨声只有凑近了才听得清）
const soundOn = () => (set.sound === null ? mode !== 'web' : set.sound);
async function sound(on) {
  put('sound', on);
  hush();
  if (on) await cabin.start();
}
function hush() {
  cabin.noise = set.noise;
  cabin.muted = !soundOn() || dnd();
  const b = $('#snd');
  if (b) {
    b.textContent = soundOn() ? '声音开着' : '打开声音';
    b.setAttribute('aria-pressed', soundOn());
  }
}
let vp = 0,
  hushAt = 0; // 从什么时候起没人在听
setInterval(() => {
  if (!cabin.c) return;
  const s = scene,
    off = !s || !awake() || dnd() || scroll.on;
  cabin.muted = !soundOn() || dnd();
  cabin.near = mode === 'web' ? 0.8 : hover || pane.writing ? 1 : 0;
  // 没人凑近听，过几秒就停下不算；三分钟还没人来，声音那一套整个收掉，几段底噪和混响占着好几兆。再凑近再搭起来
  if (cabin.near && !cabin.muted) hushAt = 0;
  else {
    const t = Date.now() - (hushAt ||= Date.now());
    if (t > 180e3) {
      hushAt = 0;
      return cabin.quit();
    }
    if (t > 6e3) return cabin.rest();
  }
  cabin.update(
    off
      ? { v: 0 }
      : { v: s.v, tunnel: s.inTunnel, rain: s.rain, acc: clamp((s.v - vp) * 4), snow: s.winter ? s.cover : 0 },
  );
  vp = s ? s.v : 0;
}, 100);
async function ring(name, ask) {
  if (!soundOn() || !set.bells || dnd()) return;
  if (cabin.chime(name, ask)) return;
  if (desk && mode === 'app')
    desk.play(() => Cabin.wav(name, ask, here), here + (ask ? 'ask' : hash(name).toString(36)));
}

// ── 报站 ──
const asks = (s) => {
  const b = s.box,
    nod = b && b.kind !== 'pick',
    q = String((b && !nod ? b.qs[0].q : s.now?.q) || '').slice(0, 110);
  return nod ? `等你点头，${q || '车停在红灯前'}` : q ? `问你，${q}` : '有事问你，车停在红灯前';
};
con.notify = (s, kind, ev) => {
  refresh();
  if (kind === 'arrive') fare(s);
  const need = kind !== 'arrive',
    t = s.turns[s.turns.length - 1];
  $('#live').textContent = `${s.title}：${kind === 'ask' ? '有事问你' : kind === 'err' ? '停在红灯前' : '到站了'}`;
  if (dnd() || (!need && !ev.loud)) return;
  if (form === 'tags' && awake()) warm();
  ring(s.project, need);
  if (!desk || mode !== 'app') return;
  if (set.voice && soundOn())
    setTimeout(() => desk.speak(need ? `${s.title}，临时停车` : `${s.title}，到站了`), need ? 1600 : 3000);
  if (set.note && may.notifications && document.visibilityState !== 'visible')
    desk.say(
      kind === 'ask'
        ? `${s.title}：${asks(s)}`
        : need
          ? `${s.title}：红灯停车，${(s.err || '请求没通').slice(0, 80)}`
          : `${s.title}：到站了，走了${how(ev.ms)}${t?.final ? `。${t.final.slice(0, 110)}` : ''}`,
      s.sid,
    );
};
con.onshow = (s) => {
  pane.tk = 0;
  if (s && form === 'pane') pane.greet(con.once ? 700 : 1500); // 头一回等云散开了再说
};

// ── 画卷：每个会话留下的一幅 ──
// 会话动过，就把它那张存根重写一遍；早就收了车的，写完存根，一步步的动作就放掉
function note(s, old) {
  const k = s.size + ':' + s.last + ':' + s.title;
  if (!s.stub && !desk.stubs.same(s.path, k)) {
    const t = s.ticket();
    if (t) t.size = s.size;
    desk.stubs.put(s.path, t, k);
  }
  if (old && s !== con.cur && s !== hang.s && Date.now() - s.last > 10 * 60e3) s.fold(() => desk.stubs.get(s.path));
}
const notes = (old) => con.sessions.forEach((s) => note(s, old));
function rolls() {
  if (mode === 'web') return samples();
  if (!desk) return [];
  notes();
  return desk.stubs.list();
}
let pinAt = null;
const scroll = new Scroll({
  wheel: () => mode === 'app',
  el: hand,
  heart: glass,
  slip: $('#slip'),
  scene: () => scene,
  con,
  fit,
  sky: (sc, d) => sky(true, d),
  before: async () => {
    pane.close();
    pane.hush();
    shift = 0;
    scene?.xia.wipe();
    if (form === 'tags') {
      // 名签形式下，横卷从屏幕顶上展开
      root.classList.add('rolled');
      glass.prepend(view);
      if (mode === 'app') {
        tags.show(false);
        roof.classList.remove('on');
        alone.hot = '';
        N?.hot(null);
      }
    }
    if (mode === 'web') {
      hall.style.minHeight = hall.offsetHeight + 'px';
      return;
    }
    if (shell && form !== 'pane') {
      hand.classList.add('gone');
      await desk.strip(Math.min(1560, screen.availWidth - 16), ((248 * 1.3 + EDGE * 2) | 0) + spot.mb, 0.5, set.screen);
      await wait(60);
      hand.classList.remove('gone');
    } else if (shell) {
      N?.grip(0);
      pinAt = await desk.corner();
      hand.classList.add('gone');
      await wait(180);
      await desk.size({ width: Math.min(1560, screen.availWidth - 16), height: (248 * 1.3 + EDGE * 2) | 0 }, pinAt);
      await wait(60);
      hand.classList.remove('gone');
    }
  },
  after: async () => {
    hall.classList.remove('slide');
    if (mode === 'web') hall.style.minHeight = '';
    if (form === 'tags') {
      root.classList.remove('rolled');
      heart.prepend(view);
      if (mode === 'app') {
        roof.classList.add('on');
        tags.show(true);
      }
    } else if (mode === 'app' && shell) {
      hand.classList.add('gone');
      await desk.size(desk.dims(set.size), pinAt);
      N?.grip(Desk.PAD);
      pinAt = null;
      await wait(60);
      hand.classList.remove('gone');
    }
    sky(true);
    last = 0;
    setTimeout(ready, 60);
  },
});
async function unroll(id) {
  if (scroll.on) return scroll.close();
  if (parked) {
    wake();
    await scene?.loading;
  }
  if (!scene) return;
  const L = rolls();
  if (!L.length) {
    pane.tell(['还没有画卷', '跑完一趟，就有第一幅']);
    return;
  }
  const now = id || (mode === 'app' && con.cur && con.cur.live ? con.cur.sid : ''),
    i = Math.max(
      0,
      L.findIndex((t) => t.id === now),
    );
  const p = scroll.open(L, i);
  nudge();
  setTimeout(() => {
    if (hall.classList.contains('slide')) hall.scrollLeft = hall.scrollWidth;
  }, 420);
  await p;
}
function today() {
  const d0 = new Date().setHours(0, 0, 0, 0);
  if (mode === 'app' && desk) {
    notes();
    return desk.stubs.since(d0);
  }
  let k = 0,
    run = 0;
  for (const t of rolls()) {
    let r = 0;
    for (const [a, d] of t.stops) if (a >= d0) r += d;
    if (r) {
      k++;
      run += r;
    }
  }
  return { k, run };
}
let idleAt = 0,
  idleL = null;
const idle = () => {
  if (Date.now() - idleAt > 5000) {
    idleAt = Date.now();
    const t = today();
    idleL =
      scan && scan[1]
        ? ['正在认路']
        : t.k
          ? ['线上没有车', `今天走了${cq(t.k)}趟，一共${how(t.run)}`]
          : ['今天还没发车', '窗外照样走'];
  }
  return idleL;
};

// ── 玻璃 ──
const pane = new Pane({
  el: glass,
  pen: $('#pen'),
  scene: () => scene,
  con,
  live: () => form !== 'tags' && !scroll.on && !dnd() && !!scene && !!scene.ready && !card.big,
  clear: () => card.close(),
  idle,
  touch: () => {
    if (mode === 'app' && soundOn()) cabin.start();
    if (demo) demo.auto = demo.auto && !pane.on;
  },
  grab: () => {
    if (!matchMedia('(pointer:coarse)').matches) $('#pen').focus({ preventScroll: true });
  },
  step: (d) => step(d),
  onwrite: () => {
    last = 0;
  },
  canWrite: () => {
    const s = con.cur;
    return !s || !s.live
      ? ['线上没有车', '等它开起来再写']
      : s.state !== 'ask' || mode === 'web' || s.box?.kind === 'pick'
        ? null
        : s.box
          ? ['它等你点头', '点一下，去那边定']
          : ['它给了几个选项', '点一下，去那边选'];
  },
  send: (t) => post(con.cur, t),
  ask: (s) => asking(s),
  answer: (s, k, json) => reply(s, k, json),
  join: () => bond(true),
  decline: () => put('bond', false),
  still,
  dark: () => hand.dataset.mood === 'night',
  tap: (s) => {
    if (s) {
      pane.pick(s);
      put('hopped', set.hopped + 1);
      hints();
      return;
    }
    const c = con.cur;
    if (c && c.live) jump(c);
    else pane.tell(idle());
  },
});
// 回了话，眼前等着的那个人收拾收拾上车。没有人在等，回false
const boards = (s) =>
  [
    [scene, con],
    [scene2, con2],
  ].filter(([sc, c]) => sc && c?.cur === s && sc.board()).length > 0;
// 把写下的话寄给一个会话
async function post(s, t) {
  if (!s || !s.live) return { ok: false, lines: ['车已经开走了'] };
  if (mode === 'web') {
    put('wrote', 1);
    hints();
    if (cabin.c) cabin.air();
    demo.auto = false;
    const stay = boards(s);
    demo.reply(s);
    return { ok: true, stay };
  }
  const L = con.counts().all.filter((x) => x.kind === s.kind && x.cwd === s.cwd && !x.headless),
    r = s.kind === 'x' && set.codex && (await codex()?.say(s.sid, t)) ? { ok: true } : await desk.send(s, t, L.length);
  if (r.ok) {
    put('wrote', set.wrote + 1);
    hints();
    cabin.air();
    con.seen(s);
    return { ...r, stay: boards(s) };
  }
  const kept = await copy(t);
  return {
    ok: false,
    lines: [
      { blocked: '它在等你点头', many: '认不准是哪个终端', none: '这趟车不在Orca里' }[r.why],
      kept ? '字替你抄好了，点一下过去贴' : '点一下过去写',
    ],
  };
}
// ── 在这儿替你答 ──
// 连着Codex的那根线。有它的车在跑才接上，它问什么，那趟车就停站
let wire = null;
function codex() {
  if (!desk || mode === 'web') return null;
  return (wire ??= new Codex({
    ver: alone.info?.app || '',
    spawn: (l) => desk.wire(l),
    knock: (sid, k) => heard(sid, (s) => s.knock(k)),
    gone: (sid, id, mine) => heard(sid, (s) => s.unknock(id, mine)),
  }));
}
function heard(sid, f) {
  const s = [...(desk.reader?.byId.values() || [])].find((s) => s.sid === sid),
    ev = s && f(s);
  if (ev) desk.reader.cb.event?.(s, ev);
}
function listen() {
  if (!wire && !con.sessions.some((s) => s.kind === 'x' && s.live)) return;
  codex()?.keep(
    set.codex
      ? con.sessions
          .filter((s) => s.kind === 'x' && !s.headless && (s.state === 'run' || s.state === 'ask'))
          .map((s) => s.sid)
      : [],
  );
}
let bonded = false; // 跟Claude Code打过招呼没有
// 它在问什么，能不能在这儿答：go能；join还没打过招呼；there只能去那边
function asking(s) {
  const k = s.ask;
  if (!k) return null;
  if (mode === 'web' || k.live) return { k, way: 'go' };
  if (!bonded) return { k, way: set.bond === false ? 'there' : 'join' };
  return { k, way: Date.now() - s.since < 4000 ? 'go' : 'there' }; // 信比日志晚一步到
}
async function bond(on) {
  const r = await desk.bond(on);
  bonded = await desk.bonded();
  put('bond', on ? true : false);
  trayK = '';
  refresh();
  return r;
}
const told = (b) => (b ? { id: b.id, kind: b.kind, tool: b.tool, title: b.title, why: b.why, qs: b.qs } : {});
// 把圈好的、盖好的递回去，等它收下
async function reply(s, k, json) {
  if (mode === 'web') {
    if (cabin.c) cabin.air();
    demo.auto = false;
    demo.answer(s);
    return { ok: true };
  }
  let b = s.box;
  for (let i = 0; i < 14 && !b; i++) {
    await wait(250);
    b = s.box;
  }
  const lost = { ok: false, lines: ['这一问递不过去', '点上面的画，去那边答'] };
  if (!b || b.kind !== k.kind || (k.id && b.id !== k.id)) return lost;
  b.halt = b.via ? json.halt : /"interrupt":true/.test(json);
  try {
    if (b.via ? !(await codex().answer(b, json)) : (await desk.reply(b.id, json), false)) return lost;
  } catch {
    return lost;
  }
  for (let i = 0; i < 30; i++) {
    if (s.box !== b) {
      con.seen(s);
      cabin.air();
      return { ok: true };
    }
    await wait(120);
  }
  return lost;
}
con.quiet = () =>
  hang.up ||
  card.big ||
  pane.writing ||
  scroll.on ||
  !!pane.down ||
  (pane.on && performance.now() - pane.mv < (card.over ? 3e4 : 3500)); // 手停在票上，是正看着，别的车先等等
function hints() {
  const w = set.wrote,
    ask = mode === 'web' ? '按住玻璃，写一句回它' : '点一下，去那边选';
  pane.tips =
    w > 1
      ? { ask: mode === 'web' ? '' : ask }
      : mode === 'web'
        ? { run: '按住，写一句给它', stop: '按住玻璃，写一句回它', ask, write: '直接打字，回车寄出' }
        : { run: '按住或直接打字，写给它', stop: '直接打字，就能回它', ask, write: '写完按回车，寄给它' };
  if (set.hopped < 3) pane.tips.sky = '点一只，换到那一趟';
}
async function jump(s) {
  if (mode === 'web') {
    pane.tell(['在这一站下车', '装好以后，会直接跳到它的窗口']);
    return;
  }
  pane.tell(['在找它的窗口'], 9000);
  const r = await desk.jump(s);
  if (r.ok) {
    pane.hush();
    con.seen(s);
    return;
  }
  const k = await copy(desk.resume(s));
  pane.tell(['没找到它的窗口', ...(k ? ['续跑命令抄好了，贴进终端就行'] : [])], 5200);
}
async function copy(t) {
  if (desk && mode === 'app' && (await desk.copy(t))) return true;
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    return false;
  }
}
// ── 放在哪儿 ──车窗：角落里的一扇；名签：挂在屏幕顶上，点开是立轴；桌面：整张桌面都是窗外，顶上照样挂签
const roof = $('#top'),
  heart = roof.querySelector('.hua'),
  order = () => con.counts().all.sort((a, b) => a.born - b.born);
let spot = { mb: 0, off: 0, free: [-400, 400], tall: 900, wide: 1440 },
  slid = null;
$('#tas').prepend($('#cord svg').cloneNode(true));
// 桌面形式里窗外占着整块屏幕，立轴得另起一幅；收起来一阵子就撤掉，不白占显存
function easel() {
  clearTimeout(easel.t);
  if (scene2) return;
  let by = easel.by;
  easel.by = null;
  if (by && (by.line !== line || by.gl.isContextLost())) by = by.quit();
  const cv = by?.cv || document.createElement('canvas');
  cv.className = 'view';
  heart.prepend(cv);
  try {
    scene2 = new Scene(cv, { date: clock(), seed: 5, lantern: ART.lantern, line, by });
  } catch {
    cv.remove();
    return;
  }
  con2 = new Conductor({
    scene: scene2,
    solo: true,
    once: true,
    tunnelAfter: con.tunnelAfter,
    coastFor: con.coastFor,
    quiet: () => true,
  });
  Object.defineProperty(con2, 'sessions', { get: () => con.sessions });
  con2.ack = con.ack;
  con.also = con2;
  breeze(scene2, true);
  scene2.loading?.then(() => cv.classList.add('on'));
}
// 正展着的那一幅断了：撤掉，过一会儿重起；还起不来，就隔得久一点再试
function mend(n = 0) {
  strike();
  clearTimeout(mend.t);
  mend.t = setTimeout(
    () => {
      if (!hang.up || scene2 || form !== 'desk') return;
      easel();
      if (!scene2) return mend(n + 1);
      con2.turn(hang.s);
      fit();
      nudge();
    },
    Math.min(20e3, 900 * 1.7 ** n),
  );
}
function unease() {
  clearTimeout(easel.t);
  easel.t = setTimeout(() => scene2 && !hang.up && strike(true), 90e3);
}
// 撤掉。rest：过一阵多半还要点开，笔留着
function strike(rest) {
  clearTimeout(easel.t);
  if (scene2) {
    scene2.quit(rest);
    scene2.cv.remove();
    if (rest) easel.by = scene2;
    con.also = scene2 = con2 = null;
  }
  if (!rest && easel.by) easel.by = easel.by.quit();
}
const hang = new Hang({
    el: $('#zhou'),
    still,
    con: () => (form === 'desk' && con2) || con,
    can: (s) =>
      !s?.live
        ? '这趟车已经收了'
        : s.box?.kind === 'see'
          ? '这一步在这儿答不了'
          : s.state !== 'ask' || mode === 'web' || s.box
            ? true
            : s.ask
              ? '想自己写，点上面的画过去'
              : '选项在它的窗口里，点画过去选',
    send: (s, t) => post(s, t),
    ask: (s) => asking(s),
    read: (s) => (mode === 'web' ? s.said || s.turns.at(-1)?.final : desk.whole(s)),
    quill: (brow) => (scene2 || scene)?.pal && quill(scene2 || scene, brow),
    parting: () => (scene2 || scene)?.parting,
    answer: reply,
    join: () => bond(true),
    decline: () => put('bond', false),
    room: () => Math.min(800, ((mode === 'web' ? innerHeight : spot.tall) - 24) / hang.k - 50),
    grown: () => hang.up && tags.sync(),
    jump: async (s) => {
      if (mode === 'web') return hang.note('装好以后，点这幅画会直接跳到它的窗口');
      hang.note('在找它的窗口');
      const r = await desk.jump(s);
      if (r.ok) {
        con.seen(s);
        hang.close();
        return;
      }
      const k = await copy(desk.resume(s));
      hang.note('没找到它的窗口' + (k ? '，续跑命令抄好了，贴进终端就行' : ''));
    },
    next: (d) => {
      const L = order(),
        i = L.indexOf(hang.s);
      if (L.length > 1) hang.open(L[(i + d + L.length) % L.length], 'pin');
    },
    unroll: async (s) => {
      await hang.close();
      unroll(s.sid);
    },
    key: () => N?.key(),
    shun: () => tags.shun(),
    leave: () => form !== 'pane' && card.hide(),
    ready: async (s) => {
      N?.bus({ look: s.sid });
      wake();
      if (form === 'desk') easel();
      const c = hang.con();
      c.turn(s);
      if (c === con) asleep = 0;
      last = 0;
      nudge();
      await tags.room();
      fit();
      if (c.scene && !c.scene.ready) await Promise.race([c.scene.loading, wait(1500)]);
    },
    gone: () => {
      if (hang.was) con.seen(hang.was);
      N?.unkey();
      tags.sync();
      unease();
    },
  }),
  tags = new Tags({
    tas: $('#tas'),
    rack: $('#rack'),
    slip: $('#memo'),
    free: () => spot.free,
    warm: () => form === 'tags' && warm(),
    hang,
    still,
    con: () => con,
    drop: (on) => draw(on ? 1 : 0),
    grow: async (z) => {
      if (mode === 'app' && shell) stand(await desk.strip(N ? z : z.w, z.h, set.rackX, set.screen));
    },
    // 展开的那幅不能有一半在屏幕外面
    keep: (x, half) => clamp(x, spot.free[0] + half, spot.free[1] - half),
    slide: (dx, way) => {
      if (way === 'start') slid = set.rackX;
      const W = mode === 'app' ? spot.wide : root.clientWidth;
      if (way !== 'end') set.rackX = clamp(slid + dx / W, 0.03, 0.97);
      else store.set('rackX', set.rackX);
      if (mode === 'web') stand();
      else if (way !== 'start') tags.grow(tags.size);
      tags.sway(way === 'move' ? (dx - (slide.dx || 0)) * -1.4 : 0);
      slide.dx = way === 'move' ? dx : 0;
    },
  }),
  slide = {};
// 签架站在哪儿：网页里以浏览器当屏幕
function stand(z) {
  if (z) spot = z;
  else if (mode === 'web') {
    const w = root.clientWidth,
      x = w < 700 ? w / 2 : w * set.rackX;
    spot = { mb: 0, off: 0, free: [-x, w - x], tall: innerHeight, wide: w };
    roof.style.setProperty('--tx', x + 'px');
  }
  if (mode === 'app')
    roof.style.setProperty('--tx', spot.at === undefined ? `calc(50% + ${spot.off}px)` : spot.at + 'px');
  roof.parentNode.style.setProperty('--mb', spot.mb + 'px');
  if (tags.mb !== spot.mb) {
    tags.mb = spot.mb;
    tags.wake();
  }
}
function scale() {
  const k =
    mode === 'web' ? (root.clientWidth < 420 ? 0.92 : 1) : { 0.72: 0.86, 1: 1, 1.4: 1.2, 1.9: 1.45 }[set.size] || 1;
  tags.k = k;
  hang.k = Math.min(k, ((mode === 'web' ? innerHeight : spot.tall) - 24) / (BOX.h + 50));
  roof.style.setProperty('--k', k);
  hang.el.style.setProperty('--k', hang.k);
}
async function setForm(f) {
  if (f === form) return;
  if (scroll.on) await scroll.close();
  if (hang.up) await hang.close();
  if (pane.writing) pane.close();
  if (form === 'pane' && mode === 'app' && shell) await desk.remember();
  form = f;
  root.dataset.form = f;
  parked?.pic?.remove();
  (f === 'tags' ? heart : glass).prepend(view);
  con.solo = f !== 'pane';
  if (scene) scene.lx = f === 'tags' ? ART.lantern : 0.435;
  pane.wide = f === 'desk';
  pane.roof = f === 'desk' ? spot.mb : 0;
  if (f !== 'desk') strike();
  roof.classList.toggle('on', f !== 'pane');
  scale();
  stand();
  tags.nap = dnd();
  tags.tuck = set.tuck;
  if (f === 'pane') {
    tags.show(false);
    alone.hot = '';
    N?.hot(null); // 整扇窗都接鼠标
    N?.grip(Desk.PAD);
    if (mode === 'app' && shell) {
      desk.spaces(set.spaces);
      await desk.perch(set.size);
    }
  } else {
    N?.grip(0);
    N?.unkey();
    $('#pen').blur();
    getSelection()?.removeAllRanges(); // 光标别留在藏起来的那一格里
    if (mode === 'app' && shell) desk.spaces(true, true); // 别的应用全屏时也要看得见
    tags.show(true);
  }
  fit();
  last = 0;
}
// 要许可的时候先把车窗摆出来，拿到了再换成选好的样子
async function settle(again) {
  const f = pane.gate ? 'pane' : alone.flat ? 'tags' : set.form;
  N?.wall(f === 'desk', set.every, set.screen);
  if (again && form !== 'pane') {
    // 换了屏幕：收起来，到那边重新挂
    if (hang.up) await hang.close();
    tags.show(false);
    tags.show(true);
    return;
  }
  await setForm(mode === 'app' && f === 'desk' ? 'tags' : f); // 整张桌面由另一扇窗去画，这一扇照样管顶上的签
  boarding = false;
}
async function choose(f) {
  put('form', f);
  const told = store.get('told', []);
  if (!told.includes('bar')) store.set('told', [...told, 'bar']); // 自己换过，就不必再教
  if (mode === 'app') await desk.show();
  await settle();
  // 亮个相，好知道挂在哪儿。桌面上接不到点击，顺便说一声怎么换回去
  if (mode === 'app' && form !== 'pane') {
    tags.wave();
    if (f === 'desk')
      tags.memo(alone.dock === false ? '想换回去，在这截流苏上点右键' : '想换回去，点程序坞里的E席，看屏幕左上角');
    else if (!told.includes('memo')) {
      tags.memo('哪趟车要你处理，哪张签才垂下来');
      store.set('told', [...store.get('told', []), 'memo']);
    }
  }
  trayK = '';
  refresh();
}
document.addEventListener('pointerdown', (e) => {
  if (hang.up && !roof.contains(e.target)) hang.close();
});
addEventListener('blur', () => {
  if (mode === 'app' && hang.up && !hang.pen.value.trim()) hang.close();
});
function step(d) {
  if (!con.next(d)) pane.tell(['线上只有这一趟'], 2200);
}
glass.addEventListener('pointerenter', () => (hover = true));
glass.addEventListener('pointerleave', () => {
  hover = false;
  peek(false);
});
glass.addEventListener('pointermove', (e) => {
  if (hand.classList.contains('pull')) return;
  const b = glass.getBoundingClientRect();
  peek(
    e.pointerType === 'mouse' &&
      shade < 0.5 &&
      e.clientY - b.top < b.height * (pane.hem ? 0.19 : 0.1) &&
      Math.abs(e.clientX - b.left - b.width / 2) < b.width * (con.muster ? 0.05 : 0.15),
  );
});
sealEl.onclick = () => {
  pane.gate ? pane.gate.act() : unroll();
};
let mark = '';
function stamp() {
  const c = pane.seal;
  if (c === mark) return;
  mark = c;
  sealEl.classList.add('swap');
  setTimeout(
    () => {
      sealEl.textContent = c;
      sealEl.classList.remove('swap');
    },
    still ? 0 : 240,
  );
  const s = con.cur;
  glass.setAttribute('aria-label', '车窗。' + (s && s.live ? say(s, Date.now()).join('，') : idle().join('，')));
}

// ── 车票 ──哪趟车到站，开一张：车窗里插在左下角，立轴上插在画的脚边。点开翻面，回了话就剪一个口，收进票夹
const till = new Till({ n: store.get('ticket', 0), tell: (n) => store.set('ticket', n) }),
  card = new Card({
    still,
    host: () => (form === 'pane' ? sill() : ledge()),
    book: () => mode === 'web' || !!N,
    act: (k, t) => (k === 'book' ? purse(t) : keepsake(t)),
    // 拿到眼前比立轴宽：别的签往两边让，窗口也要够
    grown: (on) => {
      if (form === 'pane') return;
      hang.wide = on ? card.yi : null;
      tags.sync();
    },
    onclose: () => (form === 'pane' ? ready() : hang.pin && hang.focus()),
  });
// 插在哪儿：玻璃的左下角
function sill() {
  const w = glass.clientWidth,
    h = glass.clientHeight,
    s = w / PANE.w,
    k = 0.302 * s;
  return {
    el: glass,
    h,
    cut: h,
    tuck: [91 * s, h - 15 * s, -4.5, k],
    up: [92 * s, h - 49 * s, -1.8, k],
    big: [w / 2, h / 2 - 11 * s, 0, Math.min((0.8 * h) / 238, (0.86 * w) / 440)],
    gap: 5 * s,
    fs: 13 * s,
  };
}
// 立轴上：画和纸之间那道缝里
function ledge() {
  const z = hang.el.getBoundingClientRect(),
    k = z.width / hang.el.offsetWidth || 1,
    at = (e) => {
      const b = e.getBoundingClientRect();
      return [(b.left - z.left) / k, (b.top - z.top) / k];
    },
    [x] = at(hang.art),
    [, y] = at(hang.shi),
    q = 0.25;
  return {
    el: hang.el,
    h: z.height / k,
    z: hang.k,
    cut: y - 6,
    tuck: [x + 42, y - 25, -5.5, q],
    up: [x + 43, y - 41, -2.5, q],
    big: [
      hang.el.offsetWidth / 2,
      y - 34,
      0,
      Math.min(0.95, ((mode === 'web' ? root.clientWidth : 1e4) - 24) / 440 / k),
    ],
    gap: 8,
    fs: 13.5,
  };
}
// 纸上的话长了短了，画跟着变矮变高，票的脚边也挪了
new ResizeObserver(() => form !== 'pane' && card.lay()).observe(hang.art);
// 留影：站着人的那一方
function snap(sc, t) {
  const at = form === 'pane' ? square(sc.cv.height / sc.cv.width) : [13 / ART.w, 77 / ART.h, 241 / ART.w, 241 / ART.h];
  return till.shoot(t, sc.shoot(at, PIC));
}
async function fare(s) {
  if (!set.tickets || s.sub || s.headless) return;
  const t = await till.issue(s, here, mode === 'web' ? +clock() : 0);
  if (t) N?.bus({ fare: t.id }); // 票夹开着的话，添上这一张
}
// 该露哪一张，该不该收
function wicket() {
  const inPane = form === 'pane',
    s = inPane ? con.cur : hang.firm ? hang.s : null,
    sc = inPane ? scene : hang.con().scene;
  // 车又开了，票就算剪过
  for (const [sid, t] of till.m) if (!t.nip && con.sessions.find((q) => q.sid === sid)?.state === 'run') till.nip(t);
  if (card.on && !card.done) {
    if (card.t.nip && card.clean) return void card.punch();
    if (card.t.sid !== s?.sid && !card.big) return inPane ? card.away() : card.hide();
  }
  const t = set.tickets && s?.state === 'wait' && till.of(s),
    here = t && sc?.ready && sc.mode === 'stop' && !scroll.on && !scroll.busy && !dnd(),
    calm = here && !(inPane && (pane.gate || con.back || con.muster)); // 正往回看、正召鹤，先让开
  if (!calm) return void (card.on && !card.big && !card.done && inPane && card.away());
  if (card.on || sc.fade < 0.98 || sc.wait < 0.9 || sc.off || sc.inTunnel || sc.parting) return;
  if (!t.shot && !t.miss) return void snap(sc, t);
  if (t.pic || t.miss) card.put(t);
}
// 日志读完了：该补的票补上；还停在站上的那几趟，票照样插着
async function stock(S) {
  const L = S.filter((s) => s.state === 'wait' && !s.sub && !s.headless);
  if (till.old) {
    await till.settle(turn, new Set(L.map((s) => s.fare()?.id)));
    store.set('till', 1);
  }
  for (const s of L) await fare(s);
  setTimeout(() => tidy(desk), 90e3);
}
function purse(t) {
  if (N) {
    card.close();
    alone.page = t?.id || ''; // 翻到哪一张
    N.book();
    N.bus({ page: alone.page });
    return;
  }
  card.close();
  web.purse?.(t);
}
// 存成一张图，正反两面都在
async function keepsake(t) {
  const c = await poster(t),
    r = await keep(c, title(t));
  c.width = c.height = 0;
  card.note(r === true ? '存好了' : r === null ? '存成图' : '没存成');
}

// ── 遮光帘 ──（平时卷在顶上；鼠标碰到那截流苏，帘子往下探一点，云上写明它是做什么的）
function peek(on) {
  if (on === !!pane.hem) return;
  pane.hem = on;
  glass.classList.toggle('hem', on);
}
function draw(b, drag) {
  const was = dnd();
  shade = clamp(b);
  hand.style.setProperty('--b', shade.toFixed(4));
  pane.veil = shade;
  hand.classList.toggle('pull', !!drag);
  glass.classList.toggle('shut', shade > 0.5);
  cord.setAttribute('aria-pressed', shade > 0.5);
  if (was !== dnd()) {
    hush();
    last = 0;
    nudge();
    tags.nap = dnd();
    if (tags.nap && hang.up) hang.close();
    tags.sync();
    if (!WALL) N?.bus({ shade: tags.nap });
  }
  if (!drag && !WALL) store.set('shade', shade);
}
{
  let d = null;
  const cloth = $('#shade');
  for (const el of [cord, cloth]) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      el.setPointerCapture(e.pointerId);
      d = { y: e.clientY, b: shade, m: 0 };
    });
    el.addEventListener('pointermove', (e) => {
      if (!d) return;
      d.m = Math.max(d.m, Math.abs(e.clientY - d.y));
      if (d.m > 3 && d.b < 0.5) peek(true);
      if (d.m > 3) draw(d.b + (e.clientY - d.y) / glass.clientHeight, true);
    });
    const up = () => {
      if (!d) return;
      const { m, b } = d;
      d = null;
      peek(false);
      draw(m < 4 ? (b > 0.5 ? 0 : 1) : shade > (b > 0.5 ? 0.8 : 0.22) ? 1 : 0);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  cord.addEventListener('click', (e) => {
    if (!e.detail) draw(shade > 0.5 ? 0 : 1);
  });
  // 触控板：在顶边两指往下一拨就放下来，放下以后往上一拨就收起来
  let end = 0;
  glass.addEventListener(
    'wheel',
    (e) => {
      if (mode !== 'app' || scroll.on || !(shade > 0.5 || pane.hem || end) || Math.abs(e.deltaY) < Math.abs(e.deltaX))
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const from = end ? end.b : shade > 0.5 ? 1 : 0;
      clearTimeout(end?.t);
      draw(shade - e.deltaY / glass.clientHeight / 1.6, true);
      end = {
        b: from,
        t: setTimeout(() => {
          end = 0;
          peek(false);
          draw(shade > (from ? 0.8 : 0.22) ? 1 : 0);
        }, 220),
      };
    },
    { passive: false, capture: true },
  );
}

// ── 键盘 ──（装好以后，看不见的输入框一直等着，直接打字就是写在窗上，中文输入法也接得住）
const ready = () => {
  if (mode === 'app' && form === 'pane' && !scroll.on && document.activeElement !== $('#pen'))
    $('#pen').focus({ preventScroll: true });
};
addEventListener('keydown', (e) => {
  if (card.big && !e.isComposing && card.key(e)) return e.preventDefault();
  if (scroll.on) {
    const k = { Escape: 0, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1 }[e.key];
    if (k === undefined) return;
    e.preventDefault();
    k ? scroll.go(k) : scroll.close();
    return;
  }
  if (hang.up) {
    // 光标不在纸上的时候（问你选哪个、没地方写），这几个键照样管用
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (hang.leaf(e)); // 全文正摆着
    else if (e.key === 'Escape') hang.close(true);
    else if (hang.pick.key4(e)); // 问着的时候，数字和上下键是挑选项
    else if (d) hang.next(d);
    else return;
    e.preventDefault();
    return;
  }
  if (pane.writing || (mode === 'web' && !glass.contains(document.activeElement)) || e.metaKey || e.ctrlKey || e.altKey)
    return;
  const k = e.key;
  if (pane.key4(e)) e.preventDefault();
  else if (k === 'ArrowLeft' || k === 'ArrowRight') {
    e.preventDefault();
    con.scrub(k === 'ArrowLeft' ? 1 : -1);
  } else if ((k === 'ArrowUp' || k === 'ArrowDown') && mode === 'app') {
    e.preventDefault();
    step(k === 'ArrowUp' ? -1 : 1);
  } else if (k === 'Enter' && e.target !== sealEl && e.target !== cord) {
    e.preventDefault();
    pane.gate ? pane.gate.act() : pane.tap(con.caller);
  } else if (k === 'Escape') con.sb.i = 0;
  else if (e.target !== $('#pen') && k.length === 1 && !e.isComposing) $('#pen').focus({ preventScroll: true });
});
document.addEventListener('pointerdown', (e) => {
  if (scroll.on && mode === 'web' && !hand.contains(e.target)) scroll.close();
});

// ── 菜单（右键、菜单栏） ──
const WORD = { run: '在跑', wait: '到站', ask: '有事问你', err: '红灯', idle: '收车' },
  SIZES = [
    ['小', 0.72],
    ['中', 1],
    ['大', 1.4],
    ['特大', 1.9],
  ],
  CORNERS = [
    ['左上角', 'top_left'],
    ['右上角', 'top_right'],
    ['左下角', 'bottom_left'],
    ['右下角', 'bottom_right'],
  ],
  sep = { type: 'separator' },
  chk = (label, on, click) => ({ label, type: 'checkbox', checked: !!on, click }),
  cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
// 各处的开关都走这里：右键菜单、菜单栏左上角、设置那一页
const DO = {
  form: (f) => choose(f),
  size: (k) => resize(k),
  park: async (at) => {
    if (form !== 'pane') await choose('pane');
    await desk.show();
    await desk.park(set.size, at);
  },
  shade: (on) => draw(on ? 1 : 0),
  sound,
  noise: (on) => {
    put('noise', on);
    hush();
  },
  bells: (on) => put('bells', on),
  voice: (on) => {
    put('voice', on);
    if (on) desk.speak('下一站，由你决定');
  },
  note: (on) => put('note', on),
  bond: async (on) => {
    const r = await bond(on);
    if (!r.ok) N?.bus({ state: { ...state(), oops: r.t } });
  },
  codex: (on) => {
    put('codex', on);
    listen();
  },
  top: async (on) => {
    put('top', on);
    await desk.remember();
    desk.window(on);
  },
  spaces: (on) => {
    put('spaces', on);
    if (form === 'pane') desk.spaces(on);
  },
  tickets: (on) => {
    put('tickets', on);
    if (!on) card.hide();
  },
  tuck: (on) => {
    put('tuck', on);
    tags.tuck = on;
    tags.sync();
  },
  every: (on) => {
    put('every', on);
    settle();
  },
  screen: (id) => {
    put('screen', id);
    settle(true);
  },
  login: async (on) => {
    alone.login = await N.login(on);
    store.set('login', alone.login);
  },
  dock: async (on) => (alone.dock = await N.dock(on)),
  line: async (id) => {
    put('tour', false);
    put('line', id);
    sick.delete(id); // 自己点的，再试一回
    await travel();
  },
  tour: async (on) => {
    put('tour', on);
    await travel();
  },
  season: (mon) => {
    put('season', mon);
    stay(mon);
    N?.bus({ season: mon });
  },
};
// 窗外留在哪个季节
function stay(mon) {
  W.mon = mon ?? null;
  sky(true);
}
async function act(k, v) {
  await DO[k]?.(v);
  trayK = '';
  trayAt = 0;
  refresh();
}
const flag = (label, k, on = set[k]) => chk(label, on, () => act(k, !on)),
  pickOne = (label, k, v, on, more) => ({
    label,
    type: 'radio',
    checked: !!on,
    click: () => act(k, v),
    ...more,
  });
// 季节：跟着日子走，或者留在哪一季
const YEAR = [
    ['跟着日子走', null],
    ['春', 3],
    ['夏', 6],
    ['秋', 9],
    ['冬', 0],
  ],
  TURN = { auto: null, spring: 3, summer: 6, autumn: 9, winter: 0 }; // 链接里怎么叫
// 菜单里的几组，各处拼着用
const LIST = {
  cars: (n = 10) =>
    con
      .counts()
      .all.slice(0, n)
      .map((s) =>
        chk(`${cut(s.title, 24)}　${WORD[s.state]}`, s === con.cur, () => {
          if (form === 'pane') {
            con.look(s);
            desk.show();
            return;
          }
          if (dnd()) draw(0);
          hang.open(s, 'pin');
        }),
      ),
  unroll: () => ({
    label: '展开横卷',
    click: async () => {
      await desk.show();
      if (dnd()) draw(0);
      unroll();
    },
  }),
  purse: () => (N ? [{ label: '票夹…', click: () => purse() }] : []),
  // 选了桌面，画不画、挂在哪儿，跟着多出两项
  forms: (keys) =>
    [
      ['pane', '车窗：放在桌面上的一扇窗'],
      ['tags', '名签：挂在屏幕顶上'],
      ['desk', N ? '桌面：整张桌面都是窗外' : '桌面：要用独立版'],
    ].map(([f, label], i) =>
      pickOne(label, 'form', f, set.form === f, {
        enabled: f !== 'desk' || !!N,
        ...(keys ? { key: String(i + 1) } : {}),
      }),
    ),
  lines: () => [
    ...LINES.map((l) => pickOne(`${l.name}　${l.route}`, 'line', l.id, l.id === here)),
    sep,
    flag('每天换一国', 'tour'),
    { label: '季节', submenu: YEAR.map(([label, mon]) => pickOne(label, 'season', mon, set.season === mon)) },
  ],
  screens: () =>
    form !== 'pane' && (desk?.scr?.length || 0) > 1
      ? [
          {
            label: '挂在哪块屏幕',
            submenu: desk.scr.map((d, i) =>
              pickOne(
                d.label || `第${cn(i + 1)}块屏幕`,
                'screen',
                d.id,
                set.screen === null || !desk.scr.some((x) => x.id === set.screen) ? d.primary : d.id === set.screen,
              ),
            ),
          },
        ]
      : [],
  sounds: () => [
    flag('声音', 'sound', soundOn()),
    flag('凑近听车轨声', 'noise'),
    flag('到站旋律', 'bells'),
    flag('报出会话名', 'voice'),
    flag('收起时发通知', 'note'),
  ],
  sizes: () => ({
    label: '大小',
    submenu: SIZES.map(([label, k]) => pickOne(label, 'size', k, Math.abs(set.size - k) < 0.01)),
  }),
  corners: () => ({ label: '移到', submenu: CORNERS.map(([label, at]) => ({ label, click: () => act('park', at) })) }),
  hot: () => ({ label: form === 'pane' ? '收起或唤出　⌥⇧E' : '展开最该看的一幅　⌥⇧E', click: toggle }),
  // 眼下这种放法自己的几项
  own: () => [
    ...(form === 'pane'
      ? [LIST.corners(), LIST.sizes(), flag('总在最前', 'top'), flag('所有桌面都显示', 'spaces')]
      : [LIST.sizes(), ...LIST.screens(), flag('没事时流苏也收起来', 'tuck')]),
    ...(set.form === 'desk' && N ? [flag('每块屏幕都画', 'every')] : []),
  ],
};
function menu() {
  if (scroll.on) {
    const t = scroll.cur;
    return [
      { label: '抄下续跑命令', click: () => copy(desk.resume(t)) },
      { label: '存成图片', click: save },
      { label: '在访达中显示日志', click: () => desk.reveal(t.path) },
      sep,
      { label: '卷起来', click: () => scroll.close() },
    ];
  }
  const M = LIST.cars();
  return [
    ...(M.length ? [...M, sep] : []),
    LIST.unroll(),
    ...LIST.purse(),
    flag('拉下帘子', 'shade', dnd()),
    sep,
    { label: '走哪条线', submenu: LIST.lines() },
    { label: '放在哪儿', submenu: LIST.forms() },
    ...LIST.own(),
    sep,
    ...LIST.sounds(),
    sep,
    ...(N ? [{ label: '设置…', click: () => N.prefs() }] : [{ label: '访问权限…', click: () => desk.manage() }]),
    LIST.hot(),
    ...(N ? [sep, { label: '退出E席', click: () => N.quit() }] : []),
  ];
}
// 独立版在屏幕左上角的几项。E席、编辑、帮助由本机自己摆
const bar = () => {
  const M = LIST.cars(20);
  return [
    {
      label: '会话',
      submenu: [
        ...(M.length ? M : [{ label: '线上没有车', enabled: false }]),
        sep,
        LIST.unroll(),
        ...LIST.purse(),
        flag('拉下帘子', 'shade', dnd()),
      ],
    },
    { label: '走哪条线', submenu: LIST.lines() },
    { label: '放在哪儿', submenu: LIST.forms(true) },
    { label: '声音', submenu: LIST.sounds() },
    { label: '窗口', submenu: [LIST.hot(), sep, ...LIST.own()] },
  ];
};
// 设置那一页要知道的
const state = () => ({
  ...set,
  here,
  sound: soundOn(),
  shade: dnd(),
  login: !!alone.login,
  dock: alone.dock !== false,
  bond: bonded,
  app: alone.info?.app || '',
});
async function resize(k) {
  put('size', k);
  if (scroll.on) await scroll.close();
  if (form !== 'pane') {
    if (hang.up) await hang.close();
    scale();
    tags.show(false);
    tags.show(true);
    return;
  }
  await desk.size(desk.dims(k));
  requestAnimationFrame(fit);
}
glass.addEventListener('contextmenu', (e) => {
  if (mode === 'app') {
    e.preventDefault();
    if (riding) desk.menu(menu());
  } else if (e.pointerType === 'touch' || pane.writing) e.preventDefault();
});
hand.addEventListener('contextmenu', (e) => {
  if (scroll.on && mode === 'app' && !glass.contains(e.target)) {
    e.preventDefault();
    desk.menu(menu());
  }
});
// 菜单栏太挤的时候，那块小玻璃会被刘海挡住，所以签和流苏上也能点右键
roof.addEventListener('contextmenu', (e) => {
  if (mode !== 'app' || e.target === hang.pen) return;
  e.preventDefault();
  if (riding) desk.menu(menu());
});
async function toggle() {
  // 名签形式下，快捷键直接展开最该看的那一幅，光标已经在纸上
  if (form !== 'pane') {
    if (hang.up) return hang.close();
    if (dnd()) draw(0);
    const s = con._need(Date.now(), 0)[0] || (con.cur?.live ? con.cur : order()[0]);
    await desk.show();
    if (s) hang.open(s, 'pin');
    else tags.sway(40);
    return;
  }
  if (document.visibilityState === 'visible') {
    await desk.remember();
    desk.hide();
  } else desk.show();
}
let saver = null;
try {
  window.claude
    ?.use?.('downloads')
    .then((d) => {
      saver = d;
    })
    .catch(() => {});
} catch {}
async function save() {
  const r = await keep(await scroll.image(), scroll.name + '.png');
  if (r !== null) scroll.say(r === true ? '存好了' : mode === 'web' ? '这里存不了' : '没存成');
}
// 存成图片：装好以后放进“图片”里的E席文件夹，网页上就是下载。存好了true，自己点了取消null，没存成false
async function keep(c, name) {
  if (mode !== 'web') return desk.keep(c, name);
  const b = await new Promise((r) => c.toBlob(r));
  if (saver) {
    try {
      await saver.save({ filename: name, data: b });
      return true;
    } catch (e) {
      return e?.code === 'declined' ? null : false;
    }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  return null;
}
for (const b of document.querySelectorAll('#hem button'))
  b.onclick = () =>
    ({ older: () => scroll.go(1), newer: () => scroll.go(-1), save, roll: () => scroll.close() })[b.dataset.k]();

// ── 每秒几次 ──
let trayK = '',
  tourAt = Date.now(),
  callAt = 0,
  trayAt = 0,
  skyAt = 0,
  freeAt = Date.now() + 70e3;
function refresh() {
  if (!desk || mode !== 'app' || !may['menu-bar']) return;
  const C = con.counts(),
    k = JSON.stringify([
      C.all.map((s) => [s.title, s.state]),
      con.cur?.id,
      dnd(),
      scroll.on,
      set,
      here,
      desk.scr?.map((d) => d.id), // 接上、拔掉一块屏幕，菜单里也要跟着变
    ]);
  if (k === trayK || Date.now() - trayAt < 900) return;
  trayK = k;
  trayAt = Date.now();
  desk.tray({
    icon: trayIcon(C.wait ? 'wait' : C.run ? 'run' : 'idle'),
    title: C.wait ? String(C.wait) : '',
    toolTip: C.all.length ? `${C.run}趟在跑，${C.wait}趟在等你` : '线上没有车',
    menu: menu(),
  });
  desk.badge(C.wait ? String(C.wait) : '');
  N?.bar(bar());
  N?.bus({ state: state() });
}
// 车一停，画就算画完了：在天上空着的地方题两句，躲开月亮。鼠标凑近，云从这边进来的时候先让一让
function poem() {
  const el = $('#ti'),
    s = con.cur;
  let k = '';
  if (!kit().words?.poem || !scene) k = '';
  else if (scroll.on) k = scroll.cur?.tl?.some((e) => e[1] === 'err') ? 'err' : 'juan';
  else if (
    form !== 'tags' &&
    s?.live &&
    s.state !== 'run' &&
    scene.mode === 'stop' &&
    scene.wait > 1.4 &&
    scene.haze < 0.12 &&
    !con.back &&
    !pane.writing &&
    !dnd()
  )
    k = s.state;
  if (k && !scroll.on) {
    if (!el.classList.contains('on')) el.classList.toggle('r', scene.mx < 0.5);
    if (pane.mode && pane.side === (el.classList.contains('r') ? 'r' : 'l')) k = '';
  }
  inscribe(el, k);
}
function tick() {
  if (PRESS) return;
  const t = Date.now();
  if (demo && !con.frozen) demo.tick();
  con.tick(t);
  stamp();
  poem();
  if (!WALL) wicket();
  if (form !== 'pane') {
    if (con2 && hang.up) con2.tick(t);
    tags.sync(t);
    hang.tick();
  }
  if (t - skyAt > 4000) {
    skyAt = t;
    if (!con.frozen && !shift) sky();
    if (mode === 'web' && W.tod === null) dial();
  }
  if (riding && !WALL && t - callAt > 1200) {
    callAt = t;
    listen();
  }
  if (set.tour && t - tourAt > 30e3) {
    tourAt = t;
    if (bound() !== here && !scroll.on && !hang.up && !pane.writing) travel();
  }
  if (N && !WALL && !PRESS) print(t);
  refresh();
}
setInterval(tick, 250);
setInterval(() => {
  if (mode !== 'app' || !scene || !awake() || con.frozen || (con.cur && con.cur.live) || Date.now() < freeAt) return;
  freeAt = Date.now() + 80e3 + Math.random() * 90e3;
  const r = Math.random();
  if (r < 0.35) {
    scene.coast(true);
    setTimeout(() => scene && !(con.cur && con.cur.live) && scene.coast(false), 60e3);
  } else if (r < 0.7) scene.meet();
  else scene.bloom();
}, 5000); // 没有会话时，窗外自己也有点事

// ── 网页里的预览 ──
function dial() {
  const d = clock(),
    m = d.getHours() * 60 + d.getMinutes(),
    mo = d.getMonth(),
    g = mo < 2 || mo === 11 ? 0 : mo < 5 ? 3 : mo < 8 ? 6 : 10;
  $('#tod').value = m;
  $('#hh').textContent = `${cn(d.getHours())}点${d.getMinutes() ? cn(d.getMinutes()) + '分' : '整'}`;
  for (const b of document.querySelectorAll('#seasons button')) b.setAttribute('aria-pressed', +b.dataset.m === g);
}
// 十个词跟着线路换：日本是归帆、花火，中国是江渡、鱼灯
const scenic = () => TEN.map((x) => (kit().words?.ten?.[x[0]] ? [x[0], ...kit().words.ten[x[0]]] : x));
function caption(k, own) {
  const t = own ? [0, 0, 0, own] : scenic().find((x) => x[0] === k),
    c = $('#cap');
  for (const b of $('#ten').children) b.classList.toggle('lit', b.dataset.k === k);
  c.classList.add('off');
  clearTimeout(caption.t);
  setTimeout(() => {
    c.textContent = t ? t[3] : c.dataset.d;
    c.classList.remove('off');
  }, 220);
  caption.t = setTimeout(() => caption(''), 11000);
  if (!t) clearTimeout(caption.t);
}
function web() {
  mode = 'web';
  con.tunnelAfter = 1200;
  con.chimeMin = 0;
  con.coastFor = 24e3;
  con.linger = 7000;
  demo = new Demo(con, caption);
  con.sessions = demo.list;
  hints();
  hush();
  const top = () => {
    if (glass.getBoundingClientRect().bottom < innerHeight * 0.45)
      hall.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };
  if (!$('#ten').children.length) {
    for (const [k, a] of TEN) {
      const t = Object.assign(document.createElement('button'), { textContent: a });
      t.dataset.k = k;
      t.onclick = async () => {
        if (scroll.on) await scroll.close();
        if (dnd()) draw(0);
        demo.press(k);
      };
      $('#ten').append(t);
    }
  }
  // 七曲屏风：点哪一曲走哪条线
  if (!web.fold)
    import('./lines/screen.js')
      .then(({ screen }) => {
        web.fold = screen($('#fold'), {
          pick: (id) => {
            top();
            act('line', id);
          },
          hover: (l) => {
            $('#route').replaceChildren(
              Object.assign(document.createElement('b'), { textContent: `${l.name}·${l.route}　${l.art}` }),
              l.say,
            );
          },
        });
        web.fold(here);
      })
      .catch((e) => console.warn(e));
  // 沿途十景：点哪一格，就走那条线，看那一景
  if (!web.ten)
    import('./lines/sights.js')
      .then(({ sights }) => {
        web.ten = sights($('#prints'), { go: visit });
        web.ten(here);
      })
      .catch((e) => console.warn(e));
  // 横着一年，竖着一天：点哪一格，就去那条线的那个季节、那个时辰
  if (!web.year)
    import('./lines/year.js')
      .then(({ year }) => {
        web.year = year($('#year'), { go: (id, when, say) => visit('', id, when, say) });
        web.year(here);
      })
      .catch((e) => console.warn(e));
  // 票夹：翻到跟前了才摆出来。演示的车到了站，那一张也夹得进去
  if (!web.purse) {
    const box = $('#purse');
    let up = null;
    const open = () =>
        (up ||= Promise.all([import('./book.js'), import('./demo.js')]).then(
          ([{ Book }, { fares }]) =>
            (web.book = new Book(box, {
              list: fares(),
              room: box,
              stage: document.body,
              still,
              run: false,
              dark: hand.dataset.mood === 'night',
              pic: (t) => t.pic,
              act: async (k, t) => {
                const c = await poster(t),
                  r = await keep(c, title(t));
                c.width = c.height = 0;
                return r === true ? '存好了' : r === null ? '存成图' : '这里存不了';
              },
            })),
        )),
      seen = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          seen.disconnect();
          open().catch((e) => console.warn(e));
        },
        { rootMargin: '500px' },
      );
    seen.observe(box);
    web.purse = async (t) => {
      const b = await open();
      b.set([{ ...t, n: 149 }, ...b.list.filter((x) => x.id !== t.id)]);
      box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      setTimeout(() => b.find(t.id), still ? 60 : 620);
    };
  }
  async function visit(k, id, [mon, tod], say) {
    const me = (visit.k = Symbol());
    demo.auto = false;
    W.mon = mon;
    W.tod = tod;
    sky(true);
    dial();
    top();
    if (scroll.on) await scroll.close();
    if (dnd()) draw(0);
    if (id !== here || set.tour) {
      await act('line', id);
      if (here !== id) return;
      await wait(still ? 300 : 3600); // 先看清“下一站”，出了隧道再说
    }
    if (visit.k !== me) return;
    if (k) return demo.press(k);
    demo.do('fuji');
    if (scene?.fujiX < 0.3) scene.fujiX = 0.34; // 那座山就在当中慢慢显出来，和画上一样
    caption('', say);
  }
  $('#tod').oninput = (e) => {
    W.tod = +e.target.value;
    sky();
    dial();
  };
  $('#seasons').onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      W.mon = +b.dataset.m;
      sky(true);
      dial();
    }
  };
  $('#snd').onclick = () => sound(!soundOn());
  $('#open').onclick = () => {
    if (!scroll.on) {
      hall.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      unroll();
    }
  };
  for (const b of document.querySelectorAll('#forms button, #where button')) b.onclick = () => wear(b.dataset.f);
  const line = $('#line').textContent.trim();
  $('#line').onclick = async () => {
    const ok = await copy(line),
      h = $('#how'),
      was = h.textContent;
    h.textContent = ok ? '抄好了，贴进终端，回车。' : '这里抄不了，手动选一下吧。';
    setTimeout(() => (h.textContent = was), 4000);
  };
  dial();
  new IntersectionObserver(
    (e) => {
      pageOn = e[0].isIntersecting;
    },
    { threshold: 0.02 },
  ).observe(hall);
  fit();
}
// 在网页上换一种放法看看：以浏览器当屏幕，再让一趟车有点事，签好垂下来
const WEAR = {
  tags: '名签挂在这一页的顶边。停在签上，展开一幅立轴；点一下，就在纸上写回话。流苏往下拽，请勿打扰。',
  desk: '整页都是窗外。鼠标停下来，云就来题字；顶上垂下来的签，照样能点开。',
};
async function wear(f) {
  if (dnd()) draw(0);
  if (scroll.on) await scroll.close();
  const c = $('#cap');
  WEAR.pane ??= c.dataset.d;
  c.dataset.d = WEAR[f];
  await setForm(f);
  for (const b of document.querySelectorAll('#forms button, #where button'))
    b.setAttribute('aria-pressed', b.dataset.f === f);
  $('#where').hidden = f === 'pane';
  caption('');
  scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  if (f !== 'pane') setTimeout(() => form === f && demo?.need(), 900);
}
async function offer(D) {
  const b = $('#install'),
    tell = (t) => ($('#goNote').textContent = t);
  let st = 'unavailable';
  try {
    st = D?.install ? await D.install.state() : 'unavailable';
  } catch {}
  const paint = (s) => {
    st = s;
    b.hidden = s === 'unavailable';
    b.textContent = s === 'installed' && D.install.open ? '打开装在Claude里的那扇' : '或者，装进Mac版Claude';
    if (s === 'unavailable') tell('现在窗外是一趟演示列车。装好以后，换成你自己正在跑的会话。');
    if (s === 'installed') tell('已经装好了。第一次打开时点一下玻璃，允许它读会话日志。');
  };
  paint(st);
  b.onclick = async () => {
    try {
      const r = st === 'installed' && D.install.open ? await D.install.open() : await D.install.request();
      if (r === 'installed') paint('installed');
      if (r === 'failed') tell('这次没装上，再点一次试试。');
    } catch (e) {
      tell('这次没装上：' + (e?.message || e));
    }
  };
}

// ── 小组件 ──桌面和通知中心里那幅画。有事就重印一张，天色变了也重印；没人摆就不印
let printed = '',
  printAt = 0,
  drawn = '', // 上一回印的是哪条线。刚换了线，不等那二十秒
  shown = null,
  shownAt = 0;
async function print(t) {
  if (!N || !riding || scan || t - printAt < (drawn === here ? 20e3 : 1500)) return;
  if (t - shownAt > 30e3) {
    shownAt = t;
    shown = await N.widget().catch(() => 0);
  }
  if (!shown) return;
  const L = con.counts().all,
    run = L.filter((s) => s.state === 'run').sort((a, b) => b.last - a.last),
    s = con._need(t, run.length)[0] || (run.includes(con.cur) ? con.cur : run[0]) || con._need(t, 0)[0] || null,
    k = JSON.stringify([
      here,
      set.season,
      s?.sid,
      s?.since,
      L.map((x) => [x.title, x.state]),
      Math.floor(t / 1800e3),
      t - s?.last > 60e3,
    ]);
  if (k === printed) return;
  printed = k;
  printAt = t;
  drawn = here;
  const list = L.filter((x) => x !== s).slice(0, 7);
  N.press({
    line: here,
    season: set.season,
    s: s?.pack() || null,
    list: list.map((x) => x.pack()),
    idle: today().k ? idle().slice(1) : idle(),
  });
}
// 印画的那扇窗：收到一单印一单，过会儿没活了由本机关掉
async function pressroom() {
  root.classList.add('app');
  const pic = new Image();
  pic.src = 'art/stitch.webp';
  await Promise.all([pic.decode(), document.fonts.load('40px Zhuque', '行到问停'), scene?.loading]).catch(() => {});
  let con3, P;
  // 换了线，画和裱布都跟着换
  const set3 = async () => {
    let cloth = null;
    if (line) {
      cloth = new Image();
      cloth.src = `art/${line.id}/cloth.webp`;
      await cloth.decode().catch(() => (cloth = null));
    }
    con3 = new Conductor({ scene, solo: true, once: true });
    P = new Press({ scene, con: con3, stitch: pic, cloth });
  };
  await set3();
  const dir = '~/Library/Application Support/eseat/widget',
    save = async (name, r) => {
      const arts = {};
      for (const k in r) {
        const b = await new Promise((f) => r[k].c.toBlob(f, 'image/jpeg', 0.93)),
          img = `${name}-${k}.jpg`;
        await desk.D.fs.writeFile(`${dir}/${img}`, new Uint8Array(await b.arrayBuffer()));
        arts[k] = { img, spots: r[k].spots };
      }
      return arts;
    };
  let slot = 0,
    off = false;
  await desk.D.fs.mkdir(dir, { recursive: true });
  const job = async (o) => {
    const turn = o.line && o.line !== here;
    if (turn) await change(o.line, true);
    if (parked) wake();
    for (let i = 0; i < 60 && !scene; i++) await wait(200); // 显卡断了，正重起着
    await scene?.loading;
    if (turn || con3.scene !== scene) await set3();
    if (turn || (o.season ?? null) !== W.mon) off = false;
    stay(o.season);
    await scene?.loading; // 换了季节，树要重印
    const L = o.list.map((o) => Session.unpack(o)),
      s = o.s && Session.unpack(o.s);
    con3.sessions = s ? [s, ...L] : L;
    const arts = await save('ab'[(slot ^= 1)], P.all(s, L, o.idle)),
      json = (arts, id) => JSON.stringify({ at: Date.now() / 1000, id, arts });
    await desk.D.fs.writeFile(dir + '/now.json', json(arts, s?.sid));
    N.widget(true);
    if (!off) {
      off = true; // 退出以后挂的那一张，趁现在先印好
      await desk.D.fs.writeFile(
        dir + '/off.json',
        json(await save('off', P.all(null, [], ['车窗关着', '点一下，再打开'])), null),
      );
    }
    park(); // 印完就把版放掉，下一单来了再印
  };
  let line3 = Promise.resolve(); // 一单一单地印，不插队
  // 印到一半显卡断了，等它重起来再印一回
  const again = async (e, o) => {
    console.warn(e);
    if (scene?.ready && !scene.gl.isContextLost()) return;
    if (scene) sever();
    await job(o);
  };
  N.hear(
    'print',
    (o) =>
      (line3 = line3
        .then(() => job(o))
        .catch((e) => again(e, o))
        .catch((e) => console.warn(e))),
  );
  N.press('ready');
}

// ── 独立版 ──
function alone() {
  tags.sides = true;
  tags.heat = (R) => {
    const k = String(R);
    if (k !== alone.hot && form !== 'pane') N.hot(R);
    alone.hot = form === 'pane' ? '' : k;
  };
  N.hear('screens', () => {
    desk.scr = null;
    if (form !== 'pane') tags.grow(tags.size);
  });
  N.hear('dropped', () => desk.remember());
  // 点了程序坞里的图标：有事就展开最该看的那一幅，没事就整排垂下来亮个相
  N.hear('reopen', () => {
    if (form === 'pane' || hang.up) return;
    con._need(Date.now(), 0).length ? toggle() : tags.wave();
  });
  N.hear('shut', () => (hang.up ? hang.close() : scroll.on ? scroll.close() : form === 'pane' && toggle()));
  // 设置那一页来问、来改
  N.hear('bus', (m) => {
    if (m.ask === 'state') N.bus({ state: state() });
    if (m.ask === 'page') (N.bus({ page: alone.page || '' }), (alone.page = ''));
    if (m.do) act(...m.do);
  });
  // eseat://session/会话号，eseat://form/tags，eseat://shade/down，eseat://line/norway，eseat://season/spring；小组件、通知和快捷指令从这里进来
  const go = (id) => {
    if (!riding || scan) return void (alone.want = id); // 刚被叫起来，日志还没读完
    const s = con.sessions.find((s) => s.sid === id);
    if (!s?.live) return;
    if (dnd()) draw(0);
    form === 'pane' ? (con.look(s), desk.show()) : hang.open(s, 'pin');
  };
  alone.go = () => {
    const id = alone.want;
    alone.want = null;
    if (id) go(id);
  };
  N.hear('open', (what, id) => {
    if (what === 'shade') draw(id === 'down' ? 1 : id === 'up' ? 0 : dnd() ? 0 : 1);
    if (what === 'form' && ['pane', 'tags', 'desk'].includes(id) && id !== form) act('form', id);
    if (what === 'line' && LINES.some((l) => l.id === id)) act('line', id);
    if (what === 'season' && id in TURN) act('season', TURN[id]);
    if (what === 'book') purse();
    if (what !== 'session') return;
    go(id);
  });
  // 窗边那圈光由系统来拖；玻璃顶上那一条也能捏
  N.grip(Desk.PAD);
  $('#grip').addEventListener('pointerdown', (e) => {
    if (!e.button && form === 'pane' && !scroll.on) N.drag();
  });
  // 更新以后系统可能把这一条忘了，记着你选过，就再登记一次；在系统设置里关掉的，登记不上，照样听你的
  N.login().then(async (on) => (alone.login = on || (store.get('login', false) && (await N.login(true)))));
  N.info().then((o) => (alone.info = o));
  N.dock().then((on) => (alone.dock = on));
}

// ── 装好之后 ──
async function app(D) {
  mode = 'app';
  for (const e of document.querySelectorAll('section.web, footer.web')) e.remove(); // 网页上的介绍，装好以后用不着
  desk = new Desk(D);
  N = desk.N;
  if (WALL) return wall();
  if (PRESS) return pressroom();
  store.set('app', 1);
  demo = null;
  con.sessions = [];
  con.cur = null;
  con.once = false;
  con.tunnelAfter = 8000;
  con.chimeMin = 45e3;
  con.coastFor = 45e3;
  con.linger = 5600;
  root.classList.add('app');
  pane.wheelY = true;
  hints();
  hush();
  const pic = new Image();
  pic.onload = async () => desk.icon(await dockIcon(pic));
  pic.src = 'art/icon.webp';
  con.build(null);
  fit();
  if ((await D.os.platform().catch(() => 'darwin')) !== 'darwin') {
    gate(['这扇窗只装在Mac上', '它要用macOS自带的几样工具'], () => {});
    return;
  }
  addEventListener('resize', fit);
  addEventListener('focus', ready);
  if (N) {
    alone();
    alone.flat = !scene && !parked; // 显卡画不出窗外，就只挂名签
    // 头一回打开，正好有应用全屏着：车窗在那儿看不见，就先挂成名签
    if (store.get('form', null) === null) {
      const d = (await D.screen.getAllDisplays().catch(() => [])).find((d) => d.primary);
      put('form', d?.bar === false ? 'tags' : 'pane');
    }
  }
  document.addEventListener('pointerup', () => setTimeout(ready, 0));
  ready();
  pane.carry = (e) => desk.carry(e);
  setInterval(() => {
    if (awake() && shell && !scroll.on && form === 'pane') desk.remember();
  }, 7000);
  await enter();
}
// 独立版里垫在桌面图标后面的那一扇：只画，不出声，不记账
async function wall() {
  demo = null;
  Object.assign(con, {
    sessions: [],
    cur: null,
    once: false,
    tunnelAfter: 8000,
    coastFor: 45e3,
    linger: 4000,
    solo: true,
    notify: null,
  });
  root.classList.add('app', 'shell', 'wall');
  $('#lift').textContent = '点一下顶上的流苏，帘子收上去'; // 桌面上的点击归访达
  root.dataset.form = form = 'desk';
  pane.wide = true;
  pane.tips = {};
  shell = true;
  con.build(null);
  fit();
  scene?.loading?.then(() => setTimeout(() => root.classList.add('lit'), 500));
  addEventListener('resize', fit);
  const all = () => [...desk.reader.byId.values()].filter((s) => !s.loading),
    by = (id) => con.sessions.find((s) => s.sid === id);
  N.hear('cover', (o) => {
    cover = o;
    if (scene) scene.box = o.open < 0.35 && o.box ? o.box : null;
    last = 0;
    if (o.open) nudge();
  });
  N.hear('bus', (m) => {
    if ('shade' in m) draw(m.shade ? 1 : 0);
    if (m.line && m.line !== here) {
      set.line = m.line;
      set.tour = false;
      sick.delete(m.line);
      travel();
    }
    if ('season' in m) stay(m.season);
    if (m.box) {
      const s = by(m.box.sid),
        ev = m.box.id ? s?.knock({ ...m.box }) : s?.unknock(s.box?.id, true);
      if (ev) con.event(s, ev);
    }
    if (m.look && by(m.look)) con.look(by(m.look));
    for (const id of m.gone || []) by(id)?.gone();
    if (m.seen && by(m.seen)) con.seen(by(m.seen));
  });
  desk.start(
    {
      event: (s, ev) => con.event(s, ev),
      open: () => {},
      loaded: (s, live) => {
        s.settle(Date.now());
        if (!live) return s.fold();
        con.sessions = all();
      },
      progress: () => {},
      beat: tick,
      ready: async () => {
        const L = all(),
          t = Date.now(),
          P = await desk.procs().catch(() => null);
        L.forEach((s) => s.settle(t));
        if (P)
          for (const s of absent(
            L.filter((s) => s.live),
            P,
            t,
          ))
            s.gone();
        con.sessions = L;
        tick();
      },
      restart: () => {
        con.cur = null;
        con.sessions = [];
      },
      fail: (m) => console.warn(m),
    },
    3,
  );
}
async function enter() {
  // 权限到位一项就用上一项；重复调用没有副作用
  const P = await perms();
  for (const k in P) may[k] = P[k] === 'granted';
  if (P.overlay === 'granted' && !shell) {
    const r = await desk.window(set.top);
    if (r.reloading) return;
    if (r.shell) {
      shell = true;
      root.classList.add('shell');
      await desk.perch(set.size);
      desk.spaces(set.spaces);
    } else if (r.later) addEventListener('focus', enter, { once: true });
  }
  fit();
  if (P.shortcuts === 'granted' && !keyed) keyed = await desk.key('Alt+Shift+E', toggle);
  if (P['full-access'] === 'granted') {
    gate(null);
    if (!riding) {
      riding = true;
      ride();
    }
  } else checkin(P);
}
async function perms() {
  let P = {};
  for (let i = 0; i < 9; i++) {
    try {
      P = await desk.D.permissions.state();
    } catch {}
    if (P['full-access'] && P['full-access'] !== 'unavailable') break;
    await wait(1000);
  }
  return P;
} // 刚打开时系统可能还没认出版本，等它一会儿
function gate(lines, act) {
  if (lines && shade) draw(0);
  pane.gate = lines ? { lines, act, key: lines.join() } : null;
  con.shy = !!lines; // 还没拿到许可，云先围着
  settle();
  pane.tk = 0;
  glass.classList.toggle('gate', !!lines);
  last = 0;
}
function checkin(P) {
  const no = P['full-access'] === 'denied',
    off = P['full-access'] === 'unavailable';
  let busy = false;
  gate(
    off
      ? ['还读不到日志', '刚装好的话，关掉再开一次', '别人分享来的这一份，读不了你的会话']
      : no
        ? ['还没拿到许可', '点一下，去设置里打开']
        : ['上车吧', '点一下玻璃，允许它读会话日志', '只读这台Mac上的记录，不往外传'],
    async () => {
      if (busy) return;
      busy = true;
      try {
        if (no) await desk.manage();
        else if (!off) await desk.ask();
        await enter();
      } finally {
        busy = false;
      }
    },
  );
}
async function ride() {
  await desk.loadHistory();
  // 头一回有票夹：这一个月跑过的，一程一张补上。得从头读一遍日志
  till.fs = desk.D.fs;
  if (set.tickets && !store.get('till', 0)) {
    till.old = [];
    await desk.afresh();
  }
  desk.rebond().then((on) => (bonded = on));
  const first = !store.get('rode', 0);
  let ok = false;
  scan = [0, 0];
  const list = () => {
      con.sessions = [...desk.reader.byId.values()].filter((s) => !s.loading);
    },
    keep = () => desk.saveHistory(notes);
  desk.start({
    event: (s, ev) => {
      con.event(s, ev);
      if (ev.e === 'arrive' || ev.e === 'cut') keep();
      if (N && (ev.e === 'ask' || ev.e === 'depart')) N.bus({ box: { sid: s.sid, ...told(s.box) } }); // 桌面那扇自己看不见信箱
      if (ev.e === 'ask' && !s.box) desk.bonded().then((on) => (bonded = on)); // 设置可能在别处被改过
    },
    free: (id) => desk.reply(id).catch(() => {}),
    open: () => {},
    loaded: (s, live) => {
      s.settle(Date.now());
      if (!live) till.back(s);
      if (live) {
        list();
        keep();
        if (s.kind === 'g') setTimeout(() => roll(con.sessions, 1), 600);
      } else note(s, 1); // 一个月的历史，读完一个收一个，不攒着
    },
    progress: (a, b) => {
      scan = [a, b];
    },
    beat: tick,
    ready: async () => {
      ok = true;
      const S = [...desk.reader.byId.values()],
        t = Date.now();
      S.forEach((s) => s.settle(t));
      await roll(S);
      scan = null;
      list();
      keep();
      idleAt = 0;
      tick();
      alone.go?.();
      stock(S).finally(() => setTimeout(sweep, 2500));
      if (first) setTimeout(welcome, 2600);
      teaching ||= setTimeout(() => setInterval(teach, 21e3), first ? 2000 : 30e3);
    },
    restart: () => {
      con.cur = null;
      con.sessions = [];
    },
    fail: (m) => {
      scan = null;
      console.warn(m);
      gate(['没能读到日志', '点一下，再试一次'], () => {
        gate(null);
        ride();
      });
    },
  });
  setTimeout(() => {
    if (!ok && scan && !scan[1]) scan = null;
  }, 9000);
}
// 头一回要把一个月的日志读一遍，读过的字都成了垃圾，网页却要等攒够了才收，能在内存里躺上半个小时，有时上百兆；换掉一条线也会留下一摊。
// 要一大块空地，歇一会儿再还掉（只是要了，一下也没碰，不真占内存），它就知道该收拾了。
// 空地的起头偶尔不齐，网页会把整块擦一遍，那就真占上了，所以用完当场还，不等它下回来收
async function sweep() {
  if (!N) return;
  try {
    const a = new ArrayBuffer(160 << 20);
    await wait(200);
    a.transfer?.(0);
  } catch {}
}
let rolling = false;
async function roll(L0 = con.sessions, now) {
  const t = Date.now(),
    L = L0.filter((s) => s.live);
  if (rolling || (!now && !L.some((s) => s.state !== 'run' || t - s.last > 150e3))) return;
  rolling = true;
  try {
    const P = await desk.procs();
    if (!P) return;
    for (const s of L) {
      const p = s.kind === 'g' && P.find((p) => p.conv.includes(s.sid));
      if (p?.print && !s.sub) s.entry = 'exec';
      if (p && !s.cwd) s.cwd = p.cwd;
    }
    const off = absent(L, P, Date.now());
    for (const s of off) s.gone();
    if (off.length) N?.bus({ gone: off.map((s) => s.sid) });
  } finally {
    rolling = false;
  }
} // 点名：窗口已经关掉的会话，不再算在跑或在等你
setInterval(() => {
  if (!riding || scan) return;
  roll();
  notes(1);
}, 60e3);
function welcome() {
  store.set('rode', 1);
  const L = rolls().filter((t) => t.t1 > Date.now() - 30 * 864e5);
  if (!L.length) return;
  const t = totals(L);
  pane.tell([`三十天，${cn(t.trips)}趟车`, `一共走了${how(t.run)}`, '都画成了横卷，点朱印展开'], 9000);
}
// 几处看不出来的动作，各说一遍就不再说；挑没人在看、没有事的时候
const TIPS = [
  ['carry', ['按住窗子拖', '就能把它挪个地方']],
  [
    'bar',
    ['点程序坞里的E席', '屏幕左上角能把我换成名签，或者整张桌面'],
    () => N && form === 'pane' && alone.dock !== false,
  ],
  ['sky', () => [`指一指天上的${kit().words?.fly || '鹤'}`, '就能换一趟车看'], () => con.others.length],
  ['hem', ['顶上那截流苏是帘子', '往下一拽，就不打扰你']],
];
let teaching = 0;
function teach() {
  const told = store.get('told', []),
    t = TIPS.find(([k, , ok]) => !told.includes(k) && (!ok || ok()));
  if (!t || pane.on || pane.writing || pane.gate || scroll.on || dnd() || con.herald) return;
  if (performance.now() < (pane.msg?.until || 0) || !awake()) return;
  store.set('told', [...told, t[0]]);
  pane.tell(typeof t[1] === 'function' ? t[1]() : t[1], 6500);
}

// ── 发车 ──
if (still) con.calm = 0.22;
{
  const p = new URLSearchParams(location.search).get('line');
  if (p) set.line = lineAt(p).id;
}
if (bound() !== 'fuji') {
  line = await lineOf(bound());
  if (line) here = bound();
}
draw(store.get('shade', 0));
const APP = PRESS || !!store.get('app', 0); // 上回是装好的那一份，就不必铺网页上的东西
APP || web();
// 名签、桌面这两种放法，平时没有画要画：等展开立轴的时候再说
if (APP && !WALL && !PRESS && set.form !== 'pane') {
  parked = { pic: null };
  boarding = true;
  setTimeout(() => (boarding = false), 9000);
} else build();
if (line) {
  attire();
  label();
}
PRESS || requestAnimationFrame(frame);
addEventListener('resize', fit);
new ResizeObserver(() => requestAnimationFrame(fit)).observe(glass);
document.fonts
  ?.load('40px Zhuque', '行')
  .then(() => {
    if (scene) {
      scene.xia.key = '';
      pane.tk = 0;
    }
    tags.repaint();
    rest();
  })
  .catch(() => {});
{
  const p = new URLSearchParams(location.search);
  if (p.has('t')) W.tod = +p.get('t');
  if (p.has('m')) W.mon = +p.get('m');
  if (p.has('t') || p.has('m')) {
    sky(true);
    dial();
  }
}
if (/[?&]form=(tags|desk)/.test(location.search) && !WALL) wear(RegExp.$1);
const boot = setTimeout(() => root.classList.remove('boot'), store.get('app', 0) ? 5000 : 900);
Desk.find().then(async (D) => {
  clearTimeout(boot);
  if (D?.fs) await app(D);
  else {
    store.set('app', 0);
    root.classList.remove('app');
    if (APP && !PRESS) web();
    fit();
    offer(D);
  }
  root.classList.remove('boot');
});
window.eseat = {
  act,
  travel,
  change,
  get here() {
    return here;
  },
  get scene() {
    return scene;
  },
  get scene2() {
    return scene2;
  },
  park,
  wake,
  get parked() {
    return !!parked;
  },
  con,
  pane,
  scroll,
  cabin,
  tick,
  W,
  sky,
  set,
  fit,
  unroll,
  rolls,
  draw,
  hang,
  tags,
  till,
  card,
  get purse() {
    return web.book;
  },
  choose,
  get form() {
    return form;
  },
  get keyed() {
    return keyed;
  },
  get wire() {
    return wire;
  },
  get desk() {
    return desk;
  },
  get demo() {
    return demo;
  },
};
