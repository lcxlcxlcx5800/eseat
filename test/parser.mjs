// 日志解析：两种读法（perl和python）结果一致，会话状态判断正确
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { Reader, Session, totals, classify, dur, absent } from '../js/sessions.js';
import { Stubs } from '../js/stubs.js';
import { PERL, PYTHON, LAST_PERL, LAST_PYTHON, last } from '../js/helper.js';
import { letter } from '../js/words.js';
import { TMP } from './env.mjs';
const env = { ...process.env, HOME: path.join(TMP, 'home') },
  go = (c, a) => execFileSync(c, a, { env, encoding: 'utf8', maxBuffer: 1 << 28 }),
  out = go('perl', ['-e', PERL, '30', '', '1']),
  out2 = go('python3', ['-c', PYTHON, '30', '', '1']),
  files = (t) => {
    const id = {},
      o = {};
    for (const l of t.trimEnd().split('\n')) {
      const a = l.split('\t');
      if (a[0] === 'F') {
        id[a[1]] = a[3];
        o[a[3]] = [a.slice(2)];
      } else if (a[0] === 'E' || a[0] === 'Z') o[id[a[1]]].push([a[0], ...a.slice(2)]);
    }
    return o;
  };
assert.deepEqual(files(out), files(out2), 'perl和python读出来一样');
const r = new Reader();
r.push(out);
const now = Date.now();
const S = [...r.byId.values()];
S.forEach((s) => s.settle(now));
const by = Object.fromEntries(S.filter((s) => s.live).map((s) => [s.title, s]));
console.log(
  S.filter((s) => s.live)
    .map(
      (s) =>
        `${s.title} | ${s.project} | ${s.agent} | ${s.state} | since ${dur(now - s.since)} | now=${s.now?.label || ''} | long=${s.longest(now)?.label || ''}`,
    )
    .join('\n'),
);
assert.equal(by['web-dashboard'].state, 'run');
assert.equal(by['login-refactor'].state, 'wait');
assert.equal(by['docs-site'].state, 'ask');
assert.equal(by['quota-hit'].state, 'err');
assert.match(by['quota-hit'].err, /limit/);
assert.equal(by['long-build'].longest(now).k, 'bash');
assert(by['long-build'].longest(now).ms > 80e3);
assert(!by['headless'], '无人值守会话跑完不算在等你');
const cx = S.filter((s) => s.kind === 'x');
assert.equal(cx.length, 3);
const live = cx.find((s) => s.state === 'run');
assert(live, 'codex在跑');
assert.equal(live.model, 'gpt-6.2-sol');
assert.deepEqual([...live.turns[0].files], ['server/auth.py', 'server/新文件.py']);
assert.equal(live.turns[0].errs, 1);
assert.match(live.turns[0].prompt, /审一下这次改动/);
assert.deepEqual(
  [...live.turns[0].diff],
  [
    ['server/auth.py', [2, 1, false]],
    ['server/新文件.py', [1, 0, true]],
  ],
);
assert.deepEqual(live.turns[0].exam, [0, 1, false], 'pytest没过');
// 车票上的账：改了几行、哪几个是新写的、提交了哪几笔、测试过没过
{
  const f = S.find((s) => s.name === 'ledger').fare();
  assert.deepEqual(
    [f.leg, f.title, f.project, f.prompt, f.final],
    [2, 'ledger', 'shop', '把登录页换成三种方式', '三种方式都接好了。'],
  );
  assert.deepEqual(f.files, [
    ['登录 页.tsx', 4, 2, 0],
    ['新的.ts', 3, 0, 1],
    ['有的.ts', 1, 2, 0],
    ['空的.ts', 0, 0, 1],
  ]);
  assert.deepEqual(f.commits, [
    ['a41f9c2', '登录页换成三种方式，"旧的"留着'],
    ['', '悄悄的一笔'],
  ]);
  assert.deepEqual([f.tests, f.cmds, f.errs], [[1, 1, true], 6, 2]);
  assert(f.t1 > f.t0 && f.tl.some(([, k]) => k === 'commit') && f.tl.every(([s]) => s >= 0));
}
const ex = cx.find((s) => s.entry === 'exec');
// 立轴上看全文：去日志末尾取它最后说的那一整段，两种取法一样；换行、引号都原样
{
  const a = S.find((s) => s.name === 'ledger'),
    msg = (id, ...T) =>
      T.map((text) =>
        JSON.stringify({
          isSidechain: false,
          message: { id, role: 'assistant', content: [{ type: 'text', text }] },
          type: 'assistant',
        }),
      ),
    f = path.join(TMP, 'long.jsonl'),
    big = '## 改了什么\n\n- "登录页"拆成三块\n- `a\\b`\n\n```js\nx = 1;\n```\n' + '一段很长的话。'.repeat(9000);
  fs.writeFileSync(
    f,
    [
      ...msg('msg_1', '前一段话'),
      JSON.stringify({ type: 'user', message: { content: 'x'.repeat(900000) } }),
      ...msg('msg_2', '先说这些', big),
      JSON.stringify({ type: 'system', subtype: 'turn_duration' }),
      '{"type":"assistant","message":{"id":"msg_3","content":[{"type":"text","te',
    ].join('\n'),
  );
  // 写好了等你看的计划，在那一步的参数里；同一口气里先说的话接在前头，子agent的不算
  const plan = path.join(TMP, 'plan.jsonl'),
    step = (id, name, input, side) =>
      JSON.stringify({
        isSidechain: !!side,
        message: { id, role: 'assistant', content: [{ type: 'tool_use', id: 't' + id, name, input }] },
        type: 'assistant',
      });
  fs.writeFileSync(
    plan,
    [
      ...msg('msg_1', '老早说的'),
      ...msg('msg_2', '计划写好了，先看两处。'),
      step('msg_2', 'ExitPlanMode', { plan: '# 计划\n\n1. 先拆"登录页"\n2. 再接第三方' }),
      step('msg_9', 'ExitPlanMode', { plan: '别人的' }, true),
      '',
    ].join('\n'),
  );
  for (const [k, p, want] of [
    ['c', plan, '计划写好了，先看两处。\n\n# 计划\n\n1. 先拆"登录页"\n2. 再接第三方'],
    ['c', a.path, '三种方式都接好了。'],
    ['x', ex.path, '发现两处问题：\n1. 过期时间没校验'],
    ['x', live.path, ''],
    ['c', f, '先说这些\n\n' + big.trim()],
  ]) {
    const x = go('perl', ['-e', LAST_PERL, k, p]);
    assert.equal(x, go('python3', ['-c', LAST_PYTHON, k, p]), '取全文，perl和python不一样');
    assert.equal(last(x), want, `取全文 ${k}`);
  }
  // 问你之前说了一大段，纸上要留个口子；中间又干了别的，就不算
  const q = new Session('lead', 'c', '/x'),
    said = (n) => JSON.stringify('说'.repeat(n)).slice(1, -1),
    lead = (n, mid) => {
      q.apply('P', 1000, '开始', '');
      q.apply('A', 2000, 'tool_use', said(n));
      if (mid) q.apply('T', 2500, 'Read', '/x/a', 'r');
      q.apply('T', 3000, mid === 'plan' ? 'ExitPlanMode' : 'AskUserQuestion', '选哪个？', 'k');
      const L = letter(q, 4000, null, null);
      q.apply('R', 5000, '', 'k');
      return [L.long, L.fold];
    };
  assert.deepEqual([lead(200), lead(20)[0], lead(200, true)[0], lead(20, 'plan')], [
    [true, '前面还说了一段'],
    false,
    false,
    [true, '往下看计划'],
  ]); // prettier-ignore
}
assert.match(ex.turns[0].final, /两处问题/);
assert(cx.some((s) => s.sub));
const tk = S.map((s) => s.ticket()).filter(Boolean);
const T = totals(tk);
console.log(
  '车票',
  tk.length,
  '总',
  dur(T.run),
  Math.round(T.km) + 'km',
  '夜里',
  dur(T.night),
  '最长',
  dur(T.long.long),
  T.long.title,
  '灯火',
  T.edits,
);
assert(tk.every((t) => t.t1 >= t.t0 && t.run <= t.t1 - t.t0 + 1));
assert.equal(classify('Bash', 'cd /x && FOO=1 npm test\\u0001').cmd, 'npm test');
assert(classify('Bash', "git commit -m 'x'\\u0001提交").commit);
assert.equal(classify('cx:exec_command', '{\\"cmd\\":\\"rg \\\\\\"a b\\\\\\" src\\"}').cmd, 'rg "a b" src');
assert.equal(classify('Edit', '/a/b/日期.ts').label, '日期.ts');
assert.equal(classify('mcp__remote__browser_click', '').k, 'web');
// 实时：逐行追加，看状态如何流转
const q = [];
const L = new Reader({ event: (s, e) => q.push(e.e) });
L.push('F\t0\tc\t/p/a.jsonl\t1\t1\nE\t0\tM\t1000\t/p/web\tcli\nZ\t0\t1\t1\nS\tready\t1\n');
const t0 = now - 60e3;
const E = (...a) => L.push('E\t0\t' + a.join('\t') + '\n');
const s = L.byId.get('0');
E('P', t0, '开始', '');
assert.equal(s.state, 'run');
E('T', t0 + 1e3, 'Bash', 'npm test\\u0001跑测试', 'i1');
assert.equal(s.now.label, '跑测试');
E('R', t0 + 9e3, 'e', 'i1');
E('A', t0 + 10e3, '', '我看看');
E('T', t0 + 11e3, 'Edit', '/p/web/a.ts', 'i2');
E('R', t0 + 12e3, '', 'i2');
E('A', t0 + 13e3, 'end_turn', '好了');
assert.equal(s.state, 'wait');
E('H', t0 + 13.1e3);
E('D', t0 + 13.2e3, '13000', '0');
assert.equal(s.state, 'wait');
assert.equal(s.since, t0 + 13e3);
E('P', t0 + 20e3, '继续', '');
assert.equal(s.state, 'run');
E('T', t0 + 21e3, 'AskUserQuestion', '', 'i3');
assert.equal(s.state, 'ask');
E('R', t0 + 25e3, '', 'i3');
assert.equal(s.state, 'run');
E('P', t0 + 26e3, '[Request interrupted by user]', 'i');
assert.equal(s.state, 'idle');
E('P', t0 + 27e3, '<command-name>/model</command-name>', 'k');
assert.equal(s.state, 'idle');
E('P', t0 + 28e3, '跑个后台', '');
E('A', t0 + 29e3, 'end_turn', '后台跑着');
E('D', t0 + 29.1e3, '1000', '2');
assert.equal(s.state, 'run', '还有后台agent，不算到站');
// 点名
{
  const mk = (id, kind, cwd, state, ago) => {
    const s = new (Object.getPrototypeOf([...r.byId.values()][0]).constructor)(id, kind, '/p/' + id + '.jsonl');
    s.cwd = cwd;
    s.last = now - ago;
    s._set(state, s.last);
    return s;
  };
  const A = mk('1', 'c', '/Users/me/w/a', 'wait', 6e5),
    A2 = mk('2', 'c', '/Users/me/w/a', 'wait', 9e6),
    B = mk('3', 'c', '/Users/me/w/b', 'run', 6e5),
    C = mk('4', 'c', '/Users/me/w/c', 'run', 2e4),
    X = mk('5', 'x', '/Users/me/w/a', 'wait', 5e5);
  const ids = (p) =>
    absent([A, A2, B, C, X], p, now)
      .map((s) => s.id)
      .sort()
      .join();
  assert.equal(
    ids([
      { comm: '2.1.85', cwd: '/Users/me/w/a' },
      { comm: 'zsh', cwd: '/Users/me/w/b' },
    ]),
    '2,3,5',
  );
  assert.equal(
    ids([
      { comm: 'claude', cwd: '/private/Users/me/w/a' },
      { comm: 'node', cwd: '/Users/me/w/a' },
      { comm: 'claude', cwd: '/Users/me/w/b/sub' },
      { comm: 'codex', cwd: '/' },
    ]),
    '',
  );
}
console.log(q.join(' '));
assert.equal(q.join(' '), 'depart tool result say tool result arrive depart ask depart cut depart arrive');
console.log('全部通过');

// 收了车的会话只留一张存根。它要是又跑起来，接着记出来的，和从没收过的一样
{
  const E = {},
    F = {};
  for (const l of out.trimEnd().split('\n')) {
    const a = l.split('\t');
    if (a[0] === 'F') ((F[a[1]] = a), (E[a[1]] = []));
    else if (a[0] === 'E') E[a[1]].push(a);
  }
  const go = (s, L) => L.forEach((a) => s.apply(a[2], +a[3], a[4] || '', a[5] || '', a[6] || '')),
    book = new Stubs();
  let n = 0;
  for (const id in E) {
    const L = E[id],
      P = L.map((a, i) => (a[2] === 'P' && !/[cisk]/.test(a[5] || '') ? i : -1)).filter((i) => i >= 0);
    if (P.length < 2) continue;
    const mk = () => new Session(id, F[id][2], F[id][3]),
      a = mk(),
      b = mk(),
      cut = P[P.length >> 1];
    go(a, L);
    go(b, L.slice(0, cut));
    if (b.turns.some((t) => !t.done)) continue;
    b.gone();
    book.put(b.path, b.ticket());
    b.fold(() => book.get(b.path));
    assert.equal(b.tl.length + b.turns.length, 0, '一步步的动作放掉了');
    assert.equal(b.title, a.title);
    go(b, L.slice(cut));
    assert.deepEqual(b.ticket(), a.ticket());
    assert.equal(b.born, a.born);
    n++;
  }
  assert(n > 3, '试了几个');
  const all = new Stubs();
  tk.forEach((t) => all.put(t.path, { ...t, size: 9 }, 'k'));
  assert.deepEqual(
    all.list().map((t) => t.path),
    [...tk].sort((a, b) => b.t1 - a.t1).map((t) => t.path),
  );
  assert.equal(JSON.parse(all.text()[0]).stubs.length, tk.length);
  assert.equal(all.text()[1].trim().split('\n').length, tk.length);
  const d0 = new Date().setHours(0, 0, 0, 0),
    want = tk.map((t) => t.stops.filter(([a]) => a >= d0).reduce((s, [, d]) => s + d, 0)).filter(Boolean);
  assert.deepEqual(all.since(d0), { k: want.length, run: want.reduce((a, b) => a + b, 0) });
  console.log('存根', n, '个会话收起来又接着跑，对得上');
}

// 来回说了好几轮的：改过的每个文件一盏灯，改过几回的算在最近那一轮；说上一百轮，存根也不会没完没了地长
{
  const T0 = new Date(2026, 11, 1, 9).getTime(),
    trip = (legs) => {
      const s = new Session('1', 'c', '/x/a.jsonl', 0);
      legs.forEach((files, i) => {
        const t = T0 + i * 6e5;
        s.apply('P', t, `第${i + 1}件`, '');
        files.forEach((f, j) => {
          const k = `${i}-${j}`,
            at = t + (j + 1) * 5e3;
          s.apply('T', at, 'Edit', '/x/' + f, k);
          s.apply('R', at + 900, '', k);
        });
        s.apply('A', t + 3e5, 'end_turn', '好了');
      });
      return s.ticket();
    },
    lamps = (t) =>
      t.tl.filter((e) => e[1] === 'edit').map((e) => [e[2], Math.floor((t.t0 + e[0] * 1e3 - T0) / 6e5) + 1].join('@'));
  assert.deepEqual(lamps(trip([['a.ts', 'b.ts', 'a.ts']])), ['a.ts@1', 'b.ts@1'], '只走一轮的，算头一回');
  assert.deepEqual(lamps(trip([['a.ts', 'b.ts'], ['b.ts', 'c.ts'], [], ['a.ts']])), ['b.ts@2', 'c.ts@2', 'a.ts@4']);
  assert.deepEqual(lamps(trip([['x/i.ts', 'y/i.ts'], ['x/i.ts']])), ['i.ts@1', 'i.ts@2'], '同名的两个文件是两户');
  const many = trip(Array.from({ length: 100 }, (_, i) => [0, 1, 2, 3].map((j) => `f${i}-${j}.ts`))),
    L = lamps(many);
  assert.equal(many.turns, 100);
  assert.equal(many.stops.length, 40);
  assert.equal(L.length, 120);
  for (let i = 93; i <= 100; i++) assert.equal(L.filter((l) => l.endsWith('@' + i)).length, 4, `近的几轮一盏不少 ${i}`);
  assert(new Set(L.map((l) => l.split('@')[1])).size > 60, '早先的匀着挑');
  assert.equal(lamps(trip([['a.ts'], Array.from({ length: 60 }, (_, i) => `g${i}.ts`)])).length, 16, '一轮最多十五户');
  // 一步步的动作记不下那么多了，灯还是全的
  const long = trip(
    Array.from({ length: 30 }, (_, i) => Array.from({ length: 40 }, (_, j) => (j ? 'same.ts' : `h${i}.ts`))),
  );
  assert.equal(lamps(long).length, 31);
  assert(JSON.stringify(many).length < 9e3, `存根太大 ${JSON.stringify(many).length}`);
  console.log('存根', '一百轮', JSON.stringify(many).length, '字节，灯', L.length);
}
