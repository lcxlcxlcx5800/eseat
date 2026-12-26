// 把窗外、玻璃、横卷、声音和这台Mac接到一起。
import { Scene } from './scene.js';
import { Cabin, hash } from './audio.js';
import { ROOM, room, css } from './palette.js';
import { Conductor } from './conductor.js';
import { Pane } from './pane.js';
import { Scroll } from './scroll.js';
import { Desk, PANE, store, trayIcon, dockIcon } from './desk.js';
import { absent, totals } from './sessions.js';
import { cq, cn, how, say } from './words.js';
import { Demo, samples, TEN } from './demo.js';

const $ = (s) => document.querySelector(s),
  root = document.documentElement,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const hall = $('#hall'),
  hand = $('#hand'),
  glass = $('#glass'),
  glow = $('#glow').getContext('2d'),
  sealEl = $('#seal'),
  cord = $('#cord'),
  still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let view = $('#view'),
  scene = null,
  desk = null,
  demo = null,
  mode = 'web',
  pageOn = true,
  shell = false,
  riding = false,
  keyed = false,
  scan = null;
const may = {};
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
};
const put = (k, v) => {
  set[k] = v;
  store.set(k, v);
};

// ── 时间和天气 ──
const W = { tod: null, mon: null },
  clock = () => {
    const d = new Date();
    if (W.mon !== null) {
      d.setDate(15);
      d.setMonth(W.mon);
    }
    if (W.tod !== null) d.setHours(Math.floor(W.tod / 60), W.tod % 60, 0, 0);
    return d;
  };
function weather(d) {
  // 天气按日子定：同一天看到的都一样；岁末年初一定下雪
  const m = d.getMonth(),
    q = d.getDate(),
    h = d.getHours(),
    r = hash(d.toDateString()) % 100,
    hol = (m === 11 && q >= 20) || (m === 0 && q <= 5) || W.mon === 0;
  if (m < 2 || m === 11) {
    const s = hol || r < 45;
    return {
      cover: s ? 1 : 0.12,
      snow: s ? (h >= 16 || h < 8 ? 0.42 : r % 3 ? 0 : 0.22) : 0,
      cloud: s ? 0.48 : 0.3,
      petal: 0,
    };
  }
  return {
    cover: 0,
    snow: 0,
    cloud: 0.18 + (r % 50) / 100,
    petal: m >= 2 && m <= 4 ? 0.3 + (r % 40) / 100 : m >= 9 && r < 60 ? 0.22 : 0,
  };
}
let shift = 0,
  dark = null;
function sky(hard, at) {
  if (!scene) return;
  const d = at || new Date(+clock() + shift),
    w = weather(at || clock()),
    was = scene.season;
  scene.setClock(d);
  if (hard || was !== scene.season) {
    scene.cover = scene.coverT = w.cover;
    scene.snowing = scene.snowingT = w.snow;
    scene.cloud = scene.cloudT = w.cloud;
  } else {
    scene.coverT = Math.max(w.cover, scene.winter && scene.coverT > 0.9 ? 1 : 0);
    scene.snowingT = w.snow;
    scene.cloudT = w.cloud;
  }
  scene.petal = w.petal;
  lamp();
}
function lamp() {
  const e = Math.round(scene.elev * 4);
  if (e === dark) return;
  dark = e;
  room(scene.elev).forEach((c, i) => root.style.setProperty('--' + ROOM[i], css(c)));
  hand.dataset.mood = scene.elev < -2 ? 'night' : scene.elev < 11 ? 'gold' : 'day';
} // 屋里的颜色跟着窗外的纸走

// ── 窗外 ──
function build() {
  try {
    scene = new Scene(view, { date: clock(), seed: 21 });
  } catch (e) {
    scene = con.scene = null;
    console.warn('窗外画不出来', e);
    return false;
  }
  con.scene = scene;
  view.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      scene = con.scene = null;
      setTimeout(rebuild, 900);
    },
    { once: true },
  );
  sky(true);
  fit();
  (scene.loading || Promise.resolve()).then(() => {
    view.classList.add('on');
    last = 0;
  });
  return true;
}
function rebuild() {
  const n = view.cloneNode(false);
  view.replaceWith(n);
  view = n;
  if (build()) {
    scroll.on ? scroll.repaint() : con.build(con.cur && con.cur.live ? con.cur : null);
  }
} // 睡眠唤醒、切换显卡后重画
let q = 1;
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
    hand.style.setProperty('--sh', sh + 'px');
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
    H0 = glass.clientHeight;
  con.scale = pane.k;
  if (scene && W0 > 10) scene.resize(W0, H0, Math.min(devicePixelRatio || 1, 2) * q);
}
const cabin = new Cabin(),
  con = new Conductor({ audio: cabin });
let asleep = 0,
  shade = 0,
  hover = false,
  last = 0,
  slow = 0,
  n = 0,
  bat = null,
  gk = 0;
try {
  navigator
    .getBattery?.()
    .then((b) => (bat = b))
    .catch(() => {});
} catch {}
const dnd = () => shade > 0.96,
  awake = () => document.visibilityState === 'visible' && pageOn;
// 看不见的那段时间里发生的事，回来时按先后重新铺在身后
function frame(t) {
  requestAnimationFrame(frame);
  if (!awake()) {
    last = 0;
    asleep ||= t;
    return;
  }
  if (asleep && !dnd()) {
    const g = t - asleep;
    asleep = 0;
    if (g > 15e3 && scene && !con.frozen && !con.busy) con.build(con.cur && con.cur.live ? con.cur : null);
  }
  const rest = scene && scene.mode === 'stop' && !pane.on && !pane.writing;
  if (last && t - last < (hover || pane.writing || mode === 'web' ? 12 : (bat && !bat.charging) || rest ? 39 : 30))
    return;
  const gap = last ? t - last : 16;
  last = t;
  const dt = Math.min(0.1, gap / 1000),
    now = Date.now();
  if (dnd()) asleep ||= t;
  if (!scene || dnd()) return;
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
  scene.step(dt);
  scene.render();
  if (++gk % 4 === 0 && !scroll.on) {
    try {
      glow.drawImage(view, 0, 0, 62, 34);
    } catch {}
  }
  if (gap < 400) {
    slow += gap;
    if (++n === 50) {
      const a = slow / n;
      if (a > 52 && q > 0.45 && !hq) {
        q *= 0.75;
        fit();
      }
      n = slow = 0;
    }
  } // 机器吃力就降一点清晰度
}

// ── 声音 ──（车厢声只有凑近了才听得清）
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
let vp = 0;
setInterval(() => {
  if (!cabin.c) return;
  const s = scene,
    off = !s || !awake() || dnd() || scroll.on;
  cabin.muted = !soundOn() || dnd();
  cabin.near = mode === 'web' ? 0.8 : hover || pane.writing ? 1 : 0;
  cabin.update(off ? { v: 0 } : { v: s.v, tunnel: s.inTunnel, rain: s.rain, roof: 0, acc: clamp((s.v - vp) * 4) });
  vp = s ? s.v : 0;
}, 100);
async function ring(name, ask) {
  if (!soundOn() || !set.bells || dnd()) return;
  if (cabin.chime(name, ask)) return;
  if (desk && mode === 'app') desk.play(await Cabin.wav(name, ask), ask ? 'ask' : hash(name).toString(36));
}

// ── 报站 ──
con.notify = (s, kind, ev) => {
  refresh();
  const need = kind !== 'arrive',
    t = s.turns[s.turns.length - 1];
  $('#live').textContent = `${s.title}：${kind === 'ask' ? '有事问你' : kind === 'err' ? '停在红灯前' : '到站了'}`;
  if (dnd() || (!need && !ev.loud)) return;
  ring(s.project, need);
  if (!desk || mode !== 'app') return;
  if (set.voice && soundOn())
    setTimeout(() => desk.speak(need ? `${s.title}，临时停车` : `${s.title}，到站了`), need ? 1600 : 3000);
  if (set.note && may.notifications && document.visibilityState !== 'visible')
    desk.say(
      kind === 'ask'
        ? `${s.title}：有事问你，车停在红灯前`
        : need
          ? `${s.title}：红灯停车，${(s.err || '请求没通').slice(0, 80)}`
          : `${s.title}：到站了，走了${how(ev.ms)}${t?.final ? `。${t.final.slice(0, 110)}` : ''}`,
    );
};
con.onshow = () => {
  pane.anchor = null;
  pane.tk = 0;
};

// ── 画卷：每个会话留下的一幅 ──
const kept = new Map();
function rolls() {
  if (mode === 'web') return samples();
  const m = new Map(desk ? desk.history : []);
  for (const s of con.sessions) {
    const k = s.size + ':' + s.last + ':' + s.title;
    let c = kept.get(s.path);
    if (!c || c.k !== k) {
      const t = s.ticket();
      if (t) t.size = s.size;
      c = { k, t };
      kept.set(s.path, c);
    }
    if (c.t) m.set(s.path, c.t);
  }
  return [...m.values()].sort((a, b) => b.t1 - a.t1);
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
    scene?.glass.clear();
    if (mode === 'web') {
      hall.style.minHeight = hall.offsetHeight + 'px';
      return;
    }
    if (shell) {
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
    else if (shell) {
      hand.classList.add('gone');
      await desk.size(desk.dims(set.size), pinAt);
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
  setTimeout(() => {
    if (hall.classList.contains('slide')) hall.scrollLeft = hall.scrollWidth;
  }, 420);
  await p;
}
function today() {
  const d0 = new Date().setHours(0, 0, 0, 0);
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
  bead: $('#bead'),
  scene: () => scene,
  con,
  live: () => !scroll.on && !dnd() && !!scene && !!scene.ready,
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
      : s.state === 'ask' && mode === 'app'
        ? ['它给了几个选项', '点一下，去那边选']
        : null;
  },
  send: async (t) => {
    const s = con.cur;
    if (!s || !s.live) return { ok: false, lines: ['车已经开走了'] };
    if (mode === 'web') {
      put('wrote', 1);
      hints();
      if (cabin.c) cabin.air();
      demo.auto = false;
      demo.reply(s);
      return { ok: true };
    }
    const L = con.counts().all.filter((x) => x.kind === s.kind && x.cwd === s.cwd && !x.headless),
      r = await desk.send(s, t, L.length);
    if (r.ok) {
      put('wrote', set.wrote + 1);
      hints();
      cabin.air();
      con.seen(s);
      return r;
    }
    const kept = await copy(t);
    return {
      ok: false,
      lines: [
        { blocked: '它在等你点头', many: '认不准是哪个终端', none: '这趟车不在Orca里' }[r.why],
        kept ? '字替你抄好了，点一下过去贴' : '点一下过去写',
      ],
    };
  },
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
con.quiet = () => pane.writing || scroll.on || !!pane.down || (pane.on && performance.now() - pane.mv < 3500);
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

// ── 遮光帘 ──（平时卷在顶上；鼠标碰到那截流苏，帘子往下探一点，雾里写明它是做什么的）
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
  }
  if (!drag) store.set('shade', shade);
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
  if (mode === 'app' && !scroll.on && document.activeElement !== $('#pen')) $('#pen').focus({ preventScroll: true });
};
addEventListener('keydown', (e) => {
  if (scroll.on) {
    const k = { Escape: 0, ArrowUp: -1, ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1 }[e.key];
    if (k === undefined) return;
    e.preventDefault();
    k ? scroll.go(k) : scroll.close();
    return;
  }
  if (pane.writing || (mode === 'web' && !glass.contains(document.activeElement)) || e.metaKey || e.ctrlKey || e.altKey)
    return;
  const k = e.key;
  if (k === 'ArrowLeft' || k === 'ArrowRight') {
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
  sep = { type: 'separator' },
  chk = (label, on, click) => ({ label, type: 'checkbox', checked: !!on, click }),
  cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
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
  const M = con
    .counts()
    .all.slice(0, 10)
    .map((s) =>
      chk(`${cut(s.title, 24)}　${WORD[s.state]}`, s === con.cur, () => {
        con.look(s);
        desk.show();
      }),
    );
  if (M.length) M.push(sep);
  M.push(
    {
      label: '展开横卷',
      click: async () => {
        await desk.show();
        if (dnd()) draw(0);
        unroll();
      },
    },
    sep,
    chk('声音', soundOn(), () => sound(!soundOn())),
    chk('凑近听车厢声', set.noise, () => {
      put('noise', !set.noise);
      hush();
    }),
    chk('到站旋律', set.bells, () => put('bells', !set.bells)),
    chk('报出会话名', set.voice, () => {
      put('voice', !set.voice);
      if (set.voice) desk.speak('下一站，由你决定');
    }),
    chk('收起时发通知', set.note, () => put('note', !set.note)),
    chk('拉下帘子', dnd(), () => draw(dnd() ? 0 : 1)),
    sep,
    chk('总在最前', set.top, async () => {
      put('top', !set.top);
      await desk.remember();
      desk.window(set.top);
    }),
    chk('所有桌面都显示', set.spaces, () => {
      put('spaces', !set.spaces);
      desk.spaces(set.spaces);
    }),
    {
      label: '大小',
      submenu: SIZES.map(([label, k]) => ({
        label,
        type: 'radio',
        checked: Math.abs(set.size - k) < 0.01,
        click: () => resize(k),
      })),
    },
    sep,
    { label: '访问权限…', click: () => desk.manage() },
    { label: '收起或唤出　⌥⇧E', click: toggle },
  );
  return M;
}
async function resize(k) {
  put('size', k);
  if (scroll.on) await scroll.close();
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
async function toggle() {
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
  const c = await scroll.image(),
    name = scroll.name + '.png';
  if (mode === 'web') {
    const b = await new Promise((r) => c.toBlob(r));
    if (saver) {
      try {
        await saver.save({ filename: name, data: b });
        scroll.say('存好了');
      } catch (e) {
        if (e?.code !== 'declined') scroll.say('这里存不了');
      }
      return;
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    return;
  }
  const b = new Uint8Array(await (await new Promise((r) => c.toBlob(r))).arrayBuffer()),
    dir = '~/Pictures/E席';
  try {
    await desk.D.fs.mkdir(dir, { recursive: true });
    await desk.D.fs.writeFile(`${dir}/${name}`, b);
    desk.reveal(`${dir}/${name}`.replace('~', desk.home || '~'));
    scroll.say('存好了');
  } catch (e) {
    console.warn(e);
    scroll.say('没存成');
  }
}
for (const b of document.querySelectorAll('#hem button'))
  b.onclick = () =>
    ({ older: () => scroll.go(1), newer: () => scroll.go(-1), save, roll: () => scroll.close() })[b.dataset.k]();

// ── 每秒几次 ──
let trayK = '',
  trayAt = 0,
  skyAt = 0,
  freeAt = Date.now() + 70e3;
function refresh() {
  if (!desk || mode !== 'app' || !may['menu-bar']) return;
  const C = con.counts(),
    k = JSON.stringify([C.all.map((s) => [s.title, s.state]), con.cur?.id, dnd(), scroll.on, set]);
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
}
function tick() {
  const t = Date.now();
  if (demo && !con.frozen) demo.tick();
  con.tick(t);
  stamp();
  if (t - skyAt > 4000) {
    skyAt = t;
    if (!con.frozen && !shift) sky();
    if (mode === 'web' && W.tod === null) dial();
  }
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
function caption(k) {
  const t = TEN.find((x) => x[0] === k),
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
  if (!$('#ten').children.length) {
    const top = () => {
      if (glass.getBoundingClientRect().bottom < innerHeight * 0.45)
        hall.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    };
    for (const [k, a, b, c] of TEN) {
      const t = Object.assign(document.createElement('button'), { textContent: a });
      t.dataset.k = k;
      t.onclick = async () => {
        if (scroll.on) await scroll.close();
        if (dnd()) draw(0);
        demo.press(k);
      };
      $('#ten').append(t);
      const p = document.createElement('button'),
        s = document.createElement('span');
      p.append(
        Object.assign(new Image(), { src: `prints/${k}.webp`, alt: '', loading: 'lazy', width: 1240, height: 645 }),
        s,
      );
      s.append(
        Object.assign(document.createElement('b'), { textContent: b }),
        Object.assign(document.createElement('small'), { textContent: c }),
      );
      p.onclick = () => {
        const [m, h] = p.dataset.w.split(',');
        W.mon = +m;
        W.tod = +h;
        sky(true);
        dial();
        top();
        t.click();
      };
      p.dataset.w = {
        edit: '0,1130',
        tunnel: '9,1010',
        rain: '5,1290',
        sea: '6,850',
        commit: '6,1265',
        meet: '9,1073',
        fuji: '0,432',
        crane: '0,830',
        arrive: '0,1175',
        ask: '3,1240',
      }[k];
      $('#prints').append(p);
    }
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
  dial();
  new IntersectionObserver(
    (e) => {
      pageOn = e[0].isIntersecting;
    },
    { threshold: 0.02 },
  ).observe(hall);
  fit();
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
    b.textContent = s === 'installed' && D.install.open ? '打开E席' : '装进这台Mac';
    if (s === 'unavailable') tell('在Mac版Claude里打开这一页，这里会出现安装按钮。现在窗外是一趟演示列车。');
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

// ── 装好之后 ──
async function app(D) {
  mode = 'app';
  desk = new Desk(D);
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
  document.addEventListener('pointerup', () => setTimeout(ready, 0));
  ready();
  setInterval(() => {
    if (awake() && shell && !scroll.on) desk.remember();
  }, 7000);
  await enter();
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
      await desk.home(set.size);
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
  const first = !store.get('rode', 0);
  let ok = false;
  scan = [0, 0];
  const list = () => {
      con.sessions = [...desk.reader.byId.values()].filter((s) => !s.loading);
    },
    keep = () => desk.saveHistory(rolls);
  desk.start({
    event: (s, ev) => {
      con.event(s, ev);
      if (ev.e === 'arrive' || ev.e === 'cut') keep();
    },
    open: () => {},
    loaded: (s, live) => {
      if (live) {
        s.settle(Date.now());
        list();
        keep();
        if (s.kind === 'g') setTimeout(() => roll(con.sessions, 1), 600);
      }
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
    for (const s of absent(L, P, Date.now())) s.gone();
  } finally {
    rolling = false;
  }
} // 点名：窗口已经关掉的会话，不再算在跑或在等你
setInterval(() => {
  if (riding && !scan) roll();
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
  ['move', ['捏住窗边的光', '就能把窗挪个地方']],
  ['sky', ['指一指天上的鹤', '就能换一趟车看'], () => con.others.length],
  ['hem', ['顶上那截流苏是帘子', '往下一拽，就不打扰你']],
];
let teaching = 0;
function teach() {
  const told = store.get('told', []),
    t = TIPS.find(([k, , ok]) => !told.includes(k) && (!ok || ok()));
  if (!t || pane.on || pane.writing || pane.gate || scroll.on || dnd() || con.herald) return;
  if (performance.now() < (pane.msg?.until || 0) || !awake()) return;
  store.set('told', [...told, t[0]]);
  pane.tell(t[1], 6500);
}

// ── 发车 ──
if (still) con.calm = 0.22;
draw(store.get('shade', 0));
web();
build();
requestAnimationFrame(frame);
addEventListener('resize', fit);
new ResizeObserver(() => fit()).observe(glass);
document.fonts
  ?.load('40px WenKai', '行')
  .then(() => {
    if (scene) {
      scene.glass.key = '';
      pane.tk = 0;
    }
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
const boot = setTimeout(() => root.classList.remove('boot'), store.get('app', 0) ? 5000 : 900);
Desk.find().then(async (D) => {
  clearTimeout(boot);
  if (D?.fs) await app(D);
  else {
    store.set('app', 0);
    root.classList.remove('app');
    fit();
    offer(D);
  }
  root.classList.remove('boot');
});
window.eseat = {
  get scene() {
    return scene;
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
  get desk() {
    return desk;
  },
  get demo() {
    return demo;
  },
};
