// 试车的路线：像人一样用一遍，每一步看它该有的反应有没有来
import { spawn } from 'child_process';
export default async (E) => {
  const { sh, sleep, log, hand, js, state, pick, until, soon, mirror, shot, cpu, step, ok, main, out, next, again } = E,
    T = 60000,
    blank = !!process.env.BLANK,
    // 有的虚拟机画得太慢，那里只试反应，不等画面
    look = async (name, ms = 0) => {
      if (blank) return;
      await sleep(ms);
      await shot(name);
    },
    form = () => js(`return eseat.form`),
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
    down = (t) =>
      soon(
        `“${t}”的签垂着`,
        `return [...eseat.tags.it.values()].some((i) => i.s.title.includes(${JSON.stringify(t)}) && i.d > 0.95)`,
      ),
    tassel = async () =>
      JSON.parse(
        await js(
          `const b = eseat.tags.tas.getBoundingClientRect(); return JSON.stringify([b.x + b.width / 2, b.bottom - 6])`,
        ),
      ),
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
      await until('页面', `return !!(window.eseat && eseat.desk && (eseat.scene || ${blank}))`, page, T);
      if (blank) await mirror(page);
      await until(
        '读完日志',
        `return eseat.con.sessions.length > 3 && eseat.con.counts().all.length > 0 && (eseat.scene?.ready || ${blank})`,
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
    log(s.menu.join(' / '));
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
    hand('drag', f.x + f.width / 2, f.y + f.height - 14, f.x + f.width / 2 - 120, f.y + f.height - 74);
    await sleep(500);
    const g = main(await state()).frame;
    ok(Math.hypot(g.x - f.x + 120, g.y - f.y + 60) < 4, `捏着窗边的光挪动：${g.x - f.x}，${g.y - f.y}`);
    await away();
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
    hand('type', 'abc');
    await sleep(600);
    ok(/abc/.test(next.said()), '签架下面的窗口能点能写');
  });

  await step('立轴', async () => {
    const f = main(await state()).frame;
    if (!(await down('docs-site'))) return;
    const q = await tag('docs-site');
    await js(
      `window.__x = [];
       const i = [...eseat.tags.it.values()].find((i) => i.s.title === 'docs-site');
       const f = () => { if (!eseat.hang.up) __x.push(+i.x.toFixed(1)); if (__x.length < 400) requestAnimationFrame(f); };
       f();
       return 1;`,
    );
    hand('move', f.x + q[0], f.y + q[1]);
    await soon('停在签上，立轴展开', OPEN);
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
  });

  await step('登录时打开', async () => {
    const v = await js(
      `const D = await claude.use('desktop'); return JSON.stringify([await D.native.login(true), await D.native.login(false)])`,
    );
    ok(v === '[true,false]', '登录项能登记，也能撤掉');
  });
};
