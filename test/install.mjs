// install.sh：装、一键设置、自查、卸。Mac上才有的那几个程序用小脚本顶替，家目录是临时的；真的装一遍在mac/test/fresh.sh
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { HOOK, LINE, hook, hooked } from '../js/ask.js';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..'),
  sh = fs.readFileSync(root + '/install.sh', 'utf8'),
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'eseat-sh-')),
  HOME = T + '/home',
  BIN = T + '/bin',
  APP = HOME + '/Applications/E席.app',
  D = HOME + '/Library/Application Support/eseat',
  CC = HOME + '/.claude/settings.json',
  put = (f, t, m) => (fs.mkdirSync(path.dirname(f), { recursive: true }), fs.writeFileSync(f, t, m && { mode: m })),
  bin = (n, t) => put(`${BIN}/${n}`, '#!/bin/sh\n' + t, 0o755);

// macOS自带的老bash，变量名后面紧跟着汉字会认错，都得套上花括号
sh.split('\n').forEach((l, i) =>
  assert(!/\$[A-Za-z_]\w*[^\x00-\x7f]/.test(l), `第${i + 1}行的变量要套花括号：${l.trim()}`),
);

// 给agent的那封信，设置页、README里是同一段，指着的那一页也真有那一行
const page = fs.readFileSync(root + '/mac/set/set.html', 'utf8'),
  letter = /const LETTER =\s*'(.+)',\s*PAGE = '(.+)'/.exec(page).slice(1).join('\n');
// README里为了不出横条，多断了一行
assert.equal(
  /```text\n([^`]+)\n```/.exec(fs.readFileSync(root + '/README.md', 'utf8'))[1].replace(/\n(?!https:)/g, ''),
  letter,
  '信改了一处，另一处没跟着改',
);
assert.match(letter, /\/eseat\/main\/AGENTS\.md$/);
assert.match(fs.readFileSync(root + '/AGENTS.md', 'utf8'), /^curl -fsSL \S+\/install\.sh \| sh -s -- --setup$/m);

// ── 顶替的那几个 ──
bin('uname', 'echo Darwin');
bin('sw_vers', 'echo 15.1');
bin('defaults', 'cat "${2%/Info}/ver"');
bin('ditto', `python3 -I -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$3" "$4"`);
bin('pgrep', `[ -f ${T}/pid ] && kill -0 "$(cat ${T}/pid)" 2>/dev/null`);
bin('pkill', `[ -f ${T}/pid ] && kill "$(cat ${T}/pid)" 2>/dev/null; rm -f ${T}/pid "${D}/ask/on"; true`);
bin('zsh', 'exit 127');
// 打开E席：设置里挂着钩子，它就把那一小段写好；信箱一直开着
put(T + '/ask.sh', HOOK);
bin(
  'open',
  `echo "$@" >>${T}/opened; [ ! -f ${T}/broken ] || exit 0
sleep 600 >/dev/null 2>&1 & echo $! >${T}/pid; mkdir -p "${D}/ask"; echo $! >"${D}/ask/on"
if grep -q eseat/ask.sh ${CC} 2>/dev/null; then cp ${T}/ask.sh "${D}/ask.sh"; fi`,
);
// osascript：把递进来的那段JavaScript真的跑一遍
put(
  T + '/osa.mjs',
  `import fs from 'fs'; import vm from 'vm';
const $ = { NSString: { stringWithContentsOfFileEncodingError: (f) => ({ js: fs.readFileSync(f, 'utf8') }) } };
console.log(vm.runInNewContext(fs.readFileSync(0, 'utf8') + '\\nrun', { $, ObjC: { import() {} } })(process.argv.slice(2)));`,
);
bin('osascript', `shift 3; exec ${process.execPath} ${T}/osa.mjs "$@"`);
// 一份安装包
const pack = (v) => {
  fs.rmSync(T + '/dist', { recursive: true, force: true });
  put(`${T}/dist/E席.app/Contents/ver`, v + '\n');
  const r = spawnSync(
    'sh',
    [
      '-c',
      `cd ${T}/dist && python3 -I -c 'import zipfile; z = zipfile.ZipFile("eseat.zip", "w"); z.write("E席.app/Contents/ver")' && shasum -a 256 eseat.zip >SHA256SUMS`,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(r.status, 0, r.stderr);
};
const run = (args = [], env = {}, from = true) => {
  const r = spawnSync('sh', ['-s', '--', ...args], {
    input: sh,
    encoding: 'utf8',
    env: { PATH: BIN + ':' + process.env.PATH, HOME, ...(from ? { ESEAT_FROM: 'file://' + T + '/dist' } : {}), ...env },
  });
  return { ...r, all: r.stdout + r.stderr };
};
const kill = () => spawnSync(BIN + '/pkill');
try {
  // 一、什么都没用过的Mac：装上、打开，不碰别家的文件夹
  pack('1.7.0');
  fs.mkdirSync(HOME, { recursive: true });
  let r = run(['--check']);
  assert.equal(r.status, 1);
  assert.match(r.all, /✗ 没装/);
  r = run(['--setup']);
  assert.equal(r.status, 0, r.all);
  assert.match(
    r.stdout,
    /✓ 装好了：1\.7\.0，在.*\n  ✓ 正开着\n  · Claude Code：这台Mac上没用过.*\n  · Codex：这台Mac上没用过.*\n  · Antigravity：这台Mac上没用过.*\n都好了。/,
  );
  assert.equal(fs.existsSync(HOME + '/.claude'), false);

  // 二、都用着：原来的设置一样不少，写进去的和应用里那个开关写的一字不差
  const old = {
    model: 'opus',
    hooks: {
      PermissionRequest: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'echo 别人的' }] }],
      Stop: [{ hooks: [{ type: 'command', command: 'say 好了' }] }],
    },
  };
  put(CC, JSON.stringify(old, null, 4) + '\n', 0o600);
  put(HOME + '/.claude/projects/-p/a.jsonl', '{}');
  put(HOME + '/.claude/projects/-p/b.jsonl', '{}');
  put(HOME + '/.codex/sessions/2026/12/28/rollout-x.jsonl', '{}');
  put(HOME + '/.gemini/antigravity-cli/brain/a/.system_generated/logs/transcript.jsonl', '{}');
  bin('codex', 'echo codex-cli 0.180.0');
  r = run(['--check']);
  assert.equal(r.status, 0, '没加钩子，说一声就行，不算出错');
  assert.match(r.stdout, /· Claude Code：看得见2份会话记录；没加钩子/);
  assert.deepEqual(JSON.parse(fs.readFileSync(CC, 'utf8')), old, '只查，不动');
  r = run(['--setup']);
  assert.equal(r.status, 0, r.all);
  assert.match(r.stdout, /✓ Claude Code：看得见2份会话记录；它停下来问你，在立轴上就能答/);
  assert.match(r.stdout, /✓ Codex：看得见1份会话记录；是0\.180\.0/);
  assert.match(r.stdout, /· Antigravity：看得见1份会话记录/);
  const now = fs.readFileSync(CC, 'utf8');
  assert.equal(now, JSON.stringify(hook(old, true, '~/Library/Application Support/eseat'), null, 4) + '\n');
  assert(now.includes(JSON.stringify(LINE('~/Library/Application Support/eseat')).slice(1, -1)));
  assert.equal(fs.statSync(CC).mode & 0o777, 0o600, '权限照旧');
  assert.deepEqual(JSON.parse(fs.readFileSync(D + '/claude-settings.bak', 'utf8')), old, '留了底');
  assert.deepEqual(fs.readdirSync(HOME + '/.claude').sort(), ['projects', 'settings.json'], '不留碎屑');

  // 三、再跑一遍：不重复加；设置文件是个链接，也写进它指着的那一份
  fs.renameSync(CC, HOME + '/dot.json');
  fs.symlinkSync(HOME + '/dot.json', CC);
  assert.equal(run(['--setup']).status, 0);
  assert.equal(fs.readFileSync(CC, 'utf8'), now);
  put(HOME + '/dot.json', '');
  assert.equal(run(['--setup']).status, 0);
  assert(fs.lstatSync(CC).isSymbolicLink() && hooked(JSON.parse(fs.readFileSync(HOME + '/dot.json', 'utf8'))));

  // 四、出了岔子，说得清是哪一样、怎么办
  fs.rmSync(CC);
  put(CC, '{ // 我自己写的\n "a": 1 }');
  r = run(['--setup']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /✗ Claude Code：钩子没加上.*读不懂[^]*有1处要修/);
  assert.equal(fs.readFileSync(CC, 'utf8'), '{ // 我自己写的\n "a": 1 }', '读不懂的，一个字不碰');
  put(CC, JSON.stringify({ ...hook({}, true, '~/Library/Application Support/eseat'), disableAllHooks: true }));
  assert.match(run(['--check']).stdout, /✗ Claude Code：.*disableAllHooks/);
  put(CC, JSON.stringify(old));
  assert.equal(run(['--setup']).status, 0);
  kill();
  r = run(['--check']);
  assert.match(r.stdout, /✗ 没开着[^]*· Claude Code：钩子加好了，E席开着的时候[^]*有1处要修/);
  put(APP + '/Contents/ver', '1.6.0');
  assert.match(run(['--check']).stdout, /· Codex：.*E席1\.7\.0以后的/);
  put(APP + '/Contents/ver', '1.7.0');
  bin('codex', 'echo codex-cli 0.155.1');
  assert.match(run(['--check']).stdout, /· Codex：.*0\.155\.1旧了/);
  fs.rmSync(BIN + '/codex');
  assert.match(run(['--check']).stdout, /· Codex：.*没找到codex命令/);

  // 五、有新版就更新，没有就不重装；连不上GitHub，先用装着的
  const curl = (to) => bin('curl', `case "$*" in *releases/latest) printf '%s' '${to}' ;; *) exit 6 ;; esac`),
    opened = () => fs.readFileSync(T + '/opened', 'utf8').split('\n').length;
  assert.equal(run(['--setup']).status, 0);
  curl('https://github.com/lcxlcxlcx5800/eseat/releases/tag/v1.7.0');
  let n = opened();
  r = run(['--setup'], {}, false);
  assert.equal(r.status, 0, r.all);
  assert.match(r.stdout, /装着的1\.7\.0就是最新的/);
  assert.equal(opened(), n, '好好开着的，不去重开它');
  curl('https://github.com/lcxlcxlcx5800/eseat/releases/tag/v1.6.0');
  r = run(['--setup'], {}, false);
  assert.match(r.stdout, /装着的1\.7\.0就是最新的/, '自己编的比放出来的还新，不往回装');
  curl('https://github.com/lcxlcxlcx5800/eseat/releases/tag/v1.10.0');
  r = run(['--check'], {}, false);
  assert.match(r.stdout, /✗ 装的是1\.7\.0，最新是1\.10\.0/);
  curl('');
  r = run(['--setup'], {}, false);
  assert.equal(r.status, 0, r.all);
  assert.match(r.stdout, /没连上GitHub/);
  fs.rmSync(BIN + '/curl');
  pack('1.10.0');
  r = run();
  assert.equal(r.status, 0);
  assert.match(run(['--check']).stdout, /✓ 装好了：1\.10\.0/);
  assert.equal(run(['--帮我']).status, 1);
  // 网一晃一晃的：每样东西头两回都断在半路，自己再试，照样装上；一直断，就说清楚，不动装着的那一份
  put(
    T + '/shaky.mjs',
    `import fs from 'fs'; import http from 'http';
const seen = {}, [dir, bad] = process.argv.slice(2);
const s = http.createServer((q, r) => {
  const f = q.url.split('/').pop(), b = fs.readFileSync(dir + '/' + f), k = f + (q.headers.range || '');
  seen[k] = (seen[k] || 0) + 1;
  fs.appendFileSync(dir + '/asked', k + '\\n');
  r.writeHead(200, { 'content-length': b.length });
  if (seen[k] > 2 && f !== bad) return r.end(b);
  r.write(b.subarray(0, b.length >> 1), () => r.destroy());
});
s.listen(0, '127.0.0.1', () => fs.writeFileSync(dir + '/port', String(s.address().port)));`,
  );
  for (const [v, bad] of [
    ['1.11.0', ''],
    ['1.12.0', 'SHA256SUMS'],
  ]) {
    pack(v);
    const s = spawn(process.execPath, [T + '/shaky.mjs', T + '/dist', bad], { stdio: 'inherit' });
    try {
      while (!fs.existsSync(T + '/dist/port')) await new Promise((r) => setTimeout(r, 50));
      r = run([], { ESEAT_FROM: `http://127.0.0.1:${fs.readFileSync(T + '/dist/port', 'utf8')}` }, false);
    } finally {
      s.kill();
    }
    const asked = fs.readFileSync(T + '/dist/asked', 'utf8').split('\n');
    if (bad) {
      assert.equal(r.status, 1);
      assert.match(r.stderr, /校验值取了四回都没取到，先不装/);
      assert.equal(asked.filter((k) => k === bad).length, 4);
    } else {
      assert.equal(r.status, 0, r.all);
      assert.deepEqual(
        ['eseat.zip', 'SHA256SUMS'].map((f) => asked.filter((k) => k === f).length),
        [3, 3],
      );
    }
    assert.match(run(['--check']).stdout, /✓ 装好了：1\.11\.0/);
  }

  // 六、卸：钩子一起撤走，别人的一条不少
  r = run(['--remove']);
  assert.equal(r.status, 0, r.all);
  assert.deepEqual(JSON.parse(fs.readFileSync(CC, 'utf8')), old);
  assert.equal(fs.existsSync(APP), false);
  assert.equal(fs.existsSync(D + '/ask.sh'), false);
  console.log('装、一键设置、自查、更新、卸，都对');
} finally {
  kill();
  fs.rmSync(T, { recursive: true, force: true });
}
