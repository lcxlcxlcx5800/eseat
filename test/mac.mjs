// 用真实进程和真实文件扮演"装好之后的Mac窗口"：照desktop.d.ts的形状实现一遍
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { TMP } from './env.mjs';
export const HOME = path.join(TMP, 'home'),
  calls = path.join(TMP, 'calls.txt');
const BIN = fileURLToPath(new URL('./bin', import.meta.url));
const X = (p) => (p.startsWith('~/') ? path.join(HOME, p.slice(2)) : p);
export async function install(ctx, page, st) {
  st.log = [];
  st.at = { x: 900, y: 420 }; // 窗口现在在哪儿
  const P = new Map();
  await ctx.exposeBinding('__h', async (src, op, ...a) => {
    if (op === 'spawn') {
      const [id, cmd, args, o] = a;
      const pg = src.page;
      let c = cmd,
        ar = args || [];
      if (
        ['/usr/bin/pbcopy', '/usr/bin/afplay', '/usr/sbin/lsof', '/usr/bin/open', '/bin/ps'].includes(cmd) ||
        /say -v|sbin\/lsof/.test(ar.join(' '))
      ) {
        fs.appendFileSync(calls, `${cmd} ${JSON.stringify(ar).slice(0, 200)}\n`);
        if (cmd === '/usr/bin/pbcopy') {
          P.set(id, { pb: '' });
          return 1;
        }
        setTimeout(
          () =>
            pg
              .evaluate(
                ([i, d]) => {
                  window.__on(i, 'out', d);
                  window.__on(i, 'close', 0);
                },
                [id, (st.fake || {})[/sbin\/lsof/.test(ar.join(' ')) ? '/usr/sbin/lsof' : cmd] || ''],
              )
              .catch(() => {}),
          20,
        );
        return 1;
      }
      if (cmd === '/bin/zsh') {
        c = '/bin/bash';
        ar = ar.map((x) => (x === '-lc' ? '-c' : x));
      }
      const p = spawn(c, ar, {
        env: { ...process.env, ...(o?.env || {}), HOME, ESEAT_TMP: TMP, PATH: BIN + ':' + process.env.PATH },
      });
      P.set(id, p);
      const send = (k, d) =>
        pg.evaluate(([i, k, d]) => window.__on && window.__on(i, k, d), [id, k, d]).catch(() => {});
      p.stdin.on('error', () => {}); // 它已经走了，还在往里写：真机上也只是写不进去
      p.stdout.setEncoding('utf8');
      p.stderr.setEncoding('utf8');
      p.stdout.on('data', (d) => send('out', d));
      p.stderr.on('data', (d) => send('err', d));
      p.on('error', (e) => send('error', e.message));
      p.on('close', (c) => send('close', c));
      st.procs = P;
      return p.pid;
    }
    if (op === 'stdin') {
      const p = P.get(a[0]);
      if (p?.pb !== undefined) p.pb += a[1];
      else p?.stdin.write(a[1]);
      return;
    }
    if (op === 'end') {
      const p = P.get(a[0]);
      if (p?.pb !== undefined) {
        st.clip = p.pb;
        src.page.evaluate((i) => window.__on(i, 'close', 0), a[0]);
      } else p?.stdin.end();
      return;
    }
    if (op === 'kill') {
      P.get(a[0])?.kill?.(a[1] || 'SIGTERM');
      return;
    }
    if (op === 'fs') {
      const [f, ...r] = a;
      try {
        if (f === 'readFile') return { v: fs.readFileSync(X(r[0]), r[1] || 'utf8') };
        if (f === 'writeFile') {
          fs.writeFileSync(X(r[0]), typeof r[1] === 'object' ? Buffer.from(Object.values(r[1])) : r[1]);
          return {};
        }
        if (f === 'mkdir') {
          fs.mkdirSync(X(r[0]), { recursive: true });
          return {};
        }
        if (f === 'exists') return { v: fs.existsSync(X(r[0])) };
      } catch (e) {
        return { e: `${e.code}: ${e.message}` };
      }
    }
    if (op === 'perm') return st.perm;
    if (op === 'ask') {
      for (const k of a[0])
        if (st.perm[k] === 'prompt') st.perm[k] = (st.deny || []).includes(k) ? 'denied' : 'granted';
      st.log.push('ask ' + a[0].join(','));
      return st.perm;
    }
    if (op === 'bounds') return st.at;
    if (op === 'getOptions') return { options: st.opt || {}, applied: st.applied || {} };
    if (op === 'setOptions') {
      st.log.push('setOptions ' + JSON.stringify(a[0]));
      const same = JSON.stringify(st.applied) === JSON.stringify(a[0]);
      st.opt = st.applied = a[0];
      if (!same) {
        st.reloads = (st.reloads || 0) + 1;
        setTimeout(async () => {
          await src.page.setViewportSize({ width: a[0].width, height: a[0].height });
          await src.page.reload();
        }, 60);
      }
      return { applied: 'now', reloading: !same, options: a[0] };
    }
    if (op === 'place') {
      st.log.push('place ' + JSON.stringify(a[0]));
      if (a[0].x !== undefined) st.at = { x: a[0].x, y: a[0].y };
      await src.page.setViewportSize({ width: a[0].width || 600, height: a[0].height || 400 });
      await src.page.evaluate((a) => (window.__at = a), st.at);
      if (st.mouse) await src.page.mouse.move(st.mouse[0] - st.at.x, st.mouse[1] - st.at.y); // 窗口动了，鼠标在屏幕上没动
      return { width: a[0].width, height: a[0].height };
    }
    st.log.push(op + ' ' + JSON.stringify(a).slice(0, 1500));
    return true;
  });
  await desktop(page);
}
// 一页里的那套“desktop”。另开一扇窗（票夹、设置）也用得上
export async function desktop(page) {
  await page.addInitScript((HOME) => {
    for (const [k, v] of [
      ['availWidth', 1512],
      ['availHeight', 920],
      ['availLeft', 0],
      ['availTop', 25],
    ])
      Object.defineProperty(screen, k, { get: () => v, configurable: true });
    for (const k of ['x', 'y'])
      Object.defineProperty(MouseEvent.prototype, 'screen' + k.toUpperCase(), {
        get() {
          return this['client' + k.toUpperCase()] + (window.__at?.[k] || 0);
        },
      });
    const H = (...a) => window.__h(...a),
      subs = new Map();
    let n = 0;
    window.__on = (id, k, d) => {
      const s = subs.get(id);
      if (!s) return;
      if (k === 'out') s.out.forEach((f) => f(d));
      else if (k === 'err') s.err.forEach((f) => f(d));
      else if (k === 'error') s.error.forEach((f) => f(new Error(d)));
      else {
        s.exit.forEach((f) => f(d, null));
        s.close.forEach((f) => f(d, null));
      }
    };
    const fsx =
        (f) =>
        async (...r) => {
          const o = await H('fs', f, ...r);
          if (o.e) throw new Error(o.e);
          return o.v;
        },
      D = {
        permissions: {
          state: async (k) => {
            const p = await H('perm');
            return k ? p[k] : p;
          },
          request: (l) => H('ask', l),
          manage: () => H('manage'),
        },
        window: {
          getOptions: () => H('getOptions'),
          setOptions: (o) => H('setOptions', o),
          place: (o) => H('place', o),
          getBounds: async () => ({ ...(await H('bounds')), width: innerWidth, height: innerHeight }),
          setBounds: (b) => H('place', b),
          show: () => H('show'),
          hide: () => H('hide'),
          setVisibleOnAllWorkspaces: (v, o) => H('spaces', v, !!o?.visibleOnFullScreen),
        },
        screen: {
          getAllDisplays: async () => [
            {
              id: 1,
              primary: true,
              label: '内建显示器',
              bounds: { x: 0, y: 0, width: 1728, height: 1117 },
              workArea: { x: 0, y: 33, width: 1728, height: 1000 },
            },
          ],
        },
        os: { platform: async () => 'darwin', homedir: async () => HOME },
        fs: { readFile: fsx('readFile'), writeFile: fsx('writeFile'), mkdir: fsx('mkdir'), exists: fsx('exists') },
        shell: { showItemInFolder: (p) => H('reveal', p) },
        childProcess: {
          spawn: (cmd, args, o) => {
            const id = Date.now() + '-' + n++,
              s = { out: [], err: [], error: [], exit: [], close: [] };
            subs.set(id, s);
            const started = H('spawn', id, cmd, args, o);
            return {
              pid: started,
              stdout: { on: (e, f) => s.out.push(f) },
              stderr: { on: (e, f) => s.err.push(f) },
              stdin: {
                write: async (d) => {
                  await started;
                  return H('stdin', id, d);
                },
                end: async () => {
                  await started;
                  return H('end', id);
                },
              },
              on: (e, f) => s[e].push(f),
              kill: (g) => H('kill', id, g),
            };
          },
        },
        tray: {
          set: (o) => {
            window.__tray = o;
            return H('tray', { ...o, icon: o.icon?.length, menu: o.menu?.map((m) => m.label || '-') });
          },
          remove: () => H('trayOff'),
        },
        app: {
          dock: {
            setIcon: (u) => {
              window.__icon = u;
              return H('dockIcon', u.length);
            },
            setBadge: (t) => H('badge', t),
          },
        },
        globalShortcut: {
          register: async (k, f) => {
            window.__key = f;
            await H('key', k);
            return true;
          },
        },
        notification: { show: (o) => H('notify', o) },
        Menu: {
          popup: (t) =>
            H(
              'popup',
              t.map((m) => m.label || '-'),
            ),
        },
        install: { state: async () => 'installed' },
      };
    window.claude = { use: async (k) => (k === 'desktop' ? D : null) };
  }, HOME);
}
