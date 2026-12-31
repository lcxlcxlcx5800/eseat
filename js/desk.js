// 和这台Mac打交道的部分：权限、窗口、菜单栏、快捷键、读日志的小助手、跳回终端。
import { PERL, PYTHON, LAST_PERL, LAST_PYTHON, last } from './helper.js';
import { Reader, base, own } from './sessions.js';
import { Stubs } from './stubs.js';
import { HOOK, hook, hooked, parse } from './ask.js';
import { WIRE_PERL, WIRE_PYTHON } from './codex.js';
const DIR = '~/Library/Application Support/eseat',
  CC = '~/.claude/settings.json'; // Claude Code自己的设置
const WANT = { c: 'claude', x: 'codex', g: 'antigravity' }, // Orca里各家的叫法
  COMM = { c: /claude|^\d+\.\d+\.\d+/i, x: /codex/i, g: /^agy/i }, // 进程名
  gui = (s) => s.kind === 'g' && /^antigravity(-ide)?$/.test(s.entry); // 开在Antigravity桌面版里的会话
export const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('eseat.' + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('eseat.' + k, JSON.stringify(v));
    } catch {}
  },
};

export const PANE = { w: 620, h: 322 }; // 一倍大小时玻璃的宽高
export class Desk {
  constructor(D) {
    this.D = D;
    this.N = D.native || null; // 独立版App才有的几样
    this.tries = 0;
    this.stubs = new Stubs();
  }
  static async find() {
    try {
      const c = window.claude;
      if (!c?.use) return null;
      return await Promise.race([c.use('desktop'), new Promise((r) => setTimeout(() => r(null), 65000))]);
    } catch {
      return null;
    }
  }
  async can(n) {
    try {
      return await this.D.permissions.state(n);
    } catch {
      return 'unavailable';
    }
  }
  async ask() {
    try {
      return await this.D.permissions.request(['full-access', 'overlay', 'shortcuts', 'menu-bar', 'notifications']);
    } catch (e) {
      return { error: String(e?.message || e) };
    }
  }

  // ── 窗口 ──（无边框透明窗，四周留一圈给窗里漏出来的光）
  static PAD = 46;
  dims(k) {
    return { width: Math.round(PANE.w * k + Desk.PAD * 2), height: Math.round(PANE.h * k + Desk.PAD * 2) };
  }
  async window(top) {
    const o = {
      frame: false,
      transparent: true,
      hasShadow: false,
      alwaysOnTop: !!top,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      dragHeight: 0,
      ...this.dims(1),
    };
    try {
      const g = await this.D.window.getOptions(),
        a = g.applied || {};
      if (a.frame === false && a.transparent && !!a.alwaysOnTop === !!top) return { shell: true };
    } catch {}
    const n = store.get('reloads', []).filter((t) => Date.now() - t < 30000);
    if (n.length >= 3) return { shell: false, why: 'loop' };
    store.set('reloads', [...n, Date.now()]);
    try {
      const r = await this.D.window.setOptions(o);
      return { shell: r.applied === 'now' && !r.reloading, reloading: r.reloading, later: r.applied === 'next_open' };
    } catch (e) {
      return { shell: false, why: String(e?.message || e) };
    }
  }
  async corner() {
    try {
      const b = await this.D.window.getBounds(),
        s = window.screen,
        cx = b.x + b.width / 2 - (s.availLeft || 0),
        cy = b.y + b.height / 2 - (s.availTop || 0);
      return (cy > s.availHeight / 2 ? 'bottom' : 'top') + '_' + (cx > s.availWidth / 2 ? 'right' : 'left');
    } catch {
      return 'bottom_right';
    }
  }
  async size(d, pin) {
    try {
      return await this.D.window.place({ pin: pin || (await this.corner()), ...d });
    } catch {
      return null;
    }
  }
  async perch(k) {
    // 回到上次放的位置；第一次停在右下角
    const d = this.dims(k),
      at = store.get('at', null);
    if (at) {
      let ok = true;
      try {
        const L = await this.D.screen.getAllDisplays();
        ok = L.some(
          (s) =>
            at.x < s.workArea.x + s.workArea.width - 80 &&
            at.x + d.width > s.workArea.x + 80 &&
            at.y < s.workArea.y + s.workArea.height - 60 &&
            at.y >= s.workArea.y - 30,
        );
      } catch {}
      if (ok) {
        try {
          await this.D.window.setBounds({ x: at.x, y: at.y, ...d });
          return;
        } catch {}
      }
    }
    try {
      await this.D.window.place({ anchor: 'bottom_right', margin: 0, ...d });
    } catch {}
  }
  // 直接送到屏幕的哪个角
  async park(k, at) {
    try {
      await this.D.window.place({ anchor: at, margin: 0, ...this.dims(k) });
    } catch {}
    await this.remember();
  }
  // 抓住玻璃拖着走。独立版由本机挪；装在Claude里的，自己跟着鼠标，前一步挪完了才挪下一步
  async carry(e) {
    if (this.N) return this.N.drag();
    const x = e.screenX,
      y = e.screenY;
    let b = null,
      to = null,
      busy = false;
    const go = async () => {
        if (busy || !to || !b) return;
        busy = true;
        const [dx, dy] = to;
        to = null;
        await this.D.window.setBounds({ ...b, x: b.x + dx, y: b.y + dy }).catch(() => {});
        busy = false;
        go();
      },
      move = (e) => {
        to = [Math.round(e.screenX - x), Math.round(e.screenY - y)];
        go();
      },
      end = () => {
        removeEventListener('pointermove', move, true);
        for (const k of ['pointerup', 'pointercancel']) removeEventListener(k, end, true);
        setTimeout(() => this.remember(), 300);
      };
    addEventListener('pointermove', move, true);
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, end, true);
    b = await this.D.window.getBounds().catch(() => null);
    go();
  }
  async remember() {
    try {
      const b = await this.D.window.getBounds(),
        a = store.get('at', null);
      if (b.width > 100 && (!a || a.x !== b.x || a.y !== b.y)) store.set('at', { x: b.x, y: b.y });
    } catch {}
  }
  spaces(on, full = false) {
    this.D.window.setVisibleOnAllWorkspaces(!!on, { visibleOnFullScreen: full }).catch(() => {});
  }
  // 名签架：窗口贴着屏幕顶边，横向以fx为中心。告诉页面菜单栏多高、中心挪了多少、两边还有多少地方
  async strip(w, h, fx, id) {
    if (!this.scr || Date.now() - this.scrAt > 4000) {
      try {
        this.scr = await this.D.screen.getAllDisplays();
        this.scrAt = Date.now();
      } catch {}
    }
    const L = this.scr || [],
      d = L.find((x) => x.id === id) || L.find((x) => x.primary) || L[0],
      W = d?.workArea || { x: 0, y: 25, width: screen.availWidth, height: screen.availHeight },
      B = d?.bounds || { x: W.x, y: 0, width: W.width, height: W.y + W.height };
    h = Math.min(Math.round(h), B.height - 6);
    let cx = B.x + B.width * fx,
      x,
      at;
    if (w.l) {
      // 流苏那一点左右各多宽，到屏幕边上为止
      cx = Math.round(cx);
      at = Math.min(w.l, cx - B.x);
      x = cx - at;
      w = at + Math.min(w.r, B.x + B.width - cx);
    } else {
      w = Math.min(Math.round(w), B.width);
      x = Math.round(Math.max(B.x, Math.min(B.x + B.width - w, cx - w / 2)));
    }
    let y = B.y;
    try {
      await this.D.window.setBounds({ x, y, width: w, height: h });
      y = (await this.D.window.getBounds()).y ?? y;
    } catch {}
    return {
      mb: Math.max(0, W.y - y),
      at,
      off: cx - (x + w / 2),
      free: [B.x - cx, B.x + B.width - cx],
      tall: B.height,
      wide: B.width,
    };
  }
  show() {
    return this.D.window.show().catch(() => {});
  }
  hide() {
    return this.D.window.hide().catch(() => {});
  }
  manage() {
    return this.D.permissions.manage().catch(() => {});
  }
  icon(url) {
    this.D.app?.dock?.setIcon(url).catch(() => {});
  }
  badge(t) {
    this.D.app?.dock?.setBadge(t).catch(() => {});
  }
  async tray(o) {
    try {
      await this.D.tray.set(o);
      return true;
    } catch {
      return false;
    }
  }
  async key(acc, fn) {
    try {
      return await this.D.globalShortcut.register(acc, fn);
    } catch {
      return false;
    }
  }
  say(body, id) {
    this.D.notification?.show({ body: String(body).slice(0, 290), ...(this.N ? { id } : {}) }).catch(() => {});
  }
  menu(t) {
    return this.D.Menu.popup(t).catch(() => {});
  }

  // ── 命令 ──
  run(cmd, args = [], ms = 8000) {
    return new Promise((res) => {
      let out = '',
        err = '',
        end = false;
      const fin = (code) => {
        if (!end) {
          end = true;
          clearTimeout(T);
          res({ code, out, err });
        }
      };
      const T = setTimeout(() => {
        try {
          p.kill('SIGTERM');
        } catch {}
        fin(-1);
      }, ms);
      let p;
      try {
        p = this.D.childProcess.spawn(cmd, args);
        p.stdout.on('data', (c) => (out += c));
        p.stderr.on('data', (c) => (err += c));
        p.on('error', (e) => {
          err += e?.message || e;
          fin(-2);
        });
        p.on('close', (c) => fin(c ?? 0));
      } catch (e) {
        err = String(e);
        fin(-3);
      }
    });
  }
  sh(script, ...args) {
    return this.run('/bin/zsh', ['-lc', script, '_', ...args]);
  }

  // ── 历史票根：存在本机，日志被清掉后票根还在 ──
  async loadHistory() {
    try {
      await this.D.fs.mkdir(DIR, { recursive: true });
    } catch {}
    try {
      const j = JSON.parse(await this.D.fs.readFile(DIR + '/stubs.json', 'utf8'));
      for (const t of j.stubs || []) this.stubs.put(own(t.path), t);
      if (!(j.v > 1)) await this._again((j.stubs || []).filter((t) => t.stops?.length > 1).map((t) => t.path));
    } catch {}
  }
  // 1.9.3以前记的，走了好几轮的那些车，灯都算在头一回改它的那一轮。日志还在的，忘掉读过，好好重记一张
  async _again(paths) {
    const P = new Set(paths),
      f = DIR + '/skip.tsv',
      s = await this.D.fs.readFile(f, 'utf8');
    if (P.size)
      await this.D.fs.writeFile(
        f,
        s
          .split('\n')
          .filter((l) => !P.has(l.split('\t')[0]))
          .join('\n'),
        'utf8',
      );
  }
  // 从头再读一遍这一个月的：忘掉哪些读过
  afresh() {
    return this.D.fs.writeFile(DIR + '/skip.tsv', '', 'utf8').catch(() => {});
  }
  saveHistory(note) {
    clearTimeout(this._sv);
    this._sv = setTimeout(async () => {
      try {
        note();
        const [a, b] = this.stubs.text();
        await this.D.fs.writeFile(DIR + '/stubs.json', a, 'utf8');
        await this.D.fs.writeFile(DIR + '/skip.tsv', b, 'utf8');
      } catch (e) {
        console.warn('save', e);
      }
    }, 2500);
  }

  // ── 在这儿替你答 ──
  // Claude Code的设置里挂上那个钩子没有。没有这个文件、读不懂，都算没有
  async bonded() {
    try {
      return hooked(parse(await this.D.fs.readFile(CC, 'utf8')));
    } catch {
      return false;
    }
  }
  // 挂上、摘下。只添减自己那一条，别的原样留着；读不懂的文件不碰；改之前留一份底
  async bond(on) {
    const F = this.D.fs,
      sorry = (t) => ({ ok: false, t });
    try {
      let raw = '';
      if (await F.exists(CC)) raw = await F.readFile(CC, 'utf8');
      else if (!on) return { ok: true };
      else if (!(await F.exists('~/.claude'))) return sorry('没找到Claude Code的文件夹，它开过一回再来');
      const o = raw.trim() ? parse(raw) : {};
      if (!o || typeof o !== 'object' || Array.isArray(o)) return sorry('它的设置文件写得有点怪，读不懂，没敢动');
      if (on && o.disableAllHooks) return sorry('你在Claude Code里把钩子都关了，得先在那边打开');
      await F.mkdir(DIR);
      if (on) await F.writeFile(DIR + '/ask.sh', HOOK, 'utf8');
      const n = JSON.stringify(hook(o, on, DIR), null, /^\s*\{\s*\n([ \t]+)/.exec(raw)?.[1] || 2) + '\n';
      if (raw) await F.writeFile(DIR + '/claude-settings.bak', raw, 'utf8');
      await F.writeFile(DIR + '/claude-settings.new', n, 'utf8');
      // 它可能是别处的一个链接，也可能有自己的权限，所以照着原来的换进去
      const r = await this.run('/bin/sh', [
        '-c',
        'umask 077; f=$(readlink -f "$1" 2>/dev/null || echo "$1"); t="$f.eseat"; if [ -e "$f" ]; then cp -p "$f" "$t"; else : >"$t"; fi && cat "$2" >"$t" && mv -f "$t" "$f" && rm -f "$2"',
        '_',
        this.home + CC.slice(1),
        this.home + DIR.slice(1) + '/claude-settings.new',
      ]);
      if (r.code !== 0 || (await this.bonded()) !== !!on) return sorry('没能写进它的设置，什么都没变');
      return { ok: true };
    } catch {
      return sorry('没能写进它的设置，什么都没变');
    }
  }
  // 装过的，每次打开把钩子那一小段换成新的
  async rebond() {
    const on = await this.bonded();
    if (on) await this.D.fs.writeFile(DIR + '/ask.sh', HOOK, 'utf8').catch(() => {});
    return on;
  }
  // 回执放进信箱，小助手会递过去。空的就是放它走
  reply(id, json = '\n') {
    return this.D.fs.writeFile(`${DIR}/ask/${id}.do`, json, 'utf8');
  }

  // 连Codex的那根线，js/codex.js里用
  wire(lang) {
    const P = this.D.childProcess;
    return lang === 'perl'
      ? P.spawn('/usr/bin/perl', ['-e', WIRE_PERL])
      : P.spawn('/usr/bin/env', ['python3', '-c', WIRE_PYTHON]);
  }

  // ── 读日志 ──
  async start(cb, days = 30) {
    let home = '';
    try {
      home = await this.D.os.homedir();
    } catch {}
    this.home = home;
    const skip = home ? home + DIR.slice(1) + '/skip.tsv' : '',
      box = home && cb.free ? home + DIR.slice(1) + '/ask' : ''; // 信箱只归一扇窗管
    const go = (kind) => {
      const rd = (this.reader = new Reader(cb));
      let first = Date.now(),
        any = false,
        err = '';
      const a =
        kind === 'perl'
          ? ['-n', '10', '/usr/bin/perl', '-e', PERL, String(days), skip, '', box]
          : ['-n', '10', '/usr/bin/env', 'python3', '-c', PYTHON, String(days), skip, '', box];
      let p;
      try {
        p = this.D.childProcess.spawn('/usr/bin/nice', a);
      } catch (e) {
        cb.fail && cb.fail(String(e));
        return;
      }
      this.proc = p;
      rd.beat = Date.now();
      p.stdout.on('data', (c) => {
        any = true;
        rd.push(c);
      });
      p.stderr.on('data', (c) => {
        err += c;
      });
      const over = (m) => {
        if (this.proc !== p) return;
        this.proc = null;
        if (!any && kind === 'perl') return go('python');
        if (!any && Date.now() - first < 4000) {
          cb.fail && cb.fail(err || m || '小助手没能启动');
          return;
        }
        if (Date.now() - first > 600e3) this.tries = 0; // 好好跑过十分钟的，不算接连失败
        if (this.tries++ < 6)
          setTimeout(() => {
            cb.restart && cb.restart();
            go(kind);
          }, 3000 * this.tries);
      };
      p.on('error', (e) => over(String(e?.message || e)));
      p.on('close', () => over(''));
    };
    go('perl');
    addEventListener('pagehide', () => {
      try {
        this.proc?.kill('SIGTERM');
      } catch {}
    });
  }

  // 它最后说的那一整段，去日志末尾取一回，不留底
  async whole(s) {
    const r = await this.run('/usr/bin/perl', ['-e', LAST_PERL, s.kind, s.path]);
    if (r.code === 0) return last(r.out);
    return last((await this.run('/usr/bin/env', ['python3', '-c', LAST_PYTHON, s.kind, s.path])).out);
  }

  // ── 去那个会话 ──先问Orca，再按进程找它的终端
  async terminals() {
    const o = await this.sh('command -v orca >/dev/null 2>&1 && orca terminal list --json');
    if (o.code !== 0) return [];
    try {
      const j = JSON.parse(o.out.slice(o.out.indexOf('{')));
      return (j.result || j).terminals || [];
    } catch {
      return [];
    }
  }
  score(s, t) {
    const p = t.worktreePath || '',
      w = `${t.title || ''} ${t.paneTitle || ''} ${t.preview || ''}`.toLowerCase(),
      name = (s.name || s.ai || '').toLowerCase();
    let n = p && p === s.cwd ? 50 : p && s.cwd.startsWith(p + '/') ? 40 : 0;
    if (!n) return 0;
    if (name && w.includes(name)) n += 60;
    if (String(t.agentIdentity || '').includes(WANT[s.kind])) n += 20;
    if (t.lastOutputAt) n += Math.max(0, 10 - Math.abs(t.lastOutputAt - s.last) / 60000);
    if (t.connected === false) n -= 30;
    return n;
  }
  async jump(s) {
    if (gui(s)) {
      for (const a of s.entry.endsWith('ide') ? ['Antigravity IDE', 'Antigravity'] : ['Antigravity'])
        if ((await this.run('/usr/bin/open', ['-a', a])).code === 0) return { ok: true, where: a };
      return { ok: false };
    }
    const b = (await this.terminals())
      .map((t) => [this.score(s, t), t])
      .filter((x) => x[0] >= 40)
      .sort((a, b) => b[0] - a[0])[0];
    if (b) {
      const r = await this.sh('orca terminal switch --terminal "$1" --json; open -a Orca', b[1].handle);
      if (r.code === 0) return { ok: true, where: 'Orca' };
    }
    const app = await this.host(s);
    if (app) {
      const r = await this.run('/usr/bin/open', [app]);
      if (r.code === 0) return { ok: true, where: base(app).replace(/\.app$/, '') };
    }
    return { ok: false };
  }
  // 把写在窗上的字寄给它。只有能唯一认出是哪一个终端才寄，认不准宁可不寄
  async send(s, text, peers = 1) {
    const want = WANT[s.kind],
      C = (await this.terminals()).filter(
        (t) =>
          t.connected !== false &&
          t.writable !== false &&
          String(t.agentIdentity || '').includes(want) &&
          t.worktreePath &&
          (t.worktreePath === s.cwd || s.cwd.startsWith(t.worktreePath + '/')),
      ),
      nz = (x) =>
        String(x || '')
          .toLowerCase()
          .replace(/[\s│┃|]+/g, '');
    let hit = C.length === 1 && peers <= 1 ? C[0] : null;
    if (!hit && C.length) {
      const name = nz(s.name || s.ai),
        fin = nz(s.turns[s.turns.length - 1]?.final),
        bits = [];
      for (let i = 0; i + 12 <= fin.length; i += 6) bits.push(fin.slice(i, i + 12));
      const M = C.filter((t) => {
        const w = nz(`${t.title} ${t.paneTitle} ${t.preview}`);
        return (name.length > 1 && w.includes(name)) || bits.some((b) => w.includes(b));
      });
      if (M.length === 1) hit = M[0];
    }
    if (hit) {
      const r = await this.sh(
        'orca terminal send --terminal "$1" --text "$2" --enter --json',
        hit.handle,
        text.replace(/^-/, ' -'),
      );
      if (r.code === 0) return { ok: true };
      if (/agent_prompt_blocked/.test(r.out + r.err)) return { ok: false, why: 'blocked' };
    }
    return { ok: false, why: C.length > 1 ? 'many' : 'none' };
  }
  // 这台Mac上每个进程的所在文件夹；拿不到就返回null。
  // agy跑着的时候一直占着自己那个会话的锁文件，正好认出哪个进程是哪个会话；带-p的是别的程序叫它跑的，没人在等。
  // Codex退了界面，后台那个app-server还留着，停在头一回开它的文件夹里，那不算有会话开着
  async procs() {
    const l = await this.run(
        '/bin/sh',
        [
          '-c',
          `u="$(id -u)"; /usr/sbin/lsof -w -a -d cwd -u "$u" -Fpcn; /usr/sbin/lsof -w -a -c agy -u "$u" -Fpn | grep -E '^p|/presence/' | sed 's/^/@/'; /bin/ps -axo pid=,args= | grep -E '(^|/| )(agy |codex .*app-server)' | sed 's/^ */#/'`,
        ],
        12000,
      ),
      M = new Map();
    let p = null;
    for (const x of l.out.split('\n')) {
      if (x[0] === 'p') M.set(+x.slice(1), (p = { pid: +x.slice(1), comm: '', cwd: '', conv: [] }));
      else if (x[0] === '@') {
        if (x[1] === 'p') p = M.get(+x.slice(2));
        else p?.conv.push((x.match(/\/presence\/([^/]+)\.lock$/) || [])[1]);
      } else if (x[0] === '#') {
        const q = M.get(parseInt(x.slice(1)));
        if (!q) continue;
        if (/codex .*app-server/.test(x)) q.srv = /unix:|daemon/.test(x);
        else q.print = / (-p|--print|--prompt)( |=|$)/.test(x);
      } else if (p && x[0] === 'c') p.comm = x.slice(1);
      else if (p && x[0] === 'n') p.cwd = x.slice(1);
    }
    return M.size ? [...M.values()] : null;
  }
  async host(s) {
    const P = (await this.procs()) || [],
      L = P.filter((p) => p.cwd === s.cwd && !p.srv),
      hit =
        (s.kind === 'g' && P.find((p) => p.conv.includes(s.sid))) ||
        L.find((p) => COMM[s.kind].test(p.comm)) ||
        L.find((p) => /^node/.test(p.comm)) ||
        L[0];
    if (!hit) return null;
    const ps = await this.run('/bin/ps', ['-axo', 'pid=,ppid=,comm=']),
      M = new Map();
    for (const x of ps.out.split('\n')) {
      const m = x.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/);
      if (m) M.set(+m[1], [+m[2], m[3]]);
    }
    for (let i = 0, p = hit.pid; i < 14 && M.has(p); i++) {
      const [pp, c] = M.get(p),
        m = c.match(/^(.*?\.app)\/Contents\//);
      if (m) return m[1];
      p = pp;
    }
    return null;
  }
  resume(t) {
    if (gui(t)) return 'open -a Antigravity';
    const q = (s) => "'" + String(s).replace(/'/g, "'\\''") + "'",
      go = { c: 'claude --resume', x: 'codex resume', g: 'agy --conversation' }[t.kind];
    return `cd ${q(t.cwd)} && ${go} ${t.sid || t.id}`;
  }
  copy(t) {
    return new Promise((r) => {
      try {
        const p = this.D.childProcess.spawn('/usr/bin/pbcopy', [], {
          env: { LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
        });
        p.on('close', (c) => r(c === 0));
        p.on('error', () => r(false));
        p.stdin
          .write(t)
          .then(() => p.stdin.end())
          .catch(() => r(false));
      } catch {
        r(false);
      }
    });
  }
  speak(t) {
    return this.run('/bin/sh', ['-c', '/usr/bin/say -v Tingting "$1" 2>/dev/null || /usr/bin/say "$1"', '_', t], 15000);
  }
  reveal(p) {
    this.D.shell.showItemInFolder(p).catch(() => {});
  }
  // 存成图片，放进“图片”里的E席文件夹，存完指给你看
  async keep(c, name) {
    const dir = '~/Pictures/E席';
    try {
      const b = await new Promise((r) => c.toBlob(r));
      await this.D.fs.mkdir(dir, { recursive: true });
      await this.D.fs.writeFile(`${dir}/${name}`, new Uint8Array(await b.arrayBuffer()));
      this.reveal(`${dir}/${name}`.replace('~', this.home || '~'));
      return true;
    } catch (e) {
      console.warn(e);
      return false;
    }
  }
  // 没被点过的页面不许出声时，借系统播放器响一声
  // 旋律算一回就存下来，往后直接放。make：没存过才现算
  async play(make, name) {
    try {
      const f = `${DIR}/chime-${name}.wav`;
      if (!(await this.D.fs.exists(f))) await this.D.fs.writeFile(f, await make());
      this.run('/usr/bin/afplay', [f.replace('~', this.home || '')], 9000);
    } catch {}
  }
}

// 菜单栏：一小块玻璃，里面一轮月；有人等你时，月下多一把伞。三个样子各画一次就够
const trays = {},
  READ = { willReadFrequently: true }; // 画完要读回来的，都画在内存里：macOS 27上从显卡读，时常读不回来
export const trayIcon = (state) => (trays[state] ??= paintTray(state));
function paintTray(state) {
  const c = Object.assign(document.createElement('canvas'), { width: 44, height: 44 }),
    g = c.getContext('2d', READ);
  g.lineWidth = 3;
  g.strokeStyle = g.fillStyle = '#000';
  g.beginPath();
  g.roundRect(3.5, 9.5, 37, 25, 8.5);
  g.stroke();
  g.save();
  g.beginPath();
  g.roundRect(5, 11, 34, 22, 7);
  g.clip();
  if (state === 'wait') {
    g.beginPath();
    g.moveTo(10, 23);
    g.quadraticCurveTo(22, 9.5, 34, 23);
    g.closePath();
    g.fill();
    g.fillRect(21, 21, 2.2, 13);
  } else {
    g.globalAlpha = state === 'run' ? 1 : 0.45;
    g.beginPath();
    g.moveTo(2, 35);
    g.lineTo(15, 21);
    g.lineTo(20, 26);
    g.lineTo(27, 18.5);
    g.lineTo(43, 35);
    g.closePath();
    g.fill();
    g.beginPath();
    g.arc(13, 16.4, 2.7, 0, 7);
    g.fill();
  }
  g.restore();
  return c.toDataURL('image/png');
}
export async function dockIcon(img) {
  // 程序坞：从实时画面里截一格当图标
  const S = 256,
    c = Object.assign(document.createElement('canvas'), { width: S, height: S }),
    g = c.getContext('2d', READ);
  g.beginPath();
  g.roundRect(20, 20, 216, 216, 50);
  g.save();
  g.clip();
  if (img) {
    const h = img.naturalHeight || img.height,
      w = img.naturalWidth || img.width,
      q = Math.min(w, h);
    g.drawImage(img, (w - q) / 2, (h - q) / 2, q, q, 20, 20, 216, 216);
  } else {
    g.fillStyle = '#1c3158';
    g.fillRect(0, 0, S, S);
  }
  g.restore();
  g.lineWidth = 3;
  g.strokeStyle = '#c9a765';
  g.beginPath();
  g.roundRect(21.5, 21.5, 213, 213, 48.5);
  g.stroke();
  for (const q of [0.92, 0.8, 0.65]) {
    const u = c.toDataURL('image/png', q);
    if (u.length < 340000) return u;
  }
  return c.toDataURL('image/png');
}
