// 在真的Mac上试车：日志是编的，窗口、鼠标、键盘都是真的。
// 用法：FLAGS="-D DRIVE" sh mac/build.sh && node mac/test/ride.mjs build/E席.app 图放在哪
// 只在GitHub的Mac上跑：它会接管鼠标和键盘，还要管理员权限建几个假文件夹
import fs from 'fs';
import path from 'path';
import { spawn, execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

if (!process.env.GITHUB_ACTIONS) {
  console.error('这一段只在GitHub的Mac上跑，别在自己的电脑上试');
  process.exit(1);
}
const here = path.dirname(fileURLToPath(import.meta.url)),
  app = path.resolve(process.argv[2] || 'build/E席.app'),
  out = path.resolve(process.argv[3] || 'build/shots'),
  tmp = '/tmp/eseat-ride',
  home = tmp + '/home',
  dir = tmp + '/drive',
  only = (process.env.ONLY || '').split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  sh = (c) => spawnSync('/bin/bash', ['-c', c], { encoding: 'utf8' }),
  T0 = Date.now(),
  log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6), ...a);
fs.rmSync(tmp, { recursive: true, force: true });
for (const d of [home, dir, out, tmp + '/bin']) fs.mkdirSync(d, { recursive: true });

// 几个假会话，和它们各自“还开着”的进程
execFileSync('python3', [path.join(here, '../../test/fixtures.py'), home], { stdio: 'ignore' });
sh('sudo mkdir -p /Users/me/Projects/{web,api,docs-site} && sudo chmod -R 777 /Users/me');
const kids = [];
for (const name of ['claude', 'codex']) {
  fs.copyFileSync('/bin/sleep', `${tmp}/bin/${name}`);
  fs.chmodSync(`${tmp}/bin/${name}`, 0o755);
}
for (const [name, cwd] of [
  ['claude', 'web'],
  ['claude', 'web'],
  ['claude', 'api'],
  ['claude', 'api'],
  ['codex', 'api'],
  ['claude', 'docs-site'],
])
  kids.push(spawn(`${tmp}/bin/${name}`, ['9999'], { cwd: '/Users/me/Projects/' + cwd, stdio: 'ignore' }));

// 旁边坐着的一个普通应用
const next = {
  start: async () => {
    next.p = spawn('build/neighbour', [tmp], { stdio: 'ignore' });
    await sleep(1800);
  },
  tell: async (c, ms = 900) => {
    fs.writeFileSync(tmp + '/do.tmp', c);
    fs.renameSync(tmp + '/do.tmp', tmp + '/do.txt');
    await sleep(ms);
  },
  said: () => fs.readFileSync(tmp + '/said.txt', 'utf8'),
  is: () => {
    const [key, active, full] = fs
      .readFileSync(tmp + '/is.txt', 'utf8')
      .split(' ')
      .map((x) => x === 'true');
    return { key, active, full };
  },
};

const hand = (...a) => {
  const r = spawnSync('build/hand', a.map(String), { encoding: 'utf8' });
  if (r.status) log('手', a.join(' '), r.stderr || r.signal);
  return r.stdout?.trim();
};
let n = 0,
  P = null;
async function drive(op, arg, page, ms = +process.env.SLOW || 15000) {
  const k = n++,
    f = `${dir}/${k}`;
  fs.writeFileSync(f + '.tmp', JSON.stringify({ op, arg, page }));
  fs.renameSync(f + '.tmp', f + '.cmd');
  for (const t = Date.now(); Date.now() - t < ms; await sleep(25))
    if (fs.existsSync(f + '.out')) return JSON.parse(fs.readFileSync(f + '.out', 'utf8')).v;
  // 整个不理人了：看看它卡在哪儿，只看头一回
  if (!drive.hung) {
    drive.hung = true;
    log(
      sh(
        `sample eseat 2 -mayDie 2>/dev/null | sed -n '/Call graph/,/Total number/p' | grep -v '^$' | cut -c1-170 | head -70`,
      ).stdout,
    );
    log(sh(`ps -axo pid,stat,%cpu,rss,comm | grep -iE 'eseat|webkit|perl' | grep -v grep | cut -c1-150`).stdout);
  }
  throw new Error(`没有回话：${op} ${String(arg).slice(0, 80)}`);
}
const js = (code, page) => drive('js', code, page),
  got = (v) => v && !/^(JS:|没有这一页$)/.test(v), // 窗还没开出来，不算
  state = () => drive('state'),
  pick = (t) => drive('pick', t),
  bar = (t) => drive('bar', t), // 屏幕左上角的菜单
  dock = (t) => drive('dock', t), // 程序坞图标上的右键菜单
  until = async (what, code, page, ms = 20000) => {
    let v;
    for (const t = Date.now(); Date.now() - t < ms; await sleep(200)) if (got((v = await js(code, page)))) return v;
    log(
      await js(
        `return JSON.stringify([typeof window.claude, typeof window.webkit?.messageHandlers?.eseat, typeof window.eseat, navigator.userAgent])`,
        page,
      ),
    );
    throw new Error(`等不到：${what}（${v}）`);
  };
// 虚拟机里的窗口合成不认WebGL，另描一份到普通画布上，截图里才有画
// 有的虚拟机画一张要十几秒，那就不画，只试窗口、鼠标和键盘
const mirror = (page) =>
  process.env.BLANK
    ? js(`if (eseat.scene) Object.getPrototypeOf(eseat.scene).render = () => {}; return 1`, page)
    : js(
        `if (!window.__mir) { window.__mir = 1; const M = new Map(); setInterval(() => { for (const [s, c] of M) if (!s.cv.isConnected) { c.remove(); M.delete(s); } for (const s of [eseat.scene, eseat.scene2]) { if (!s || s.__m) continue; s.__m = 1; const r = s.render.bind(s); let end = 0, cost = 0; s.render = () => { if (window.__calm) return; const t = performance.now(); if (cost > 120 && t < end + cost * 2) return; r(); cost = performance.now() - t; end = performance.now(); let c = M.get(s); if (!c) { c = document.createElement('canvas'); c.className = 'view on mir'; c.style.pointerEvents = 'none'; M.set(s, c); } if (c.previousSibling !== s.cv) s.cv.after(c); if (c.width !== s.cv.width || c.height !== s.cv.height) { c.width = s.cv.width; c.height = s.cv.height; } const f = s.photo(); if (f) c.getContext('2d').drawImage(f, 0, 0); }; } }, 100); } return 1`,
        page,
      );
const shots = [];
async function shot(name, box) {
  const f = `${out}/${name}.png`;
  sh(`screencapture -x ${box ? `-R${box.join(',')}` : ''} "${f}"`);
  shots.push(f);
}
const snap = async (name, page) => {
  const f = `${out}/${name}.png`,
    r = await drive('snap', f, page);
  shots.push(f);
  return r;
};
// 这个应用和它的网页进程一共用掉多少CPU
function cpu(sec = 4) {
  const r = sh(`top -l 2 -s ${sec} -stats pid,command,cpu,mem -o cpu | awk '/^PID/{n++} n==2' | head -14`).stdout;
  return r
    .split('\n')
    .filter((x) => /eseat|E席|WebKit|WindowServer|perl/i.test(x))
    .map((x) => x.trim().replace(/\s+/g, ' '))
    .join(' ┊ ');
}
let bad = 0;
async function step(name, fn) {
  if (only.length && !only.some((o) => name.includes(o))) return;
  log('──', name);
  try {
    await fn();
  } catch (e) {
    bad++;
    log('✗', name, e.message);
  }
}
const ok = (v, what) => {
  log(v ? '  ✓' : '  ✗', what);
  if (!v) bad++;
  return v;
};
// 等到它成立。慢的机器多等一会儿；一直不成立，就算没过
const soon = async (what, code, page = '', ms = process.env.SLOW ? 45000 : 6000) => {
  const say = (v) => (typeof what === 'function' ? what(v) : what);
  let v;
  for (const t = Date.now(); Date.now() - t < ms; await sleep(120))
    if (got((v = await js(code, page)))) return ok(v, say(v));
  return ok(false, `${say(v)}（${v}）`);
};
const main = (s) => s.pages.find((p) => p.role === 'main');

await next.start();
const L = '/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister';
sh(`${L} -f "${app}"`);
const vars = {
  ESEAT_HOME: home,
  ESEAT_DRIVE: dir,
  ESEAT_QUERY: process.env.QUERY || '',
  ESEAT_BLANK: process.env.BLANK || '0',
};
const start = (url) =>
    sh(
      `open -g --stdout ${tmp}/app.log --stderr ${tmp}/app.err ${Object.entries(vars)
        .map(([k, v]) => `--env '${k}=${v}'`)
        .join(' ')} ${url ? `-a "${app}" "${url}"` : `"${app}"`}`,
    ),
  // 关掉再打开；给了链接，就由这条链接把它叫起来
  again = async (url) => {
    await drive('quit', '', '', 3000).catch(() => {});
    for (let i = 0; i < 60 && P.alive(); i++) await sleep(250);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    n = 0;
    return start(url);
  };
const st = start();
if (st.status) log('打不开', st.stderr);
P = { alive: () => !sh(`pgrep -x eseat`).status };

const env = {
  next,
  start,
  again,
  fs,
  path,
  home,
  tmp,
  out,
  sh,
  sleep,
  log,
  hand,
  drive,
  js,
  state,
  pick,
  bar,
  dock,
  until,
  soon,
  mirror,
  shot,
  snap,
  cpu,
  step,
  ok,
  main,
  kids,
  app,
  P,
};
try {
  await (await import(path.resolve(process.env.PLAN || path.join(here, 'plan.mjs')))).default(env);
} catch (e) {
  bad++;
  log('✗✗', e.stack);
}
try {
  await drive('quit', '', '', 3000);
} catch {}
await sleep(1200);
if (P.alive()) {
  log('没能自己退出');
  sh('pkill -9 -x eseat');
}
for (const f of ['app.log', 'app.err']) {
  const t = fs.existsSync(`${tmp}/${f}`) ? fs.readFileSync(`${tmp}/${f}`, 'utf8').trim() : '';
  if (t) log(f, t.slice(0, 1500));
}
next.p.kill('SIGKILL');
log('留下的进程', sh('pgrep -fl "perl -e|MacOS/eseat" | head').stdout.trim().slice(0, 300) || '没有');
for (const k of kids) k.kill('SIGKILL');
log(bad ? `${bad}处没过` : '全部通过');
process.exit(bad ? 1 : 0);
