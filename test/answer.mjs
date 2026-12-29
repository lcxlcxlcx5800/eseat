// 在立轴上直接答：头一回先问要不要接上；接上以后圈选项、盖准、写不准，车窗的云上也能圈。钩子是真的那一段，扮演Claude Code的是这里；
// Codex那边连的是一个假的app-server
import { spawn } from 'child_process';
import { Fake } from './codex-fake.mjs';
export default async ({ p, st, fs, path, assert, TMP, HOME, sleep, log, shot }) => {
  const DIR = HOME + '/Library/Application Support/eseat',
    SET = HOME + '/.claude/settings.json',
    sid = 'dddddddd-1111-2222-3333-444444444444',
    f = HOME + `/.claude/projects/-Users-me-Projects-web/${sid}.jsonl`,
    until = async (what, g, a, ms = 15000) => {
      try {
        await p.waitForFunction(g, a, { timeout: ms });
      } catch {
        await shot('x_answer_fail');
        log(
          '这会儿',
          await p.evaluate(() => {
            const { up, o, pin, s } = eseat.hang;
            return JSON.stringify([eseat.form, up, o, pin, s?.title, s?.state, innerWidth, innerHeight]);
          }),
        );
        assert.fail(what);
      }
    },
    till = async (what, g, ms = 9000) => {
      for (const t = Date.now(); !g(); await sleep(40)) {
        if (Date.now() - t < ms) continue;
        await shot('x_answer_fail');
        log(
          '纸上这会儿',
          await p.evaluate(() => {
            const { up, o, pick: k, p } = eseat.hang;
            return JSON.stringify([up, o, k.k?.kind, k.way, k.seen, k.done, k.juan.scrollTop, p.trail.textContent]);
          }),
        );
        assert.fail(what);
      }
    },
    say = (o) =>
      fs.appendFileSync(
        f,
        JSON.stringify({
          isSidechain: false,
          cwd: '/Users/me/Projects/web',
          sessionId: sid,
          entrypoint: 'cli',
          timestamp: new Date().toISOString(),
          ...o,
        }) + '\n',
      ),
    user = (t) => say({ type: 'user', message: { role: 'user', content: t } }),
    use = (id, name, input) =>
      say({
        type: 'assistant',
        message: {
          id: 'msg_' + id,
          model: 'claude-opus-5-6',
          role: 'assistant',
          stop_reason: 'tool_use',
          content: [{ type: 'tool_use', id, name, input }],
        },
      }),
    got = (id) =>
      say({
        type: 'user',
        message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] },
      }),
    done = (t) =>
      say({
        type: 'assistant',
        message: {
          id: 'msg_z' + Math.random(),
          role: 'assistant',
          stop_reason: 'end_turn',
          content: [{ type: 'text', text: t }],
        },
      }),
    // 照设置里写的那一行去叫钩子，和Claude Code一样
    call = (tool, input) => {
      const h = JSON.parse(fs.readFileSync(SET, 'utf8'))
          .hooks.PermissionRequest.flatMap((g) => g.hooks)
          .find((h) => /eseat/.test(h.command)),
        c = spawn('sh', ['-c', h.command], {
          env: { ...process.env, HOME, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_SESSION_ATTENDED: '1' },
        }),
        r = { c, out: '', done: false };
      c.stdout.on('data', (d) => (r.out += d));
      c.on('close', () => (r.done = true));
      c.stdin.end(JSON.stringify({ session_id: sid, transcript_path: f, tool_name: tool, tool_input: input }));
      return r;
    },
    said = (h) => JSON.parse(h.out).hookSpecificOutput.decision,
    S = `eseat.con.sessions.find((s) => s.sid === '${sid}')`,
    open = async () => {
      await p.evaluate(`eseat.hang.open(${S}, 'pin')`);
      await until('立轴展开', () => eseat.hang.up && eseat.hang.o > 0.99);
      await sleep(520);
    },
    shut = () => until('答完自己卷起来', () => !eseat.hang.up && !eseat.hang.s),
    spot = async (q) => {
      const b = await p.locator(q).boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    },
    press = async (q) => {
      await p.mouse.move(...(await spot(q)), { steps: 3 });
      await sleep(80);
      await p.mouse.down();
      await p.mouse.up();
    },
    Q = {
      questions: [
        {
          question: '第三方登录的按钮，放在哪儿？',
          header: '登录',
          multiSelect: false,
          options: [
            { label: '表单下面', description: '先填账号，再看别的办法' },
            { label: '表单上面', description: '多数人直接点它，省一步' },
            { label: '单独一页', description: '最清爽，多点一下' },
          ],
        },
      ],
    };
  await p.evaluate(() => eseat.act('form', 'tags'));
  await until('换成名签', () => eseat.form === 'tags');
  // 一、还没接上：选项看得见；点了先说清楚要加什么，点“加上”才动设置
  user('重构登录页');
  await sleep(1200);
  use('q1', 'AskUserQuestion', Q);
  await until('选项从日志里读到了', `!!${S}?.ask`);
  await open();
  assert.deepEqual(await p.locator('#zhou .tiao span').allTextContents(), ['表单下面', '表单上面', '单独一页']);
  assert.equal(await p.evaluate(() => eseat.hang.pen.disabled), true, '没接上，就写不了');
  await press('#zhou .tiao >> nth=1');
  await until('先问要不要接上', () => eseat.hang.el.classList.contains('bond'));
  assert.equal(fs.existsSync(SET), false, '没点“加上”，什么都不动');
  await sleep(500);
  await shot('x_bond');
  await press('#zhou .yue button >> nth=1');
  await until('加好了', () => /加好了/.test(eseat.hang.p.trail.textContent));
  assert.equal(JSON.parse(fs.readFileSync(SET, 'utf8')).hooks.PermissionRequest.length, 1);
  got('q1'); // 这一问在终端里答了
  await until('车接着走', `${S}.state === 'run'`);
  await p.evaluate(() => eseat.hang.close());
  await shut();
  log('接上了');
  // 二、圈一条：笔画完，盖寄，立轴卷起来，那边收到
  use('q2', 'AskUserQuestion', Q);
  let h = call('AskUserQuestion', Q);
  await until('信到了', `!!${S}.box`);
  await until('窗口缩回去了', () => innerHeight < 300, null, 20000);
  await p.evaluate(() => {
    window.tall = new Set();
    addEventListener('resize', () => innerHeight > 300 && window.tall.add(innerWidth + '×' + innerHeight));
  });
  await open();
  // 画心给选项让了地方：画是裁矮的，不是压扁的；问你的那盏灯整个都在，日本这条线是从80到243
  const [w, high, off, left] = await p.evaluate(() => {
    const c = document.querySelector('#zhou .hua canvas').getBoundingClientRect(),
      r = eseat.hang.art.getBoundingClientRect();
    return [c.width, c.height, r.y - c.y, r.height].map((v) => (v * 276) / c.width);
  });
  assert(left < 280, `画心没让地方：${left}`);
  assert(Math.abs(high / w - 318 / 276) < 0.01, `画压扁了：${w}×${high}`);
  assert(off <= 80 && off + left >= 243, `灯裁掉了：${off}到${off + left}`);
  await p.mouse.move(...(await spot('#zhou .when')));
  await until('整排垂下来', () => [...eseat.tags.it.values()].filter((i) => i.at === 'full').length > 3);
  await sleep(900);
  assert.equal(await p.evaluate(() => [...window.tall].join()).then((t) => t.split(',').length), 1, '窗口一步长到位');
  // 反悔的工夫只有不到一秒：第二下点在哪儿先算好，别耽误在找位置上
  const other = await spot('#zhou .tiao >> nth=2');
  await press('#zhou .tiao >> nth=1');
  assert.equal(h.done, false, '圈上以后停一停，好反悔');
  await p.mouse.click(...other);
  await sleep(520);
  await shot('x_ring');
  await till('钩子收到了', () => h.done);
  assert.deepEqual(
    said(h).updatedInput.answers,
    { '第三方登录的按钮，放在哪儿？': '单独一页' },
    '改圈了别的，算后来那条',
  );
  await shut();
  got('q2');
  assert.deepEqual(
    await p.evaluate(() => [eseat.hang.pick.bi.width, eseat.hang.pick.xuan.childElementCount]),
    [0, 0],
    '收起来以后，朱笔那一层还掉了',
  );
  log('圈了一条');
  // 机器忙，一秒只画得出四五帧：圈还没合上，就先不寄
  use('q2b', 'AskUserQuestion', Q);
  h = call('AskUserQuestion', Q);
  await until('信到了', `!!${S}.box`);
  await open();
  await p.evaluate(() => {
    const raf = requestAnimationFrame,
      K = eseat.hang.pick,
      send = K.send;
    window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 220);
    K.send = (...a) => {
      window.rings = K.ink.marks.map((m) => [m.on, m.p]);
      window.requestAnimationFrame = raf;
      K.send = send;
      return send(...a);
    };
  });
  await press('#zhou .tiao >> nth=0');
  await till('钩子收到了', () => h.done);
  assert.deepEqual(await p.evaluate(() => window.rings[0]), [true, 1], '圈合上了才寄');
  await shut();
  got('q2b');
  // 三、要批准的命令：没看到底，盖不下去
  const B = {
    command: Array.from({ length: 40 }, (_, i) => `step ${i + 1} --a-very-long-flag=${i}`).join(' &&\n'),
    description: '一口气跑四十步',
  };
  use('b1', 'Bash', B);
  h = call('Bash', B);
  await until('要批准', `${S}.box?.kind === 'let'`);
  await open();
  const z = await p.evaluate(() => [eseat.hang.mo.getBoundingClientRect().bottom, innerHeight]);
  assert(z[0] < z[1], '再长也不出屏幕：' + z);
  assert.equal((await p.locator('#zhou .ling').textContent()).trim(), B.command, '一个字不差');
  await press('#zhou .zhun .y');
  await sleep(700);
  assert.equal(h.done, false, '没看完，盖不下去');
  await until('说一声往下看', () => /往下看到底/.test(eseat.hang.p.trail.textContent));
  await shot('x_let');
  await p.mouse.move(
    ...(await p
      .locator('#zhou .juan')
      .boundingBox()
      .then((b) => [b.x + 90, b.y + 60])),
  );
  for (let i = 0; i < 12; i++) await p.mouse.wheel(0, 200);
  await until('看到底了', () => eseat.hang.pick.seen);
  await sleep(200);
  await press('#zhou .zhun .y');
  await till('准了', () => h.done);
  assert.deepEqual(said(h), { behavior: 'allow' });
  await sleep(500);
  await shot('x_stamp');
  await shut();
  got('b1');
  log('准了一条命令');
  // 四、不准，写怎么改
  await sleep(1200);
  use('b2', 'Bash', { command: 'rm -rf old', description: '清掉旧的' });
  h = call('Bash', { command: 'rm -rf old', description: '清掉旧的' });
  await until('要批准', `${S}.box?.kind === 'let'`);
  await open();
  await p.locator('#zhou .pen').focus();
  await p.keyboard.type('挪到archive，别删');
  await p.keyboard.press('Enter');
  await till('话递过去了', () => h.done);
  assert.equal(said(h).behavior, 'deny');
  assert.match(said(h).message, /挪到archive，别删/);
  await shut();
  got('b2');
  // 五、在终端里先答了：纸上收回，不留着让人白点
  await sleep(1200);
  use('q3', 'AskUserQuestion', Q);
  h = call('AskUserQuestion', Q);
  await until('信到了', `!!${S}.box`);
  await open();
  got('q3');
  await until('选项收了', () => document.querySelector('#zhou .xuan').hidden);
  await till('钩子走了', () => h.done);
  assert.equal(h.out, '');
  await p.evaluate(() => eseat.hang.close());
  await shut();
  // 六、键盘：数字直接圈
  use('q4', 'AskUserQuestion', Q);
  h = call('AskUserQuestion', Q);
  await until('信到了', `!!${S}.box`);
  await open();
  await p.keyboard.press('1');
  await till('按1就是第一条', () => h.done);
  assert.equal(Object.values(said(h).updatedInput.answers)[0], '表单下面');
  await shut();
  got('q4');
  log('写了不准、终端里先答、按数字');
  // 七、头一问看过，在终端里答了，它紧接着又问一句，信比日志先到：签得再垂下来等着，不能算看过
  await sleep(1200);
  use('q6', 'AskUserQuestion', Q);
  await until('又问了', `${S}.state === 'ask'`);
  await open();
  await p.evaluate(() => eseat.hang.close());
  await shut();
  const seen = `eseat.con.ack.has(${S}.id + ':' + ${S}.since)`,
    again = { questions: [{ ...Q.questions[0], question: '登录失败，提示写在哪儿？' }] };
  assert.equal(await p.evaluate(seen), true, '头一问看过了');
  h = call('AskUserQuestion', again);
  await until('第二封信到了', `!!${S}.box`);
  got('q6');
  use('q7', 'AskUserQuestion', again);
  await until('日志也读到了', `${S}.pend.has('q7')`);
  assert.deepEqual(await p.evaluate(`[${S}.state, ${seen}, ${S}.ask.qs[0].q]`), [
    'ask',
    false,
    '登录失败，提示写在哪儿？',
  ]);
  await until('签垂着', `[...eseat.tags.it.values()].some((i) => i.s === ${S} && i.at === 'full' && i.d > 0.95)`);
  await open();
  await p.keyboard.press('2');
  await till('第二问也答了', () => h.done);
  assert.deepEqual(said(h).updatedInput.answers, { '登录失败，提示写在哪儿？': '表单上面' });
  await shut();
  got('q7');
  log('连着问，两句都等到了');
  // 八、车窗：选项题在云上，也能圈
  await p.evaluate(() => eseat.act('form', 'pane'));
  await until('换回车窗', () => eseat.form === 'pane');
  await p.evaluate(`eseat.con.look(${S})`);
  await until('看着这一趟', `eseat.con.cur === ${S} && !eseat.con.busy`);
  use('q5', 'AskUserQuestion', Q);
  h = call('AskUserQuestion', Q);
  await until('信到了', `!!${S}.box`);
  const g = await p.locator('#glass').boundingBox();
  await p.mouse.move(g.x + g.width * 0.6, g.y + g.height * 0.86);
  await p.mouse.move(g.x + g.width * 0.62, g.y + g.height * 0.84);
  await until('选项题在云上', () => eseat.pane.quiz?.up && eseat.pane.x.heads.length === 3);
  await sleep(1500);
  const H = await p.evaluate(() => eseat.pane.x.heads[1]);
  await p.mouse.move(g.x + H[0] + 50, g.y + H[1], { steps: 5 });
  await until('指着第二条', () => eseat.pane.opt === 1);
  await sleep(600);
  await p.mouse.down();
  await p.mouse.up();
  await sleep(560);
  await shot('x_cloud_ring');
  await till('云上圈的也收到了', () => h.done);
  assert.equal(Object.values(said(h).updatedInput.answers)[0], '表单上面');
  await until('朱笔那一层还掉了', () => !eseat.pane.quiz && eseat.pane.bi.width === 0);
  got('q5');
  done('好了');
  // 九、关掉：设置里那一条撤走，别的不动
  fs.writeFileSync(SET, JSON.stringify({ ...JSON.parse(fs.readFileSync(SET, 'utf8')), theme: 'dark' }, null, 2));
  await p.evaluate(() => eseat.act('bond', false));
  assert.deepEqual(JSON.parse(fs.readFileSync(SET, 'utf8')), { theme: 'dark' });
  await p.evaluate(() => eseat.act('bond', true));
  assert.match(fs.readFileSync(SET, 'utf8'), /eseat\/ask\.sh/);
  // 读不懂的设置，一个字不碰
  fs.writeFileSync(SET, '{ // 我自己写的\n "a": 1 }');
  await p.evaluate(() => eseat.act('bond', false));
  assert.equal(fs.readFileSync(SET, 'utf8'), '{ // 我自己写的\n "a": 1 }');
  fs.rmSync(SET);
  assert(fs.existsSync(DIR + '/claude-settings.bak'), '改之前留了底');
  log('车窗也能圈；开关都干净');
  // 十、Codex：不装钩子，连着它自己的插座，它问什么，纸上就摆什么
  const x = await p.evaluate(() => eseat.con.sessions.find((s) => s.kind === 'x' && s.state === 'run').sid),
    X = `eseat.con.sessions.find((s) => s.sid === '${x}')`,
    CMD = 'item/commandExecution/requestApproval',
    look = async () => {
      await p.mouse.move(1, 215); // 刚才圈云上那条，鼠标还停在那儿，窗口一变就成了指着旁边的签
      await p.evaluate(`eseat.hang.open(${X}, 'pin')`);
      await until('立轴展开', () => eseat.hang.up && eseat.hang.o > 0.99);
      await sleep(520);
    },
    last = () => F.said.filter((m) => m.method === undefined).at(-1)?.result,
    F = new Fake(HOME);
  F.loaded = [x];
  await F.open();
  await p.evaluate(() => eseat.act('form', 'tags'));
  await until('换成名签', () => eseat.form === 'tags');
  await until('接上了', () => eseat.wire?.up && eseat.wire.on.size === 1, null, 40000);
  assert.equal(await p.evaluate(`${X}.state`), 'run');
  F.ask(CMD, {
    command: `/bin/zsh -lc 'rm -rf dist && npm run build'`,
    reason: '清掉旧的，重新打包',
    cwd: '/Users/me/Projects/api',
  });
  await until('车停下来', `${X}.state === 'ask' && ${X}.box?.kind === 'let'`);
  await until('签垂下来', `[...eseat.tags.it.values()].some((i) => i.s === ${X} && i.at === 'full' && i.d > 0.95)`);
  await look();
  assert.equal((await p.locator('#zhou .ling').textContent()).trim(), 'rm -rf dist && npm run build');
  assert.match(await p.locator('#zhou .body').textContent(), /要跑一条命令：清掉旧的，重新打包/);
  await press('#zhou .zhun .y');
  await till('准了', () => last()?.decision === 'accept');
  await shut();
  assert.equal(await p.evaluate(`${X}.state`), 'run', '车接着走');
  // 选项
  F.ask('item/tool/requestUserInput', {
    questions: [
      {
        id: 'side',
        header: '按哪边',
        question: '接口和文档对不上，按哪边改？',
        isSecret: false,
        options: [
          { label: '按文档改接口', description: '调用方不用动' },
          { label: '按接口改文档', description: '最快' },
        ],
      },
    ],
  });
  await until('问来了', `${X}.box?.kind === 'pick'`);
  await look();
  await press('#zhou .tiao >> nth=1');
  await sleep(480);
  await shot('x_codex_ring');
  await till('选好了', () => last()?.answers);
  assert.deepEqual(last(), { answers: { side: { answers: ['按接口改文档'] } } });
  await shut();
  // 不准，写怎么改
  F.ask(CMD, { command: `/bin/zsh -lc 'git push -f'` });
  await until('又问', `${X}.box?.kind === 'let'`);
  await look();
  await p.locator('#zhou .pen').focus();
  await p.keyboard.type('别强推，先拉下来');
  await p.keyboard.press('Enter');
  await till('那句话到了', () => F.said.some((m) => m.method === 'turn/start'));
  assert.deepEqual(
    [last(), F.said.find((m) => m.method === 'turn/start').params.input[0].text],
    [{ decision: 'decline' }, '别强推，先拉下来'],
  );
  await shut();
  // 一口气问两件，一件一件来；头一件在终端里答了，纸上换成第二件
  const one = F.ask(CMD, { command: 'touch one' });
  F.ask(CMD, { command: 'touch two' });
  await until('先问头一件', `${X}.box?.body === 'touch one'`);
  await look();
  F._get([...F.on][0], { id: one.id, result: { decision: 'accept' } });
  await until('换成第二件', () => document.querySelector('#zhou .ling')?.textContent.trim() === 'touch two');
  await sleep(700);
  await press('#zhou .zhun .n');
  await till('不准，停下', () => last()?.decision === 'cancel');
  await until('停下来等你开口', `${X}.state === 'idle'`);
  await p.evaluate(() => eseat.hang.up && eseat.hang.close());
  await shut();
  // 这一步只能去那边定的：看得见它在等，不装作能答
  F.ask('mcpServer/elicitation/request', { message: '让它读你的日历？' });
  await until('知道它在等', `${X}.state === 'ask' && ${X}.box?.kind === 'see'`);
  await look();
  assert.deepEqual(
    await p.evaluate(() => {
      const { p, pen } = eseat.hang;
      return [p.body.textContent, p.trail.textContent, pen.disabled, document.querySelector('#zhou .xuan').hidden];
    }),
    ['让它读你的日历？', '点上面的画，去那边定', true, true],
  );
  await shot('x_codex_see');
  await p.evaluate(() => eseat.hang.close());
  await shut();
  F._get([...F.on][0], { id: F.n - 1, result: { action: 'accept' } });
  await until('那边定了，车接着走', `${X}.state === 'run'`);
  // 到了站的，写一句，直接送进它的终端。线已经收了，就现接一根
  const log2 = await p.evaluate(`${X}.path`),
    rec = (o) =>
      fs.appendFileSync(
        log2,
        JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { ...o, turn_id: '1' } }) +
          '\n',
      );
  rec({ type: 'task_complete', last_agent_message: '打好了，要发版吗？' });
  await until('到站了', `${X}.state === 'wait'`);
  await p.evaluate(() => eseat.wire.hang());
  await until('收线了', () => !eseat.wire.p);
  await look();
  await p.locator('#zhou .pen').focus();
  await p.keyboard.type('发吧');
  await p.keyboard.press('Enter');
  await till('话送到了', () => F.said.at(-1).params?.input?.[0].text === '发吧');
  await shut();
  rec({ type: 'task_started' });
  await until('又开了', `${X}.state === 'run'`);
  // 关掉开关就收线；Codex退了，正问着的也收走
  await p.evaluate(() => eseat.act('codex', false));
  assert.equal(await p.evaluate(() => eseat.set.codex), false);
  await p.evaluate(() => eseat.act('codex', true));
  F.ask(CMD, { command: 'ls' });
  await until('还在问', `!!${X}.box`);
  F.close();
  await until('它退了', `!${X}.box && !eseat.wire.p`);
  log('Codex问的，也在纸上答了');
};
