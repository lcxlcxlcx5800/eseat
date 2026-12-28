// 试车的路线：像人一样用一遍，每一步看它该有的反应有没有来
import { spawn } from 'child_process';
export default async (E) => {
  const {
      sh,
      sleep,
      log,
      hand,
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
    blank = !!process.env.BLANK,
    // 有的虚拟机画得太慢，那里只试反应，不等画面
    look = async (name, ms = 0) => {
      if (blank) return;
      await sleep(ms);
      await shot(name);
    },
    form = () => js(`return eseat.form`),
    // 关掉的窗该真的走掉，不留在内存里
    left = async (role, what) => {
      let v;
      for (let i = 0; i < 40; i++, await sleep(400)) if (!(v = (await state()).alive).includes(role)) break;
      ok(!v.includes(role), `${what}，还在的：${v.join()}`);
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
    // 立轴刚收起，那一排还在往回挪：等流苏站稳了再说它在哪儿
    tassel = async () => {
      let was;
      for (let i = 0; i < 40; i++, await sleep(150)) {
        const at = JSON.parse(
          await js(
            `const b = eseat.tags.tas.getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.bottom - 6])`,
          ),
        );
        if (was && Math.hypot(at[0] - was[0], at[1] - was[1]) < 0.6) return at;
        was = at;
      }
      return was;
    },
    // 看过的签只露个尾巴：先指一下流苏，整排都垂下来，再挪过去
    reach = async (t) => {
      const f = main(await state()).frame,
        u = await tassel();
      hand('move', f.x + u[0], f.y + u[1]);
      if (!(await down(t))) return false;
      await sleep(500);
      const q = await tag(t);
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
    };
  const OPEN = `return eseat.hang.up && eseat.hang.o > 0.98 && eseat.hang.s.title`,
    SHUT = `return !eseat.hang.up && eseat.hang.o < 0.02`;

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
    hand('key', 13, 'cmd');
    await sleep(900);
    ok(!(await state()).set && main(await state()).shown, '⌘W关掉设置，车窗还在');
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
    // 坐一圈回来，内存不该越攒越多
    log('CPU 葡萄牙', cpu());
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
    const f = main(await state()).frame;
    if (!(await down('docs-site'))) return;
    await sleep(process.env.SLOW ? 1800 : 300); // 一排签站稳了再指，不然指到旁边那张
    const q = await tag('docs-site');
    await js(
      `window.__x = [];
       const i = [...eseat.tags.it.values()].find((i) => i.s.title === 'docs-site');
       const f = () => { if (!eseat.hang.up) __x.push(+i.x.toFixed(1)); if (__x.length < 400) requestAnimationFrame(f); };
       f();
       return 1;`,
    );
    hand('move', f.x + q[0], f.y + q[1]);
    await soon((v) => '停在签上，立轴展开：' + v, OPEN);
    const xs = JSON.parse(await js(`return JSON.stringify([...new Set(__x)])`));
    ok(Math.max(...xs) - Math.min(...xs) < 3, '别的签垂下来时，鼠标底下这张不动');
    ok(next.is().key, '只是看看的时候，键盘不动');
    await look('05-立轴', 1200);
    await away();
    await soon('移开就卷起来', SHUT);
    await sleep(500);
    if (!(await down('login-refactor'))) return;
    const r = await tag('login-refactor');
    hand('click', f.x + r[0], f.y + r[1]);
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
    const f = main(await state()).frame,
      t = await tassel(),
      x0 = await js(`return eseat.set.rackX`);
    hand('click', f.x + t[0], f.y + t[1]);
    await soon('点一下流苏，请勿打扰', `return eseat.tags.nap`);
    ok(next.is().key, '键盘没被抢走');
    await look('08-请勿打扰', 900);
    hand('click', f.x + t[0], f.y + t[1]);
    await soon('再点一下，收回去', `return !eseat.tags.nap`);
    await away(900);
    hand('drag', f.x + t[0], f.y + t[1], f.x + t[0] - 200, f.y + t[1] + 4);
    await sleep(900);
    const x1 = await js(`return eseat.set.rackX`);
    ok(Math.abs((x1 - x0) * f.width + 200) < 14, `往旁边拖，整排跟着挪：${((x1 - x0) * f.width).toFixed(0)}`);
    await away(900);
    const u = await tassel();
    if (!blank) {
      hand('right', f.x + u[0], f.y + u[1]);
      await look('09-右键菜单', 1200);
      hand('key', 53);
      await sleep(500);
    }
    hand('drag', f.x + u[0], f.y + u[1], f.x + u[0] + 200, f.y + u[1] + 4);
    await away(900);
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
    const id = await js(`return eseat.con.sessions.find((s) => s.title === 'login-refactor')?.sid`);
    sh(`open -g eseat://session/${id}`);
    await soon('从链接打开一个会话', `return eseat.hang.up && eseat.hang.s.title === 'login-refactor'`);
    hand('key', 53);
    await sleep(900);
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
      ok(f.x === o.x && f.width === o.width, `签挪到另一块屏幕：${f.x}，${f.width}`);
      if (!blank) sh(`screencapture -x -D 1 "${out}/19-主屏.png"; screencapture -x -D 2 "${out}/20-另一块屏幕.png"`);
      two.kill('SIGKILL');
      await sleep(6000);
      ok((await walls()) === 1, '拔掉以后，只剩一扇');
      ok(main(await state()).frame.x === 0, '签自己回到主屏');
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
      await put(200, 200);
      await soon('挪回来，一个点画一个', fits(1));
    } else log('没认出高清的那块');
    fine.kill('SIGKILL');
    await sleep(4000);
  });

  await step('登录时打开', async () => {
    const v = await js(
      `const D = await claude.use('desktop'); return JSON.stringify([await D.native.login(true), await D.native.login(false)])`,
    );
    ok(v === '[true,false]', '登录项能登记，也能撤掉');
  });
};
