// 召鹤换车、手动选中后不被抢走、Antigravity的会话从出现到跳转、拉帘子
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
export default async ({ p, st, fs, path, assert, HOME, calls, sleep, log, shot }) => {
  const g = await p.locator('#glass').boundingBox(),
    at = (u, v) => p.mouse.move(g.x + g.width * u, g.y + g.height * v, { steps: 3 }),
    S = () =>
      p.evaluate(() => ({
        cur: eseat.con.cur?.title,
        pin: eseat.con.pinned?.title,
        muster: eseat.con.muster,
        point: eseat.con.point?.title,
        herald: eseat.con.herald?.s.title,
        mode: eseat.pane.mode,
        others: eseat.con.others.map((s) => s.title),
        birds: [...eseat.con.birds.values()]
          .filter((b) => b.near && b.slip && b.open > 0.9)
          .map((b) => [b.s.title, eseat.scene.beak(b)[0]]),
      })),
    until = async (ok, what, ms = 12000) => {
      for (let i = 0; i < ms / 250; i++) {
        const s = await S();
        if (ok(s)) return s;
        await sleep(250);
      }
      assert.fail(what + ' ' + JSON.stringify(await S()));
    };
  // 指到天上，鹤飞近，一只一张签
  await at(0.5, 0.6);
  await sleep(400);
  assert.equal((await S()).muster, false);
  await at(0.3, 0.16);
  let s = await until((s) => s.muster && s.birds.length === s.others.length, '鹤没召齐');
  log('召来', s.birds.map((b) => b[0]).join('、'));
  await shot('x_cranes');
  // 指着一只，低处的云上说它在做什么；点它，就换过去
  const want = s.birds.find((b) => b[0] !== s.cur);
  await at(want[1], 0.3);
  s = await until((s) => s.point === want[0] && s.mode.startsWith('sky'), '没认出指着哪一只');
  await p.mouse.click(g.x + g.width * want[1], g.y + g.height * 0.3);
  s = await until((s) => s.cur === want[0], '没换过去');
  assert.equal(s.pin, want[0]);
  assert.equal(s.muster, false);
  await sleep(1500);
  assert.equal((await S()).muster, false, '刚换过一趟，鼠标还在天上，先别又召来');
  await at(0.5, 0.7);
  log('换到', s.cur);
  // Antigravity开了一趟：文件夹从数据库里认，进程从锁上认
  const id = 'a6000000-0000-4000-8000-00000000abcd',
    R = HOME + '/.gemini/antigravity-cli',
    cwd = '/Users/me/Projects/blog',
    py = `import sys; sys.path.insert(0, ${JSON.stringify(path.dirname(fileURLToPath(import.meta.url)))})
import datetime as D
from antigravity import AG
AG(${JSON.stringify(HOME)}, ${JSON.stringify(id)}, ${JSON.stringify(cwd)}, D.datetime.now(D.timezone.utc))`;
  st.fake = {
    '/usr/sbin/lsof': `p900\ncagy\nfcwd\nn${cwd}\n@p900\n@n${R}/presence/${id}.lock\n# 900 /Users/me/.local/bin/agy --model x\n`,
    '/bin/ps': '  900   800 agy\n  800   700 -zsh\n  700     1 /Applications/Ghostty.app/Contents/MacOS/ghostty\n',
  };
  assert.equal(spawnSync('python3', ['-c', py], { stdio: 'inherit' }).status, 0);
  const f = `${R}/brain/${id}/.system_generated/logs/transcript.jsonl`,
    z = () => new Date().toISOString().slice(0, 19) + 'Z';
  let n = 0;
  const w = (o) =>
    fs.appendFileSync(f, JSON.stringify({ step_index: n++, status: 'DONE', created_at: z(), ...o }) + '\n');
  w({ source: 'USER_EXPLICIT', type: 'USER_INPUT', content: '<USER_REQUEST>\n写一篇更新日志\n</USER_REQUEST>' });
  w({
    source: 'MODEL',
    type: 'PLANNER_RESPONSE',
    model: 'gemini-4-neon-high',
    tool_calls: [{ name: 'write_file', args: { Path: JSON.stringify(cwd + '/log.md'), Content: '"x"' } }],
  });
  s = await until((s) => s.others.includes('写一篇更新日志'), 'Antigravity的会话没上线');
  assert.equal(s.cur, want[0], '手动选的那趟不被抢走');
  await sleep(1200);
  w({ source: 'MODEL', type: 'GENERIC', content: 'ok' });
  w({ source: 'MODEL', type: 'PLANNER_RESPONSE', content: '写好了，要发吗？' });
  s = await until((s) => s.herald === '写一篇更新日志' && s.birds.length === 1, '到站了没来叫');
  await sleep(3000);
  s = await S();
  assert.equal(s.cur, want[0], '只来叫，不替你换');
  await shot('x_call');
  await p.mouse.click(g.x + g.width * (await S()).birds[0][1], g.y + g.height * 0.45); // 它一直在飞，点之前再看一眼在哪儿
  s = await until((s) => s.cur === '写一篇更新日志', '点来叫的鹤，没换过去');
  const i = await p.evaluate(() => {
    const s = eseat.con.cur;
    return [s.agent, s.state, s.project, s.cwd, s.entry, eseat.desk.resume(s)];
  });
  log('Antigravity', i.join(' | '));
  assert.deepEqual(i, [
    'Antigravity',
    'wait',
    'blog',
    cwd,
    'antigravity-cli',
    `cd '${cwd}' && agy --conversation ${id}`,
  ]);
  await sleep(1500);
  assert.equal((await p.evaluate(() => eseat.desk.jump(eseat.con.cur))).where, 'Ghostty');
  st.fake = {};
  // 帘子：碰到流苏先探一点，说明用处；拽下来，点一下收上去
  await at(0.5, 0.5);
  await at(0.5, 0.05);
  await until((s) => s.mode === 'hem', '碰到流苏没有说明');
  assert(await p.evaluate(() => document.querySelector('#glass').classList.contains('hem')));
  await p.mouse.down();
  await at(0.5, 0.3);
  await at(0.5, 0.5);
  await p.mouse.up();
  await sleep(1000);
  const sh = () => p.evaluate(() => [document.querySelector('#cord').getAttribute('aria-pressed'), eseat.cabin.muted]);
  assert.deepEqual(await sh(), ['true', true]);
  assert(await p.locator('#rest').isVisible());
  await shot('x_shade');
  await p.mouse.click(g.x + g.width * 0.3, g.y + g.height * 0.6);
  await sleep(900);
  assert.equal((await sh())[0], 'false');
  // 触控板：顶边两指一拨
  await at(0.5, 0.5);
  await at(0.5, 0.05);
  await sleep(300);
  await p.mouse.wheel(0, -180);
  await sleep(1100);
  assert.equal((await sh())[0], 'true');
  await p.mouse.wheel(0, 180);
  await sleep(1100);
  assert.equal((await sh())[0], 'false');
  log('鹤和帘子通过');
};
