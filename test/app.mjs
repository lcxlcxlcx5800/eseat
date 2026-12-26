// 装好之后的完整流程：窗口、权限由mac.mjs扮演，读日志的进程和文件都是真的
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { install, HOME, calls } from './mac.mjs';
import { TMP, URL_, browser } from './env.mjs';
fs.rmSync(calls, { force: true });
fs.rmSync(path.join(TMP, 'orca_block'), { force: true });
fs.rmSync(HOME + '/Library', { recursive: true, force: true });
fs.rmSync(HOME + '/Pictures', { recursive: true, force: true });
fs.writeFileSync(path.join(TMP, 'orca_list.json'), '{"ok":true,"result":{"terminals":[]}}');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  b = await browser();
const c = await b.newContext({ viewport: { width: 900, height: 640 }, timezoneId: 'America/Los_Angeles' }),
  p = await c.newPage();
let errs = 0;
p.on('pageerror', (e) => {
  errs++;
  console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 3).join(' '));
});
p.on('console', (m) => {
  if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('[c]', m.text());
});
const st = {
  perm: {
    'full-access': 'prompt',
    overlay: 'prompt',
    shortcuts: 'prompt',
    notifications: 'prompt',
    'menu-bar': 'prompt',
  },
};
await install(c, p, st);
const T0 = Date.now(),
  log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a),
  shot = (n) => p.screenshot({ path: path.join(TMP, `${n}.png`), omitBackground: true });
await p.goto(URL_ + '?hq=1');
await p.waitForFunction('window.eseat && eseat.scene?.ready && eseat.pane.gate', null, { timeout: 60000 });
await sleep(3500);
await shot('x_gate');
assert.equal(await p.locator('.intro').isVisible(), false);
log('检票', await p.evaluate(() => eseat.pane.gate.lines.join(' / ')));
let g = await p.locator('#glass').boundingBox();
await p.mouse.click(g.x + g.width / 2, g.y + g.height / 2);
await sleep(2500);
await p.waitForFunction('window.eseat && eseat.desk && eseat.con.sessions.length > 0', null, { timeout: 60000 });
log(
  '窗口',
  st.reloads,
  st.log
    .filter((l) => /setOptions|place|ask/.test(l))
    .join('\n')
    .slice(0, 700),
);
assert.equal(st.reloads, 1, '窗口只重建一次');
await sleep(5200);
await shot('x_welcome');
log(
  await p.evaluate(() => ({
    n: eseat.con.sessions.length,
    live: eseat.con.counts().all.map((s) => s.title + ':' + s.state),
    cur: eseat.con.cur?.title,
    rolls: eseat.rolls().length,
    msg: eseat.pane.msg?.lines,
    seal: document.querySelector('#seal').textContent,
    win: [innerWidth, innerHeight],
  })),
);
await (
  await import(process.argv[2] || './flow.mjs')
).default({ p, st, c, fs, path, assert, TMP, HOME, calls, sleep, log, shot });
assert.equal(errs, 0);
await b.close();
process.exit(0);
