export default async ({ p, st, fs, path, assert, TMP, HOME, calls, sleep, log, shot }) => {
  const root = HOME + '/.claude/projects/-Users-me-Projects-web',
    id = 'aaaaaaaa-1111-2222-3333-444444444444',
    f = `${root}/${id}.jsonl`,
    cwd = '/Users/me/Projects/web',
    iso = () => new Date().toISOString();
  let u = 0;
  const w = (o) =>
    fs.appendFileSync(
      f,
      JSON.stringify({
        parentUuid: null,
        isSidechain: false,
        cwd,
        sessionId: id,
        entrypoint: 'cli',
        uuid: 'u' + u++,
        timestamp: iso(),
        ...o,
      }) + '\n',
    );
  const user = (t) => w({ type: 'user', message: { role: 'user', content: t } }),
    use = (n, input, tid) =>
      w({
        type: 'assistant',
        message: {
          id: 'msg_' + tid,
          model: 'claude-opus-5-6',
          role: 'assistant',
          content: [{ type: 'tool_use', id: tid, name: n, input }],
          stop_reason: 'tool_use',
          usage: { input_tokens: 10, cache_read_input_tokens: 120000, output_tokens: 10 },
        },
      }),
    res = (tid, err) =>
      w({
        type: 'user',
        message: {
          role: 'user',
          content: [{ type: 'tool_result', tool_use_id: tid, content: 'x', ...(err ? { is_error: true } : {}) }],
        },
      }),
    end = (t) =>
      w({
        type: 'assistant',
        message: {
          id: 'msg_end' + u,
          model: 'claude-opus-5-6',
          role: 'assistant',
          content: [{ type: 'text', text: t }],
          stop_reason: 'end_turn',
          usage: { output_tokens: 10 },
        },
      });
  const S = () =>
    p.evaluate(() => ({
      cur: eseat.con.cur?.title,
      state: eseat.con.cur?.state,
      left: +eseat.con.cur?.left.toFixed(2),
      mode: eseat.scene.mode,
      want: eseat.scene.wantTunnel,
      tun: eseat.scene.inTunnel,
      sea: eseat.scene.sea,
      rain: +eseat.scene.rainT.toFixed(2),
      marks: eseat.con.marks.map((m) => m.k).join(','),
      pane: eseat.pane.mode.slice(0, 5),
      seal: document.querySelector('#seal').textContent,
      msg: eseat.pane.msg && performance.now() < eseat.pane.msg.until ? eseat.pane.msg.lines.join('/') : '',
    }));
  st.fake = { '/usr/sbin/lsof': '' };
  const G = async () => p.locator('#glass').boundingBox(),
    away = () => p.mouse.move(3, 3);
  let g = await G();
  assert(g.x >= 40 && g.y >= 40, '四周留出光的余地');
  log('玻璃', g);
  // 1 新开一个会话，跟着它走
  user('把侧栏改成可以折叠');
  w({ type: 'custom-title', customTitle: '折叠侧栏', timestamp: undefined });
  await sleep(4500);
  await p.evaluate(() => {
    for (const s of eseat.con.sessions) if (s.title !== '折叠侧栏') eseat.con.seen(s);
    eseat.con.look(eseat.con.sessions.find((s) => s.title === '折叠侧栏'));
  });
  await sleep(2600);
  let s = await S();
  log('新会话', s);
  assert.equal(s.cur, '折叠侧栏');
  assert.equal(s.state, 'run');
  use('Edit', { file_path: cwd + '/src/Sidebar.tsx' }, 't1');
  await sleep(1500);
  s = await S();
  assert.match(s.marks, /edit$/);
  assert.equal(s.left, 0.4, '月亮按上下文');
  res('t1');
  use('Bash', { command: 'npm run build', description: '构建' }, 't2');
  await sleep(9500);
  s = await S();
  assert(s.want);
  await p.waitForFunction('eseat.scene.inTunnel', null, { timeout: 15000 });
  await sleep(2500);
  await shot('x_tunnel');
  s = await S();
  log('进隧道', s.seal);
  assert.equal(s.seal, '隧');
  res('t2', true);
  await sleep(2500);
  s = await S();
  log('报错', s.rain, s.want);
  assert(s.rain > 0.3);
  assert(!s.want);
  use('WebSearch', { query: 'css details 动画' }, 't3');
  await sleep(1500);
  res('t3');
  s = await S();
  assert(s.sea);
  log('望海', s.marks);
  // 2 到站，响这个项目的旋律
  await p.evaluate(() => {
    const s = eseat.con.cur;
    s.turns.at(-1).t0 -= 12 * 60e3;
    window.__rang = [];
    const c = eseat.cabin.chime.bind(eseat.cabin);
    eseat.cabin.chime = (n, a) => {
      window.__rang.push([n, !!a]);
      return c(n, a);
    };
  });
  end('侧栏可以折叠了，状态会记住。\n要不要加上快捷键？');
  await sleep(4200);
  s = await S();
  log('到站', s.state, s.mode, s.seal, await p.evaluate('window.__rang'));
  assert.equal(s.state, 'wait');
  assert.notEqual(s.mode, 'run');
  assert.deepEqual(await p.evaluate('window.__rang'), [['web', false]]);
  await p.waitForFunction('eseat.scene.mode === "stop"', null, { timeout: 40000 });
  await sleep(900);
  await shot('x_station');
  // 3 凑近看字
  await p.mouse.move(g.x + g.width * 0.5, g.y + g.height * 0.4);
  await p.mouse.move(g.x + g.width * 0.5 + 3, g.y + g.height * 0.4);
  await sleep(3200);
  s = await S();
  assert.equal(s.pane, 'hover');
  await shot('x_hover');
  // 4 写一句回它：Orca里两个同目录的claude，按会话名认出是h3
  fs.writeFileSync(
    path.join(TMP, 'orca_list.json'),
    JSON.stringify({
      ok: true,
      result: {
        terminals: [
          { handle: 'h1', worktreePath: '/Users/me/Projects/api', title: 'zsh', connected: true, writable: true },
          {
            handle: 'h2',
            worktreePath: cwd,
            title: '✳ 别的事',
            agentIdentity: 'claude',
            connected: true,
            writable: true,
            preview: '',
          },
          {
            handle: 'h3',
            worktreePath: cwd,
            title: '✳ 折叠侧栏',
            agentIdentity: 'claude',
            connected: true,
            writable: true,
            preview: '',
          },
        ],
      },
    }),
  );
  await p.keyboard.type('要');
  await sleep(500);
  assert(await p.evaluate('eseat.pane.writing'), '直接打字就开始写');
  await p.keyboard.type('，用Cmd+B');
  await sleep(1500);
  await shot('x_write');
  await p.keyboard.press('Enter');
  await sleep(1300);
  let L = fs.readFileSync(calls, 'utf8');
  log(L.trim().split('\n').slice(-2));
  assert.match(L, /terminal send --terminal h3 --text 要，用Cmd\+B --enter --json/);
  assert(!/terminal send --terminal h2/.test(L));
  assert(!(await p.evaluate('eseat.pane.writing')));
  user('要，用Cmd+B');
  await sleep(1800);
  s = await S();
  log('开走', s.state, s.mode);
  assert.equal(s.state, 'run');
  assert.equal(s.mode, 'run');
  // 5 认不准就不寄，字抄到剪贴板；对方在等许可也不替他按
  fs.writeFileSync(
    path.join(TMP, 'orca_list.json'),
    JSON.stringify({
      ok: true,
      result: {
        terminals: [2, 3].map((i) => ({
          handle: 'h' + i,
          worktreePath: cwd,
          title: 'claude',
          agentIdentity: 'claude',
          connected: true,
          writable: true,
          preview: '',
        })),
      },
    }),
  );
  await sleep(600);
  await p.keyboard.type('再快一点');
  await sleep(300);
  await p.keyboard.press('Enter');
  await sleep(1500);
  s = await S();
  log('认不准', s.msg, '|', st.clip);
  assert.match(s.msg, /认不准/);
  assert.equal(st.clip, '再快一点');
  assert.equal((fs.readFileSync(calls, 'utf8').match(/terminal send/g) || []).length, 1);
  fs.writeFileSync(
    path.join(TMP, 'orca_list.json'),
    JSON.stringify({
      ok: true,
      result: {
        terminals: [
          {
            handle: 'h3',
            worktreePath: cwd,
            title: '✳ 折叠侧栏',
            agentIdentity: 'claude',
            connected: true,
            writable: true,
            preview: '',
          },
        ],
      },
    }),
  );
  fs.writeFileSync(path.join(TMP, 'orca_block'), '1');
  await sleep(6200);
  await p.keyboard.type('好');
  await sleep(300);
  await p.keyboard.press('Enter');
  await sleep(1500);
  s = await S();
  log('等许可', s.msg);
  assert.match(s.msg, /等你点头/);
  fs.rmSync(path.join(TMP, 'orca_block'));
  // 6 点一下：跳到Orca里那个终端；没有Orca就按进程找；都没有就抄续跑命令
  await p.mouse.click(g.x + g.width * 0.5, g.y + g.height * 0.3);
  await sleep(1600);
  L = fs.readFileSync(calls, 'utf8');
  assert.match(L, /terminal switch --terminal h3/);
  assert.match(L, /open -a Orca/);
  fs.writeFileSync(path.join(TMP, 'orca_list.json'), '{"ok":true,"result":{"terminals":[]}}');
  st.fake = {
    '/usr/sbin/lsof': `p501\ncclaude\nfcwd\nn${cwd}\n`,
    '/bin/ps': '  501   400 claude\n  400   300 -zsh\n  300     1 /Applications/Ghostty.app/Contents/MacOS/ghostty\n',
  };
  let r = await p.evaluate(() => eseat.desk.jump(eseat.con.cur));
  log('终端', r);
  assert.equal(r.where, 'Ghostty');
  st.fake = {};
  await p.mouse.click(g.x + g.width * 0.5, g.y + g.height * 0.3);
  await sleep(1500);
  log('没找到', (await S()).msg, st.clip);
  assert.equal(st.clip, `cd '${cwd}' && claude --resume ${id}`);
  // 7 往回拖
  await sleep(5300);
  await p.mouse.move(g.x + g.width * 0.5, g.y + g.height * 0.5);
  for (let i = 0; i < 6; i++) {
    await p.mouse.wheel(60, 0);
    await sleep(60);
  }
  await sleep(2600);
  s = await p.evaluate(() => ({
    off: eseat.scene.off,
    here: eseat.con.here?.k,
    i: eseat.con.sb.i,
    mode: eseat.pane.mode,
  }));
  log('往回', s);
  assert(s.off < -5);
  assert.match(s.mode, /^back/);
  await shot('x_back');
  await p.keyboard.press('Escape');
  await sleep(3500);
  assert(Math.abs(await p.evaluate('eseat.scene.off')) < 6);
  // 8 横卷
  await p.locator('#seal').click();
  await sleep(6500);
  await shot('x_scroll');
  s = await p.evaluate(() => ({
    on: eseat.scroll.on,
    t: eseat.scroll.cur?.title,
    n: eseat.scroll.list.length,
    w: innerWidth,
    h: innerHeight,
  }));
  log('横卷', s, st.log.filter((l) => l.startsWith('place')).pop());
  assert.equal(s.t, '折叠侧栏');
  assert.equal(s.n, 72);
  await p.locator('#hem [data-k=older]').click();
  await sleep(3500);
  await shot('x_scroll2');
  await p.locator('#hem [data-k=save]').click();
  await sleep(3000);
  const pic = fs.readdirSync(HOME + '/Pictures/E席');
  log('存图', pic, st.log.filter((l) => l.startsWith('reveal')).pop());
  assert.equal(pic.length, 1);
  fs.copyFileSync(`${HOME}/Pictures/E席/${pic[0]}`, path.join(TMP, 'saved.png'));
  // 题名是一长串英文，窗口又换了高矮，字也都在框里
  await p.evaluate(() => {
    eseat.scroll.cur.title = 'login-refactor';
    eseat.scroll.lay();
  });
  for (const height of [415, 640]) {
    await p.setViewportSize({ width: 1496, height });
    await sleep(900);
    const [over, fs] = await p.evaluate(() => {
      const n = document.querySelector('.name');
      return [n.scrollHeight - n.clientHeight, parseFloat(getComputedStyle(n).fontSize)];
    });
    assert(over < 2 && fs > 14, `题名伸出框外 ${height} ${over} ${fs}`);
  }
  await p.keyboard.press('Escape');
  await sleep(3200);
  assert.equal(await p.evaluate('eseat.scroll.on'), false);
  assert.deepEqual(await p.evaluate(() => [innerWidth, innerHeight]), [712, 414]);
  // 9 帘子：不响、不画
  await p.evaluate(() => {
    eseat.draw(1);
    window.__rang = [];
  });
  const t0 = await p.evaluate('eseat.scene.t');
  await sleep(1200);
  assert(Math.abs((await p.evaluate('eseat.scene.t')) - t0) < 0.3);
  await shot('x_shade');
  user('再加个快捷键');
  await sleep(1500);
  await p.evaluate(() => {
    eseat.con.sessions.find((s) => s.title === '折叠侧栏').turns.at(-1).t0 -= 9e5;
  });
  end('加好了');
  await sleep(3500);
  assert.deepEqual(await p.evaluate('window.__rang'), []);
  log('勿扰 ok');
  await p.evaluate(() => eseat.draw(0));
  // 10 菜单、快捷键、置顶、重启
  await p.mouse.click(g.x + g.width * 0.5, g.y + g.height * 0.4, { button: 'right' });
  await sleep(300);
  log(st.log.filter((l) => l.startsWith('popup')).pop());
  log(
    '托盘',
    st.log
      .filter((l) => l.startsWith('tray'))
      .pop()
      ?.slice(0, 260),
  );
  await p.evaluate('window.__key()');
  await sleep(300);
  assert(st.log.some((l) => l.startsWith('hide')));
  const n = st.reloads;
  await p.evaluate(() => window.__tray.menu.find((m) => m.label === '总在最前').click());
  await sleep(2500);
  assert.equal(st.reloads, n + 1);
  assert.equal(st.applied.alwaysOnTop, false);
  await p.waitForFunction('window.eseat && eseat.con.sessions.length', null, { timeout: 60000 });
  await sleep(3500);
  s = await p.evaluate(() => ({
    read: eseat.con.sessions.length,
    rolls: eseat.rolls().length,
    gate: !!eseat.pane.gate,
    msg: eseat.pane.msg?.lines,
  }));
  log('重启后', s);
  assert.equal(s.rolls, 71);
  assert(s.read < 71, '旧日志不再重读');
  assert(!s.gate);
  assert(!s.msg);
  log('流程全部通过');
};
