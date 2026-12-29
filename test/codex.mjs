// Codex停下来问你：接它本机的app-server，两边一起等，先答的算。用一个假的插座，两份线都走一遍
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { Codex, WIRE_PERL, WIRE_PYTHON, argv, bare, knock, result } from '../js/codex.js';
import { yes, no, answer, Sheet } from '../js/ask.js';
import { Session, absent } from '../js/sessions.js';
import { Desk } from '../js/desk.js';
import { Fake } from './codex-fake.mjs';

// ── 外面那层壳 ──
assert.deepEqual(argv(`/bin/zsh -lc 'echo "a b" && it'\\''s'`), ['/bin/zsh', '-lc', `echo "a b" && it's`]);
assert.equal(bare(`/bin/zsh -lc 'rm -rf dist && npm run build'`), 'rm -rf dist && npm run build');
assert.equal(bare(`/bin/bash -lc "echo \\$HOME \\"x\\""`), 'echo $HOME "x"');
assert.equal(bare('/bin/bash -lc ls'), 'ls');
for (const c of [
  `git commit -m 'a b'`,
  `/bin/zsh -lc 'ls' extra`,
  `/bin/zsh -lc 'ls`,
  `/opt/x -lc 'ls'`,
  `zsh -x 'ls'`,
])
  assert.equal(bare(c), c, '认不出来就原样');

// ── 它的话，说成E席认得的 ──
const Q = (method, params, id = 0) => ({
  id,
  method,
  params: { threadId: 't1', turnId: 'u1', itemId: 'i1', ...params },
});
const CMD = 'item/commandExecution/requestApproval',
  FILE = 'item/fileChange/requestApproval',
  ASK = 'item/tool/requestUserInput';
let k = knock(Q(CMD, { kind: 'command', command: `/bin/zsh -lc 'rm -rf dist'`, reason: '清掉旧的', cwd: '/p/web' }), {
  cwd: '/p',
});
assert.deepEqual(
  [k.kind, k.title, k.why, k.body, k.marks],
  ['let', '要跑一条命令', '清掉旧的', 'rm -rf dist', ['在web里跑']],
);
k = knock(Q(CMD, { command: `/bin/zsh -lc 'echo a\u200bb\u202ec'` }));
assert(/⟨U\+200B⟩/.test(k.body) && /⟨U\+202E⟩/.test(k.body), '看不见的字也露出来');
assert.equal(knock(Q(CMD, { command: 'x'.repeat(7000) })).long, true, '太长的不给在这儿盖');
k = knock(Q(CMD, { networkApprovalContext: { host: 'registry.npmjs.org', protocol: 'https' } }));
assert.deepEqual([k.title, k.body], ['要连到registry.npmjs.org', 'https://registry.npmjs.org']);
assert.equal(knock(Q(CMD, { kind: 'writeStdin', command: 'y' })).kind, 'see', '往终端里敲字的，去那边看');
assert.equal(knock(Q(CMD, {})).kind, 'see', '没说是什么命令，不给在这儿盖');
k = knock(Q(FILE, {}), { changes: [{ path: '/p/a.txt', kind: { type: 'add' }, diff: '你好\n再见\n' }] });
assert.deepEqual([k.kind, k.title, k.body], ['let', '要写a.txt', '/p/a.txt\n\n+ 你好\n+ 再见']);
k = knock(Q(FILE, { grantRoot: '/p' }), {
  changes: [
    { path: '/p/a.txt', kind: { type: 'update', move_path: '/p/b.txt' }, diff: '@@ -1 +1 @@\n-旧\n+新' },
    { path: '/p/c.txt', kind: { type: 'delete' }, diff: '没了\n' },
  ],
});
assert.equal(k.title, '要动2个文件');
assert.match(k.body, /^改 \/p\/a\.txt\n挪到 \/p\/b\.txt\n\n@@ -1 \+1 @@\n-旧\n\+新\n\n删 \/p\/c\.txt\n\n- 没了$/);
assert.deepEqual(k.marks, ['往后/p里都可以写']);
assert.equal(knock(Q(FILE, {})).kind, 'see', '不知道改什么，不给在这儿盖');
const O = [
  { label: '按文档', description: '改接口' },
  { label: '按接口', description: '改文档' },
];
k = knock(
  Q(ASK, { questions: [{ id: 'side', header: '按哪边', question: '按哪边改？', isSecret: false, options: O }] }),
);
assert.deepEqual([k.kind, k.qs[0].id, k.qs[0].opts.map((o) => o.t)], ['pick', 'side', ['按文档', '按接口']]);
assert.deepEqual(answer(k, [new Set([1])]), { answers: { side: { answers: ['按接口'] } } });
assert.deepEqual(answer(k, [new Set()], ['先问后端']), {
  answers: { side: { answers: ['None of the above', 'user_note: 先问后端'] } },
});
const sh = new Sheet(k);
sh.tap(0);
assert.deepEqual(sh.json, { answers: { side: { answers: ['按文档'] } } });
assert.equal(
  knock(Q(ASK, { questions: [{ id: 'k', question: '密钥？', isSecret: true, options: null }] })).kind,
  'see',
);
assert.equal(
  knock(Q(ASK, { questions: [{ id: 'k', question: '叫什么？', options: null }] })).kind,
  'see',
  '没有选项的，去那边写',
);
assert.equal(knock(Q('mcpServer/elicitation/request', { message: '让它读日历？' })).why, '让它读日历？');
assert.equal(knock({ id: 1, method: CMD, params: {} }), null);
assert.deepEqual(
  [yes(k), no('换个名字', k), no('', k)].map((r) => result(k, r)),
  [{ decision: 'accept' }, { decision: 'decline' }, { decision: 'cancel' }],
);
assert.match(yes({}), /"behavior":"allow"/); // Claude Code那边还是老样子

// ── 点名：后台那个app-server不算有会话开着 ──
const S = Object.assign(new Session(1, 'x', '/x/rollout-1.jsonl'), {
    cwd: '/Users/me/web',
    state: 'wait',
    since: 1,
    last: 1,
  }),
  tui = { pid: 1, comm: 'codex', cwd: '/Users/me/web', conv: [] },
  srv = { pid: 2, comm: 'codex', cwd: '/Users/me/web', conv: [], srv: true };
assert.equal(absent([S], [tui, srv], 1e6).length, 0);
assert.equal(absent([S], [srv, { ...srv, cwd: '/Users/me' }], 1e6).length, 1);
// 去它的窗口也一样：同一个文件夹里先碰上后台那个，得绕过去找真的终端
const mac = new Desk({}),
  LSOF = [
    'p2',
    'ccodex',
    'fcwd',
    'n/Users/me/web',
    'p3',
    'cnode',
    'fcwd',
    'n/Users/me/web',
    'p4',
    'ccodex',
    'fcwd',
    'n/',
  ],
  ARGS = [
    '#2 /Users/me/.codex/packages/x/bin/codex app-server --listen unix:// --analytics-default-enabled --managed-daemon',
    '#4 /Applications/Codex.app/Contents/Resources/codex app-server --analytics-default-enabled',
  ];
mac.sh = async () => ({ code: 1, out: '' });
mac.run = async (c, a) =>
  c === '/bin/sh'
    ? { code: 0, out: [...LSOF, ...ARGS].join('\n') }
    : c === '/bin/ps'
      ? {
          code: 0,
          out: '    2     1 codex\n    3     9 node\n    9     8 -zsh\n    8     1 /Applications/Ghostty.app/Contents/MacOS/ghostty\n',
        }
      : { code: 0, out: a.join() };
assert.deepEqual(
  (await mac.procs()).map((p) => !!p.srv),
  [true, false, false],
);
assert.deepEqual(await mac.jump(S), { ok: true, where: 'Ghostty' });

// ── 两份线都走一遍 ──
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  till = async (what, f, ms = 8000) => {
    for (const t = Date.now(); Date.now() - t < ms; await wait(15)) {
      const r = f();
      if (r) return r;
    }
    throw new Error('没等到：' + what);
  };
for (const lang of ['perl', 'python']) {
  const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'eseat-cx-')),
    got = [],
    left = [];
  let n = 0;
  const cx = new Codex({
    ver: '9.9.9',
    spawn: () => {
      n++;
      const p =
        lang === 'perl'
          ? spawn('perl', ['-e', WIRE_PERL], { env: { HOME, PATH: process.env.PATH } })
          : spawn('python3', ['-c', WIRE_PYTHON], { env: { HOME, PATH: process.env.PATH } });
      p.stdout.setEncoding('utf8');
      p.stderr.on('data', (d) => console.log(String(d)));
      return p;
    },
    knock: (sid, k) => got.push([sid, k]),
    gone: (sid, id, mine) => left.push([id, mine]),
  });
  // Codex没开：试一回就歇着，不闹
  await cx.keep(['t1']);
  await till('知道没开', () => !cx.p && n === 1);
  await cx.keep(['t1']);
  assert.equal(n, 1, '歇一会儿再试');
  assert.equal(await cx.say('t1', '喂'), false);
  // 开了
  const F = await new Fake(HOME).open();
  F.ask(CMD, { command: `/bin/zsh -lc 'touch a'`, reason: '要写一个文件' }); // 接上以前就在问的
  cx.next = 0;
  await cx.keep(['t1', 't9']);
  await till('接上', () => cx.up);
  assert.equal(cx.agent, '0.180.0');
  assert(F.hush.includes('item/completed') && F.said[0].params.clientInfo.name === 'eseat');
  await cx.keep(['t1', 't9']);
  await till('来一问', () => got.length === 1);
  assert.equal(got[0][1].body, 'touch a');
  assert(!F.said.some((m) => m.method === 'thread/resume' && m.params.threadId === 't9'), '不在它那儿的，不碰');
  // 准
  assert(await cx.answer(got[0][1], yes(got[0][1])));
  await till('收下了', () => left.length === 1);
  assert.deepEqual(
    [left[0], F.said.filter((m) => m.method === undefined).at(-1)],
    [[got[0][1].id, true], { id: 0, result: { decision: 'accept' } }],
  );
  assert.equal(await cx.answer(got[0][1], yes(got[0][1])), false, '答过的不再递');
  // 终端里先答了
  const q = F.ask(CMD, { command: 'ls' });
  await till('又一问', () => got.length === 2);
  F._get([...F.on][0], { id: q.id, result: { decision: 'cancel' } });
  await till('知道别处答了', () => left.length === 2 && left[1][1] === false);
  // 不准，说了怎么改：先拒，再插一句
  const blind = F.ask(FILE, {}); // 没先说改什么的：看得见它在等，得去那边定
  await till('看得见', () => got.length === 3);
  F._get([...F.on][0], { id: blind.id, result: { decision: 'cancel' } });
  F.all('t1', {
    method: 'item/started',
    params: {
      threadId: 't1',
      item: {
        type: 'fileChange',
        id: 'i1',
        changes: [{ path: '/p/长.txt', kind: { type: 'add' }, diff: '长\n'.repeat(60000) }],
      },
    },
  });
  F.ask(FILE, {});
  await till('改文件的', () => got.length === 4);
  assert.deepEqual([got[2][1].kind, got[3][1].kind, got[3][1].long], ['see', 'let', true], '二十来万字的一条也收得全');
  assert(got[3][1].body.startsWith('/p/长.txt\n\n+ 长\n'), '中文不碎');
  await cx.answer(got[3][1], no('放到docs里', got[3][1]));
  await till('那句话到了', () => F.said.some((m) => m.method === 'turn/start'));
  assert.deepEqual(
    F.said
      .filter((m) => m.result?.decision || m.method === 'turn/start')
      .slice(-2)
      .map((m) => m.result?.decision || m.params.input[0].text),
    ['decline', '放到docs里'],
  );
  // 分成几截来的、夹着ping的、用不着的，都不乱
  const s = [...F.on][0],
    t = Buffer.from(JSON.stringify(Q(ASK, { questions: [{ id: 'side', question: '按哪边改？', options: O }] }, 77)));
  F.pend.set(77, { params: { threadId: 't1' } });
  F.tell(s, { method: 'item/agentMessage/delta', params: { delta: 'x' } });
  F.frame(s, t.slice(0, 50), 1);
  F.frame(s, '在吗', 137);
  F.frame(s, t.slice(50, 90), 0);
  F.frame(s, t.slice(90), 128);
  await till('选项', () => got.length === 5);
  assert.equal(F.pong, '在吗');
  await cx.answer(got[4][1], answer(got[4][1], [new Set([0])]));
  await till('选好了', () => left.length === 5);
  assert.deepEqual(F.said.at(-1), { id: 77, result: { answers: { side: { answers: ['按文档'] } } } });
  // 隔空说一句
  assert.equal(await cx.say('t1', '接着做'), true);
  assert.equal(await cx.say('t9', '喂'), false, '没开着的不送');
  // 停下好一会儿就不听了，再没有车就收线，不留人。正问着就退了的，也不为它一直连着
  const hung = F.ask(CMD, { command: 'sleep 9' });
  await till('还在问', () => cx.box.size === 1);
  cx.on.get('t1').t -= 30e3;
  await cx.keep([]);
  assert.equal(F.said.at(-1).method, 'thread/unsubscribe');
  assert.deepEqual([cx.box.size, left.at(-1)[1]], [0, false]);
  F.pend.delete(hung.id);
  cx.rest -= 60e3;
  await cx.keep([]);
  await till('收线', () => !cx.p && !F.on.size);
  // 有车在跑，可不归它管：问过几回都没有就收线，过几分钟再问一回
  const t9 = (at) => (cx.off.get('t9').at = at);
  cx.off.clear();
  cx.next = 0;
  await cx.keep(['t9']);
  await till('接上去问', () => cx.up);
  for (let i = 0; i < 4; i++) {
    await cx.keep(['t9']);
    t9(0);
  }
  t9(Date.now() + 1e5);
  assert(cx.p, '还没问清楚，先不收');
  cx.rest -= 6e3;
  await cx.keep(['t9']);
  await till('不为它占着', () => !cx.p && !F.on.size);
  const had = n;
  cx.next = 0;
  await cx.keep(['t9']);
  assert.equal(n, had, '还没到时候，不去问');
  t9(0);
  await cx.keep(['t9']);
  assert.equal(n, had + 1, '到时候了，再问一回');
  await till('又接上', () => cx.up);
  cx.hang();
  await till('收线', () => !cx.p && !F.on.size);
  // Codex半路退了：正问着的都收走
  cx.next = 0;
  await cx.keep(['t1']);
  await till('又接上', () => cx.up);
  await cx.keep(['t1']);
  F.ask(CMD, { command: 'ls' });
  await till('来一问', () => got.length === 7);
  F.close();
  await till('断了', () => !cx.p && left.length === 7 && left[6][1] === false);
  fs.rmSync(HOME, { recursive: true });
  console.log(lang === 'perl' ? '那根线，Perl的' : '那根线，Python的', '通');
}

// ── 车跟着停、跟着走 ──
const s2 = new Session(2, 'x', '/x/rollout-2.jsonl');
s2.apply('P', 1000, '写测试', '', '');
s2.apply('T', 2000, 'cx:exec_command', '{\\"cmd\\":\\"touch a\\"}', 'c1');
k = knock(Q(CMD, { command: 'touch a', reason: '要写一个文件' }));
assert.equal(s2.knock(k, 3000).e, 'ask');
assert.deepEqual([s2.state, s2.ask, s2.now.q], ['ask', k, '要跑一条命令：要写一个文件']);
s2.apply('U', 3100, '100', '1000');
s2.apply('T', 3200, 'cx:exec_command', '{\\"cmd\\":\\"ls\\"}', 'c2');
assert.equal(s2.state, 'ask', '别的动作还在走，它还等着');
assert.equal(s2.unknock(k.id, true, 4000).e, 'depart');
assert.equal(s2.freed, '', '信箱里没有它的信');
k = knock(Q('mcpServer/elicitation/request', { message: '让它读日历？' }, 5));
assert.equal(s2.knock(k, 5000).e, 'ask');
assert.deepEqual([s2.ask, s2.now.q], [null, '让它读日历？'], '看得见它在等，得去那边答');
s2.box.halt = true;
assert.equal(s2.unknock(k.id, true, 6000).e, 'cut');
console.log('Codex通过');
process.exit(0);
