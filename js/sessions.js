// 把事件还原成"一趟一趟的车"。纯逻辑，不碰页面，方便测试。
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
      ? { k: 'ask', label: '等你看计划', q: '计划写好了，等你看一眼。' }
      : { k: 'ask', label: '在等你回答', q: a };
  if (/^mcp__/.test(n)) {
    const p = n.split('__');
    return { k: /browser|web|fetch|search/i.test(n) ? 'web' : 'other', label: (p[2] || p[1] || n).replace(/_/g, ' ') };
  }
  return { k: 'other', label: n };
}
function bash(c, d) {
  c = String(c || '');
  const s = one(c.replace(/^\s*(cd\s+\S+\s*(&&|;)\s*)+/, '').replace(/^(env\s+)?([A-Z_]+=\S+\s+)+/, ''), 34);
  return {
    k: 'bash',
    label: one(d, 26) || s || '命令',
    cmd: s,
    commit: /\bgit\s+(-\S+\s+)*(commit|push|merge)\b/.test(c),
    test: /\b(test|pytest|jest|vitest|cargo test|go test|tsc|lint|build)\b/.test(c),
  };
}

const WIN = new Map(); // 每个模型见过的最大上下文，用来推断窗口有多大
// 三家的会话：名字，和名签上的一个字
export const WHO = {
  c: ['Claude Code', '克'],
  x: ['Codex', '典'],
  g: ['Antigravity', '浮'],
};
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
    this.state = 'idle';
    this.since = 0;
    this.last = 0;
    this.tok = 0;
    this.now = null;
    this.bg = 0;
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
      done: false,
    };
    this.turns.push(this.cur);
    return this.cur;
  }
  _set(s, t) {
    if (this.state !== s) {
      this.state = s;
      this.since = t;
    }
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
            T.done = true;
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
          e: k.k === 'read' || k.k === 'other' ? null : this._ev({ t, k: k.commit ? 'commit' : k.k, l: k.label, d: 0 }),
        });
        this.now = { ...k, t };
        if (k.k === 'ask') {
          this._set('ask', t);
          return { e: 'ask', k };
        }
        const was = this.state;
        this._set('run', t);
        return { e: 'tool', k, resumed: was !== 'run' };
      }
      case 'R': {
        const p = this.pend.get(b);
        this.pend.delete(b);
        if (T) T.t1 = t;
        if (this.now && p && this.now.t === p.t) this.now = null;
        if (p?.e) p.e.d = t - p.t;
        if (a === 'e' && T) {
          T.errs++;
          this._ev({ t, k: 'err', l: p?.label || '' });
        }
        if (this.state === 'ask' && p?.k === 'ask') {
          this._set('run', t);
          return { e: 'depart' };
        }
        return { e: 'result', k: p, err: a === 'e', ms: p ? t - p.t : 0 };
      }
      case 'A': {
        const T2 = this._open(t);
        T2.t1 = t;
        const x = J(b);
        if (x) T2.final = one(x, 300);
        if (/^(end_turn|stop_sequence|max_tokens|refusal)$/.test(a)) {
          this._ev({ t, k: 'stop', l: one(x, 60) });
          this.pend.clear();
          this.now = null;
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
        if (this.state === 'err') return null;
        const was = this.state;
        this._set(this.bg > 0 ? 'run' : 'wait', was === 'wait' ? this.since : t);
        return was === 'wait' ? null : { e: 'arrive' };
      }
      case 'X': {
        const T2 = this._open(t);
        T2.t1 = t;
        T2.done = true;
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
  longest(now) {
    let m = null;
    for (const p of this.pend.values()) if (p.k === 'bash' && (!m || p.t < m.t)) m = p;
    return m ? { ...m, ms: now - m.t } : null;
  }
  // 装箱寄给另一扇窗，那边照着画
  pack() {
    const o = { tl: this.tl.slice(-70), turns: this.turns.slice(-1).map((t) => ({ ...t, files: [...t.files] })) };
    for (const k of 'id kind path sid cwd entry model name state since last used err bg now'.split(' ')) o[k] = this[k];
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
      SUM = ['edits', 'cmds', 'errs', 'webs', 'agents', 'commits', 'steps'];
    if (B) {
      for (const k of [...SUM, 'turns', 'run', 'long', 'files', 't0', 't1', 'prompt', 'final']) o[k] = B[k];
      o.stops = [...B.stops];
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
      o.stops.push([t.t0, d, t.edits, one(t.prompt, 60)]);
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
    o.left = +this.left.toFixed(2);
    if (o.stops.length > 40) o.stops = o.stops.slice(-40);
    return o.turns ? o : null;
  }
}

// 解析小助手的输出流
export class Reader {
  constructor(cb = {}) {
    this.cb = cb;
    this.buf = '';
    this.byId = new Map();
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
  _line(l) {
    const a = l.split('\t');
    if (a[0] === 'E') {
      const s = this.byId.get(a[1]);
      if (!s) return;
      // 补历史的时候，读完就收成存根的不必抄；眼下在跑的，和最近还动过的，要留着
      const w = (this.live || s.keep) && /^[MNGPTAX]$/.test(a[2]) ? own : (x) => x,
        ev = s.apply(a[2], +a[3], w(a[4] || ''), w(a[5] || ''), w(a[6] || ''));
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
      }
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
    P = procs.map((p) => ({ c: p.comm, d: nz(p.cwd) })).filter((p) => /claude|codex|^node|^\d+\.\d+\.\d+/i.test(p.c)),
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
