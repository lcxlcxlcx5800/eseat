// 试车的路线：像人一样用一遍，每一步看它该有的反应有没有来
import { spawn } from 'child_process';
import { Fake } from '../../test/codex-fake.mjs';
import { rounds } from './rounds.mjs';
export default async (E) => {
  const {
      sh,
      sleep,
      log,
      hand,
      drive,
      js,
      state,
      pick,
      bar,
      dock,
      until,
      soon,
      mirror,
      shot,
      cpu,
      step,
      ok,
      main,
      out,
      next,
      again,
      fs,
      home,
    } = E,
    T = 60000,
    T0 = Date.now(),
    blank = !!process.env.BLANK,
    // 有的虚拟机画得太慢，那里只试反应，不等画面
    look = async (name, ms = 0) => {
      if (blank) return;
      await sleep(ms);
      await shot(name);
    },
    form = () => js(`return eseat.form`),
    // 屏幕上的窗从前到后数，a排在b前面
    atop = (s, a, b) => [a, b].every((r) => s.order.includes(r)) && s.order.indexOf(a) < s.order.indexOf(b),
    // 关掉的窗该真的走掉，不留在内存里
    left = async (role, what) => {
      let v;
      for (let i = 0; i < 40; i++, await sleep(400)) if (!(v = (await state()).alive).includes(role)) break;
      ok(!v.includes(role), `${what}，还在的：${v.join()}`);
    },
    // 屏幕上这一块是什么颜色：缩成40×20个点
    pix = (...box) => {
      const f = '/tmp/eseat-pix';
      sh(`screencapture -x -R${box.map(Math.round)} ${f}.png && sips -z 20 40 -s format bmp ${f}.png --out ${f}.bmp`);
      const b = fs.readFileSync(f + '.bmp'),
        [at, w, h, n] = [b.readUInt32LE(10), b.readInt32LE(18), b.readInt32LE(22), b.readUInt16LE(28) / 8],
        row = Math.ceil((w * n) / 4) * 4,
        v = [];
      for (let y = 0; y < Math.abs(h); y++)
        for (let x = 0; x < w; x++) {
          const i = at + (h > 0 ? h - 1 - y : y) * row + x * n;
          v.push(b[i + 2], b[i + 1], b[i]);
        }
      return v;
    },
    // 一张签在窗口里的什么地方：中心、宽、露出来多高
    tag = async (t) =>
      JSON.parse(
        await js(
          `const i = [...eseat.tags.it.values()].find((i) => i.s.title.includes(${JSON.stringify(t)}));
           if (!i || i.d < 0.9) return 'null';
           const b = i.el.getBoundingClientRect(), y = Math.max(b.y, eseat.tags.mb);
           return JSON.stringify([b.x + b.width / 2, (y + b.bottom) / 2, b.width, b.bottom - y]);`,
        ),
      ),
    down = async (t) =>
      (await soon(
        `“${t}”的签垂着`,
        `return [...eseat.tags.it.values()].some((i) => i.s.title.includes(${JSON.stringify(t)}) && i.d > 0.95)`,
      )) ||
      log(
        await js(
          `return JSON.stringify([...eseat.tags.it.values()].map((i) => [i.s.title, i.s.state, i.at, i.d, eseat.con.ack.has(i.s.id + ':' + i.s.since)]))`,
        ),
      ),
    // 慢的机器上，拖窗的时候先别画，不然鼠标的动静要排半天队
    calm = (on) => process.env.SLOW && js(`window.__calm = ${on}; return 1`),
    // 立轴刚收起，那一排还在往回挪，窗口也还要缩：等都停了，再说流苏在屏幕的哪儿
    tassel = async () => {
      let was;
      for (let i = 0; i < 60; i++, await sleep(process.env.SLOW ? 500 : 150)) {
        const f = main(await state()).frame,
          [x, y, on] = JSON.parse(
            await js(
              `const b = eseat.tags.tas.getBoundingClientRect(), t = eseat.tags.t; return JSON.stringify([b.x + b.width / 2, b.bottom - 6, (eseat.hang.up || !eseat.hang.s) && Math.abs(t.x - t.tx) < 0.6])`,
            ),
          ),
          at = [f.x + x, f.y + y, x, y];
        if (on && was && Math.hypot(at[0] - was[0], at[1] - was[1]) < 0.6) return at;
        was = at;
      }
      return was;
    },
    // 一张签在屏幕的哪儿。整排正垂下来、正往回收、立轴刚让出位置，签都还在挪：等站稳了再说，
    // 不然点下去它已经走开，这一下就落到后面的应用上
    firm = async (t) => {
      let was;
      for (let i = 0; i < 60; i++, await sleep(process.env.SLOW ? 500 : 150)) {
        const f = main(await state()).frame,
          q = await tag(t),
          on = await js(
            `return !eseat.hang.s && !eseat.tags.over && [...eseat.tags.it.values()].every((i) => Math.abs(i.x - i.tx) < 0.6 && Math.abs(i.d - i.td) < 0.02) ? 1 : 0`,
          ),
          at = q && [f.x + q[0], f.y + q[1], q[0], q[1]];
        if (on === 1 && at && was && Math.hypot(at[0] - was[0], at[1] - was[1]) < 0.6) return at;
        was = at;
      }
      return was;
    },
    // 看过的签只露个尾巴：先指一下流苏，整排都垂下来，再挪过去
    reach = async (t) => {
      const u = await tassel();
      hand('move', u[0], u[1]);
      if (!(await down(t))) {
        const m = main(await state());
        log('指着流苏', JSON.stringify(u), '窗口', JSON.stringify(m.frame), '接鼠标的', JSON.stringify(m.hot));
        log(
          '这会儿',
          JSON.stringify([m.inside, m.through]),
          await js(`const t = eseat.tags; return JSON.stringify([t.over, t.near, t.nap, !!t.shy])`),
        );
        return false;
      }
      await sleep(500);
      const f = main(await state()).frame,
        q = await tag(t);
      hand('move', f.x + q[0], f.y + Math.max(4, q[1]));
      return true;
    },
    away = async (ms = 700) => {
      hand('move', 40, 700);
      await sleep(ms);
    },
    woke = async (page = '') => {
      // 名签平时不画窗外，等展开立轴才画
      await until(
        '页面',
        `return !!(window.eseat && eseat.desk && (eseat.scene || eseat.parked || ${blank}))`,
        page,
        T,
      );
      if (blank) await mirror(page);
      await until(
        '读完日志',
        `return eseat.con.sessions.length > 3 && eseat.con.counts().all.length > 0 && (eseat.scene?.ready || eseat.parked || ${blank})`,
        page,
        T,
      );
      await mirror(page);
      // 停了十分钟的，签自己会收上去。试车越走越长，别半路上还垂着的忽然收了：都按开车那一刻算
      if (!page)
        await js(
          `Object.defineProperty(eseat.con, 'hold', { get: () => 6e5 + Date.now() - ${T0}, configurable: true }); return 1`,
        );
    },
    // 屏幕上哪一点：立轴、车窗里的一样东西的正中
    at = async (q) => {
      const f = main(await state()).frame,
        b = JSON.parse(
          await js(
            `const b = document.querySelectorAll(${JSON.stringify(q[0])})[${q[1] || 0}].getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2])`,
          ),
        );
      return [f.x + b[0], f.y + b[1]];
    },
    // 点一张签，展开它的立轴
    unroll = async (name, again) => {
      if (!(await down(name))) return false;
      const q = await firm(name);
      hand('click', q[0], q[1]);
      const v = await soon((v) => '点签，立轴展开' + (v ? '：' + v : ''), OPEN);
      // 特别慢的机器上，量好了位置，整排又挪了一下，点到旁边那张：记一笔，收了再点一次
      if (v && v !== name && !again) {
        log('点偏了', v, JSON.stringify(q));
        hand('key', 53);
        await soon('收起', SHUT);
        await away(3000);
        return unroll(name, true);
      }
      if (!v)
        log(
          '没展开的时候',
          await js(
            `return JSON.stringify([eseat.hang.up, eseat.hang.o, eseat.hang.s?.title, eseat.tags.over, eseat.tags.size])`,
          ),
          JSON.stringify([q, main(await state()).frame, main(await state()).hot]),
        );
      await sleep(700);
      return v;
    };
  const OPEN = `return eseat.hang.up && eseat.hang.o > 0.98 && eseat.hang.s.title`,
    SHUT = `return !eseat.hang.up && eseat.hang.o < 0.02`,
    S = `eseat.con.sessions.find((s) => s.title === 'login-refactor')`,
    TUCK = `return /tuck|up/.test(eseat.card.at) && !eseat.card.el.hidden && !eseat.card.go && eseat.card.t.title + '，' + eseat.card.t.n`,
    BIG = `return eseat.card.big && !eseat.card.go && eseat.card.cv[1].width > 0`,
    BACK = `return eseat.card.big && Math.abs(Math.abs(eseat.card.q.f.p) - 180) < 1`,
    LONG =
      '迁移分三步走，先后别换。\n\n## 一、先加列\n\n' +
      Array.from(
        { length: 12 },
        (_, i) => `${i + 1}. 第${i + 1}张表加上 \`tenant_id\`，先允许为空，加好了核对一遍行数。`,
      ).join('\n') +
      '\n\n## 二、再回填\n\n```sql\nUPDATE users SET tenant_id = org_id\nWHERE tenant_id IS NULL\nLIMIT 5000;\n```\n\n' +
      '| 表 | 行数 | 要多久 |\n|---|---:|---:|\n| users | 1,204,882 | 四分钟 |\n| orders | 9,310,027 | 二十六分钟 |\n\n' +
      '## 三、最后收紧\n\n- 回填完了，再把这一列改成不许为空。\n- **老接口留一个版本**，下回再删。\n\n要现在就跑第一步吗？',
    // 往login-refactor的日志里添一句，像它真的说了、你真的回了
    writer = async () => {
      const [file, sid, cwd] = JSON.parse(await js(`const s = ${S}; return JSON.stringify([s.path, s.sid, s.cwd])`));
      return (type, message, more) =>
        fs.appendFileSync(
          file,
          JSON.stringify({
            type,
            message: { role: type, ...message },
            isSidechain: false,
            cwd,
            sessionId: sid,
            entrypoint: 'cli',
            timestamp: new Date().toISOString(),
            ...more,
          }) + '\n',
        );
    };

  await step('打开', async () => {
    await woke();
    await sleep(3500);
    log(
      await js(
        `return JSON.stringify({ all: eseat.con.counts().all.map((s) => s.title + ':' + s.state), rolls: eseat.rolls().length, w: [innerWidth, innerHeight, devicePixelRatio] })`,
      ),
    );
    const s = await state();
    ok(main(s).frame.width > 600, '车窗在屏幕上');
    ok(s.tray?.width > 10, '菜单栏里有它');
    ok(!s.active && !main(s).key && next.is().key, `没有抢走焦点，最前面还是${s.front}`);
    ok(s.regular && /^E席/.test(s.bar[0]), '程序坞里有它，左上角的菜单也备好了');
    log(s.menu.join(' / '));
    log(s.bar.join(' / '));
    log(s.dock.join(' / '));
    await soon(
      '页面想联网也联不上',
      `return new Promise((r) => Object.assign(new Image(), { onload: () => r(false), onerror: () => r(true) }).src = 'https://github.com/favicon.ico')`,
    );
    await look('01-车窗');
    // 用鼠标点小玻璃，从菜单里打开设置。一回都还没用过它，系统不一定肯把它切到前面来，设置也得在最前头
    const rows = s.menu.filter(Boolean),
      up = rows.length - rows.findIndex((t) => t.startsWith('设置'));
    hand('click', s.tray.x + s.tray.width / 2, s.tray.y + s.tray.height / 2);
    await sleep(1000);
    for (let i = 0; i < up; i++) {
      hand('key', 126);
      await sleep(150);
    }
    hand('key', 36);
    await until('设置打开', `return !!document.querySelector('[data-f][aria-pressed=true]')`, 'set', T);
    await sleep(600);
    const q = await state();
    ok(
      atop(q, 'set', 'neighbour') && atop(q, 'set', 'main'),
      `打开设置就在最前面，左上角是${q.front}：${q.order.join('、')}`,
    );
    await look('01b-设置在最前面', 600);
    hand('click', q.set.x + q.set.width / 2, q.set.y + 14);
    await sleep(600);
    hand('key', 13, 'cmd');
    await sleep(900);
    ok(!(await state()).set && main(await state()).level === 3, '关掉设置，车窗回到最前');
    await next.tell('back', 1200);
  });

  await step('车窗', async () => {
    const f = main(await state()).frame;
    hand('move', f.x + f.width / 2, f.y + f.height * 0.62);
    await soon('鼠标凑近，云来题字', `return eseat.pane.on && eseat.scene.xia.want`);
    await look('02-凑近', 2200);
    await away();
    await soon('移开就散', `return !eseat.pane.on`);
    await calm(true);
    await sleep(process.env.SLOW ? 1500 : 0);
    hand('drag', f.x + f.width / 2, f.y + f.height - 14, f.x + f.width / 2 - 120, f.y + f.height - 74);
    await sleep(500);
    const g = main(await state()).frame;
    ok(Math.hypot(g.x - f.x + 120, g.y - f.y + 60) < 4, `捏着窗边的光挪动：${g.x - f.x}，${g.y - f.y}`);
    // 抓住玻璃中间拖：窗跟着走，画不倒着走，也不算点了一下
    await js(`eseat.pane.msg = null; return 1`);
    hand('drag', g.x + g.width / 2, g.y + g.height / 2, g.x + g.width / 2 - 260, g.y + g.height / 2 - 170);
    await sleep(600);
    const h = main(await state()).frame;
    ok(Math.hypot(h.x - g.x + 260, h.y - g.y + 170) < 12, `抓住玻璃拖着走：${h.x - g.x}，${h.y - g.y}`);
    ok(await js(`return !eseat.con.back && !eseat.pane.msg`), '画没有倒着走，也没当成点了一下');
    await soon('新位置记住了', `return JSON.parse(localStorage.getItem('eseat.at')).x === ${h.x}`);
    const s = await state();
    ok(s.active && s.front === 'E席', `点了车窗，左上角就是它：${s.front}`);
    await calm(false);
    await look('02b-左上角', 600);
    await away();
  });

  await step('左上角的菜单', async () => {
    const at = async () => main(await state()).frame;
    for (const [t, x, y] of [
      ['左上角', 0, 0],
      ['右下角', 1, 1],
    ]) {
      log('选', await bar('窗口/移到/' + t));
      await sleep(900);
      const f = await at(),
        [W, H] = JSON.parse(await js(`return JSON.stringify([screen.width, screen.height])`));
      ok(
        (x ? Math.abs(f.x + f.width - W) : f.x) < 4 && (y ? f.y + f.height > H - 130 : f.y < 60),
        `移到${t}：${f.x}，${f.y}`,
      );
    }
    log('选', await bar('放在哪儿/名签'));
    await soon('从左上角换成名签', `return eseat.form === 'tags'`);
    await sleep(900);
    await look('02c-换成名签，先亮个相', 300);
    log('选', await bar('放在哪儿/桌面'));
    await sleep(1800);
    await look('02d-怎么换回去');
    await soon((v) => '说一声怎么换回去：' + v, `return document.querySelector('#memo').textContent`);
    await woke('wall');
    log('程序坞里选', await dock('车窗'));
    await soon('从程序坞换回车窗', `return eseat.form === 'pane'`);
    await sleep(900);
    ok((await state()).pages.length === 1, '桌面上那一扇撤掉了');
    // 点程序坞里的图标
    await next.tell('back', 1200);
    sh(`open -a "${E.app}"`);
    await sleep(1500);
    const s = await state();
    ok(s.active && main(s).key, `点程序坞里的图标，它到最前面来：${s.front}`);
    hand('key', 13, 'cmd');
    await sleep(700);
    ok(!main(await state()).shown, '⌘W把车窗收起来');
    sh(`open -a "${E.app}"`);
    await sleep(1200);
    ok(main(await state()).shown, '再点图标，又出来了');
  });

  await step('设置', async () => {
    await next.tell('back', 1200);
    log('选', await bar('E席/设置'));
    await until('设置打开', `return document.querySelector('[data-f][aria-pressed=true]')?.dataset.f`, 'set', T);
    const s = await state();
    ok(s.set && s.active, `设置窗口开着：${JSON.stringify(s.set)}`);
    ok(atop(s, 'set', 'main') && main(s).level === 0, `用着设置，车窗让到它后面：${s.order.join('、')}`);
    await look('02e-设置', 1500);
    const box = async (q) =>
        JSON.parse(
          await js(
            `const e = document.querySelector(${JSON.stringify(q)}); e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2])`,
            'set',
          ),
        ),
      press = async (q) => {
        const [x, y] = await box(q);
        hand('click', s.set.x + x, s.set.y + y);
      };
    await press('[data-k=voice]');
    await soon('点一枚月亮，开关就变了', `return eseat.set.voice === true`);
    await press('[data-k=voice]');
    await press('[data-f=tags]');
    await soon('点一幅画，放法就换了', `return eseat.form === 'tags'`);
    await soon(
      '设置里也跟着变',
      `return document.querySelector('[data-f=tags]').getAttribute('aria-pressed') === 'true' && document.querySelector('#own h2').textContent === '名签'`,
      'set',
    );
    await look('02f-设置，换成名签', 1200);
    await press('[data-f=pane]');
    await soon('再换回来', `return eseat.form === 'pane'`);
    await sleep(600);
    ok(atop(await state(), 'set', 'main'), '换来换去，车窗也没有挡到设置前面');
    // 最底下：那封给agent的信，点一下抄走；Codex的开关
    await press('#letter');
    await soon('信抄走了，盖上邮戳', `return document.querySelector('#letter').classList.contains('done')`, 'set');
    await look('02f-那封信', 500);
    const got = sh('LANG=en_US.UTF-8 pbpaste').stdout,
      want = await js(`return document.querySelector('#words').textContent`, 'set');
    ok(
      got.replace('\n', '') === want && /^帮我在这台Mac上/.test(got) && /AGENTS\.md$/.test(got),
      `剪贴板里是整封信：${got.slice(0, 24)}`,
    );
    await press('[data-k=codex]');
    await soon('关掉Codex那一样', `return eseat.set.codex === false`);
    await press('[data-k=codex]');
    await soon('再打开', `return eseat.set.codex === true`);
    hand('key', 13, 'cmd');
    await sleep(900);
    ok(!(await state()).set && main(await state()).shown, '⌘W关掉设置，车窗还在');
    ok(main(await state()).level === 3, '车窗又回到最前');
    await left('set', '设置关掉，它那一页也走了');
    // 不要程序坞图标，和从前一样
    await js(`const D = await claude.use('desktop'); return await D.native.dock(false)`);
    await sleep(900);
    let q = await state();
    ok(!q.regular && main(q).shown && q.tray?.width > 10, '去掉程序坞图标，车窗和小玻璃都还在');
    await js(`const D = await claude.use('desktop'); return await D.native.dock(true)`);
    await sleep(900);
    ok((await state()).regular, '又放回程序坞');
    await next.tell('back', 1200);
  });

  await step('走哪条线', async () => {
    const at = (id, page = '') =>
      until(
        '换到' + id,
        `return eseat.here === '${id}' && (${blank} || (eseat.scene?.ready && (eseat.scene.line?.id || 'fuji') === '${id}')) && document.documentElement.dataset.line`,
        page,
        T,
      );
    log('选', await bar('走哪条线/挪威'));
    ok((await at('norway')) === 'norway', '从左上角换到挪威');
    await mirror();
    await look('02g-挪威', 5200);
    if (!blank) {
      const f = main(await state()).frame;
      hand('move', f.x + f.width / 2, f.y + f.height * 0.62);
      await soon('换了线，凑近还是有云来题字', `return eseat.pane.on && eseat.scene.xia.want`);
      await look('02h-挪威，凑近', 2400);
      await away();
    }
    // 设置里那架屏风跟着换；点另一曲，窗外也跟着换
    log('选', await bar('E席/设置'));
    await until('屏风摆开', `return document.querySelectorAll('#fold button').length === 7`, 'set', T);
    const sealed = `return document.querySelector('#fold [aria-pressed=true]')?.dataset.line`;
    await soon('屏风上展开的是挪威', `${sealed} === 'norway'`, 'set');
    await look('02i-设置，挪威', 1500);
    const s = await state(),
      [x, y] = JSON.parse(
        await js(
          `const b = document.querySelectorAll('#fold button')[1].getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2])`,
          'set',
        ),
      );
    hand('click', s.set.x + x, s.set.y + y);
    ok((await at('china')) === 'china', '点屏风的第二曲，窗外是中国');
    await soon('屏风跟着换到中国', `${sealed} === 'china'`, 'set');
    // 季节：留在秋天
    const [u, v] = JSON.parse(
      await js(
        `const b = document.querySelector('#seasons [data-m="9"]').getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2])`,
        'set',
      ),
    );
    hand('click', s.set.x + u, s.set.y + v);
    await soon(
      '在设置里点秋，窗外就是秋天',
      `return eseat.set.season === 9 && (${blank} || eseat.scene.season === 'autumn')`,
    );
    await soon(
      '设置里圈着秋',
      `return document.querySelector('#seasons [aria-pressed=true]').textContent === '秋'`,
      'set',
    );
    hand('move', s.set.x + 400, s.set.y + 500); // 别停在顶上那一排签要垂下来的地方
    await mirror();
    await look('02j-设置，中国', 5200);
    hand('key', 13, 'cmd');
    await sleep(900);
    log('CPU 中国', cpu());
    // 桌面那一扇、名签和立轴是同一条线
    if (!blank) {
      log('选', await bar('放在哪儿/桌面'));
      await sleep(1800);
      await woke('wall');
      ok((await at('china', 'wall')) === 'china', '桌面上也是中国');
      ok((await js(`return eseat.scene.season`, 'wall')) === 'autumn', '桌面上也是秋天');
      await next.tell('away', 2500);
      await look('02k-桌面，中国', 2500);
      sh('open -g eseat://line/swiss');
      ok((await at('swiss', 'wall')) === 'swiss', '从链接换到瑞士，桌面跟着换');
      await mirror('wall');
      await look('02l-桌面，瑞士', 5200);
      if (await reach('docs-site')) {
        await soon('立轴也换了裱布', OPEN);
        await mirror();
        await look('02m-桌面，瑞士的立轴', 1800);
        await away();
      }
      log('选', await bar('走哪条线/季节/春'));
      await soon('从菜单换到春天，桌面跟着换', `return eseat.scene.season === 'spring'`, 'wall');
      await mirror('wall');
      await look('02m2-桌面，瑞士的春天', 2600);
      await next.tell('back', 1500);
      log('选', await bar('放在哪儿/车窗'));
      await sleep(1500);
      await left('wall', '换回车窗，桌面那一页也走了');
    }
    sh('open -g eseat://season/summer');
    await soon('从链接换到夏天', `return eseat.set.season === 6`);
    log('选', await bar('走哪条线/季节/跟着日子走'));
    await soon('季节又跟着日子走', `return eseat.set.season === null`);
    // 关掉再开，还在原来那条线上
    sh('open -g eseat://line/portugal');
    ok((await at('portugal')) === 'portugal', '从链接换到葡萄牙');
    await again();
    await woke();
    ok((await at('portugal')) === 'portugal', '关掉再开，还在葡萄牙');
    await look('02n-葡萄牙', 2500);
    // 坐一圈回来，内存不该越攒越多。每换一条线，过一会儿要一大块空地催网页收拾，用完得当场还：把要过的都记下来
    log('CPU 葡萄牙', cpu());
    await js(
      `window.__big = []; window.ArrayBuffer = new Proxy(ArrayBuffer, { construct(A, a) { const b = new A(...a); if (a[0] > 99e6) __big.push(b); return b; } }); return 1`,
    );
    for (const id of ['usa', 'france', 'norway', 'china', 'swiss', 'portugal']) {
      sh('open -g eseat://line/' + id);
      await at(id);
      await sleep(blank ? 300 : 5200);
      if (id === 'usa' || id === 'france') await look('02o-' + id);
    }
    log('CPU 坐了一圈', cpu());
    sh('open -g eseat://line/fuji');
    await until('回到日本', `return eseat.here === 'fuji' && !document.documentElement.dataset.line`, '', T);
    await mirror();
    ok(true, '回到日本');
    await soon(
      '催收拾时要的那一大块，用完就还',
      `return __big.length > 2 && __big.every((b) => !b.byteLength)`,
      '',
      15000,
    );
    await next.tell('back', 1200);
  });

  await step('名签', async () => {
    await next.tell('back');
    log('选', await pick('放在哪儿/名签'));
    await down('docs-site');
    await mirror();
    await sleep(800);
    log(JSON.stringify(main(await state())));
    ok(next.is().key, '键盘还在原来的应用里');
    await look('03-名签');
    hand('click', 300, 420);
    await sleep(400);
    log(JSON.stringify(next.is()), (await state()).front);
    hand('type', 'abc');
    await sleep(600);
    if (!ok(/abc/.test(next.said()), '签架下面的窗口能点能写')) await shot('03b-没写上');
  });

  await step('立轴', async () => {
    if (!(await down('docs-site'))) return;
    const q = await firm('docs-site');
    await js(
      `window.__x = [];
       const i = [...eseat.tags.it.values()].find((i) => i.s.title === 'docs-site');
       const f = () => { if (!eseat.hang.up) __x.push(+i.x.toFixed(1)); if (__x.length < 400) requestAnimationFrame(f); };
       f();
       return 1;`,
    );
    hand('move', q[0], q[1]);
    await soon((v) => '停在签上，立轴展开：' + v, OPEN);
    const xs = JSON.parse(await js(`return JSON.stringify([...new Set(__x)])`));
    ok(Math.max(...xs) - Math.min(...xs) < 3, '别的签垂下来时，鼠标底下这张不动');
    ok(next.is().key, '只是看看的时候，键盘不动');
    await look('05-立轴', 1200);
    await away();
    await soon('移开就卷起来', SHUT);
    await sleep(500);
    // 鼠标移开时路过旁边那几张，慢的机器上会停久了，算看过了、收上去。这里当作都没看过
    await js(`eseat.con.ack.clear(); eseat.tags.sync(); return 1`);
    if (!(await down('login-refactor'))) return;
    const r = await firm('login-refactor');
    hand('click', r[0], r[1]);
    await soon('点开就能写', `return eseat.hang.up && document.activeElement === eseat.hang.pen`);
    let s = await state();
    ok(main(s).key && s.front === 'neighbour', `键盘在它这里，但没有切走应用（最前面还是${s.front}）`);
    hand('type', '一起改吧，改完跑一遍测试');
    await soon(
      (v) => '字写在纸上：' + v,
      `return eseat.hang.pen.value === '一起改吧，改完跑一遍测试' && eseat.hang.pen.value`,
    );
    await look('06-写回话', 600);
    hand('key', 53);
    await soon('按esc收起', SHUT);
    await sleep(900);
    s = await state();
    ok(!main(s).key && next.is().key && !(await js(`return eseat.hang.up`)), '键盘还给刚才的应用，也没有又弹出来');
    await away(300);
    hand('type', 'xyz');
    await sleep(600);
    ok(/xyz/.test(next.said()), '接着写刚才的东西');
    // 网页按窗口的大小占内存：立轴收了，窗口也得缩回去，宽也只留够用的
    await soon(
      (v) => '窗口缩回去：' + v,
      `return innerHeight < 300 && innerWidth < screen.width && innerWidth + '×' + innerHeight`,
      '',
      process.env.SLOW ? 60000 : 12000,
    );
  });

  await step('从程序坞点出立轴', async () => {
    await next.tell('back', 1200);
    await js(`eseat.con.ack.clear(); eseat.tags.sync(); return 1`); // 当作还没看过，才有该看的
    await sleep(600);
    sh(`open -a "${E.app}"`);
    if (!(await soon('点程序坞里的图标，展开最该看的一幅', OPEN))) return;
    const s = await state();
    ok(s.active && s.front === 'E席', `这时候左上角是它：${s.front}`);
    hand('key', 53);
    await soon('按esc收起', SHUT);
    await sleep(1200);
    const q = await state();
    ok(!q.active && next.is().key && q.front === 'neighbour' && main(q).shown, `收起来就回到刚才的应用：${q.front}`);
    await away(500);
  });

  // 站台上等着的那个人：鼠标到纸上，他回头；会话接着跑起来，他先上车，车才开
  await step('等着的人', async () => {
    if (blank) return;
    const sc = `(eseat.scene2 || eseat.scene)`,
      say = await writer();
    await js(`eseat.con.ack.clear(); eseat.tags.sync(); return 1`);
    if (!(await unroll('login-refactor'))) return;
    await until('人请来了', `const s = ${sc}; return s?.mode === 'stop' && !!s.man && !!s.act?.ready`, '', T);
    // 试车的机器多半开着“减弱动态效果”，那样他说走就走。这里要看他演
    log('减弱动态效果', await js(`return matchMedia('(prefers-reduced-motion:reduce)').matches`));
    await js(`Object.defineProperty(${sc}, 'calm', { get: () => false, set() {}, configurable: true }); return 1`);
    hand('move', ...(await at(['#zhou .hua'])));
    await soon('鼠标到纸上，他回过头来', `return ${sc}.act.k > 0.9`);
    await look('07-他回头', 300);
    say('user', { content: '一起改吧，改完跑一遍测试' });
    await soon('收拾东西，车先不动', `const s = ${sc}; return s.act.g > 0 && !s.act.out && s.v === 0`);
    const t = Date.now();
    await look('07-收拾东西', 900);
    await soon((v) => `上了车，车还没动：${v}`, `const s = ${sc}; return s.act.out && 'v' + s.v.toFixed(2)`);
    await soon(() => `车开了，前后${((Date.now() - t) / 1000).toFixed(1)}秒`, `return ${sc}.v > 1`);
    await js(`delete ${sc}.calm; return 1`);
    say('assistant', {
      id: 'msg_wait',
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: '改完了，测试都过。' }],
    });
    await soon('又到站了', `return ${S}.state === 'wait'`);
    hand('key', 53);
    await soon('按esc收起', SHUT);
    await away(900);
  });

  // 话长的，在纸上往下拨就展开全文；这一趟的票插在画的脚边，拿到眼前翻过来看
  await step('看全文，看票', async () => {
    if (blank) return;
    if ((await form()) !== 'tags') await pick('放在哪儿/名签');
    const say = await writer(),
      f0 = '/Users/me/Projects/web/docs/迁移.md';
    say('user', { content: '把迁移的步骤写细一点' });
    await soon('又跑起来了', `return ${S}.state === 'run'`);
    say('assistant', {
      id: 'msg_edit',
      stop_reason: 'tool_use',
      content: [
        { type: 'tool_use', id: 'w1', name: 'Edit', input: { file_path: f0, old_string: 'a', new_string: 'b' } },
      ],
    });
    say(
      'user',
      { content: [{ type: 'tool_result', tool_use_id: 'w1', content: 'ok' }] },
      {
        toolUseResult: {
          filePath: f0,
          structuredPatch: [
            { oldStart: 1, oldLines: 2, newStart: 1, newLines: 4, lines: [' #', '-a', '+b', '+c', '+d'] },
          ],
        },
      },
    );
    say('assistant', {
      id: 'msg_read',
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: LONG }],
    });
    await soon('写完了', `return ${S}.state === 'wait'`);
    await js(`eseat.con.ack.clear(); eseat.tags.sync(); return 1`);
    if (!(await unroll('login-refactor'))) return;
    hand('move', ...(await at(['#zhou .shi'])));
    await sleep(400);
    hand('wheel', 0, -60);
    await soon(
      '在纸上往下拨，立轴接着往下放',
      `return eseat.hang.whole && eseat.hang.wen.querySelectorAll('.li').length === 14`,
    );
    await look('07b-看全文', 1600);
    hand('move', ...(await at(['#zhou .juan'])));
    for (let i = 0; i < 12; i++) hand('wheel', 0, -240);
    await soon(
      '接着往下滚，到底了',
      `const j = eseat.hang.juan; return j.scrollTop > 100 && j.scrollTop + j.clientHeight > j.scrollHeight - 3`,
    );
    await look('07b-看到底', 500);
    hand('key', 53);
    await soon('先卷回去，立轴还挂着', `return !eseat.hang.whole && eseat.hang.up`);
    if (!(await soon((v) => '票插在画边上：' + v, TUCK, '', T))) return;
    await look('07c-立轴上的票', 1100);
    hand('click', ...(await at(['#zhou .piao .yi'])));
    await soon('点开，拿到眼前', BIG);
    const b = JSON.parse(
        await js(
          `const b = eseat.card.yi.getBoundingClientRect(); return JSON.stringify([b.left, b.top, innerWidth - b.right, innerHeight - b.bottom, b.width])`,
        ),
      ),
      f = main(await state()).frame;
    ok(
      b.slice(0, 4).every((x) => x > 0) && b[4] > 330,
      `整张都在窗口里：${b.map(Math.round)}，窗口${f.width}×${f.height}`,
    );
    await look('07c-拿到眼前', 500);
    hand('key', 49);
    await soon('翻过来，背面是账', BACK);
    await look('07c-背面', 500);
    hand('key', 53);
    await soon('插回去，立轴还挂着', `return /tuck|up/.test(eseat.card.at) && eseat.hang.up`); // 鼠标还停在那儿，就抽着一点
    hand('key', 53);
    await soon('按esc收起', SHUT);
    await away(900);
  });

  await step('快捷键', async () => {
    hand('key', 14, 'alt', 'shift');
    if (!(await soon('⌥⇧E展开最该看的一幅', OPEN))) return;
    log(
      await js(`return [eseat.hang.s.title, eseat.hang.p.when.textContent, eseat.hang.p.body.textContent].join('｜')`),
    );
    await look('07-快捷键', 900);
    hand('click', 300, 560);
    await soon('点别处就收', SHUT);
    await sleep(600);
    ok(next.is().key, '键盘还给刚才的应用');
  });

  await step('流苏', async () => {
    const t = await tassel();
    hand('click', t[0], t[1]);
    await soon('点一下流苏，请勿打扰', `return eseat.tags.nap`);
    ok(next.is().key, '键盘没被抢走');
    await look('08-请勿打扰', 900);
    hand('click', t[0], t[1]);
    await soon('再点一下，收回去', `return !eseat.tags.nap`);
    await away(900);
    hand('drag', t[0], t[1], t[0] - 200, t[1] + 4);
    await sleep(900);
    await away(900);
    // 窗口跟着签一起挪，流苏在屏幕上挪了多少，就是多少
    const u = await tassel(),
      d = u[0] - t[0];
    ok(Math.abs(d + 200) < 14, `往旁边拖，整排跟着挪：${d.toFixed(0)}`);
    if (!blank) {
      hand('right', u[0], u[1]);
      await look('09-右键菜单', 1200);
      hand('key', 53);
      await sleep(700);
      ok(next.is().key && !main(await state()).key, '菜单收了，键盘还在原来的应用里');
    }
    // 右键出过菜单，头一下按下去也得算数。拖到一半停一停：整排得老老实实待在手底下，不能自己跳走
    hand('down', u[0], u[1]);
    hand('pull', u[0] + 90, u[1] + 3);
    await sleep(process.env.SLOW ? 4000 : 900);
    const m = await tassel();
    ok(Math.abs(m[0] - u[0] - 90) < 14, `拖到一半停住，整排待在手底下：${(m[0] - u[0]).toFixed(0)}`);
    hand('pull', u[0] + 200, u[1] + 4);
    hand('up', u[0] + 200, u[1] + 4);
    await away(900);
    ok(next.is().key && !main(await state()).key, '拖完了，键盘也还在原来的应用里');
  });

  await step('别的应用全屏', async () => {
    await next.tell('full', 3800);
    const s = await state();
    ok(next.is().full, '旁边的应用全屏了');
    ok(main(s).space && main(s).shown, '全屏时它还在');
    await soon('菜单栏不在，签从屏幕顶边垂下来', `return eseat.tags.mb === 0`);
    await look('10-全屏');
    if (await reach('login-refactor')) {
      await soon('全屏时也能展开', OPEN);
      await look('11-全屏里的立轴', 1200);
      await away();
      await soon('收起', SHUT);
    }
    await next.tell('back', 3600);
    await soon('退出全屏，签又让到菜单栏下面', `return eseat.tags.mb > 10`);
  });

  await step('横卷', async () => {
    await js(`eseat.unroll(); return 1`);
    await soon('横卷展开', `return eseat.scroll.on`);
    await sleep(5200);
    const f = main(await state()).frame;
    ok(f.y === 0 && f.width > 900, `从屏幕顶上展开：${f.width}×${f.height}`);
    await look('12-横卷');
    await js(`eseat.scroll.close(); return 1`);
    await soon('卷起来', `return !eseat.scroll.on`);
    await sleep(1500);
  });

  await step('桌面', async () => {
    log('选', await pick('放在哪儿/桌面'));
    await sleep(1500);
    await woke('wall');
    await sleep(3000);
    const w = (await state()).pages.find((p) => p.role === 'wall');
    ok(w?.shown && w.through && w.level < -1000, '垫在图标底下，不接点击');
    ok(next.is().key, '换成桌面，也不抢焦点');
    await look('13-桌面，有窗口');
    await next.tell('big', 2600);
    log('CPU 桌面被盖住', cpu());
    await next.tell('away', 2500);
    await soon('窗口挪开，整幅都画', `return eseat.scene.box === null`, 'wall');
    await look('14-桌面', 1500);
    hand('move', 420, 420);
    await soon('停在桌面上，云来题字', `return eseat.pane.on && eseat.scene.xia.want`, 'wall');
    await look('15-桌面，凑近', 2400);
    await away(300);
    if (await reach('docs-site')) {
      await soon('桌面上也能展开立轴', OPEN);
      await mirror();
      await look('16-桌面上的立轴', 1800);
      await away();
    }
    log('CPU 桌面', cpu());
  });

  await step('链接', async () => {
    sh('open -g eseat://shade/down');
    await soon('从链接落帘', `return eseat.tags.nap`);
    await look('17-落帘', 1200);
    log('CPU 落帘', cpu());
    sh('open -g eseat://shade/up');
    await soon('收帘', `return !eseat.tags.nap`);
    sh('open -g eseat://form/tags');
    await soon('从链接换放法', `return eseat.form === 'tags'`);
    await sleep(3000);
    const id = await js(`return eseat.con.sessions.find((s) => s.title === 'login-refactor')?.sid`);
    sh(`open -g eseat://session/${id}`);
    await soon('从链接打开一个会话', `return eseat.hang.up && eseat.hang.s.title === 'login-refactor'`);
    hand('key', 53);
    await sleep(900);
  });

  // 它问你的时候，直接在纸上答。钩子是真的那一段，由这台Mac自己的sh去跑；问的人是这里扮的
  await step('在立轴上答', async () => {
    const S = `eseat.con.sessions.find((s) => s.title === 'docs-site')`,
      file = await js(`return ${S}.path`),
      sid = file.split('/').pop().replace('.jsonl', ''),
      set = `${home}/.claude/settings.json`,
      box = `${home}/Library/Application Support/eseat/ask`,
      say = (o) =>
        fs.appendFileSync(
          file,
          JSON.stringify({
            isSidechain: false,
            cwd: '/Users/me/Projects/docs-site',
            sessionId: sid,
            entrypoint: 'cli',
            timestamp: new Date().toISOString(),
            ...o,
          }) + '\n',
        ),
      got = (id) =>
        say({
          type: 'user',
          message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'ok' }] },
        }),
      use = (id, name, input) =>
        say({
          type: 'assistant',
          message: {
            id: 'msg_' + id,
            role: 'assistant',
            stop_reason: 'tool_use',
            content: [{ type: 'tool_use', id, name, input }],
          },
        }),
      call = (tool, input) => {
        const h = JSON.parse(fs.readFileSync(set, 'utf8'))
            .hooks.PermissionRequest.flatMap((g) => g.hooks)
            .find((h) => /eseat/.test(h.command)),
          c = spawn('/bin/sh', ['-c', h.command], {
            env: { ...process.env, HOME: home, CLAUDE_CODE_ENTRYPOINT: 'cli', CLAUDE_CODE_SESSION_ATTENDED: '1' },
          }),
          r = { pid: c.pid, out: '', done: false };
        c.stdout.on('data', (d) => (r.out += d));
        c.on('close', () => (r.done = true));
        c.stdin.end(JSON.stringify({ session_id: sid, transcript_path: file, tool_name: tool, tool_input: input }));
        return r;
      },
      over = async (h, what) => {
        for (const t = Date.now(); !h.done && Date.now() - t < 9000;) await sleep(60);
        return ok(h.done, what);
      },
      said = (h) => {
        try {
          return JSON.parse(h.out).hookSpecificOutput.decision;
        } catch {
          return {};
        }
      },
      open = () => unroll('docs-site'),
      // 鼠标挪过去停在一条上。人的手一路都在动，这里也多动两下，慢的机器上头一下可能赶不上
      point = async (q, what, code) => {
        for (let i = 0; i < 3; i++) {
          const [x, y] = await at(q);
          hand('move', x + i * 3, y + (i % 2) * 2);
          for (const t = Date.now(); Date.now() - t < (process.env.SLOW ? 9000 : 1500); await sleep(120)) {
            const v = await js(code);
            if (v && !/^JS:/.test(v)) return ok(true, what);
          }
        }
        return soon(what, code);
      },
      Q = {
        questions: [
          {
            question: '第三方登录的按钮，放在哪儿？',
            header: '登录',
            multiSelect: false,
            options: [
              { label: '表单下面', description: '先填账号，再看别的办法' },
              { label: '表单上面', description: '多数人直接点它，省一步' },
              { label: '单独一页', description: '最清爽，多点一下' },
            ],
          },
        ],
      },
      B = { command: 'rm -rf dist && npm run build -- --mode production', description: '清掉旧的构建，重新打包' };
    await js(`await eseat.choose('tags'); return 1`);
    await away(process.env.SLOW ? 9000 : 4500); // 刚换成名签，整排要亮个相，等它收回去
    fs.mkdirSync(home + '/.claude', { recursive: true });
    await js(`await eseat.act('bond', true); return 1`);
    ok(fs.existsSync(set) && /eseat\/ask\.sh/.test(fs.readFileSync(set, 'utf8')), 'Claude Code的设置里挂上了钩子');
    await soon('信箱开着', `return !!eseat.desk.reader?.live`);
    ok(fs.existsSync(box + '/on') && (fs.statSync(box).mode & 0o777) === 0o700, '信箱只有自己能看');
    // 一、圈一条
    got('toolu_ask');
    await sleep(1500);
    use('q2', 'AskUserQuestion', Q);
    let h = call('AskUserQuestion', Q);
    // 铺过桌面、开过设置以后，主窗读日志的那一个还得好好的
    if (!(await soon('信到了', `return !!${S}.box`)))
      log(
        '读日志的',
        await js(`return JSON.stringify([eseat.desk.tries, (Date.now() - eseat.desk.reader?.beat) / 1000])`),
        sh(`ps -axo pid,ppid,stat,etime,command | grep 'perl -e' | grep -v grep | cut -c1-60`).stdout.trim(),
      );
    log(
      '等着的时候',
      sh(
        `ps -o pid=,rss=,%cpu=,command= -g $(ps -o pgid= -p ${h.pid}) | grep -i 'ask\\|cat ' | cut -c1-90`,
      ).stdout.trim(),
    );
    if (await open()) {
      await look('07b-选项');
      await point(
        ['#zhou .tiao', 1],
        '笔尖停在第二条',
        `return eseat.hang.pick.ink.dot.on && eseat.hang.pick.ink.dot.i === 1`,
      );
      hand('click', ...(await at(['#zhou .tiao', 1])));
      await sleep(560);
      await look('07c-圈上');
      await over(h, '圈好的答案，钩子收到了');
      ok(said(h).updatedInput?.answers['第三方登录的按钮，放在哪儿？'] === '表单上面', h.out.trim().slice(-60));
      await soon('答完自己卷起来', SHUT);
      got('q2');
    }
    await soon('车接着走', `return ${S}.state === 'run'`);
    ok(!fs.readdirSync(box).filter((x) => x !== 'on').length, '信箱收拾干净');
    // 二、准一条命令；桌面那一扇也知道它停下来了。画不动画的机器上不铺桌面
    await away(1500);
    if (!blank) {
      await js(`await eseat.choose('desk'); return 1`);
      await woke('wall');
    }
    use('b1', 'Bash', B);
    h = call('Bash', B);
    await soon('要你点头', `return ${S}.box?.kind === 'let'`);
    if (!blank) await soon('垫在桌面上的那扇也停下来', `return ${S}?.state === 'ask'`, 'wall');
    if (await open()) {
      await look('07d-要批准');
      hand('click', ...(await at(['#zhou .zhun .y'])));
      await sleep(620);
      await look('07e-准');
      await over(h, '准了，钩子收到了');
      ok(said(h).behavior === 'allow', h.out.trim());
      await soon('答完自己卷起来', SHUT);
      got('b1');
    }
    await soon('车接着走', `return ${S}?.state === 'run'`);
    if (!blank) await soon('桌面那扇接着开', `return ${S}?.state === 'run'`, 'wall');
    // 三、人先在终端里答了：钩子不声不响地走
    await away(1200);
    use('b2', 'Bash', B);
    h = call('Bash', B);
    await soon('要你点头', `return ${S}.box?.kind === 'let'`);
    say({ type: 'call-started', toolUseId: 'b2', name: 'Bash', input: B });
    await over(h, '在终端里点了，钩子就走');
    ok(h.out === '' && (await js(`return ${S}.state`)) === 'run', '没有替你答');
    got('b2');
    // 四、车窗的云上也能圈
    await js(`await eseat.choose('pane'); return 1`);
    await sleep(2500);
    await js(`eseat.con.look(${S}); return 1`);
    await soon('看着这一趟', `return eseat.con.cur === ${S} && !eseat.con.busy`);
    use('q3', 'AskUserQuestion', Q);
    h = call('AskUserQuestion', Q);
    await soon('信到了', `return !!${S}.box`);
    if (!blank) {
      const g = await at(['#glass']);
      hand('move', g[0] + 60, g[1] + 100);
      await soon('选项题在云上', `return eseat.pane.quiz?.up && eseat.pane.x.heads.length === 3`);
      await sleep(1800);
      await look('07f-云上的选项');
      const f = main(await state()).frame,
        c = JSON.parse(
          await js(
            `const b = document.querySelector('#glass').getBoundingClientRect(), z = eseat.pane.x.heads[2]; return JSON.stringify([b.x + z[0] + 50, b.y + z[1]])`,
          ),
        );
      hand('move', f.x + c[0], f.y + c[1]);
      await soon('指着第三条', `return eseat.pane.opt === 2`);
      await sleep(500);
      hand('click', f.x + c[0], f.y + c[1]);
      await sleep(600);
      await look('07g-云上圈了');
      await over(h, '云上圈的，钩子也收到了');
      ok(said(h).updatedInput?.answers['第三方登录的按钮，放在哪儿？'] === '单独一页', h.out.trim().slice(-60));
    }
    // 五、摘下来，设置和原来一样；没答的那一问放它走
    await js(`await eseat.act('bond', false); return 1`);
    ok(!/eseat/.test(fs.readFileSync(set, 'utf8')), '关掉以后，设置里那一条撤走了');
    got('q3');
    await over(h, '问的人都散了');
    use('toolu_ask2', 'AskUserQuestion', { questions: [{ question: '用哪个主题？' }] });
    await soon('又停下来问你', `return ${S}.state === 'ask'`);
    await js(`await eseat.choose('tags'); return 1`);
    await away();
  });

  // Codex：连着它自己的app-server。扮演它的在test/codex-fake.mjs；中间那根线是真的，由这台Mac自带的Perl去跑
  await step('在立轴上答，Codex', async () => {
    const CMD = 'item/commandExecution/requestApproval',
      sid = await until(
        'Codex的车在跑',
        `return eseat.con.sessions.find((s) => s.kind === 'x' && s.state === 'run' && !s.headless)?.sid`,
      ),
      S = `eseat.con.sessions.find((s) => s.sid === '${sid}')`,
      name = await js(`return ${S}.title`),
      F = new Fake(home),
      last = () => F.said.filter((m) => m.method === undefined).at(-1)?.result,
      told = async (what, f) => {
        for (const t = Date.now(); !f() && Date.now() - t < 9000;) await sleep(60);
        return ok(f(), what);
      },
      wires = () => +sh(`pgrep -f 'app-server-control[.]sock' | wc -l`).stdout;
    await js(`await eseat.choose('tags'); return 1`);
    await away(process.env.SLOW ? 9000 : 4500);
    ok(!wires() || !(await js(`return eseat.wire?.up`)), 'Codex没开，不占着');
    F.loaded = [sid];
    await F.open();
    // 没开的时候隔一会儿才试一回，最多等一分钟
    await until('连上了', `return eseat.wire?.up && eseat.wire.on.size === 1 ? 1 : 0`, '', 80000);
    ok(true, `连上了，它是${await js(`return eseat.wire.agent`)}`);
    log('那根线', sh(`ps -o pid=,rss=,%cpu= -p $(pgrep -f 'app-server-control[.]sock' | head -1)`).stdout.trim());
    F.ask(CMD, { command: `/bin/zsh -lc 'rm -rf dist && npm run build'`, reason: '清掉旧的构建，重新打包' });
    await soon('车停下来', `return ${S}.state === 'ask' && ${S}.box?.kind === 'let'`);
    if (await unroll(name)) {
      await look('07h-Codex要批准');
      hand('click', ...(await at(['#zhou .zhun .y'])));
      await told('准了，它收到了', () => last()?.decision === 'accept');
      await soon('答完自己卷起来', SHUT);
    }
    await soon('车接着走', `return ${S}.state === 'run'`);
    await away(1500);
    F.ask('item/tool/requestUserInput', {
      questions: [
        {
          id: 'side',
          header: '按哪边',
          question: '有两个接口的返回和文档对不上，按哪边改？',
          isSecret: false,
          options: [
            { label: '按文档改接口', description: '调用方不用动' },
            { label: '按接口改文档', description: '最快' },
          ],
        },
      ],
    });
    await soon('给了选项', `return ${S}.box?.kind === 'pick'`);
    if (await unroll(name)) {
      hand('click', ...(await at(['#zhou .tiao', 1])));
      await sleep(560);
      await look('07i-Codex的选项');
      await told('圈好的，它收到了', () => last()?.answers?.side?.answers[0] === '按接口改文档');
      await soon('答完自己卷起来', SHUT);
    }
    // 它退了，线跟着断，不留人；正问着的也收走
    F.ask(CMD, { command: 'ls' });
    await soon('还在问', `return !!${S}.box`);
    F.close();
    await soon('它退了，那一问也收走', `return !${S}.box && !eseat.wire.p`);
    ok(!wires(), '那根线没留下');
    // 那头已经不听了，这头还在写：写不进去就算了，应用不能跟着没
    const left = await js(
      `const P = (await claude.use('desktop')).childProcess, p = P.spawn('/bin/sh', ['-c', 'exec 0<&-; sleep 1; exit 7'], {}), over = new Promise((r) => p.on('close', r)); await p.pid; await new Promise((r) => setTimeout(r, 500)); for (let i = 0; i < 3; i++) await p.stdin.write('x\\n'); return await over`,
    );
    ok(left === 7, `那头先走了，往里写也不碍事（${left}）`);
    await away();
  });

  await step('印小组件', async () => {
    const now = `${home}/Library/Application Support/eseat/widget/now.json`,
      at = () => (fs.existsSync(now) ? fs.statSync(now).mtimeMs : 0),
      // 交一张活，看它印不印得出来
      press = async (what, line) => {
        const was = at(),
          t = Date.now();
        await js(
          `const L = eseat.con.counts().all;
           eseat.desk.N.press({ line: '${line}', season: null, s: L[0].pack(), list: L.slice(1).map((x) => x.pack()), idle: ['', ''] });
           return 1`,
        );
        while (at() === was && Date.now() - t < T) await sleep(100);
        ok(at() !== was, `${what}，${((Date.now() - t) / 1000).toFixed(1)}秒`);
      };
    await press('印一张', 'fuji');
    await sleep(7000); // 那扇窗不在屏幕上，闲一会儿就可能被系统叫去睡，再来活的时候得醒得过来
    await press('隔一会儿再印', 'fuji');
    await sleep(7000);
    await press('换条线印', 'norway');
    await sleep(38000);
    await left('press', '四十秒没活，印画的那扇也走了');
  });
  await step('费不费电', async () => {
    await pick('放在哪儿/名签');
    await sleep(4000);
    log('CPU 名签', cpu());
    await pick('放在哪儿/车窗');
    await sleep(4000);
    log('CPU 车窗', cpu());
    const f = main(await state()).frame;
    ok(
      Math.abs(f.width - 712) < 2 &&
        f.y > 100 &&
        (await js(`return eseat.form === 'pane' && document.querySelector('#glass').contains(eseat.scene.cv)`)),
      '换回车窗，大小位置都对',
    );
    await look('18-换回车窗');
  });

  // 到站给的票：插在窗角，点开翻面，去票夹里找到它；回了话，剪一个口收走
  await step('车票', async () => {
    if (blank) return;
    const say = await writer(),
      dir = `${home}/Library/Application Support/eseat/tickets`,
      inBook = async (q, i = 0) => {
        const w = (await state()).book,
          b = JSON.parse(
            await js(
              `const b = document.querySelectorAll(${JSON.stringify(q)})[${i}].getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.y + b.height / 2])`,
              'book',
            ),
          );
        return [w.x + b[0], w.y + b[1]];
      },
      shut = async () => {
        hand('key', 13, 'cmd');
        let s;
        for (let i = 0; i < 20 && (s = await state()).book; i++) await sleep(200);
        return s;
      },
      held = (say, not = 0) =>
        soon(say, `return book.card.big && !book.card.go && book.card.t.n !== ${not} && book.card.t.title`, 'book', T);
    // 到站久了的那一趟，手挪开窗、停上三秒多，车就回去看正在问你的；人在窗边翻看的时候，鼠标都在窗上动着
    let to = 24;
    const over = async () => {
      const [x, y] = await at(['#glass']);
      hand('move', x + (to = -to), y); // 每回换个地方，停在原处不算动
      await sleep(300);
      await js(`eseat.con.look(${S}); return 1`);
      await soon('换到这一趟', `return eseat.con.cur === ${S} && !eseat.con.busy`);
    };
    if ((await form()) !== 'pane') await pick('放在哪儿/车窗');
    await next.tell('back', 900);
    await over();
    if (!(await soon((v) => '票插在窗角：' + v, TUCK, '', T))) return;
    const id = await js(`return eseat.card.t.id`),
      it = () => JSON.parse(fs.readFileSync(`${dir}/${id}.json`, 'utf8'));
    await look('18b-票插在窗角', 900);
    await over(); // 慢的机器上截一张图要好几秒，手停久了，车就回去看正在问你的那一趟
    await soon('票还插着', TUCK, '', T);
    const [x, y] = await at(['#glass .piao .yi']);
    hand('move', x, y - 14);
    await soon('指到了，往上抽一点', `return eseat.card.at === 'up'`);
    hand('click', x, y - 20);
    await soon('拿到眼前', BIG);
    await look('18c-拿到眼前', 600);
    hand('key', 49);
    await soon('翻过来', BACK);
    await look('18d-背面', 600);
    hand('click', ...(await at(['#glass .lan [data-k=book]'])));
    await until('票夹开了', `return window.book?.fens.length`, 'book', T);
    let s = await state();
    ok(s.book && s.active && s.front === 'E席', `票夹是一扇正经的窗：${JSON.stringify(s.book)}`);
    ok(main(s).shown && main(s).level === 0, `翻着票夹，车窗让到它后面：${main(s).level}`);
    log(
      '票夹里',
      await js(`return book.list.length + '张，' + document.querySelectorAll('.ji').length + '天'`, 'book'),
    );
    await held((v) => '翻到刚才那张：' + v);
    await look('18e-票夹，翻到那张', 900);
    hand('key', 124);
    await held((v) => '按右键，换下一张：' + v, it().n);
    hand('key', 53);
    await soon('放回去', `return !book.card.on`, 'book');
    await soon(
      (v) => `没留影的，暗房里照当时的样子冲了出来，眼前${v}份`,
      `const L = book.fens.filter((f) => f.near && f.k); return !book.dev && !book.busy && L.length > 1 && L.every((f) => f.S[0].shot) && L.length`,
      'book',
      3 * T,
    );
    await look('18f-票夹', 900);
    hand('click', ...(await inBook('[role=tab]', 1)));
    await soon(
      (v) => '按项目翻：' + v,
      `return document.querySelectorAll('[role=tab]')[1].getAttribute('aria-selected') === 'true' && [...document.querySelectorAll('.ji b')].map((b) => b.textContent).join('、')`,
      'book',
    );
    await look('18g-按项目', 3000);
    hand('click', ...(await inBook('[role=tab]', 0)));
    await sleep(500);
    s = await shut();
    ok(!s.book && main(s).shown && main(s).level === 3, `⌘W合上票夹，车窗还在，又回到最前：${main(s).level}`);
    await left('book', '票夹合上，它那一页也走了');
    log('选', await bar('会话/票夹'));
    await until('从菜单也能打开', `return window.book?.fens.length`, 'book', T);
    await sleep(600);
    await shut();
    sh('open -g eseat://book');
    await until('从链接也能打开', `return window.book?.fens.length`, 'book', T);
    await sleep(600);
    ok(!(await shut()).book, '又合上了');
    // 设置开着，票夹也要能到最前面来；两扇窗点到谁谁在前
    const front = async (what, who) => {
      let s;
      for (let i = 0; i < 20 && (s = await state()).order[0] !== who; i++) await sleep(150);
      ok(
        s.order[0] === who && atop(s, 'set', 'main') && atop(s, 'book', 'main') && main(s).level === 0,
        `${what}：${s.order.join('、')}`,
      );
    };
    log('选', await bar('E席/设置'));
    await until('设置打开', `return !!document.querySelector('[data-f][aria-pressed=true]')`, 'set', T);
    log('选', await bar('会话/票夹'));
    await until('设置没关，再开票夹', `return window.book?.fens.length`, 'book', T);
    await front('票夹在最前面', 'book');
    await look('18h-设置开着，票夹在前', 900);
    log('选', await bar('E席/设置'));
    await front('再叫设置，设置又到前面', 'set');
    await look('18i-又换设置在前', 600);
    log('选', await bar('会话/票夹'));
    await front('再叫票夹', 'book');
    await next.tell('back', 900);
    s = await state();
    ok(next.is().active && main(s).level === 3, `去了别的应用，车窗还在最前：${main(s).level}`);
    await look('18j-去了别的应用', 600);
    log('选', await bar('会话/票夹'));
    for (let i = 0; i < 20 && !(s = await state()).active; i++) await sleep(150);
    ok(s.order[0] === 'book' && atop(s, 'book', 'main'), `回来接着翻，票夹在最前面：${s.order.join('、')}`);
    await shut();
    log('选', await bar('E席/设置'));
    await sleep(500);
    hand('key', 13, 'cmd');
    await sleep(900);
    s = await state();
    ok(!s.set && !s.book && main(s).level === 3, '都关了，车窗回到最前');
    ok(it().shot && !it().nip && fs.statSync(`${dir}/${id}.jpg`).size > 9000, `票存好了，画也在：${id}`);
    await over();
    if (!(await soon('票还插着', TUCK, '', T)))
      log(
        await js(
          `const { con: c, card: k, scene: s, till: t } = eseat; return JSON.stringify([c.cur?.title, c.cur?.state, c.busy, !!c.back, !!c.muster, !!eseat.pane.gate, k.at, s.mode, s.wait, s.fade, s.off, s.inTunnel, !!s.parting, !!t.of(c.cur), t.of(c.cur)?.shot, !!t.of(c.cur)?.pic])`,
        ),
      );
    say('user', { content: '好，就这样' });
    await soon('剪一个口，收走了', `return !eseat.card.on && eseat.card.el.hidden`, '', 20000);
    await sleep(600);
    ok(it().nip === 1, '票夹里那张也剪过了');
    say('assistant', { id: 'msg_fare', stop_reason: 'end_turn', content: [{ type: 'text', text: '好的。' }] });
    await sleep(1500);
    await next.tell('back', 900);
    await away(500);
  });

  await step('关掉再开', async () => {
    await pick('放在哪儿/名签');
    await sleep(2500);
    await js(`eseat.set.rackX = 0.4; localStorage.setItem('eseat.rackX', '0.4'); return 1`);
    await next.tell('back', 1500);
    await again();
    await woke();
    await soon('还是名签，还在原来的地方', `return eseat.form === 'tags' && eseat.set.rackX === 0.4`);
    await sleep(1500);
    const s = await state();
    ok(main(s).frame.y === 0 && !main(s).key && next.is().key, '自己打开的时候，不抢键盘');
    const id = await js(`return eseat.con.sessions.find((s) => s.title === 'login-refactor')?.sid`);
    await again(`eseat://session/${id}`);
    await woke();
    await soon(
      '关着的时候点小组件，打开以后直接到那一趟',
      `return eseat.hang.up && eseat.hang.s.title === 'login-refactor'`,
    );
    await js(`eseat.hang.close(); return 1`);
    await sleep(900);
    await js(`localStorage.clear(); return 1`);
    await next.tell('full', 3800);
    await again();
    await woke();
    await soon('头一回打开时正好全屏，就先挂成名签', `return eseat.form === 'tags'`);
    await next.tell('back', 3600);
  });

  // 在高清屏上、动画开着，把票夹翻一遍。试车的机器默认是一倍屏、“减弱动态效果”：背面露出正面的反字，就是这么漏过去的
  const leaf = async (q) => {
    const IN = `const L = book.fens.filter((f) => f.near); return !book.busy && !book.jobs.length && L.length > 0 && L.every((f) => f.classList.contains('on')) && L.length`;
    log('选', await bar('会话/票夹'));
    await until('票夹开了', `return window.book?.fens.length`, 'book', T);
    ok((await drive('place', JSON.stringify([q.x + 110, q.y + 30, 1060, 740]), 'book')) === 2, '票夹挪到高清屏上');
    await js(`book.still = book.card.still = false; return 1`, 'book');
    await soon((v) => `票摆好了，眼前${v}份`, IN, 'book', T);
    const w = (await state()).book;
    hand('move', w.x + w.width - 40, w.y + w.height - 60);
    await js(`book.fens[0].click(); return 1`, 'book');
    await soon('拿起来，两面都画清楚了', `return book.card.big && !book.card.go && Math.min(...book.card.made) > 2`, 'book', T); // prettier-ignore
    // 从后台叫出来的，系统多半不把键盘给它，这一段就不靠键盘；键盘上的那几下，“车票”里试过了
    await js(`book.card.flip(); return 1`, 'book');
    await soon('翻过去，停稳了', `return book.card.q.f.p === 180 && !book.card.go`, 'book', T);
    await sleep(900);
    const v = JSON.parse(
        await js(
          `const { small } = await import('./js/ticket.js'), k = book.card, b = k.yi.getBoundingClientRect(),
             at = (c, rev) => {
               const t = Object.assign(document.createElement('canvas'), { width: 320, height: 160 }), g = t.getContext('2d', { willReadFrequently: true });
               if (rev) g.setTransform(-1, 0, 0, 1, 320, 0);
               g.drawImage(c, c.width * 0.05, c.height * 0.05, c.width * 0.9, c.height * 0.9, 0, 0, 320, 160);
               return [...small(t, 40).getContext('2d').getImageData(0, 0, 40, 20).data].filter((_, i) => i % 4 < 3);
             };
           return JSON.stringify({ box: [b.x + b.width * 0.05, b.y + b.height * 0.05, b.width * 0.9, b.height * 0.9], like: [at(k.cv[1]), at(k.cv[0]), at(k.cv[0], 1)] })`,
          'book',
        ),
      ),
      see = pix(w.x + v.box[0], w.y + v.box[1], v.box[2], v.box[3]),
      far = v.like.map((L) => Math.round((L.reduce((a, x, i) => a + Math.abs(x - see[i]), 0) / L.length) * 10) / 10);
    ok(far[0] < 12 && far[0] < Math.min(far[1], far[2]) / 2, `屏幕上看见的是背面：和背面差${far[0]}，和正面差${far[1]}，和正面的反字差${far[2]}`); // prettier-ignore
    sh(`screencapture -x -D 2 "${out}/21-高清屏上，票的背面.png"`);
    await js(`book.card.close(); return 1`, 'book');
    await soon('放回去', `return !book.card.on && !book.card.go && !document.querySelector('.qu')`, 'book');
    // 放回去的路上就往下滚：票跟着票夹走，不钉在窗上。手慢了，票已经放好了，就再来一回
    let trip = [[0, 0]];
    for (let n = 0; n < 4 && trip.at(-1)[1] < 40; n++) {
      await js(`scrollTo(0, 0); return 1`, 'book');
      await sleep(600);
      await js(`book.fens[1].click(); return 1`, 'book');
      await until('拿起来', `return book.card.big && !book.card.go`, 'book', T);
      await js(
        `const at = (e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, f = book.fens[1], L = (window.trip = []),
           go = () => {
             if (book.card.el.hidden) return;
             const [a, z] = [at(book.card.yi), at(f)];
             L.push([Math.hypot(a[0] - z[0], a[1] - z[1]), scrollY]);
             requestAnimationFrame(go);
           };
         book.card.close();
         go();
         return 1`,
        'book',
      );
      for (let i = 0; i < 14; i++) (hand('wheel', 0, -50), await sleep(8));
      await until('放回去', `return !book.card.on && book.card.el.hidden && !document.querySelector('.qu')`, 'book');
      trip = JSON.parse(await js(`return JSON.stringify(trip)`, 'book'));
    }
    const off = Math.round(Math.max(...trip.slice(1).map((r, i) => r[0] - trip[i][0]))); // 哪一帧比上一帧又远了：没跟上
    ok(trip.at(-1)[1] >= 40 && off < 6 && trip.at(-1)[0] < 6, `放回去的路上滚了${Math.round(trip.at(-1)[1])}，票一直跟着：最多又远了${off}，放下时差${Math.round(trip.at(-1)[0])}`); // prettier-ignore
    hand('move', w.x + w.width / 2, w.y + w.height / 2);
    for (let i = 0; i < 90; i++) (hand('wheel', 0, i % 45 < 30 ? -420 : 420), await sleep(16));
    await soon((v) => `猛翻一阵，眼前${v}份都在，没有空着的`, IN, 'book', T / 4);
    sh(`screencapture -x -D 2 "${out}/22-高清屏上，猛翻过.png"`);
    await soon('没留影的都补画好了', `return !book.dev && book.fens.filter((f) => f.near).every((f) => f.S[0].shot)`, 'book', 2 * T); // prettier-ignore
    await left('dark', '补画旧票的那扇看不见的窗，没活就走');
    await drive('close', '', 'book');
    await left('book', '票夹合上');
  };
  await step('两块屏幕', async () => {
    const two = spawn('build/screen', [], { stdio: ['ignore', 'pipe', 'inherit'] });
    log('接上', await new Promise((r) => two.stdout.once('data', (d) => r(String(d).trim()))));
    await sleep(3500);
    const L = JSON.parse(
        await js(
          `const D = await claude.use('desktop'); return JSON.stringify((await D.screen.getAllDisplays()).map((d) => ({ main: d.primary, label: d.label, ...d.bounds })))`,
        ),
      ),
      o = L.find((d) => !d.main),
      walls = async () => (await state()).pages.filter((p) => p.role === 'wall').length;
    if (ok(L.length === 2, '认出两块屏幕')) {
      await pick('放在哪儿/桌面');
      await sleep(2500);
      log('选', await pick('每块屏幕都画'));
      await sleep(1500);
      for (const p of ['wall:0', 'wall:1']) await woke(p);
      ok((await walls()) === 2, '两块屏幕都画上');
      log('选', await pick('挂在哪块屏幕/' + (o.label || '第二块屏幕')));
      await sleep(3500);
      const f = main(await state()).frame;
      ok(f.x >= o.x && f.x + f.width <= o.x + o.width, `签挪到另一块屏幕：${f.x}，${f.width}`);
      if (!blank) sh(`screencapture -x -D 1 "${out}/19-主屏.png"; screencapture -x -D 2 "${out}/20-另一块屏幕.png"`);
      two.kill('SIGKILL');
      await sleep(6000);
      ok((await walls()) === 1, '拔掉以后，只剩一扇');
      const b = main(await state()).frame,
        [W] = JSON.parse(await js(`return JSON.stringify([screen.width])`));
      ok(b.x >= 0 && b.x + b.width <= W, `签自己回到主屏：${b.x}，${b.width}`);
    }
    two.kill('SIGKILL');
    await pick('放在哪儿/车窗');
    await sleep(2000);
    ok((await form()) === 'pane' && main(await state()).frame.width === 712, '换回车窗');
    // 挪到高清屏上，画面要跟着变细；挪回来再变回去
    const fine = spawn('build/screen', ['2'], { stdio: 'ignore' }),
      put = (x, y) =>
        js(
          `await claude.use('desktop').then((D) => D.window.setBounds({ x: ${x}, y: ${y}, width: 712, height: 414 })); return 1`,
        );
    await sleep(8000);
    const q = JSON.parse(
      await js(
        `const D = await claude.use('desktop'); return JSON.stringify((await D.screen.getAllDisplays()).find((d) => !d.primary)?.bounds || null)`,
      ),
    );
    if (q) {
      const fits = (n) =>
        `return devicePixelRatio === ${n} && eseat.scene?.W === ${n} * document.querySelector('#glass').clientWidth`;
      await put(q.x + 200, q.y + 120);
      await soon('挪到高清屏上，一个点画两个像素', fits(2));
      if (!blank) await leaf(q);
      await put(200, 200);
      await soon('挪回来，一个点画一个', fits(1));
    } else log('没认出高清的那块');
    fine.kill('SIGKILL');
    await sleep(4000);
  });

  // 系统里画画的那个进程坏了，收掉另起一个（睡醒、显卡重启、被系统收走，也是这样没的）：窗外、票夹里的、手里的、名签，都自己画回来
  await step('画画的进程没了', async () => {
    const full = `const ok = (c) => c.width > 4 && c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] > 250;`,
      gpu = () => sh('pgrep -x com.apple.WebKit.GPU').stdout.trim(),
      gone = async (what) => {
        const was = gpu(),
          r = await js(`window.__was = eseat.scene; return await (await claude.use('desktop')).native.revive()`);
        await sleep(400);
        ok(r === true && gpu() !== was, `${what}：${was}没了`);
      },
      papers = `${full} const L = book.fens.filter((f) => f.near); return L.length > 0 && L.every((f) => ok(f.cv.at(-1))) && book.card.big && book.card.cv.every(ok)`,
      slips = `${full} const L = [...eseat.tags.it.values()].filter((i) => i.at === 'full'); return L.length > 0 && L.every((i) => ok(i.cv))`;
    await soon('车窗画着', `return !!eseat.scene?.ready`, '', 60000);
    await bar('会话/票夹');
    await until('票夹开了', `return window.book?.fens.some((f) => f.near && f.k) ? 1 : 0`, 'book', T);
    await js(`book.fens.find((f) => f.near).click(); return 1`, 'book');
    await soon('票夹里的、手里的都画着', papers, 'book', 30000);
    await gone('开着票夹，手里拿着一张');
    await soon('票夹里的、手里的都回来了', `if (!book.era) return false; ${papers}`, 'book', 30000);
    await soon('窗外又画上了', `return !!eseat.scene?.ready && eseat.scene !== window.__was`, '', 60000);
    await drive('close', '', 'book');
    await left('book', '票夹合上');
    await js(`await eseat.choose('tags'); return 1`);
    await away(4500);
    await soon('名签写着', slips, '', 20000);
    await sleep(28000); // 三十秒里只收一回
    await gone('挂着名签');
    await soon('名签又写上了', slips, '', 20000);
    await js(`await eseat.choose('pane'); return 1`);
    await soon('换回车窗，画着', `return eseat.form === 'pane' && !!eseat.scene?.ready`, '', 60000);
  });

  // 走了九轮的：站高了看一片湖。指着哪户人家，旁边就挂出一张小纸条；卷起来，眼睛坐回车里
  await step('走了九轮的横卷', async () => {
    const id = rounds(home),
      roll = `eseat.rolls().find((t) => t.id === '${id}')`,
      eye = `[eseat.scene.hc, eseat.scene.hz, eseat.scene.my]`, // 眼睛多高、地平线在哪儿、月亮多高
      busy = `eseat.scroll.busy`;
    await until('读到九轮的那一趟', `return ${roll}?.stops.length === 9`, '', T);
    const was = await js(`return eseat.scene ? JSON.stringify(${eye}) : ''`);
    await js(`eseat.unroll('${id}'); return 1`);
    await soon('走了九轮的也展开', `return eseat.scroll.on && !${busy}`, '', T);
    ok(await js(`return !!eseat.scene.lake && eseat.scene.hc > 20`), '站高了，看见一片湖');
    const pts = JSON.parse(
        await js(
          `const b = eseat.scroll.heart.getBoundingClientRect(); return JSON.stringify(eseat.scroll.pts.filter((p) => p.k === 'edit').map((p) => [b.x + p.px * b.width, b.y + (1 - p.y) * b.height, p.l]))`,
        ),
      ),
      g = main(await state()).frame;
    ok(pts.length === 21, `改过的文件都有一户：${pts.length}`);
    for (const [x, y, l] of [pts[0], pts.at(-1)]) {
      hand('move', g.x + x, g.y + y);
      await soon(
        `指着${l}，纸条看得见`,
        `const s = document.querySelector('#slip'); return s.classList.contains('on') && s.textContent.includes('${l}') && +getComputedStyle(s).opacity > 0.9`,
      );
    }
    await look('24-走了九轮的横卷', 1200);
    await away();
    await js(`eseat.scroll.close(); return 1`);
    await soon('卷起来', `return !eseat.scroll.on && !${busy}`);
    await sleep(1500);
    if (was)
      await soon(
        `眼睛坐回车里：${was}`,
        `return !eseat.scene.lake && ${eye}.every((x, i) => Math.abs(x - ${was}[i]) < 0.01)`,
      );
  });

  await step('登录时打开', async () => {
    const v = await js(
      `const D = await claude.use('desktop'); return JSON.stringify([await D.native.login(true), await D.native.login(false)])`,
    );
    ok(v === '[true,false]', '登录项能登记，也能撤掉');
  });
};
