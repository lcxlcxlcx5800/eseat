// 独立版的App里，页面还是找window.claude要“desktop”。这里照同样的形状接到本机，多出来的几样放在native里。
(() => {
  const H = window.webkit?.messageHandlers?.eseat;
  if (!H) return;
  try {
    localStorage.setItem('eseat.app', '1');
  } catch {}
  const call = (op, ...a) =>
      H.postMessage({ op, a }).catch((e) => {
        throw new Error(String(e?.message || e));
      }),
    subs = new Map(), // 正在跑的命令
    fns = new Map(), // 菜单项和快捷键点下去要做的事
    hear = {}; // 本机主动告诉页面的事
  // 几扇窗的命令、菜单项，在本机那边放在同一张表里。各带一个自己的前缀，不然桌面那扇数到主窗读日志的那个号，就把它顶掉了
  const me = Math.random().toString(36).slice(2, 8) + '-';
  let n = 0,
    top = true,
    early = null; // 页面还没准备好的时候就有链接要开，先记着
  const keep = (f) => {
    const id = 'f' + me + ++n;
    fns.set(id, f);
    if (fns.size > 6000) for (const k of [...fns.keys()].slice(0, 3000)) if (!k.startsWith('key')) fns.delete(k);
    return id;
  };
  const menu = (t) =>
    (t || []).map((m) => ({
      label: m.label || '',
      type: m.type || 'normal',
      checked: !!m.checked,
      enabled: m.enabled !== false,
      ...(m.key ? { key: m.key } : {}),
      ...(m.submenu ? { submenu: menu(m.submenu) } : m.click ? { id: keep(m.click) } : {}),
    }));

  // 这扇窗不是当前窗口时，网页收不到鼠标移动。本机看着鼠标，替它补上
  let path = [],
    over = null,
    lx = 0,
    ly = 0,
    at = null; // 在屏幕上的哪儿。窗口自己会挪、会伸缩，屏幕上的位置才说得清鼠标动没动
  const fire = (t, type, x, y, s) =>
    t.dispatchEvent(
      new PointerEvent(type, {
        clientX: x,
        clientY: y,
        screenX: s[0],
        screenY: s[1],
        movementX: at ? s[0] - at[0] : 0,
        movementY: at ? s[1] - at[1] : 0,
        bubbles: !/enter|leave/.test(type),
        cancelable: true,
        composed: true,
        pointerType: 'mouse',
        pointerId: 1,
        isPrimary: true,
      }),
    );
  let real = [-1e4, 0, 0]; // 网页自己收得到鼠标的时候，就不必补
  addEventListener('pointermove', (e) => e.isTrusted && (real = [performance.now(), e.clientX, e.clientY]), true);
  const ghost = (x, y, sx, sy) => {
    const out = x === null || x === undefined,
      s = out ? at : [sx, sy],
      t = out ? null : document.elementFromPoint(x, y),
      P = [];
    for (let e = t; e; e = e.parentElement) P.push(e);
    // 网页刚刚自己收到过：说的是同一个点，那就真收得到，不必补；说的是别处，等一拍再看，它要是没跟上，照补。
    // 不能一概算它收得到：鼠标快到流苏时它收到过一下，真到了反而没有，就谁也没说“进来了”
    if (!out && performance.now() - real[0] < 150) {
      if (Math.hypot(x - real[1], y - real[2]) < 3) [path, over, lx, ly, at] = [P, t, x, y, s];
      return;
    }
    if (out) [x, y] = [lx, ly];
    if (over && over !== t) fire(over, 'pointerout', x, y, s);
    for (const e of path) if (!P.includes(e)) fire(e, 'pointerleave', x, y, s);
    if (t && over !== t) fire(t, 'pointerover', x, y, s);
    for (const e of [...P].reverse()) if (!path.includes(e)) fire(e, 'pointerenter', x, y, s);
    path = P;
    over = t;
    if (t && (x !== lx || y !== ly)) fire(t, 'pointermove', x, y, s);
    lx = x;
    ly = y;
    at = s;
  };

  window.__eseat = {
    on(id, k, d) {
      const s = subs.get(id);
      if (!s) return;
      if (k === 'close') {
        subs.delete(id);
        for (const f of [...s.exit, ...s.close]) f(d, null);
      } else for (const f of s[k] || []) f(d);
    },
    pick: (id) => fns.get(id)?.({}),
    mouse: ghost,
    bus: (m) => hear.bus?.(m),
    print: (o) => hear.print?.(o), // 印小组件、补画旧票的那两扇：等印完了才回话
    cover: (o) => hear.cover?.(o),
    screens: () => hear.screens?.(),
    open: (...a) => (hear.open ? hear.open(...a) : (early = a)),
    dropped: () => hear.dropped?.(),
    reopen: () => hear.reopen?.(),
    shut: () => hear.shut?.(),
  };

  const b64 = (u) => {
      let s = '';
      for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
      return btoa(s);
    },
    all = {
      'full-access': 'granted',
      overlay: 'granted',
      shortcuts: 'granted',
      notifications: 'granted',
      'menu-bar': 'granted',
    };
  const D = {
    permissions: {
      state: async (k) => (k ? all[k] : { ...all }),
      request: async () => ({ ...all }),
      manage: async () => {},
    },
    install: { state: async () => 'installed' },
    window: {
      getOptions: async () => ({ options: {}, applied: { frame: false, transparent: true, alwaysOnTop: top } }),
      setOptions: async (o) => {
        top = !!o.alwaysOnTop;
        await call('win.top', top);
        return { applied: 'now', reloading: false, options: o };
      },
      getBounds: () => call('win.get'),
      setBounds: (b) => call('win.set', b),
      // 按哪个角钉住，或者靠到哪个角
      place: async (p) => {
        const b = await call('win.get'),
          w = p.width ?? b.width,
          h = p.height ?? b.height,
          S = await call('screen.all'),
          cx = b.x + b.width / 2,
          cy = b.y + b.height / 2,
          d =
            S.find(
              (s) =>
                cx >= s.bounds.x &&
                cx < s.bounds.x + s.bounds.width &&
                cy >= s.bounds.y &&
                cy < s.bounds.y + s.bounds.height,
            ) || S[0],
          W = d.workArea,
          m = p.margin || 0,
          at = p.anchor || p.pin || 'top_left';
        let x, y;
        if (p.anchor) {
          x = at === 'center' ? W.x + (W.width - w) / 2 : /left/.test(at) ? W.x + m : W.x + W.width - w - m;
          y = at === 'center' ? W.y + (W.height - h) / 2 : /top/.test(at) ? W.y + m : W.y + W.height - h - m;
        } else {
          x = /left/.test(at) ? b.x : b.x + b.width - w;
          y = /top/.test(at) ? b.y : b.y + b.height - h;
        }
        await call('win.set', { x, y, width: w, height: h });
        return { width: w, height: h };
      },
      show: () => call('win.show'),
      hide: () => call('win.hide'),
      setIgnoreMouseEvents: async () => {},
      setVisibleOnAllWorkspaces: (v, o) => call('win.spaces', !!v, !!o?.visibleOnFullScreen),
    },
    screen: { getAllDisplays: () => call('screen.all'), getCursorScreenPoint: () => call('screen.cursor') },
    os: {
      platform: async () => 'darwin',
      arch: async () => '',
      homedir: async () => (await call('os')).home,
      info: () => call('os'),
    },
    fs: {
      readFile: (p, e) => call('fs', 'readFile', p, e || 'utf8'),
      writeFile: (p, d, e) =>
        typeof d === 'string'
          ? call('fs', 'writeFile', p, d, e || 'utf8')
          : call('fs', 'writeFile', p, b64(d), 'base64'),
      mkdir: (p) => call('fs', 'mkdir', p),
      exists: (p) => call('fs', 'exists', p),
    },
    shell: { showItemInFolder: (p) => call('reveal', p) },
    childProcess: {
      spawn(cmd, args, o) {
        const id = 'p' + me + ++n,
          s = { out: [], err: [], error: [], exit: [], close: [] };
        subs.set(id, s);
        const up = call('proc.spawn', id, cmd, args || [], o || {});
        up.catch((e) => s.error.forEach((f) => f(e)));
        return {
          pid: up,
          stdout: { on: (_, f) => s.out.push(f) },
          stderr: { on: (_, f) => s.err.push(f) },
          stdin: {
            write: async (d) => (await up, call('proc.write', id, d)),
            end: async () => (await up, call('proc.end', id)),
          },
          on: (e, f) => s[e]?.push(f),
          kill: (g) => call('proc.kill', id, g || 'SIGTERM'),
        };
      },
    },
    tray: { set: (o) => call('tray', { ...o, menu: menu(o.menu), click: undefined }), remove: () => call('tray.off') },
    app: { dock: { setIcon: async () => ({ written: false }), setBadge: (t) => call('badge', String(t || '')) } },
    globalShortcut: {
      register: (k, f) => {
        const id = 'key' + k;
        fns.set(id, f);
        return call('key', k, id);
      },
    },
    notification: { show: (o) => call('notify', o.body, o.id || '') },
    Menu: { popup: (t) => call('menu', menu(t)), setApplicationMenu: async () => {} },
    // 独立版才有的
    native: {
      hear: (k, f) => {
        hear[k] = f;
        if (k === 'open' && early) f(...early);
      },
      bus: (m) => call('bus', m),
      wall: (on, every, id) => call('wall', { on: !!on, every: !!every, id: id ?? null }),
      hot: (R) => call('win.hot', R),
      key: () => call('win.key'),
      unkey: () => call('win.unkey'),
      drag: () => call('win.drag'),
      grip: (n) => call('win.grip', n), // 窗边多宽的一圈归系统拖着走
      login: (on) => (on === undefined ? call('login') : call('login', !!on)),
      dock: (on) => (on === undefined ? call('dock') : call('dock', !!on)), // 程序坞里放不放图标；不放，屏幕左上角也就没有它
      bar: (t) => call('bar', menu(t)), // 屏幕左上角，E席旁边那几项
      prefs: () => call('prefs'),
      book: () => call('book'), // 票夹
      widget: (fresh) => call('widget', !!fresh), // 摆出来几个；fresh是画换了，叫它们重挂
      press: (m) => call('press', m),
      dark: (m) => call('dark', m), // 旧票送去补画
      revive: () => call('revive'), // 画画的那个系统进程坏了，收掉重起
      info: () => call('os'),
      open: (u) => call('open', u),
      log: (t) => call('log', String(t)),
      quit: () => call('quit'),
    },
  };
  window.claude = { use: async (k) => (k === 'desktop' ? D : null) };
})();
