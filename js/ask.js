// 它停下来问你的时候：问了什么，有哪些选项，答案怎么递回去。纯逻辑，不碰页面。
// 问的是什么，日志里就有。要在这儿答，走的是Claude Code自己的PermissionRequest钩子：
// 钩子把那一问放进信箱等着，这边写好回执，它念给Claude Code听；终端里的框一直在，哪边先答算哪边的。
const base = (p) =>
  String(p || '')
    .replace(/[\\/]+$/, '')
    .split(/[\\/]/)
    .pop() || '';
const str = (x) => (typeof x === 'string' ? x : x == null ? '' : JSON.stringify(x));
// 看不见的字都得露出来：控制符、改变左右方向的、零宽的、不是空格的空格
const GHOST =
  /[\u0000-\u0008\u000b-\u001f\u007f-\u00a0\u00ad\u061c\u115f\u1160\u1680\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3164\ufeff\uffa0\ufff9-\ufffb]|\udb40[\udc00-\udfff]/g;
export const plain = (s) =>
  str(s)
    .replace(/\r\n/g, '\n')
    .replace(GHOST, (c) => {
      const n = c.codePointAt(0);
      return n < 32 ? String.fromCharCode(0x2400 + n) : `⟨U+${n.toString(16).toUpperCase().padStart(4, '0')}⟩`;
    });
const flat = (s, n) => {
  s = plain(s).replace(/\s+/g, ' ').trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};

// 几问，每问几个选项。看不懂就当没有
export function questions(o) {
  const L = Array.isArray(o?.questions) ? o.questions : null;
  if (!L?.length || L.length > 6) return null;
  const out = L.map((x) => ({
    q: flat(x?.question, 400),
    key: str(x?.question),
    head: flat(x?.header, 20),
    multi: !!x?.multiSelect,
    opts: (Array.isArray(x?.options) ? x.options : [])
      .map((y) => ({
        t: flat(y?.label, 160),
        key: str(y?.label),
        d: flat(y?.description, 600),
        view: !!y?.preview,
      }))
      .filter((y) => y.t),
  }));
  return out.every((x) => x.q && x.opts.length && x.opts.length <= 9) ? out : null;
}
export function parse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// 要你点头的那件事，说成人话，再把原样摆出来。凡是交给它的，一样都不能漏
const LONG = 6000;
const pretty = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`)
    .join('\n');
const diff = (a, b) =>
  [
    ...(a
      ? str(a)
          .split('\n')
          .map((l) => '- ' + l)
      : []),
    ...(b
      ? str(b)
          .split('\n')
          .map((l) => '+ ' + l)
      : []),
  ].join('\n');
export function plea(tool, input) {
  const i = input && typeof input === 'object' ? { ...input } : {},
    take = (k) => {
      const v = i[k];
      delete i[k];
      return v;
    },
    marks = [];
  let title, why, body, at;
  if (tool === 'Bash' || tool === 'PowerShell') {
    title = '要跑一条命令';
    why = take('description');
    body = take('command');
    if (take('run_in_background')) marks.push('放在后台跑');
    if (take('dangerouslyDisableSandbox')) marks.push('不进沙箱');
    delete i.timeout;
  } else if (tool === 'Write') {
    at = take('file_path');
    title = `要写${base(at) || '一个文件'}`;
    body = take('content');
  } else if (tool === 'Edit' || tool === 'MultiEdit') {
    at = take('file_path');
    title = `要改${base(at) || '一个文件'}`;
    const L = tool === 'Edit' ? [{ old_string: take('old_string'), new_string: take('new_string') }] : take('edits');
    body = (Array.isArray(L) ? L : []).map((e) => diff(e?.old_string, e?.new_string)).join('\n\n');
    if (take('replace_all') || (Array.isArray(L) && L.some((e) => e?.replace_all))) marks.push('每一处都换');
  } else if (tool === 'NotebookEdit') {
    at = take('notebook_path');
    title = `要改${base(at) || '一个笔记本'}`;
    body = take('new_source');
  } else if (tool === 'WebFetch') {
    title = '要打开一个网页';
    body = take('url');
    why = take('prompt');
  } else if (tool === 'WebSearch') {
    title = '要上网查';
    body = take('query');
  } else {
    const p = /^mcp__(.+?)__(.+)$/.exec(tool || '');
    title = p ? `要用${p[1].replace(/_/g, ' ')}的${p[2].replace(/_/g, ' ')}` : `要用${tool || '一样工具'}`;
  }
  const rest = pretty(i);
  body = [str(at), str(body), rest && (body === undefined ? rest : '另外带着\n' + rest)].filter(Boolean).join('\n\n');
  body = plain(body) || '（没写参数）';
  return { title: flat(title, 60), why: flat(why, 200), marks, long: body.length > LONG, body: body.slice(0, LONG) };
}

// 信箱里的一封。太长的只送来开头，那就只认得出是谁、要用什么
export function knock(id, raw, whole = true) {
  const o = whole ? parse(raw) : null,
    pick = (k) => {
      const m = raw
        .slice(0, 4000)
        .split('"tool_input"')[0]
        .match(new RegExp(`"${k}":"((?:[^"\\\\]|\\\\.)*)"`));
      return m ? (parse(`"${m[1]}"`) ?? '') : '';
    },
    tool = o ? str(o.tool_name) : pick('tool_name'),
    k = {
      id,
      tool,
      sid: o ? str(o.session_id) : pick('session_id'),
      path: o ? str(o.transcript_path) : pick('transcript_path'),
      input: o?.tool_input || null,
      live: true,
    };
  if (!tool || !(k.sid || k.path)) return null;
  if (tool === 'AskUserQuestion') {
    k.kind = 'pick';
    k.qs = questions(k.input);
    return k.qs ? k : null;
  }
  k.kind = 'let';
  Object.assign(k, plea(tool, k.input));
  if (!o) k.long = true;
  return k;
}

// 回执。Claude Code的是一行JSON，由钩子念给它听；Codex的交给js/codex.js去递
const say = (decision) =>
  JSON.stringify({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision } }) + '\n';
export const yes = (k) => (k?.via ? { yes: 1 } : say({ behavior: 'allow' }));
// 说了为什么，它就照着改；没说，就停下来等你开口，和在终端里点No一样
export const no = (why, k) =>
  k?.via
    ? { no: 1, why: why || '', halt: !why }
    : say(
        why
          ? { behavior: 'deny', message: `这一步我没有批准。${why}` }
          : { behavior: 'deny', message: '这一步我没有批准。', interrupt: true },
      );
// picks：每一问挑了哪几条（第几个）；own：自己写的话，写了就算它
export function answer(k, picks, own = []) {
  const answers = {};
  // Codex按题号收。自己写的那句，和在终端里写备注是同一个格式
  if (k.via) {
    k.qs.forEach((q, i) => {
      const w = (own[i] || '').trim();
      answers[q.id] = {
        answers: w ? ['None of the above', 'user_note: ' + w] : [...(picks[i] || [])].map((j) => q.opts[j].key),
      };
    });
    return { answers };
  }
  k.qs.forEach((q, i) => {
    const w = (own[i] || '').trim();
    answers[q.key] =
      w ||
      [...(picks[i] || [])]
        .sort((a, b) => a - b)
        .map((j) => q.opts[j].key)
        .join(', ');
  });
  return say({ behavior: 'allow', updatedInput: { ...k.input, answers } });
}

// ── 答卷 ──
// 圈了哪几条，写了什么，翻到第几问。立轴和车窗用的是同一张
export class Sheet {
  constructor(k) {
    this.k = k;
    this.i = 0;
    this.picks = k.qs.map(() => new Set());
    this.own = k.qs.map(() => '');
  }
  get q() {
    return this.k.qs[this.i];
  }
  get set() {
    return this.picks[this.i];
  }
  get last() {
    return this.i === this.k.qs.length - 1;
  }
  // 圈一条。单选换成它，再点一下就收回；多选一条一条添
  tap(j) {
    const S = this.set,
      had = S.has(j);
    if (!this.q.opts[j]) return false;
    if (!this.q.multi) S.clear();
    had ? S.delete(j) : S.add(j);
    if (!had) this.own[this.i] = '';
    return !had;
  }
  // 都不合适，自己写
  write(t) {
    this.own[this.i] = t;
    if (t) this.set.clear();
  }
  get full() {
    return this.set.size > 0 || !!this.own[this.i];
  }
  turn(d) {
    this.i = Math.max(0, Math.min(this.k.qs.length - 1, this.i + d));
  }
  get json() {
    return answer(this.k, this.picks, this.own);
  }
}

// ── 钩子 ──
// 放在E席自己的文件夹里，settings.json里只有一行，找不着它就当没这回事。
// 只在有人看着的终端会话里等。没人看着的、子代理来问的，立刻放手：不然那边会一直卡着，终端里也不弹框
export const HOOK = String.raw`#!/bin/sh
# E席：Claude Code停下来问你时，把那一问放进信箱，等着E席递回答案。
# E席没开、不该这儿答、你先在终端里答了，都会悄悄走开，终端里的框不受影响。
D=$(cd "$(dirname "$0")" 2>/dev/null && pwd)/ask
[ "$CLAUDE_CODE_ENTRYPOINT" = cli ] && [ "$CLAUDE_CODE_SESSION_ATTENDED" != 0 ] || exit 0
on=$(cat "$D/on" 2>/dev/null) && [ -n "$on" ] && kill -0 "$on" 2>/dev/null || exit 0
umask 077
n=$$-$(date +%s) c=
bye() { trap - TERM INT HUP; [ -n "$c" ] && kill "$c" 2>/dev/null; rm -f "$D/$n".*; exit 0; }
trap bye TERM INT HUP
cat >"$D/$n.tmp" || bye
grep -q '"agent_id":"\|"tool_name":"ExitPlanMode"' "$D/$n.tmp" && bye
mkfifo "$D/$n.say" || bye
cat "$D/$n.say" & c=$!
mv "$D/$n.tmp" "$D/$n.ask" || bye
i=0
while [ -e "$D/$n.ask" ]; do i=$((i + 1)); [ $i -gt 40 ] && bye; sleep 0.2; done
wait "$c"
c=
bye
`;
export const LINE = (dir) => `f="${dir.replace(/^~/, '$HOME')}/ask.sh"; [ ! -f "$f" ] || exec sh "$f"`;
const mine = (h) => /eseat\/ask\.sh/.test(h?.command || '');
// 设置里挂上了没有
export const hooked = (o) =>
  !!o?.hooks?.PermissionRequest?.some?.((g) => Array.isArray(g?.hooks) && g.hooks.some(mine)) && !o.disableAllHooks;
// 挂上、摘下。别人的一概不动
export function hook(o, on, dir) {
  const n = JSON.parse(JSON.stringify(o || {})),
    L = (Array.isArray(n.hooks?.PermissionRequest) ? n.hooks.PermissionRequest : [])
      .map((g) => (Array.isArray(g?.hooks) ? { ...g, hooks: g.hooks.filter((h) => !mine(h)) } : g))
      .filter((g) => !Array.isArray(g?.hooks) || g.hooks.length);
  if (on) L.push({ matcher: '', hooks: [{ type: 'command', command: LINE(dir), timeout: 86400 }] });
  if (L.length) n.hooks = { ...n.hooks, PermissionRequest: L };
  else if (n.hooks) {
    delete n.hooks.PermissionRequest;
    if (!Object.keys(n.hooks).length) delete n.hooks;
  }
  return n;
}
