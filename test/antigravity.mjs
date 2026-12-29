// Antigravity：两种读法一致；做什么、在不在等、子agent、后台命令、额度用完，都认得出来
import { spawn, execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { fileURLToPath } from 'url';
import { Reader, absent } from '../js/sessions.js';
import { PERL, PYTHON, LAST_PERL, LAST_PYTHON, last } from '../js/helper.js';
import { say } from '../js/words.js';
import { TMP } from './env.mjs';
const HOME = path.join(TMP, 'agy'),
  env = { ...process.env, HOME },
  go = (c, a) => execFileSync(c, a, { env, encoding: 'utf8', maxBuffer: 1 << 28 });
fs.rmSync(HOME, { recursive: true, force: true });
fs.mkdirSync(HOME, { recursive: true });
const mk = spawn('python3', [fileURLToPath(new URL('./antigravity.py', import.meta.url)), HOME, 'keep']);
mk.stderr.pipe(process.stderr);
await new Promise((ok) => mk.stdout.once('data', ok));
const out = go('perl', ['-e', PERL, '30', '', '1']);
assert.equal(out, go('python3', ['-c', PYTHON, '30', '', '1']), 'perl和python读出来一样');
mk.stdin.end();
const r = new Reader();
r.push(out);
const now = Date.now(),
  S = [...r.byId.values()].sort((a, b) => a.sid.localeCompare(b.sid));
S.forEach((s) => s.settle(now));
const [a, b, c, d, e] = S;
console.log(
  S.map((s) => [s.title, s.project, s.state, s.live ? say(s, now).slice(1).join('；') : ''].join(' | ')).join('\n'),
);
assert.equal(a.agent, 'Antigravity');
assert.equal(a.sid, 'a6000000-0000-4000-8000-000000000001');
assert.deepEqual([a.cwd, a.title, a.state], ['/Users/me/Projects/web 前端', '给首页换一套插画', 'wait']);
const t = a.ticket();
assert.deepEqual([t.edits, t.files, t.cmds, t.webs, t.errs], [2, 2, 1, 1, 1]);
assert.deepEqual(a.fare().files, [
  ['Home.tsx', 1, 2, 0],
  ['hero.svg', 1, 0, 0],
]);
assert.deepEqual(a.fare().tests, [0, 1, false]);
{
  const x = go('perl', ['-e', LAST_PERL, 'g', a.path]);
  assert.equal(x, go('python3', ['-c', LAST_PYTHON, 'g', a.path]));
  assert.equal(last(x), '换好了，要不要把旧图删掉？');
}
assert.equal(a.tl.find((x) => x.k === 'bash').l, '跑一遍测试');
assert(a.tl.find((x) => x.k === 'bash').d > 40e3, '命令的时长按它自己写的起止算');
assert(a.left > 0.9, '百万上下文的窗口');
assert.match(a.turns[0].final, /要不要把旧图删掉/);
assert.deepEqual([b.state, b.bg, b.title], ['run', 1, '把登录接口的限流补上']);
assert(c.sub && !b.sub);
assert.deepEqual([d.state, d.entry, d.project], ['ask', 'antigravity', 'docs']);
assert.equal(e.state, 'err');
assert.match(say(e, now)[1], /额度用完了，5:00 AM再走/);
// 点名：锁还占着的留下；桌面版看它开没开
const gone = (P) =>
  absent(S, P, now)
    .map((s) => S.indexOf(s) + 1)
    .join();
const agy = (id) => ({ comm: 'agy', cwd: '/Users/me', conv: id ? [id] : [] });
b.last = now - 6e5;
assert.equal(gone([agy(a.sid), { comm: 'zsh', cwd: '/' }]), '2,4,5');
assert.equal(gone([agy(b.sid), { comm: 'Antigravity', cwd: '/' }]), '1,5');
assert.equal(gone([{ comm: 'agy', cwd: '/Users/me/Projects/api', conv: [] }]), '1,4,5');
// 实时：在后台跑的命令结束，模型醒过来说完，才算到站
const f = b.path,
  z = (x) => new Date(now + x).toISOString().slice(0, 19) + 'Z',
  add = (o) => fs.appendFileSync(f, JSON.stringify(o) + '\n');
const q = [],
  L = new Reader({ event: (s, ev) => s.sid === b.sid && q.push(ev.e) }),
  p = spawn('perl', ['-e', PERL, '30', ''], { env });
p.stdout.setEncoding('utf8');
p.stdout.on('data', (x) => L.push(x));
const until = async (ok, what) => {
  for (let i = 0; i < 80; i++) {
    if (ok()) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  assert.fail(what);
};
await until(() => L.live, '小助手没起来');
const s = [...L.byId.values()].find((x) => x.sid === b.sid);
assert.equal(s.state, 'run');
add({
  step_index: 4,
  source: 'SYSTEM',
  type: 'SYSTEM_MESSAGE',
  status: 'DONE',
  created_at: z(0),
  content: `[Message] sender=${b.sid}/task-2 content=Task id "${b.sid}/task-2" finished with result:\nok`,
});
add({
  step_index: 5,
  source: 'MODEL',
  type: 'PLANNER_RESPONSE',
  status: 'DONE',
  created_at: z(1e3),
  model: 'gemini-4-neon-high',
  output_tokens: 90,
  content: '测试都过了',
});
await until(() => s.state === 'wait', '后台命令结束后应当到站');
add({
  step_index: 6,
  source: 'USER_EXPLICIT',
  type: 'USER_INPUT',
  status: 'DONE',
  created_at: z(5e3),
  content: '<USER_REQUEST>\n提交吧\n</USER_REQUEST>',
});
add({
  step_index: 7,
  source: 'MODEL',
  type: 'PLANNER_RESPONSE',
  status: 'DONE',
  created_at: z(6e3),
  tool_calls: [{ name: 'run_command', args: { CommandLine: JSON.stringify('git commit -am "限流"') } }],
});
await until(() => s.now?.commit, '看得出在提交');
assert.equal(s.now.label, 'git commit -am "限流"');
p.kill();
console.log(q.join(' '));
assert.equal(q.filter((x, i) => x !== q[i - 1]).join(' '), 'arrive depart tool');
console.log('Antigravity通过');
