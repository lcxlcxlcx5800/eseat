// Codex停下来问你的时候。它开着的会话都跑在这台Mac上一个app-server里，终端只是连上去的一扇窗；
// E席也连一根线上去，两边同时收到那一问，先答的算。不装钩子，不动它的设置；没有它的车在跑，线就收起来。
// 用的是Codex自己公开的接口（codex app-server generate-ts 能看到全部），只收发这台Mac上的那一个插座
import { plain, plea, questions } from './ask.js';

// 那根线：一头是Codex的插座（WebSocket），一头是标准输入输出，一行一条JSON。Perl是macOS自带的；没有就用Python，两份一样。
// 退出：0收线，3没有插座，4断了，5不认
export const WIRE_PERL = String.raw`
use strict; use warnings; use Socket; binmode STDIN; binmode STDOUT; $| = 1; $SIG{PIPE} = "IGNORE";
my $p = ($ENV{CODEX_HOME} || "$ENV{HOME}/.codex") . "/app-server-control/app-server-control.sock"; my $r = readlink $p; $p = $r if defined $r && $r =~ m{^/};
my $s; exit 3 unless -S $p && length($p) < 104 && socket($s, AF_UNIX, SOCK_STREAM, 0) && connect($s, sockaddr_un($p));
sub out { my $b = shift; my $n = 0; while ($n < length $b) { my $c = syswrite($s, $b, length($b) - $n, $n); exit 4 unless $c; $n += $c; } }
sub frame { my ($op, $b) = @_; my $l = length $b; my $m = pack("N", int rand 4294967295); my $h = $l < 126 ? pack("C", 128 | $l) : $l < 65536 ? pack("Cn", 254, $l) : pack("CNN", 255, int($l / 4294967296), $l % 4294967296); out(pack("C", 128 | $op) . $h . $m . ($b ^ substr($m x (int($l / 4) + 1), 0, $l))); }
out("GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ZXNlYXQtZXNlYXQtZXNlYQ==\r\nSec-WebSocket-Version: 13\r\n\r\n");
my ($in, $cmd, $up, $msg) = ("", "", 0, "");
while (1) {
  my $v = ""; vec($v, fileno($s), 1) = 1; vec($v, fileno(STDIN), 1) = 1; my $o = $v; next if select($o, undef, undef, undef) < 0;
  if (vec($o, fileno(STDIN), 1)) { exit 0 unless sysread(STDIN, $cmd, 65536, length $cmd); }
  if (vec($o, fileno($s), 1)) { exit 4 unless sysread($s, $in, 65536, length $in); }
  if (!$up) { my $i = index($in, "\r\n\r\n"); next if $i < 0; exit 5 unless $in =~ m{^HTTP/1\.1 101}; substr($in, 0, $i + 4) = ""; $up = 1; }
  while ($cmd =~ s/^([^\n]*)\n//) { my $l = $1; frame(1, $l) if length $l; }
  while (length $in >= 2) {
    my ($a, $l) = unpack("CC", $in); my $h = 2; my $op = $a & 15; $l &= 127;
    if ($l == 126) { last if length $in < 4; $l = unpack("n", substr($in, 2, 2)); $h = 4; } elsif ($l == 127) { last if length $in < 10; my ($x, $y) = unpack("NN", substr($in, 2, 8)); $l = $x * 4294967296 + $y; $h = 10; }
    last if length $in < $h + $l; my $b = substr($in, $h, $l); substr($in, 0, $h + $l) = "";
    exit 0 if $op == 8; if ($op == 9) { frame(10, $b); next; } next if $op == 10; $msg .= $b; next unless $a & 128; $b = $msg; $msg = ""; $b =~ tr/\r\n/  /;
    next if $b =~ /^\{[^{}]{0,200}?"method":"([^"]+)"/ && $1 !~ m{^(?:serverRequest/resolved|thread/closed|item/started|.*/request(?:Approval|UserInput)|.*/elicitation/request)$}; print "$b\n";
  }
}
`;
export const WIRE_PYTHON = String.raw`
import os,re,select,socket,struct,sys
p=(os.environ.get('CODEX_HOME') or os.environ.get('HOME','')+'/.codex')+'/app-server-control/app-server-control.sock'
try:
    r=os.readlink(p)
    if r.startswith('/'): p=r
except OSError: pass
s=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
try: s.connect(p)
except Exception: sys.exit(3)
def out(b):
    try: s.sendall(b)
    except OSError: sys.exit(4)
def frame(op,b):
    l=len(b); m=os.urandom(4); h=struct.pack('>B',128|l) if l<126 else struct.pack('>BH',254,l) if l<65536 else struct.pack('>BQ',255,l)
    k=(m*(l//4+1))[:l]; out(struct.pack('>B',128|op)+h+m+(int.from_bytes(b,'big')^int.from_bytes(k,'big')).to_bytes(l,'big'))
out(b'GET / HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ZXNlYXQtZXNlYXQtZXNlYQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')
buf=bytearray(); cmd=b''; up=False; msg=b''
want=re.compile(rb'(?:serverRequest/resolved|thread/closed|item/started|.*/request(?:Approval|UserInput)|.*/elicitation/request)$'); way=re.compile(rb'\{[^{}]{0,200}?"method":"([^"]+)"')
while True:
    r,_,_=select.select([s,0],[],[])
    if 0 in r:
        c=os.read(0,65536)
        if not c: sys.exit(0)
        cmd+=c
    if s in r:
        try: c=s.recv(65536)
        except OSError: c=b''
        if not c: sys.exit(4)
        buf+=c
    if not up:
        i=buf.find(b'\r\n\r\n')
        if i<0: continue
        if not buf.startswith(b'HTTP/1.1 101'): sys.exit(5)
        del buf[:i+4]; up=True
    while b'\n' in cmd:
        l,cmd=cmd.split(b'\n',1)
        if l: frame(1,l)
    while len(buf)>=2:
        a=buf[0]; l=buf[1]&127; h=2; op=a&15
        if l==126:
            if len(buf)<4: break
            l=struct.unpack('>H',buf[2:4])[0]; h=4
        elif l==127:
            if len(buf)<10: break
            l=struct.unpack('>Q',buf[2:10])[0]; h=10
        if len(buf)<h+l: break
        b=bytes(buf[h:h+l]); del buf[:h+l]
        if op==8: sys.exit(0)
        if op==9: frame(10,b); continue
        if op==10: continue
        msg+=b
        if not a&128: continue
        b,msg=msg.replace(b'\r',b' ').replace(b'\n',b' '),b''
        m=way.match(b)
        if m and not want.match(m[1]): continue
        os.write(1,b+b'\n')
`;

// 按shell的规矩拆成一个个词。拆不明白就是null
export function argv(s) {
  const out = [];
  let w = null,
    q = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q === "'") c === "'" ? (q = '') : (w += c);
    else if (q === '"') {
      if (c === '"') q = '';
      else if (c === '\\' && /["\\$`\n]/.test(s[i + 1] || '')) w += s[++i];
      else w += c;
    } else if (c === "'" || c === '"') ((q = c), (w ??= ''));
    else if (c === '\\') {
      if (++i >= s.length) return null;
      w = (w ?? '') + s[i];
    } else if (/\s/.test(c)) {
      if (w !== null) out.push(w);
      w = null;
    } else w = (w ?? '') + c;
  }
  if (q) return null;
  if (w !== null) out.push(w);
  return out;
}
// 外面那层“/bin/zsh -lc '…'”是Codex自己包的，摆给人看的是里头那一句，一个字不改；认不出来就原样
export function bare(cmd) {
  const a = argv(String(cmd ?? ''));
  return a?.length === 3 && /^(\/\S*\/)?(ba|z|da)?sh$/.test(a[0]) && /^-l?i?c$/.test(a[1]) ? a[2] : String(cmd ?? '');
}

const base = (p) =>
  String(p || '')
    .split('/')
    .filter(Boolean)
    .pop() || '';
const lines = (s, c) =>
  String(s ?? '')
    .replace(/\n$/, '')
    .split('\n')
    .map((l) => c + l)
    .join('\n');
// 改文件的那一问只说了是哪一步，改了什么在前头那条里
function patch(L) {
  const one = L.length === 1 ? L[0] : null,
    K = { add: '写', delete: '删', update: '改' },
    kind = (c) => c.kind?.type || 'update';
  return {
    title: one ? `要${K[kind(one)] || '改'}${base(one.path) || '一个文件'}` : `要动${L.length}个文件`,
    body: L.map((c) => {
      const k = kind(c),
        to = c.kind?.move_path;
      return `${one ? '' : K[k] + ' '}${c.path}${to ? `\n挪到 ${to}` : ''}\n\n${k === 'update' ? String(c.diff ?? '') : lines(c.diff, k === 'add' ? '+ ' : '- ')}`;
    }).join('\n\n'),
  };
}
const LONG = 6000;
// 它发来的一问，说成E席认得的样子。changes是要改的文件；cwd是这趟车平时在哪儿
export function knock(m, { changes, cwd } = {}) {
  const p = m.params || {},
    k = {
      id: 'x' + JSON.stringify(m.id),
      rid: m.id,
      via: 'x',
      sid: p.threadId,
      tool: '',
      input: null,
      live: true,
      marks: [],
    };
  if (!k.sid) return null;
  if (/requestUserInput$/.test(m.method)) {
    const L = (p.questions || []).map((q) => ({ question: q.question, header: q.header, options: q.options || [] }));
    // 密码一类的只能去那边写
    if ((p.questions || []).some((q) => q.isSecret)) return { ...k, kind: 'see', why: '要你填一样保密的' };
    k.qs = questions({ questions: L });
    if (!k.qs) return { ...k, kind: 'see', why: plain(L[0]?.question || '').slice(0, 200) };
    k.qs.forEach((q, i) => (q.id = p.questions[i].id));
    return { ...k, kind: 'pick', tool: 'AskUserQuestion', input: { questions: L } };
  }
  const why = plain(p.reason || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
  if (/commandExecution\/requestApproval$/.test(m.method)) {
    const net = p.networkApprovalContext;
    k.kind = 'let';
    k.tool = 'Bash';
    if (net)
      Object.assign(k, plea('Bash', { command: `${net.protocol}://${net.host}` }), {
        title: `要连到${plain(net.host).slice(0, 48)}`,
        why,
      });
    else {
      if (!p.command || (p.kind && p.kind !== 'command')) return { ...k, kind: 'see', why };
      const c = bare(p.command);
      k.input = { command: c };
      Object.assign(k, plea('Bash', { command: c }), { why });
    }
    if (p.cwd && cwd && p.cwd !== cwd) k.marks.push(`在${base(p.cwd)}里跑`);
    if (p.environmentId && p.environmentId !== 'local') k.marks.push(`在${plain(p.environmentId).slice(0, 24)}那边跑`);
    return k;
  }
  if (/fileChange\/requestApproval$/.test(m.method)) {
    if (!changes?.length) return { ...k, kind: 'see', why };
    const { title, body } = patch(changes),
      b = plain(body);
    if (p.grantRoot) k.marks.push(`往后${plain(p.grantRoot)}里都可以写`);
    return {
      ...k,
      kind: 'let',
      tool: 'Edit',
      title: plain(title).slice(0, 60),
      why,
      long: b.length > LONG,
      body: b.slice(0, LONG),
    };
  }
  return { ...k, kind: 'see', why: why || plain(p.message || '').slice(0, 200) };
}
// 递回去的话
export function result(k, r) {
  if (r.answers) return { answers: r.answers };
  return { decision: r.yes ? 'accept' : r.why ? 'decline' : 'cancel' };
}

const QUIET = // 这些又长又密，用不着，叫它别发
  'item/agentMessage/delta item/plan/delta item/reasoning/summaryTextDelta item/reasoning/summaryPartAdded item/reasoning/textDelta item/commandExecution/outputDelta item/commandExecution/terminalInteraction item/fileChange/outputDelta item/fileChange/patchUpdated item/mcpToolCall/progress item/completed rawResponseItem/completed rawResponse/completed turn/diff/updated turn/plan/updated turn/started turn/completed hook/started hook/completed thread/tokenUsage/updated thread/readState/changed thread/status/changed thread/settings/updated account/rateLimits/updated mcpServer/startupStatus/updated'.split(
    ' ',
  );
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class Codex {
  // spawn(语言)起那根线；knock(sid, k)来了一问，gone(sid, id, 在这儿答的)那一问走了；ver是E席的版本
  constructor(o) {
    Object.assign(this, o);
    this.lang = 'perl';
    this.p = null;
    this.up = false;
    this.on = new Map(); // 接上的会话
    this.off = new Map(); // 不在它那儿的，过一会儿再看
    this.box = new Map(); // 等着你答的
    this.next = 0;
    this.tries = 0;
    this.agent = ''; // 它的版本
  }
  get idle() {
    return !this.on.size && !this.box.size;
  }
  // 眼下它有哪几趟车在跑。每隔一两秒叫一次
  async keep(ids) {
    const now = (this.kept = Date.now());
    if (!this.p) {
      if (now >= this.next && ids.some((id) => now >= (this.off.get(id)?.at || 0))) this._dial();
      return;
    }
    if (!this.up || this.busy) return;
    this.busy = true;
    try {
      const L = ids.filter((id) => !this.on.has(id) && now >= (this.off.get(id)?.at || 0));
      if (L.length) await this._join(L);
      for (const id of ids) if (this.on.has(id)) this.on.get(id).t = now;
      // 停下好一会儿的，不再听它。正问着就退了的，那一问再没人会答，也不留着
      for (const [id, o] of this.on)
        if (now - o.t > 20e3) {
          this.on.delete(id);
          for (const k of [...this.box.values()])
            if (k.sid === id) {
              this.box.delete(k.id);
              this.gone(id, k.id, false);
            }
          await this.call('thread/unsubscribe', { threadId: id }).catch(() => {});
        }
      // 没有要听的就收线。在跑的那几趟都不归它管（编辑器里开的、老版本的），也不为它们一直占着
      if (!this.idle || ids.some((id) => (this.off.get(id)?.n || 0) < 4)) this.rest = now;
      else if (now - (this.rest || 0) > (ids.length ? 5e3 : 40e3)) this.hang();
    } finally {
      this.busy = false;
    }
  }
  // 只接它眼下开着的：没开着的不去碰，免得替它开起来
  async _join(L) {
    const all = new Set((await this.call('thread/loaded/list', {}).catch(() => ({}))).data || []);
    for (const id of L) {
      const r =
        all.has(id) && (await this.call('thread/resume', { threadId: id, excludeTurns: true }).catch(() => null));
      if (r) {
        this.off.delete(id);
        this.on.set(id, { t: Date.now(), cwd: r.thread?.cwd || r.cwd || '' });
        for (const m of this.early?.get(id) || []) this._ask(m);
        this.early?.delete(id);
      } else {
        const n = (this.off.get(id)?.n || 0) + 1;
        this.off.set(id, { n, at: Date.now() + (n < 4 ? 1500 * 2 ** n : 180e3) }); // 问过几回都没有，三分钟以后再问
      }
    }
    if (this.off.size > 200) this.off.clear();
  }
  _dial() {
    let p,
      buf = '',
      any = false;
    try {
      p = this.spawn(this.lang);
    } catch {
      this.next = Date.now() + 60e3;
      return;
    }
    this.p = p;
    this.calls = new Map();
    this.n = 0;
    this.files = new Map();
    this.early = new Map();
    p.stdout.on('data', (c) => {
      any = true;
      buf += c;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const l = buf.slice(0, i);
        buf = buf.slice(i + 1);
        let m = null;
        try {
          m = JSON.parse(l);
        } catch {}
        if (m && this.p === p) this._on(m);
      }
    });
    const over = (code) => {
      if (this.p !== p) return;
      this.p = null;
      this.up = false;
      for (const [, , no] of this.calls.values()) no(new Error('断了'));
      this.calls.clear();
      this.on.clear();
      if (!p.bye) this.off.clear();
      const L = [...this.box.values()];
      this.box.clear();
      for (const k of L) this.gone(k.sid, k.id, false);
      if (!any && this.lang === 'perl' && code !== 0 && code !== 3 && code !== 4) this.lang = 'python';
      this.tries = any ? 0 : this.tries + 1;
      this.next = Date.now() + (any ? 2000 : Math.min(60e3, 4000 * this.tries));
      this.told?.();
    };
    p.on('error', () => over(-1));
    p.on('close', (c) => over(c));
    this.call('initialize', {
      clientInfo: { name: 'eseat', title: 'E席', version: this.ver || '0' },
      capabilities: { experimentalApi: true, requestAttestation: false, optOutNotificationMethods: QUIET },
    }).then(
      (r) => {
        this.agent = /\/(\d+\.\d+\.\d+)/.exec(r?.userAgent || '')?.[1] || '';
        this._send({ method: 'initialized' });
        this.up = true;
        this.rest = Date.now();
        this.told?.();
      },
      () => {},
    );
  }
  // 收线
  hang() {
    const p = this.p;
    if (!p) return;
    p.bye = true;
    try {
      p.stdin.end();
    } catch {}
    setTimeout(() => {
      try {
        if (this.p === p) p.kill('SIGTERM');
      } catch {}
    }, 1500);
  }
  _send(o) {
    return this.p.stdin.write(JSON.stringify(o) + '\n');
  }
  call(method, params, ms = 8000) {
    return new Promise((yes, no) => {
      if (!this.p) return no(new Error('没接上'));
      const id = 'e' + ++this.n,
        t = setTimeout(() => (this.calls.delete(id), no(new Error('没回音'))), ms);
      this.calls.set(id, [t, yes, no]);
      Promise.resolve(this._send({ id, method, params })).catch(no);
    });
  }
  _on(m) {
    if (m.method === undefined) {
      const c = this.calls.get(m.id);
      if (!c) return;
      this.calls.delete(m.id);
      clearTimeout(c[0]);
      m.error ? c[2](Object.assign(new Error(m.error.message), { code: m.error.code })) : c[1](m.result);
      return;
    }
    const p = m.params || {};
    if (m.id !== undefined) return this._ask(m);
    if (m.method === 'item/started' && p.item?.type === 'fileChange') {
      this.files.set(p.item.id, p.item.changes || []);
      if (this.files.size > 12) this.files.delete(this.files.keys().next().value);
    } else if (m.method === 'serverRequest/resolved') {
      const id = 'x' + JSON.stringify(p.requestId),
        k = this.box.get(id);
      if (!k) return;
      this.box.delete(id);
      this.gone(k.sid, id, !!k.mine);
      if (k.shown) this._show(k.sid);
    } else if (m.method === 'thread/closed') this.on.delete(p.threadId);
  }
  _ask(m) {
    const p = m.params || {},
      T = this.on.get(p.threadId);
    // 刚接上，回话还在路上，问已经先到了
    if (!T) return this.early.set(p.threadId, [...(this.early.get(p.threadId) || []), m]);
    const k = knock(m, { changes: this.files.get(p.itemId), cwd: T.cwd });
    if (!k) return;
    this.box.set(k.id, k);
    this._show(k.sid);
  }
  // 一趟车一回只摆一问，后来的排着，和终端里一样
  _show(sid) {
    const L = [...this.box.values()].filter((k) => k.sid === sid);
    if (!L.length || L.some((k) => k.shown)) return;
    L[0].shown = true;
    this.knock(sid, L[0]);
  }
  // 递回去。说了为什么不准，就跟着插一句，它照着接着做
  async answer(k, r) {
    const b = this.box.get(k.id);
    if (!b || !this.p) return false;
    b.mine = true;
    await this._send({ id: b.rid, result: result(b, r) });
    if (r.no && r.why) await this.say(b.sid, r.why);
    return true;
  }
  // 把话送进那个会话：闲着就开一轮，正跑着就插进去。只送给它眼下开着的
  async say(sid, text) {
    try {
      for (let i = 0; i < 20 && !this.up; i++) {
        if (!this.p) {
          if (i) return false;
          this._dial();
        }
        await wait(150);
      }
      if (!this.up) return false;
      if (!((await this.call('thread/loaded/list', {})).data || []).includes(sid)) return false;
      await this.call('turn/start', { threadId: sid, input: [{ type: 'text', text, text_elements: [] }] });
      return true;
    } catch {
      return false;
    } finally {
      if (Date.now() - (this.kept || 0) > 5000) setTimeout(() => this.hang(), 3000); // 只为寄这一句接上的，寄完就收
    }
  }
}
