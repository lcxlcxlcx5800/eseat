// 在立轴上直接答：问的是什么、回执怎么写、设置里那一条怎么加怎么撤；两份小助手和那段钩子，拿真的进程走一遍
import fs from 'fs';
import os from 'os';
import path from 'path';
import assert from 'assert';
import { spawn } from 'child_process';
import { questions, plea, plain, knock, yes, no, Sheet, hook, hooked, HOOK, LINE } from '../js/ask.js';
import { Reader } from '../js/sessions.js';
import { PERL, PYTHON } from '../js/helper.js';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  until = async (what, f, ms = 9000) => {
    for (const t = Date.now(); ; await sleep(40)) {
      const v = f();
      if (v) return v;
      if (Date.now() - t > ms) assert.fail('等不到：' + what);
    }
  };

// ── 问的是什么 ──
const Q = {
  questions: [
    {
      question: '新首页用哪套主题？',
      header: '主题',
      multiSelect: false,
      options: [{ label: '深色', description: '夜里看着不刺眼' }, { label: '浅色' }],
    },
    {
      question: '要带上哪些？',
      multiSelect: true,
      options: [{ label: '登录' }, { label: '导出, CSV' }, { label: '通知' }],
    },
  ],
};
assert.equal(questions(Q).length, 2);
for (const bad of [
  null,
  {},
  { questions: [] },
  { questions: [{ question: '没有选项', options: [] }] },
  { questions: 'x' },
])
  assert.equal(questions(bad), null, '看不懂就当没有');
const letter = (tool, input, more = {}) =>
    JSON.stringify({ session_id: 's1', transcript_path: '/p/s1.jsonl', tool_name: tool, tool_input: input, ...more }),
  k = knock('9-1', letter('AskUserQuestion', Q)),
  dec = (t) => JSON.parse(t).hookSpecificOutput.decision;
let s = new Sheet(k);
assert(s.tap(1) && s.full);
assert(!s.tap(1) && !s.full, '再点一下就收回');
s.tap(0);
s.tap(1);
assert.deepEqual([...s.set], [1], '单选只留一条');
s.turn(1);
s.tap(2);
s.tap(0);
assert.deepEqual(
  dec(s.json),
  {
    behavior: 'allow',
    updatedInput: { ...Q, answers: { '新首页用哪套主题？': '浅色', '要带上哪些？': '登录, 通知' } },
  },
  '题目原样带回去，几条按先后连起来',
);
s.write('先只要登录');
assert.equal(dec(s.json).updatedInput.answers['要带上哪些？'], '先只要登录', '自己写的盖过圈的');
assert.deepEqual(dec(yes()), { behavior: 'allow' });
assert.equal(dec(no()).interrupt, true, '光说不准，就停下来等你');
assert.equal(dec(no('挪到archive')).interrupt, undefined, '说了怎么改，就接着做');
assert.match(dec(no('挪到archive')).message, /挪到archive/);

// ── 要你点头的，一样都不能漏，看不见的字要露出来 ──
assert.equal(plain('a\u202eb\u200bc\u0007\r\nd\te'), 'a⟨U+202E⟩b⟨U+200B⟩c␇\nd\te');
assert.equal(plain('x\u{e0041}'), 'x⟨U+E0041⟩');
let p = plea('Bash', {
  command: 'rm -rf dist',
  description: '清掉旧的',
  run_in_background: true,
  dangerouslyDisableSandbox: true,
});
assert.deepEqual([p.title, p.why, p.body, p.marks.length], ['要跑一条命令', '清掉旧的', 'rm -rf dist', 2]);
p = plea('Bash', { command: 'ls', shiny: { a: 1 } });
assert.match(p.body, /^ls\n[^]*shiny: \{[^]*"a": 1/, '不认识的参数也摆出来');
p = plea('Edit', { file_path: '/a/b.js', old_string: 'x\ny', new_string: 'z', replace_all: true });
assert.deepEqual([p.title, p.body, p.marks], ['要改b.js', '/a/b.js\n\n- x\n- y\n+ z', ['每一处都换']]);
p = plea('Write', { file_path: '/a/c.txt', content: 'hi' });
assert.deepEqual([p.title, p.body], ['要写c.txt', '/a/c.txt\n\nhi']);
assert.match(plea('mcp__github__create_issue', { title: 't', body: 'b' }).title, /github.*create issue/);
assert(plea('Bash', { command: 'x'.repeat(9000) }).long, '太长的不在这儿盖章');
assert.equal(knock('9-2', '{"session_id":"s","tool_name":"Write","tool_input":{"content":"aa', false).long, true);
assert.equal(knock('9-3', '不是JSON'), null);

// ── 信和日志，哪个先到都不能乱。连着问两句，第二句要重新算一次停车：头一句看过了，不等于这一句也看过 ──
{
  const evs = [],
    r = new Reader({ event: (s, e) => evs.push(e.e) }),
    put = (...a) => r.push(a.join('\t') + '\n'),
    q = (t) => ({ questions: [{ question: t, options: [{ label: '甲' }, { label: '乙' }] }] }),
    now = Date.now(),
    car = (id) => {
      put('F', id, 'c', `/p/${id}.jsonl`, 0, now / 1000);
      put('Z', id, 1);
      put('E', id, 'P', now - 60e3, '开工');
      evs.length = 0;
      return r.byId.get(id);
    },
    ask = (id, t, n, text) => {
      put('E', id, 'T', t, 'AskUserQuestion', text, n);
      put('E', id, 'Q', t, JSON.stringify(q(text)), n);
    },
    post = (id, n, tool, input, at = Date.now()) =>
      put('K', n, 1, at, JSON.stringify({ transcript_path: `/p/${id}.jsonl`, tool_name: tool, tool_input: input })),
    fill = () => evs.splice(0).join();
  put('S', 'ready');
  // 日志先到，信随后就到：还是那一回
  let s = car('f1');
  ask('f1', now - 900, 'a1', '第一问');
  assert.deepEqual([s.state, s.since, fill()], ['ask', now - 900, 'ask']);
  post('f1', '1-1', 'AskUserQuestion', q('第一问'));
  assert.deepEqual([s.since, !!s.box, fill()], [now - 900, true, ''], '同一问，不重新停一次');
  // 信先到，日志随后
  s = car('f2');
  post('f2', '2-1', 'AskUserQuestion', q('第一问'));
  const t0 = s.since;
  assert.deepEqual([s.state, fill()], ['ask', 'ask']);
  ask('f2', Date.now(), 'a1', '第一问');
  assert.deepEqual([s.since, s.now.q, fill()], [t0, '第一问', '']);
  // 头一问在终端里答了，紧接着又问一句：第二封信先到，头一问的结果和第二问的日志后到
  s = car('f3');
  ask('f3', now - 9000, 'a1', '第一问');
  fill();
  post('f3', '3-2', 'AskUserQuestion', q('第二问'));
  assert.notEqual(s.since, now - 9000, '又停了一回');
  assert.deepEqual([s.ask.qs[0].q, s.now.q, fill()], ['第二问', '第二问', 'ask'], '通知也要再响一次');
  const t1 = s.since;
  put('E', 'f3', 'R', now - 800, 'o', 'a1');
  assert.deepEqual([s.state, s.since, s.now?.q, fill()], ['ask', t1, '第二问', 'result'], '头一问的结果到了，车不开');
  ask('f3', now - 700, 'a2', '第二问');
  assert.deepEqual([s.state, s.since, s.ask.id, fill()], ['ask', t1, '3-2', '']);
  put('E', 'f3', 'T', now - 650, 'AskUserQuestion', '另一问', 'a3');
  put('E', 'f3', 'R', Date.now() + 5, 'o', 'a3');
  assert.equal(s.ask.id, '3-2', '别的题有了结果，不算这一封的');
  fill();
  put('E', 'f3', 'R', Date.now() + 5, 'o', 'a2');
  assert.deepEqual([s.state, s.box, fill()], ['run', null, 'depart'], '第二问也答了，车才开');
  // 问完选项，接着要批准一条命令
  s = car('f4');
  ask('f4', now - 3000, 'a1', '第一问');
  fill();
  post('f4', '4-2', 'Bash', { command: 'ls' });
  assert.deepEqual([s.ask.kind, s.since > now - 3000, fill()], ['let', true, 'ask']);
  // 过了很久又问同样的话
  s = car('f5');
  ask('f5', now - 40e3, 'a1', '第一问');
  fill();
  post('f5', '5-2', 'AskUserQuestion', q('第一问'));
  assert.deepEqual([s.since > now - 40e3, fill()], [true, 'ask']);
  console.log('连着问，一句一句算');
}

// ── 设置里那一条 ──
const D = '~/Library/Application Support/eseat',
  other = { matcher: 'Bash', hooks: [{ type: 'command', command: 'orca hook' }] },
  was = { model: 'opus', hooks: { Stop: [{ hooks: [] }], PermissionRequest: [other] } },
  on = hook(was, true, D);
assert(!hooked(was) && hooked(on) && !hooked({ ...on, disableAllHooks: true }));
assert.deepEqual(on.hooks.PermissionRequest[0], other, '别人的原样留着');
assert.deepEqual(hook(hook(on, true, D), false, D), was, '加两遍也只有一条，撤了和原来一样');
assert.deepEqual(hook(hook({ a: 1 }, true, D), false, D), { a: 1 });
assert(!/~/.test(LINE(D)) && LINE(D).includes('"$HOME/Library'), '路径里有空格，要包好');
console.log('问的、答的、设置里那一条');

// ── 真的走一遍 ──
const SH = process.env.ESEAT_SH || 'sh';
for (const [name, cmd, src] of [
  ['perl', 'perl', ['-e', PERL]],
  ['python', 'python3', ['-c', PYTHON]],
]) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'eseat ask ')),
    dir = path.join(home, 'Library', 'Application Support', 'eseat'),
    box = path.join(dir, 'ask'),
    proj = path.join(home, '.claude', 'projects', '-x'),
    log = path.join(proj, 'aaaaaaaa-1111-2222-3333-444444444444.jsonl');
  fs.mkdirSync(proj, { recursive: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ask.sh'), HOOK);
  const now = () => new Date().toISOString(),
    add = (...L) => fs.appendFileSync(log, L.map((o) => JSON.stringify(o) + '\n').join('')),
    use = (id, tool, input) => ({
      type: 'assistant',
      timestamp: now(),
      message: {
        id: 'msg_' + id,
        role: 'assistant',
        stop_reason: 'tool_use',
        content: [{ type: 'tool_use', id, name: tool, input }],
      },
    }),
    got = (id) => ({
      type: 'user',
      timestamp: now(),
      message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] },
    });
  add({ type: 'user', timestamp: now(), cwd: '/x', entrypoint: 'cli', message: { role: 'user', content: '开始' } });
  // 钩子：和Claude Code一样，由外面那层sh去叫
  const env = { ...process.env, HOME: home, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_SESSION_ATTENDED: '1' },
    call = (tool, input, more = {}, e = {}) => {
      const c = spawn(SH, ['-c', LINE(D)], { env: { ...env, ...e } }),
        r = { c, out: '', done: false, t: Date.now() };
      c.stdout.on('data', (d) => (r.out += d));
      c.on('close', () => ((r.done = true), (r.ms = Date.now() - r.t)));
      c.stdin.on('error', () => {});
      c.stdin.end(
        JSON.stringify({
          session_id: path.basename(log, '.jsonl'),
          transcript_path: log,
          ...more,
          tool_name: tool,
          tool_input: input,
        }),
      );
      return r;
    },
    mail = () => (fs.existsSync(box) ? fs.readdirSync(box).filter((x) => x !== 'on') : []);
  let h = call('Bash', { command: 'ls' });
  await until('E席没开，钩子马上走', () => h.done, 1500);
  assert.equal(h.out, '');
  // 开小助手
  const ev = [],
    free = [],
    rd = new Reader({ event: (s, e) => ev.push(e.e), free: (id) => (free.push(id), reply(id, '\n')) }),
    H = spawn(cmd, [...src, '30', '', '', box], { env }),
    reply = (id, t) => fs.writeFileSync(path.join(box, id + '.do'), t);
  H.stdout.setEncoding('utf8').on('data', (d) => rd.push(d));
  H.stderr.on('data', (d) => console.log('[小助手]', String(d)));
  await until('小助手读完历史、挂出信箱', () => rd.live && fs.existsSync(box + '/on'));
  const S = [...rd.byId.values()][0];
  assert.equal(fs.statSync(box).mode & 0o777, 0o700, '信箱只有自己能看');
  // 一、选项：圈一条，钩子念出回执
  add(use('t1', 'AskUserQuestion', Q));
  h = call('AskUserQuestion', Q);
  await until('信到了', () => S.box && S.state === 'ask');
  assert(S.ask.live && S.ask.qs[0].opts[0].t === '深色');
  let sheet = new Sheet(S.ask);
  sheet.tap(1);
  sheet.turn(1);
  sheet.tap(0);
  reply(S.box.id, sheet.json);
  await until('钩子念了回执就走', () => h.done);
  assert.equal(dec(h.out).updatedInput.answers['新首页用哪套主题？'], '浅色');
  await until('车接着走', () => S.state === 'run' && !S.box);
  add(got('t1'));
  assert.deepEqual(mail(), [], '信箱收拾干净');
  // 二、要批准的：在终端里先点了，日志一写“开始跑”，这边就放手。那一行里谁先谁后都认得
  const B = { command: 'sleep 60 && echo 好', description: '等一分钟' };
  for (const [id, row] of [
    ['t2', (o) => ({ type: 'call-started', sessionId: 'x', timestamp: now(), ...o })],
    ['t2b', (o) => ({ isSidechain: false, cwd: '/w/x', sessionId: 'x', ...o, type: 'call-started', timestamp: now() })],
  ]) {
    add(use(id, 'Bash', B));
    h = call('Bash', B);
    await until('要批准', () => S.box?.kind === 'let');
    assert.equal(S.ask.body, B.command);
    assert.equal(S.state, 'ask');
    add(row({ toolUseId: id, name: 'Bash', input: B }));
    await until('认出已经批准了', () => S.state === 'run' && !S.box);
    await until('钩子走了', () => h.done);
    assert.equal(h.out, '', '没替你答');
    assert.equal(S.now?.label, '等一分钟', '看着的是正在跑的那条');
    add(got(id));
    await until('车接着走', () => S.state === 'run' && !S.box);
  }
  // 三、准
  add(use('t3', 'Bash', { command: 'make' }));
  h = call('Bash', { command: 'make' });
  await until('要批准', () => S.box);
  reply(S.box.id, yes());
  await until('准了', () => h.done);
  assert.deepEqual(dec(h.out), { behavior: 'allow' });
  add(got('t3'));
  // 四、不准又没说怎么改：停下来，不是接着开
  await until('车接着走', () => S.state === 'run' && !S.box);
  add(use('t4', 'Bash', { command: 'make' }));
  h = call('Bash', { command: 'make' });
  await until('要批准', () => S.box);
  S.box.halt = true;
  ev.length = 0;
  reply(S.box.id, no());
  await until('停下来', () => h.done && S.state === 'idle');
  // 前几步的日志可能这会儿才读到，不算；要紧的是没有“又开了”那一下
  assert.deepEqual(
    ev.filter((e) => e !== 'tool' && e !== 'result'),
    ['cut'],
  );
  // 五、按Esc：那边把钩子叫停，纸上收回
  add({ type: 'user', timestamp: now(), message: { role: 'user', content: '再来' } }, use('t5', 'AskUserQuestion', Q));
  h = call('AskUserQuestion', Q);
  await until('信到了', () => S.box);
  h.c.kill('SIGTERM');
  await until('钩子收拾完走了', () => h.done && !mail().length);
  add({
    type: 'user',
    timestamp: now(),
    message: { role: 'user', content: [{ type: 'text', text: '[Request interrupted by user for tool use]' }] },
  });
  await until('纸上收回', () => S.state === 'idle' && !S.box);
  // 六、不该等的，立刻放手
  for (const [what, more, e] of [
    ['子代理来问的', { agent_id: 'a1' }, {}],
    ['没人看着的', {}, { CLAUDE_CODE_SESSION_ATTENDED: '0' }],
    ['别的程序叫它跑的', {}, { CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' }],
  ]) {
    h = call('Bash', { command: 'ls' }, more, e);
    await until(what, () => h.done, 1500);
    assert.equal(h.out, '', what);
  }
  h = call('ExitPlanMode', { plan: '1' });
  await until('看计划要去那边', () => h.done, 1500);
  h = call('AskUserQuestion', { questions: [] });
  await until('看不懂的不占着它', () => h.done, 4000);
  assert.equal(h.out, '');
  // 七、内容里带着引号、换行、写得很长，都一字不差
  const W = { file_path: '/a/b.md', content: '"agent_id":"x"\n\t`$(rm -rf /)`\n' + '长'.repeat(30000) };
  h = call('Write', W);
  await until('要批准', () => S.box?.tool === 'Write');
  assert(S.box.long, '太长，不在这儿盖章');
  h.c.kill('SIGTERM');
  await until('走了', () => h.done);
  await until('收回', () => !S.box);
  // 八、又开了一份E席：信只归后来的那份，先来的不碰，不然两边捏着同一根管子，答了那头也等不到头。后来的走了，先来的接回去
  const rd2 = new Reader({ free: (id) => reply(id, '\n') }),
    H2 = spawn(cmd, [...src, '30', '', '', box], { env });
  H2.stdout.setEncoding('utf8').on('data', (d) => rd2.push(d));
  const owner = () => {
    try {
      return +fs.readFileSync(box + '/on', 'utf8');
    } catch {
      return 0; // 正好在换手，这一下没有主
    }
  };
  await until('后来的接管信箱', () => rd2.live && owner() === H2.pid);
  const S2 = [...rd2.byId.values()][0];
  for (let i = 0; i < 3; i++) {
    h = call('Bash', { command: 'make ' + i });
    await until('信到了后来的那份', () => S2.box);
    assert.equal(S.box, null, '先来的不碰');
    reply(S2.box.id, yes());
    await until('一递就到', () => h.done, 2500);
    assert.deepEqual(dec(h.out), { behavior: 'allow' });
    await until('收好了', () => !S2.box);
  }
  H2.kill('SIGTERM');
  await until('先来的接回去', () => owner() === H.pid);
  h = call('Bash', { command: 'make' });
  await until('信到了先来的那份', () => S.box);
  reply(S.box.id, yes());
  await until('准了', () => h.done);
  assert.deepEqual(mail(), []);
  // 九、E席没了：管子自己断，钩子跟着走
  h = call('Bash', { command: 'ls' });
  await until('信到了', () => S.box);
  const t = Date.now();
  H.kill('SIGKILL');
  await until('钩子自己走了', () => h.done, 3000);
  assert.equal(h.out, '');
  h = call('Bash', { command: 'ls' });
  await until('E席没了以后也不等', () => h.done, 1500);
  fs.rmSync(home, { recursive: true, force: true });
  console.log(
    `${name}：圈选、准、不准、先在终端里答、Esc、子代理、没人看着、开着两份、E席没了（${Date.now() - t}毫秒内都走了）`,
  );
}
