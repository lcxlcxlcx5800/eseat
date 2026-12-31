// 把事件还原成"一趟一趟的车"。纯逻辑，不碰页面，方便测试。
import { questions, parse, knock } from './ask.js';
export const MIN = 60e3,
  HOUR = 3600e3;
const J = (s) => {
  if (!s) return '';
  if (s.indexOf('\\') < 0) return s;
  try {
    return JSON.parse('"' + s + '"');
  } catch {
    return s.replace(/\\n/g, ' ').replace(/\\(.)/g, '$1');
  }
};
export const base = (p) => {
  const a = String(p || '')
    .replace(/[\\/]+$/, '')
    .split(/[\\/]/);
  return a[a.length - 1] || '';
};
// 从一大段里切下来的字，会拽着整段不放；要留着用的，抄一份干净的
export const own = (s) => (s.length < 9 ? s : JSON.parse(JSON.stringify(s)));
const one = (s, n = 60) => {
  s = String(s || '')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};

// Antigravity的参数是包了两层的字符串，最外面那层引号也在里面
const J2 = (s) => (s[0] === '"' ? J(s.slice(1).replace(/"$/, '')) : s);
// 工具归类：决定窗外变成什么
export function classify(name, raw) {
  let a = J(raw),
    n = name || '';
  if (n.startsWith('ag:')) {
    n = n.slice(3);
    if (n === 'run_command') {
      const [c, d] = a.split('\u0001');
      return bash(J2(c), d ? J2(d) : '');
    }
    if (n !== 'invoke_subagent' && n !== 'ask_question') a = J2(a);
    if (/^(write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content)$/.test(n))
      return { k: 'edit', label: base(a), path: a, w: /^write/.test(n) };
    if (/web|url|browser/.test(n))
      return { k: 'web', label: /^https?:/.test(a) ? a.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : one(a, 24) };
    if (/^(read|view|list|grep|find|search|codebase)/.test(n)) return { k: 'read', label: base(a) || '文件' };
    if (n === 'invoke_subagent') return { k: 'agent', label: one(a, 24) || '子agent' };
    if (n === 'ask_question') return { k: 'ask', label: '在等你回答', q: J(a) };
    if (n === 'ask_permission') return { k: 'ask', label: '在等你点头' };
    if (n === 'call_mcp_tool') {
      const [v, t] = a.replace(/"/g, '').split(' ');
      return {
        k: /browser|web|fetch|search/i.test(v + t) ? 'web' : 'other',
        label: (t || v || 'MCP').replace(/_/g, ' '),
      };
    }
    return { k: 'other', label: n.replace(/_/g, ' ') };
  }
  if (n.startsWith('cx:')) {
    n = n.slice(3);
    let cmd = '';
    const m = a.match(/"(?:cmd|command)"\s*:\s*(?:"((?:[^"\\]|\\.)*)|\[(.*?)\])/);
    if (m) cmd = J(m[1] || (m[2] || '').replace(/"\s*,\s*"/g, ' ').replace(/^"|"$/g, ''));
    if (/patch|edit/i.test(n) || /apply_patch/.test(cmd)) {
      const f = a.match(/File: ([^\\\n]+)/);
      return { k: 'edit', label: f ? base(f[1]) : '文件', path: f ? f[1] : '' };
    }
    if (/exec|shell|command|stdin/i.test(n)) return bash(cmd || a, '');
    if (/spawn|agent/i.test(n)) return { k: 'agent', label: '子agent' };
    if (/web|search/i.test(n)) return { k: 'web', label: one(a, 30) };
    if (/view|read|image/i.test(n)) return { k: 'read', label: '文件' };
    return { k: 'other', label: n };
  }
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(n)) return { k: 'edit', label: base(a), path: a, w: n === 'Write' };
  if (/^(Read|NotebookRead)$/.test(n)) return { k: 'read', label: base(a) };
  if (n === 'Grep' || n === 'Glob' || n === 'LS') return { k: 'read', label: one(a, 24), q: 1 };
  if (n === 'Bash' || n === 'PowerShell') {
    const [c, d] = a.split('\u0001');
    return bash(c, d);
  }
  if (/^Web(Fetch|Search)$/.test(n))
    return {
      k: 'web',
      label: n === 'WebFetch' ? a.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] || '网页' : one(a, 24),
    };
  if (n === 'Agent' || n === 'Task' || n === 'Workflow') return { k: 'agent', label: one(a, 24) || '子agent' };
  if (n === 'AskUserQuestion' || n === 'ExitPlanMode')
    return n === 'ExitPlanMode'
      ? { k: 'ask', label: '等你看计划', q: '计划写好了，等你看一眼。', plan: true }
      : { k: 'ask', label: '在等你回答', q: a };
  if (/^mcp__/.test(n)) {
    const p = n.split('__');
    return { k: /browser|web|fetch|search/i.test(n) ? 'web' : 'other', label: (p[2] || p[1] || n).replace(/_/g, ' ') };
  }
  return { k: 'other', label: n };
}
const TEST =
  /(?:^|[\s;&|(])(?:(?:npm|pnpm|yarn|bun|deno|cargo|go|swift|make|just|rake|mix|dotnet|zig|flutter|dart|mvn|(?:\.\/)?gradlew?)\s+(?:run\s+)?(?:\S+:)?tests?\b|(?:npx\s+|python3?\s+-m\s+|uv\s+run\s+|poetry\s+run\s+)?(?:pytest|jest|vitest|rspec|phpunit|mocha|ctest|tox|unittest)\b|node\s+--test\b|playwright\s+test\b)/;
function bash(c, d) {
  c = String(c || '');
  const s = one(c.replace(/^\s*(cd\s+\S+\s*(&&|;)\s*)+/, '').replace(/^(env\s+)?([A-Z_]+=\S+\s+)+/, ''), 34);
  return {
    k: 'bash',
    label: one(d, 26) || s || '命令',
    cmd: s,
    commit: /\bgit\s+(-\S+\s+)*(commit|push|merge)\b/.test(c),
    ci:
      /\bgit\s+(-\S+\s+)*commit\b/.test(c) &&
      (/\s-(?:-message[= ]|\w*m)\s*(?:"([^"$`]+)|'([^']+))/.exec(c) || ['', '']).slice(1).join(''), // 真提交了一笔，和它自己写的说明；没提交是false
    exam: TEST.test(c), // 真跑了测试，不是只提到这个字
    test: /\b(test|pytest|jest|vitest|cargo test|go test|tsc|lint|build)\b/.test(c),
  };
}

// 一步动作的记号：信箱里那一问，说的是日志里的哪一步
const sig = (n, o) => {
    const s =
      n === 'Bash'
        ? o?.command
        : n === 'WebFetch'
          ? o?.url
          : n === 'AskUserQuestion'
            ? o?.questions?.[0]?.question
            : (o?.file_path ?? o?.notebook_path);
    return String(s || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
  },
  sig0 = (n, raw) => {
    const s = J(raw).split('\u0001')[0];
    return /^(Bash|WebFetch|Edit|Write|MultiEdit|NotebookEdit|AskUserQuestion)$/.test(n)
      ? sig(n, { command: s, url: s, file_path: s, questions: [{ question: s }] })
      : '';
  };

const WIN = new Map(); // 每个模型见过的最大上下文，用来推断窗口有多大
// 三家的会话：名字，和名签上的一个字
export const WHO = {
  c: ['Claude Code', '克'],
  x: ['Codex', '典'],
  g: ['Antigravity', '浮'],
};
// 一长串里匀着挑n样，头一样总在
export const even = (A, n) =>
  A.length > n ? A.filter((_, i) => Math.floor((i * n) / A.length) !== Math.floor(((i - 1) * n) / A.length)) : A;
export class Session {
  constructor(id, kind, path, mt = 0) {
    this.tl = [];
    this.used = 0;
    this.win = 0;
    this.id = id;
    this.kind = kind;
    this.path = path;
    this.sid = (kind === 'g' ? (path.match(/\/brain\/([^/]+)\//) || [])[1] || base(path) : base(path))
      .replace(/\.jsonl$/, '')
      .replace(/^rollout-[\dT-]+-(?=[0-9a-f]{8}-)/, '');
    this.cwd = '';
    this.entry = '';
    this.model = '';
    this.name = '';
    this.ai = '';
    this.turns = [];
    this.cur = null;
    this.pend = new Map();
    this.due = new Map(); // 那一步改了几行、提交了什么：等它做成了才算
    this.state = 'idle';
    this.since = 0;
    this.last = 0;
    this.tok = 0;
    this.now = null;
    this.bg = 0;
    this.box = null; // 信箱里等着你答的那一封
    this.freed = ''; // 你先在终端里答了的那一封，该放它走
    this.mt = mt;
    this.base = null; // 收过一回又跑起来的：以前那些，只剩一张存根
    this.stub = null; // 收着的时候，去哪儿取那张存根
    this.first = '';
  }
  // 早就收了车：一步步的动作不留了，要紧的都在存根里。它要是又跑起来，接着存根往下记
  fold(stub) {
    if (this.live || this.stub) return;
    this.first ||= own(one(this.turns[0]?.prompt, 22));
    this.stub = stub || (() => null);
    this.base = this.cur = this.now = null;
    this.tl = [];
    this.turns = [];
    this.pend.clear();
    this.due.clear();
  }
  // 头一回开动是什么时候
  get born() {
    return this.base?.t0 || this.turns[0]?.t0 || 0;
  }
  get project() {
    return base(this.cwd) || '未知项目';
  }
  get title() {
    return this.name || this.ai || this.first || one(this.turns[0]?.prompt, 22) || this.project;
  }
  get headless() {
    return this.kind === 'c' ? /^sdk/.test(this.entry) : this.entry === 'exec' || this.entry === 'sub';
  }
  get sub() {
    return this.entry === 'sub';
  }
  // 上下文还剩多少，0到1；窗外的月亮按它圆缺
  get left() {
    if (!this.used) return 1;
    const w = this.win || ((WIN.get(this.model) || 0) > 205000 ? 1e6 : 200000);
    return Math.max(0, Math.min(1, 1 - this.used / w));
  }
  _ev(e) {
    this.tl.push(e);
    if (this.tl.length > 900) this.tl.splice(0, 150);
    return e;
  }
  get agent() {
    return WHO[this.kind][0];
  }
  _open(t, prompt = '') {
    if (this.cur && !this.cur.done) return this.cur;
    this.cur = {
      t0: t,
      t1: t,
      prompt,
      final: '',
      edits: 0,
      reads: 0,
      cmds: 0,
      errs: 0,
      webs: 0,
      agents: 0,
      commits: 0,
      steps: 0,
      files: new Set(),
      diff: new Map(), // 文件 → [加了几行, 删了几行, 是不是新写的]
      log: [], // 提交：[号, 说明]
      exam: [0, 0, true], // 测试：过了几回，没过几回，末了那回过没过
      done: false,
    };
    this.turns.push(this.cur);
    return this.cur;
  }
  _set(s, t) {
    if (this.box && s === 'run')
      s = 'ask'; // 别的动作还在走，可它等着你点头
    else if (s !== 'ask') this._free();
    if (this.state !== s) {
      this.state = s;
      this.since = t;
    }
  }
  // 信箱里来了一封。日志里那一步可能先到，也可能后到
  knock(k, t = Date.now()) {
    const was = this.state,
      { qs, input } = k,
      name = (L) => L.map((q) => q.key).join('|'),
      // 日志里先说了的，正是这一问。对不上，就是又停下来问了一回：上一问看过了，不等于这一问也看过
      same =
        was === 'ask' &&
        k.kind === 'pick' &&
        this.now?.k === 'ask' &&
        (!this.now.qs || name(this.now.qs) === name(qs)) &&
        t - this.since < 20e3;
    this.box = k;
    if (same) Object.assign(this.now, { label: '在等你回答', q: qs[0].q, qs, input });
    else {
      this.now =
        k.kind === 'pick'
          ? { k: 'ask', label: '在等你回答', q: qs[0].q, qs, input, t }
          : { k: 'ask', label: '在等你点头', q: [k.title, k.why].filter(Boolean).join('：'), t };
      if (was === 'ask') this.since = t;
    }
    this.last = Math.max(this.last, t);
    this._set('ask', t);
    return same ? null : { e: 'ask', k: this.now };
  }
  // 那一封走了。done：是在这儿答的
  unknock(id, done, t = Date.now()) {
    if (this.box?.id !== id) return null;
    const { halt } = this.box;
    this.box = null;
    if (!done && [...this.pend.values()].some((p) => p.k === 'ask')) return null; // 钩子先走了，那边还问着
    if (this.state !== 'ask') return null;
    // 说了不准，又没说怎么改：它就停在那儿等你开口，和在终端里点No一样
    if (done && halt) {
      this.pend.clear();
      this.now = null;
      if (this.cur) this.cur.done = this.cur.cut = true;
      this._set('idle', t);
      return { e: 'cut' };
    }
    return this._go(t);
  }
  _go(t) {
    const p = [...this.pend.values()].filter((p) => p.k !== 'ask').pop();
    this.now = p ? { ...p } : null;
    this._set('run', t);
    return { e: 'depart' };
  }
  _free() {
    if (this.box && !this.box.via) this.freed = this.box.id;
    this.box = null;
  }
  // 日志里这一步开始了、做完了：信箱里要是正为它等着，就是你已经在终端里答过了
  _mine(id, t) {
    const p = this.pend.get(id),
      k = this.box;
    if (!k || !p || p.n !== k.tool || t < (k.at || 0)) return false; // 投信以前的事，说的是上一回
    const a = p.g,
      b = sig(k.tool, k.input);
    return !a || !b || a.startsWith(b) || b.startsWith(a);
  }
  // 老版本不记“开始跑了”：看它新起的那条命令，是不是等着批准的这一条
  began(id, args, t = Date.now()) {
    const k = this.box;
    if (k?.id !== id || k.kind !== 'let') return null;
    const c = String(k.input?.command || ''),
      bit = c.split(/['"\\\s]+/).sort((x, y) => y.length - x.length);
    if (!c || !bit.slice(0, 3).every((x) => args.includes(x))) return null;
    this._free();
    return this._go(t);
  }
  // 返回给导演用的即时事件
  apply(op, t, a, b, c) {
    if (this.stub) {
      this.base = this.stub();
      this.stub = null;
    }
    if (t) {
      if (t < this.last - 5 * MIN && this.last) {
        /* 乱序行，仍计入 */
      }
      this.last = Math.max(this.last, t);
    }
    const T = this.cur;
    switch (op) {
      case 'M':
        this.cwd = J(a) || this.cwd;
        this.entry = b || this.entry;
        return null;
      case 'N':
        if (b === 'ai') this.ai = J(a);
        else this.name = J(a);
        return null;
      case 'G':
        this.model = a;
        return null;
      case 'U':
        this.used = +a || 0;
        if (+b) this.win = +b;
        else if (this.used > (WIN.get(this.model) || 0)) WIN.set(this.model, this.used);
        return null;
      case 'K':
        if (this.kind === 'x') this.tok = Math.max(this.tok, +a || 0);
        else this.tok += +a || 0;
        return null;
      case 'P': {
        const f = b || '';
        if (f.includes('c')) return null;
        if (f.includes('i')) {
          if (T) {
            T.t1 = t;
            T.done = T.cut = true; // 半路叫停的，不算到站
          }
          this.pend.clear();
          this.now = null;
          this._set('idle', t);
          this.last = t;
          return { e: 'cut' };
        }
        if (f.includes('s') || f.includes('k')) {
          return null;
        }
        const txt = J(a);
        if (T && !T.done) {
          if (!T.prompt) T.prompt = one(txt, 200);
          else T.steps++;
          return null;
        }
        const fresh = this.state !== 'run';
        this._open(t, one(txt, 200));
        this._ev({ t, k: 'go', l: one(txt, 60) });
        this._set('run', t);
        this.bg = 0;
        return fresh ? { e: 'depart' } : null;
      }
      case 'B':
        if (!T || T.done) {
          this._open(t);
          this._set('run', t);
          return { e: 'depart' };
        }
        return null;
      case 'T': {
        const T2 = this._open(t),
          k = classify(a, b);
        T2.t1 = t;
        T2.done = false;
        T2.steps++;
        if (k.k === 'edit') {
          T2.edits++;
          T2.files.add(k.path || k.label);
        } else if (k.k === 'read') T2.reads++;
        else if (k.k === 'bash') {
          T2.cmds++;
          if (k.commit) T2.commits++;
        } else if (k.k === 'web') T2.webs++;
        else if (k.k === 'agent') T2.agents++;
        this.pend.set(c || 'x' + t, {
          ...k,
          t,
          n: a,
          g: sig0(a, b),
          e: k.k === 'read' || k.k === 'other' ? null : this._ev({ t, k: k.commit ? 'commit' : k.k, l: k.label, d: 0 }),
        });
        const was = this.state;
        if (k.k === 'ask') {
          if (!this.box) this.now = { ...k, t };
          this.now.lead = T2.fs === T2.steps - 1 && T2.final.length > 96; // 开口问之前，先说了一大段
          this._set('ask', t);
          return was === 'ask' ? null : { e: 'ask', k };
        }
        if (!this.box) this.now = { ...k, t };
        this._set('run', t);
        return { e: 'tool', k, resumed: was !== 'run' && this.state === 'run' };
      }
      // 问你的那几个选项，原样
      case 'Q': {
        const o = parse(a),
          qs = questions(o);
        if (qs && this.pend.has(b) && this.now?.k === 'ask' && !this.now.qs) Object.assign(this.now, { qs, input: o });
        return null;
      }
      // 开始跑了：要批准的，这就是批准了
      case 'S': {
        if (!this._mine(a, t)) return null;
        this._free();
        return this._go(t);
      }
      // 这一步改了几行（L），提交了哪一笔（V）
      case 'L':
      case 'V': {
        if (!T) return null;
        const q = this.due.get(c) || this.due.set(c, []).get(c),
          [x, y, z] = b.split(',');
        q.push(op === 'L' ? [J(a), +x || 0, +y || 0, z === 'n'] : [a, one(J(b), 90)]);
        return null;
      }
      case 'R': {
        const mine = this._mine(b, t);
        if (mine) this._free();
        const p = this.pend.get(b);
        if (T) this._tally(T, p, this.due.get(b), a !== 'e');
        this.due.delete(b);
        this.pend.delete(b);
        if (T) T.t1 = t;
        if (this.now && p && this.now.t === p.t) this.now = null;
        if (p?.e) p.e.d = t - p.t;
        if (a === 'e' && T) {
          T.errs++;
          this._ev({ t, k: 'err', l: p?.label || '' });
        }
        // 信箱里还有一封，那就是紧接着又问了一句，车不开
        if (this.state === 'ask' && !this.box && (p?.k === 'ask' || mine)) return this._go(t);
        return { e: 'result', k: p, err: a === 'e', ms: p ? t - p.t : 0 };
      }
      case 'A': {
        const T2 = this._open(t);
        T2.t1 = t;
        const x = J(b);
        if (x) {
          T2.final = one(x, x.includes('…… ') ? 600 : 300); // 小助手留了头也留了尾的，尾上那句问话别再切掉
          T2.fs = T2.steps; // 说这话的时候，走到第几步
        }
        if (/^(end_turn|stop_sequence|max_tokens|refusal)$/.test(a)) {
          this._ev({ t, k: 'stop', l: one(x, 60) });
          this.pend.clear();
          this.now = null;
          this._free();
          T2.done = true;
          this._set(this.bg > 0 ? 'run' : 'wait', t);
          return { e: 'arrive' };
        }
        if (this.state !== 'ask') {
          const was = this.state;
          T2.done = false;
          this._set('run', t);
          return { e: 'say', resumed: was !== 'run' };
        }
        return null;
      }
      case 'H':
      case 'D': {
        if (op === 'D') this.bg = +b || 0;
        if (T) {
          T.t1 = Math.max(T.t1, Math.min(t, T.t1 + 2 * MIN));
          T.done = true;
        }
        this.pend.clear();
        this.now = null;
        this._free();
        if (this.state === 'err') return null;
        const was = this.state;
        this._set(this.bg > 0 ? 'run' : 'wait', was === 'wait' ? this.since : t);
        return was === 'wait' ? null : { e: 'arrive' };
      }
      case 'X': {
        const T2 = this._open(t);
        T2.t1 = t;
        T2.done = T2.cut = true;
        T2.final = one(J(a), 220);
        this.err = J(a);
        this.pend.clear();
        this.now = null;
        this._set('err', t);
        return { e: 'err', text: this.err };
      }
      case 'C':
        this.used = 0;
        return { e: 'compact' };
    }
    return null;
  }
  // 一步做完了，记账。没做成的，改的、提交的都不算
  _tally(T, p, due = [], ok) {
    if (p?.exam) {
      T.exam[ok ? 0 : 1]++;
      T.exam[2] = ok;
    }
    if (!ok) return;
    if (p?.k === 'edit' && !due.length) due = [['', 0, 0, false]]; // 改成了，只是不知道几行
    for (const [x, ...y] of due) {
      if (y.length < 3) {
        if (typeof p?.ci === 'string' && !T.log.some(([h]) => h === x)) T.log.push([x, y[0]]); // 读到一篇写着这种字的文件，不算
        continue;
      }
      const k = x || p?.path || p?.label,
        d = T.diff.get(k) || [0, 0, false];
      if (k) T.diff.set(k, [d[0] + y[0], d[1] + y[1], d[2] || y[2]]);
    }
    if (p?.ci && !due.some((q) => q.length < 3)) T.log.push(['', one(p.ci, 90)]); // 让git别吭声的，只有它自己写的那句
  }
  // 一程的车票：从你开口，到它停下。不说哪一程，就是最近那一程
  fare(T = this.turns[this.turns.length - 1]) {
    if (!T?.done || !T.t0) return null;
    const at = this.turns.indexOf(T),
      till = this.turns[at + 1]?.t0 || Infinity,
      F = [...T.diff] // 想改没改成的，不在里头
        .map(([f, d]) => [f, ...d])
        .sort((a, b) => b[1] + b[2] - a[1] - a[2])
        .map(([f, a, d, n]) => [base(f), a, d, n ? 1 : 0]),
      L = this.tl.filter((e) => e.t >= T.t0 && e.t < till && /^(edit|bash|commit|err|web|agent)$/.test(e.k)),
      step = Math.max(1, L.length / 60);
    return {
      id: `${this.sid}-${Math.round(T.t0 / 1000).toString(36)}`,
      sid: this.sid,
      kind: this.kind,
      entry: this.entry,
      cwd: this.cwd,
      project: this.project,
      title: this.title,
      leg: at + 1 + (this.base?.turns || 0),
      t0: T.t0,
      t1: Math.max(T.t1, T.t0),
      files: F.slice(0, 8),
      more: Math.max(0, F.length - 8),
      commits: T.log.slice(-6),
      tests: T.exam[0] + T.exam[1] ? [...T.exam] : null,
      cmds: T.cmds,
      errs: T.errs,
      webs: T.webs,
      agents: T.agents,
      reads: T.reads,
      steps: T.steps,
      left: till === Infinity ? +this.left.toFixed(2) : undefined, // 早先那几程剩多少，没记
      prompt: T.prompt,
      final: T.final,
      tl: L.filter((_, i) => i % step < 1).map((e) => [Math.round((e.t - T.t0) / 1000), e.k]),
    };
  }
  // 长时间没动静：不再当成在跑
  settle(now) {
    if (this.sub) {
      if (this.state !== 'run' || now - this.last > 20 * MIN) this.state = 'idle';
      return;
    }
    const quiet = now - this.last;
    let old = 0;
    for (const p of this.pend.values()) old = Math.max(old, now - p.t);
    if (this.state === 'run' && quiet > (this.pend.size ? 3 * HOUR : 40 * MIN)) {
      this._set('idle', this.last);
      this.lost = true;
    }
    if ((this.state === 'wait' || this.state === 'err' || this.state === 'ask') && now - this.since > 8 * HOUR)
      this._set('idle', this.since);
    if (this.state === 'wait' && this.headless) this._set('idle', this.since);
  }
  gone() {
    this._set('idle', this.last);
    this.pend.clear();
    this.now = null;
    this.lost = true;
  } // 窗口已经关掉
  get live() {
    return this.state !== 'idle';
  }
  // 它在问什么。有信箱里那一封，就能在这儿答；没有，日志里的也能看
  get ask() {
    if (this.state !== 'ask') return null;
    if (this.box) return this.box.kind === 'see' ? null : this.box; // see：看得见它在等，得去那边答
    const { qs, input } = this.now || {};
    return qs ? { id: '', kind: 'pick', tool: 'AskUserQuestion', qs, input } : null;
  }
  longest(now) {
    let m = null;
    for (const p of this.pend.values()) if (p.k === 'bash' && (!m || p.t < m.t)) m = p;
    return m ? { ...m, ms: now - m.t } : null;
  }
  // 装箱寄给另一扇窗，那边照着画
  pack() {
    const o = {
      tl: this.tl.slice(-70),
      turns: this.turns.slice(-1).map((t) => ({ ...t, files: [...t.files], diff: null, log: null })),
    };
    for (const k of 'id kind path sid cwd entry model name state since last used err bg'.split(' ')) o[k] = this[k];
    if (this.now) o.now = { ...this.now, qs: undefined, input: undefined }; // 选项和原样只在这一扇里用
    o.ai = this.ai || this.title;
    o.win = this.used ? Math.round(this.used / Math.max(0.001, 1 - this.left)) : 0;
    return o;
  }
  static unpack(o) {
    const s = Object.assign(new Session(o.id, o.kind, o.path), o);
    s.turns = o.turns.map((t) => ({ ...t, files: new Set(t.files) }));
    s.cur = s.turns[0] || null;
    return s;
  }
  ticket() {
    const o = {
      id: this.sid,
      path: this.path,
      kind: this.kind,
      title: this.title,
      project: this.project,
      cwd: this.cwd,
      model: this.model,
      entry: this.entry,
      turns: 0,
      run: 0,
      edits: 0,
      cmds: 0,
      errs: 0,
      webs: 0,
      agents: 0,
      commits: 0,
      steps: 0,
      files: 0,
      t0: 0,
      t1: 0,
      prompt: '',
      final: '',
      long: 0,
      stops: [],
    };
    const F = new Set(),
      B = this.base,
      K = [], // 算数的那几轮
      SUM = ['edits', 'cmds', 'errs', 'webs', 'agents', 'commits', 'steps'];
    if (B) {
      for (const k of [...SUM, 'turns', 'run', 'long', 'files', 't0', 't1', 'prompt', 'final']) o[k] = B[k];
      o.stops = B.stops.map(([a, d]) => [a, d]);
    }
    const was = new Set((B?.tl || []).filter((e) => e[1] === 'edit').map((e) => e[2]));
    for (const t of this.turns) {
      const d = Math.max(0, t.t1 - t.t0);
      if (!t.steps && !t.final && d < 1000) continue;
      o.turns++;
      o.run += d;
      o.long = Math.max(o.long, d);
      for (const k of SUM) o[k] += t[k];
      t.files.forEach((f) => was.has(base(f).slice(0, 30)) || F.add(f));
      if (!o.t0) {
        o.t0 = t.t0;
        o.prompt = t.prompt;
      }
      o.t1 = Math.max(o.t1, t.t1);
      if (t.final) o.final = t.final;
      o.stops.push([t.t0, d]);
      K.push(t);
    }
    o.files += F.size;
    const seen = new Set(was);
    o.tl = this.tl
      .filter((e) => {
        if (e.k === 'edit') {
          if (seen.has(e.l)) return false;
          seen.add(e.l);
          return true;
        }
        return e.k === 'bash' ? e.d > 20e3 : e.k !== 'go';
      })
      .slice(-90)
      .map((e) => [
        Math.round((e.t - o.t0) / 1000),
        e.k,
        String(e.l || '').slice(0, 30),
        Math.round((e.d || 0) / 1000),
      ]);
    if (B) o.tl = [...B.tl, ...o.tl].slice(-90);
    if (o.stops.length > 40) o.stops = o.stops.slice(-40);
    if (o.stops.length > 1) o.tl = this._rounds(o, K);
    o.left = +this.left.toFixed(2);
    return o.turns ? o : null;
  }
  // 走了好几轮的，存根上记这些：改过的每个文件是横卷上亮着灯的一户，改过几回的算在最近那一轮，每轮最多十五户；
  // 近的八轮全留，再早的匀着挑，一共一百二十来户。别的事留最近的六十件。一步步的动作早先的记不全了，文件每一轮都有数
  _rounds(o, K) {
    const B = this.base?.tl || [],
      sec = (t) => Math.round((t - o.t0) / 1000),
      at = new Map(), // 第几轮改了哪个文件 → 头一回是哪一刻
      lamp = new Map(), // 哪个文件 → 它那一户。存根上只剩文件名，同名的几个分开放
      was = new Map();
    let i = 0;
    for (const e of this.tl) {
      while (i < K.length - 1 && e.t >= K[i + 1].t0) i++;
      if (e.k === 'edit' && !at.has(i + '/' + e.l)) at.set(i + '/' + e.l, e.t);
    }
    B.forEach((e, i) => {
      if (e[1] !== 'edit') return;
      lamp.set(i, [...e.slice(0, 3), 0]);
      was.set(e[2], [...(was.get(e[2]) || []), i]);
    });
    K.forEach((t, i) =>
      [...t.files].forEach((f, j, F) => {
        const l = base(f).slice(0, 30);
        lamp.delete(lamp.has(f) ? f : was.get(l)?.shift());
        lamp.set(f, [sec(at.get(i + '/' + l) ?? t.t0 + ((t.t1 - t.t0) * (j + 0.5)) / F.length), 'edit', l, 0]);
      }),
    );
    const G = o.stops.map(() => []),
      far = [];
    for (const e of lamp.values()) {
      let i = G.length - 1;
      while (i >= 0 && o.t0 + e[0] * 1000 < o.stops[i][0] - 999) i--;
      (G[i] || far).push(e);
    }
    const H = G.filter((g) => g.length).map((g) => even(g, 15)),
      near = H.slice(-8).flat(),
      rest = [
        ...B,
        ...this.tl.map((e) => [sec(e.t), e.k, String(e.l || '').slice(0, 30), Math.round((e.d || 0) / 1000)]),
      ].filter(([, k, , d]) => (k === 'bash' ? d > 20 : /^(err|web|agent|commit)$/.test(k)));
    far.push(...H.slice(0, -8).flat());
    return [...even(far, Math.max(30, 120 - near.length)), ...near, ...rest.slice(-60)].sort((a, b) => a[0] - b[0]);
  }
}

// 解析小助手的输出流
export class Reader {
  constructor(cb = {}) {
    this.cb = cb;
    this.buf = '';
    this.byId = new Map();
    this.box = new Map();
    this.live = false;
    this.total = 0;
    this.done = 0;
  }
  push(chunk) {
    this.buf += chunk;
    let i;
    while ((i = this.buf.indexOf('\n')) >= 0) {
      const l = this.buf.slice(0, i);
      this.buf = this.buf.slice(i + 1);
      if (l) this._line(l);
    }
  }
  // 信箱里的一封，交给它那趟车；车还没认出来就先放着
  _post(k) {
    if (k.s) return;
    for (const s of this.byId.values())
      if (s.kind === 'c' && !s.loading && (s.sid === k.sid || s.path === k.path)) {
        k.s = s;
        const ev = s.knock(k);
        if (ev && this.live) this.cb.event && this.cb.event(s, ev);
        return;
      }
  }
  _line(l) {
    const a = l.split('\t');
    if (a[0] === 'E') {
      const s = this.byId.get(a[1]);
      if (!s) return;
      // 补历史的时候，读完就收成存根的不必抄；眼下在跑的，和最近还动过的，要留着
      const w = (this.live || s.keep) && /^[MNGPTAXLV]$/.test(a[2]) ? own : (x) => x,
        ev = s.apply(a[2], +a[3], w(a[4] || ''), w(a[5] || ''), w(a[6] || ''));
      if (s.freed) {
        this.cb.free && this.cb.free(s.freed);
        s.freed = '';
      }
      if (ev && this.live && !s.loading) this.cb.event && this.cb.event(s, ev);
      return;
    }
    if (a[0] === 'F') {
      const s = new Session(a[1], a[2], own(a[3]), (+a[5] || 0) * 1000);
      s.size = +a[4] || 0;
      s.keep = Date.now() - s.mt < 9 * HOUR;
      s.loading = true;
      this.byId.set(a[1], s);
      if (this.live) this.cb.open && this.cb.open(s);
      return;
    }
    if (a[0] === 'Z') {
      const s = this.byId.get(a[1]);
      if (s) {
        s.size = +a[2] || s.size;
        s.loading = false;
        this.cb.loaded && this.cb.loaded(s, this.live);
        for (const k of this.box.values()) this._post(k);
      }
      return;
    }
    if (a[0] === 'K') {
      const k = knock(a[1], a[4] || '', a[2] === '1');
      if (!k) return this.cb.free && this.cb.free(a[1]); // 看不懂的，不占着它
      k.at = +a[3] || 0; // 几时投的
      this.box.set(k.id, k);
      this._post(k);
      return;
    }
    if (a[0] === 'p') {
      const s = this.box.get(a[1])?.s,
        ev = s?.began(a[1], a[2] || '');
      if (s?.freed) {
        this.cb.free && this.cb.free(s.freed);
        s.freed = '';
      }
      if (ev && this.live) this.cb.event && this.cb.event(s, ev);
      return;
    }
    if (a[0] === 'k') {
      const k = this.box.get(a[1]),
        ev = k?.s?.unknock(k.id, a[2] === '1');
      this.box.delete(a[1]);
      if (ev && this.live) this.cb.event && this.cb.event(k.s, ev);
      return;
    }
    if (a[0] === 'S') {
      if (a[1] === 'start') this.total = +a[2];
      if (a[1] === 'prog') {
        this.done = +a[2];
        this.cb.progress && this.cb.progress(+a[2], +a[3]);
      }
      if (a[1] === 'ready') {
        this.live = true;
        this.cb.ready && this.cb.ready();
      }
      if (a[1] === 'beat') {
        this.beat = Date.now();
        this.cb.beat && this.cb.beat();
      }
    }
  }
}

export const dur = (ms, o = {}) => {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return o.coarse ? '不到1分钟' : s + '秒';
  const m = Math.floor(s / 60),
    h = Math.floor(m / 60);
  if (h < 1) return m + '分' + (o.sec && m < 10 ? String(s % 60).padStart(2, '0') + '秒' : o.coarse ? '钟' : '');
  if (h < 100) return h + '小时' + (m % 60 ? (m % 60) + '分' : '');
  return Math.round(h).toLocaleString('zh-CN') + '小时';
};
export const hm = (t) => {
  const d = new Date(t);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};
export const KMH = 285; // 东海道新干线最高运营时速，用来把"跑了多久"换成"跑了多远"

export function totals(list) {
  const o = { trips: list.length, run: 0, edits: 0, cmds: 0, errs: 0, steps: 0, commits: 0, night: 0, long: null };
  for (const t of list) {
    o.run += t.run;
    o.edits += t.edits;
    o.cmds += t.cmds;
    o.errs += t.errs;
    o.steps += t.steps;
    o.commits += t.commits;
    if (!o.long || t.long > o.long.long) o.long = t;
    for (const [s, d] of t.stops) {
      for (let x = s; x < s + d; x += 5 * MIN) {
        const h = new Date(x).getHours();
        if (h < 7) o.night += Math.min(5 * MIN, s + d - x);
      }
    }
  }
  o.km = (o.run / HOUR) * KMH;
  return o;
}

// 点名：日志里不会写"窗口被关掉了"，所以拿正在运行的进程对一遍，返回已经不在的会话
export function absent(list, procs, now) {
  const nz = (p) =>
      String(p || '')
        .replace(/^\/private(?=\/)/, '')
        .replace(/\/+$/, ''),
    P = procs
      .filter((p) => !p.srv)
      .map((p) => ({ c: p.comm, d: nz(p.cwd) }))
      .filter((p) => /claude|codex|^node|^\d+\.\d+\.\d+/i.test(p.c)),
    A = procs.filter((p) => /^agy/i.test(p.comm)),
    held = new Set(A.flatMap((p) => p.conv || [])),
    gui = procs.some((p) => /^antigravity/i.test(p.comm)),
    near = (a, b) => a === b || a.startsWith(b + '/') || (b.startsWith(a + '/') && a.split('/').length > 3),
    G = new Map(),
    out = [];
  for (const s of list) {
    if (!s.live || s.sub) continue;
    if (s.kind === 'g') {
      // agy占着自己的锁；老版本没有锁，就退回去看文件夹；桌面版看它开着没有
      const on = /^antigravity(-ide)?$/.test(s.entry)
        ? gui
        : held.has(s.sid) || (!held.size && A.some((p) => near(nz(p.cwd), nz(s.cwd))));
      if (!on && !(s.state === 'run' && now - s.last < 150e3)) out.push(s);
      continue;
    }
    if (!s.cwd) continue;
    const k = s.kind + nz(s.cwd);
    if (!G.has(k)) G.set(k, []);
    G.get(k).push(s);
  }
  for (const L of G.values()) {
    const x = L[0].kind === 'x',
      d = nz(L[0].cwd);
    let n = P.filter((p) => (x ? !/claude|^\d/i.test(p.c) : !/codex/i.test(p.c)) && near(p.d, d)).length;
    if (x && P.some((p) => /codex/i.test(p.c) && p.d.split('/').length <= 3)) n = 99;
    L.sort((a, b) => b.last - a.last).forEach((s, i) => {
      if (i >= n && !(s.state === 'run' && now - s.last < 150e3)) out.push(s);
    });
  }
  return out;
}
