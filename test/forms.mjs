// 换放法：从菜单换成名签，点开立轴，写一句寄出去，看看插着的那张票，落帘收帘，再换回车窗
import { wipe } from './env.mjs';
export default async ({ p, st, fs, path, assert, TMP, HOME, calls, sleep, log, shot }) => {
  const cwd = '/Users/me/Projects/web',
    pick = (a, b) =>
      p.evaluate(
        ([a, b]) => {
          const find = (m, t) => m.find((x) => x.label?.startsWith(t)),
            i = find(window.__tray.menu, a),
            j = b ? find(i.submenu, b) : i;
          if (j.enabled !== false) j.click();
          return j.enabled !== false;
        },
        [a, b],
      ),
    until = async (what, f, a, ms = 15000) => {
      try {
        await p.waitForFunction(f, a, { timeout: ms });
      } catch {
        assert.fail(what);
      }
    },
    tag = (t) =>
      p.evaluate((t) => {
        const i = [...eseat.tags.it.values()].find((i) => i.s.title === t && i.at === 'full');
        if (!i) return null;
        const b = i.el.getBoundingClientRect();
        return [b.x + b.width / 2, b.y + b.height / 2];
      }, t),
    // 鼠标按屏幕上的位置算：签架的窗口会跟着签伸缩
    to = async (t, press) => {
      const q = await tag(t);
      assert(q, '签没有挂着：' + t);
      st.mouse = [q[0] + st.at.x, q[1] + st.at.y];
      await p.mouse.move(q[0], q[1] - 6);
      await p.mouse.move(q[0], q[1]);
      if (press) await p.mouse.down().then(() => p.mouse.up());
    },
    // 看过的签只露个尾巴，先指一下流苏，整排都垂下来
    reach = async (t, press) => {
      const b = await p.locator('#tas').boundingBox();
      st.mouse = [b.x + b.width / 2 + st.at.x, b.y + b.height - 4 + st.at.y];
      await p.mouse.move(b.x + b.width / 2, b.y + b.height - 4);
      await until(
        '整排垂下来',
        (t) => [...eseat.tags.it.values()].some((i) => i.s.title === t && i.at === 'full' && i.d > 0.97),
        t,
      );
      await sleep(500);
      await to(t, press);
    },
    away = async () => {
      st.mouse = null;
      await p.mouse.move(2, 2);
    },
    up = () => p.evaluate(() => eseat.hang.up && eseat.hang.s.title);
  // 一趟话很多的会话，纸上不能溢出来
  const f = HOME + '/.claude/projects/-Users-me-Projects-web/bbbbbbbb-1111-2222-3333-444444444444.jsonl',
    say = (o) =>
      fs.appendFileSync(
        f,
        JSON.stringify({
          parentUuid: null,
          isSidechain: false,
          cwd,
          sessionId: 'bbbbbbbb-1111-2222-3333-444444444444',
          entrypoint: 'cli',
          uuid: 'b' + Math.random(),
          timestamp: new Date().toISOString(),
          ...o,
        }) + '\n',
      );
  say({ type: 'user', message: { role: 'user', content: '写一份迁移说明' } });
  say({ type: 'custom-title', customTitle: '一个名字特别特别长的会话写满整张名签', timestamp: undefined });
  await sleep(3000);
  say({
    type: 'assistant',
    message: {
      id: 'msg_long',
      model: 'claude-opus-5-6',
      role: 'assistant',
      content: [
        {
          type: 'text',
          text:
            '## 迁移说明\n\n' +
            Array.from(
              { length: 40 },
              (_, i) =>
                `${i + 1}. 第${i + 1}步先运行 \`npm run migrate -- --step=${i + 1} --a-very-long-flag-without-any-space\`，再核对结果。`,
            ).join('\n'),
        },
      ],
      stop_reason: 'end_turn',
      usage: { output_tokens: 10 },
    },
  });
  await sleep(3500);
  // 桌面要独立版才有
  const back = { ...st.at };
  assert.equal(await pick('放在哪儿', '桌面'), false, '这里没有整张桌面，菜单里点不动');
  assert.equal(await pick('放在哪儿', '名签'), true);
  await until('换成名签', () => eseat.form === 'tags');
  await until(
    '有事的签垂下来',
    () => [...eseat.tags.it.values()].filter((i) => i.at === 'full' && i.d > 0.95).length > 1,
  );
  assert.equal(st.at.y, 0, '贴着屏幕顶边');
  assert.deepEqual(st.log.filter((l) => l.startsWith('spaces')).pop(), 'spaces [true,true]', '别人全屏时也在');
  await sleep(1200);
  log('名签', await p.evaluate(() => [...eseat.tags.it.values()].map((i) => i.s.title + ':' + i.at)), st.at);
  await shot('x_tags');
  // 画布全空了（系统里管画布的那个进程没了）：签上的字写得回来
  const inked = () =>
    p.evaluate(() =>
      [...eseat.tags.it.values()]
        .filter((i) => i.at === 'full')
        .map(({ cv }) => cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data[3] > 250),
    );
  assert((await inked()).every(Boolean));
  assert((await p.evaluate(wipe)) > 1);
  await sleep(300);
  assert((await inked()).every(Boolean), '名签空了，没重写');
  // 停上去展开，移开就收
  await to('docs-site');
  await until('停在签上，立轴展开', () => eseat.hang.up && eseat.hang.o > 0.98);
  assert.equal(await up(), 'docs-site');
  assert.equal(await p.evaluate(() => eseat.hang.pen.disabled), true, '问你选哪个的时候，不替你写');
  await sleep(900);
  await shot('x_hang');
  await away();
  await until('移开就收', () => !eseat.hang.up && eseat.hang.o < 0.02);
  // 停够了刚要自己展开的时候按下去，这一下不能落空
  await sleep(700);
  await to('login-refactor');
  await sleep(230);
  await p.mouse.down();
  await sleep(160);
  await p.mouse.up();
  await until('按下去就能写', () => eseat.hang.up && document.activeElement === eseat.hang.pen);
  await p.evaluate(() => eseat.hang.pen.blur());
  const z = await p.locator('#zhou .body').boundingBox();
  await p.mouse.click(z.x + z.width * 0.7, z.y + z.height + 6);
  await until('点纸上空处也能写', () => document.activeElement === eseat.hang.pen);
  await p.keyboard.press('Escape');
  await until('收起', () => !eseat.hang.up && eseat.hang.o < 0.02);
  await away();
  // 话多的那一趟：字都在纸里
  await sleep(700);
  await to('一个名字特别特别长的会话写满整张名签', true);
  await until('点开', () => eseat.hang.up && eseat.hang.o > 0.98);
  await sleep(700);
  await shot('x_hang_long');
  const r = await p.evaluate(() => {
    const b = eseat.hang.p.body,
      m = eseat.hang.mo.getBoundingClientRect(),
      z = b.getBoundingClientRect();
    return {
      over: [b.scrollHeight - b.clientHeight, b.scrollWidth - b.clientWidth],
      room: m.bottom - z.bottom,
      box: m.bottom,
      win: innerHeight,
      n: b.textContent.length,
    };
  });
  log('长话', r);
  assert(r.over.every((x) => x <= 1) && r.room > 20 && r.box < r.win, '字没有溢出那张纸');
  assert.equal(await p.evaluate(() => document.activeElement === eseat.hang.pen), true, '点开就能写');
  // 话没摆全：在纸上往下滚，底下的轴接着往下放，四十步一步不少；Esc先卷回去，立轴还挂着
  const paper = await p.locator('#zhou .shi').boundingBox(),
    tidy = () =>
      p.evaluate(() => {
        const h = eseat.hang,
          z = h.el.getBoundingClientRect(),
          j = h.juan.getBoundingClientRect(),
          li = [...h.wen.querySelectorAll('.li')];
        return {
          whole: h.whole,
          li: li.length,
          h4: h.wen.querySelector('h4')?.textContent,
          code: li.at(-1)?.querySelector('code')?.textContent,
          last: li.length && li.at(-1).getBoundingClientRect().bottom - j.bottom,
          in: [z.left, innerWidth - z.right, innerHeight - z.bottom],
          wide: h.wen.scrollWidth - h.wen.clientWidth,
        };
      });
  assert.equal(
    await p
      .locator('#zhou .xia')
      .textContent()
      .then((t) => t.trim()),
    '往下还有',
  );
  // 拉开、卷回去，一帧一帧看着：纸底和轴之间不露空，写字那一行不动
  const reel = () =>
      p.evaluate(() => {
        const q = (s) => eseat.hang.el.querySelector(s).getBoundingClientRect(),
          R = (window.reel = { n: 0, gap: 0, row: [] });
        (function f() {
          if (window.reel !== R) return;
          R.n++;
          R.gap = Math.max(R.gap, q('.cloth').bottom - q('.mo').bottom);
          R.row.push(q('.zhu').top - q('.line').bottom);
          requestAnimationFrame(f);
        })();
      }),
    steady = async (what) => {
      const { n, gap, row } = await p.evaluate(() => window.reel);
      await p.evaluate(() => (window.reel = null));
      const sway = Math.max(...row) - Math.min(...row);
      log(what, { n, gap: +gap.toFixed(1), sway: +sway.toFixed(1) });
      assert(n > 3 && gap < 1.5 && sway < 3, what + '的时候不露空，写字那一行不动');
    };
  await p.mouse.move(paper.x + 90, paper.y + 60);
  await reel();
  await p.mouse.wheel(0, 90);
  await until('往下拉开', () => eseat.hang.whole);
  await sleep(1200);
  await steady('拉开');
  let w = await tidy();
  log('全文', w);
  assert.deepEqual([w.li, w.h4], [40, '迁移说明']);
  assert.match(w.code, /--step=40 --a-very-long-flag/, '代码原样，一个字不少');
  assert(w.wide <= 1 && w.in.every((x) => x >= 0), '宽出来的那一截也在窗口里');
  assert(w.last > 200, '一屏摆不下，得能往下滚');
  await shot('x_hang_whole');
  const jb = await p.locator('#zhou .juan').boundingBox();
  await p.mouse.move(jb.x + jb.width / 2, jb.y + jb.height / 2);
  await p.mouse.wheel(0, 9e4);
  await until('滚到底', () => eseat.hang.juan.scrollTop > 500);
  await sleep(300);
  assert((await tidy()).last < 1, '滚到底，最后一步看得见');
  await reel();
  await p.keyboard.press('Escape');
  await until('先卷回去', () => !eseat.hang.whole);
  await sleep(800);
  await steady('卷回去');
  w = await tidy();
  assert(
    !w.li && (await up()) && (await p.evaluate(() => document.activeElement === eseat.hang.pen)),
    '卷回去，立轴还挂着，还能接着写',
  );
  // 写一句寄出去
  fs.writeFileSync(
    path.join(TMP, 'orca_list.json'),
    JSON.stringify({
      ok: true,
      result: {
        terminals: [
          {
            handle: 'h7',
            worktreePath: cwd,
            title: '✳ 一个名字特别特别长的会话写满整张名签',
            agentIdentity: 'claude',
            connected: true,
            writable: true,
            preview: '',
          },
        ],
      },
    }),
  );
  await p.keyboard.type('再短一点，三步就好');
  await sleep(300);
  await shot('x_hang_write');
  await p.keyboard.press('Enter');
  await until('寄出以后自己卷起来', () => !eseat.hang.up);
  assert.match(fs.readFileSync(calls, 'utf8'), /terminal send --terminal h7 --text 再短一点，三步就好 --enter --json/);
  // 收起来以后鼠标没动，就不再展开；挪开再指，照样
  await sleep(1200);
  assert.equal(await up(), false, '寄完了别又弹出来');
  // 按esc收
  await away();
  await sleep(900);
  await reach('login-refactor', true);
  await until('再点开一幅', () => eseat.hang.up && eseat.hang.o > 0.98);
  // 这一趟的票插在画的脚边：点开拿到眼前，整张都在窗口里，签让开；翻面；Esc先插回去，立轴还挂着，再按一下才收
  const held = () => eseat.card.big && !eseat.card.go;
  await until('票插在画边上', () => eseat.card.at === 'tuck' && !eseat.card.el.hidden, null, 60e3);
  await sleep(900);
  assert.equal(await p.evaluate(() => eseat.card.t.sid === eseat.hang.s.sid), true, '是这一趟的票');
  await shot('x_hang_ticket');
  await p.locator('#zhou .piao .yi').click();
  await until('拿到眼前', held);
  await sleep(500);
  const near = await p.evaluate(() => {
    const b = eseat.card.yi.getBoundingClientRect(),
      hit = [...eseat.tags.it.values()].filter((i) => {
        const r = i.el.getBoundingClientRect();
        return i.at === 'full' && r.right > b.left + 4 && r.left < b.right - 4 && r.bottom > b.top + 4;
      });
    return {
      box: [b.left, b.top, innerWidth - b.right, innerHeight - b.bottom],
      w: b.width,
      hit: hit.map((i) => i.s.title),
    };
  });
  log('立轴上的票', near);
  assert(near.w > 330 && near.box.every((x) => x > 0), '整张都在窗口里');
  assert.deepEqual(near.hit, [], '签没有压在票上');
  await shot('x_hang_ticket_big');
  await p.keyboard.press('Enter');
  await until('翻面', () => Math.abs(Math.abs(eseat.card.q.f.p) - 180) < 1);
  await shot('x_hang_ticket_back');
  await p.keyboard.press('Escape');
  await until('先插回去', () => eseat.card.at === 'tuck');
  assert.equal(await up(), 'login-refactor', '立轴还挂着');
  await p.keyboard.press('Escape');
  await sleep(1500);
  assert.equal(await up(), false, 'esc收起');
  // 落帘收帘
  await away();
  await sleep(700);
  await p.evaluate(() => eseat.draw(1));
  await until('落帘，签都收上去', () => eseat.tags.nap && [...eseat.tags.it.values()].every((i) => i.at === 'hide'));
  await p.evaluate(() => eseat.draw(0));
  await until('收帘，看过的露出签尾', () => [...eseat.tags.it.values()].some((i) => i.at === 'tuck' && i.d > 0.1));
  // 垂着字条的时候展开立轴，字条得让开，不然叠在一起；立轴收了，再说一遍
  const slip = () => document.querySelector('#memo').classList.contains('on');
  await p.evaluate(() => eseat.tags.memo('说一句，看得见'));
  await until('字条垂下来', slip);
  await p.evaluate('window.__key()');
  await until('展开了', () => eseat.hang.up && eseat.hang.o > 0.98);
  assert.equal(await p.evaluate(slip), false, '字条让开了');
  await p.keyboard.press('Escape');
  await until('收起', () => !eseat.hang.up && eseat.hang.o < 0.02);
  await until('字条又垂下来', slip);
  await p.evaluate(() => eseat.tags._lift());
  await until('字条收了', () => document.querySelector('#memo').hidden);
  // 快捷键展开最该看的那一幅
  await p.evaluate(() => (eseat.con.ack.clear(), eseat.tags.sync()));
  await p.evaluate('window.__key()');
  await until('快捷键展开', () => eseat.hang.up && eseat.hang.o > 0.98);
  // 立轴开着，别的签收上去了，窗口也不许缩：正点着纸上的字，窗口一动就点空了
  await p.evaluate(() => eseat.tags._over(true));
  const down = () => [...eseat.tags.it.values()].filter((i) => i.at === 'full').length;
  await until('整排垂下来', `(${down})() > 3`);
  await sleep(900);
  const wide = await p.evaluate(() => innerWidth);
  await p.evaluate(() => eseat.tags._over(false));
  await until('别的签收上去', `(${down})() < 3`);
  await until('都停稳了', () => !eseat.tags.go, null, 20e3);
  await sleep(600);
  assert.deepEqual(await p.evaluate(() => [eseat.hang.up, innerWidth]), [true, wide], '立轴开着，窗口不动');
  await p.keyboard.press('Escape');
  await until('收起', () => !eseat.hang.up && eseat.hang.o < 0.02);
  // 网页按窗口的大小占内存：立轴收了，窗口也得缩回去，只留签那么高
  await until('窗口缩回去', () => innerHeight < 300, null, 12e3);
  // 横卷从屏幕顶上展开，卷起来还是名签
  await p.evaluate(() => eseat.unroll());
  await until('横卷', () => eseat.scroll.on && document.documentElement.classList.contains('rolled'));
  await sleep(4000);
  await shot('x_tags_scroll');
  await p.evaluate(() => eseat.scroll.close());
  await until('卷起来', () => !eseat.scroll.on && !document.documentElement.classList.contains('rolled'), null, 20000);
  await sleep(1500);
  assert.equal(await p.evaluate(() => eseat.form), 'tags');
  assert.equal(st.at.y, 0);
  // 换回车窗，回到原来的地方
  await pick('放在哪儿', '车窗');
  await until('换回车窗', () => eseat.form === 'pane');
  await sleep(1500);
  assert.deepEqual(st.at, back, '回到原来的位置');
  assert.deepEqual(await p.evaluate(() => [innerWidth, innerHeight]), [712, 414]);
  await sleep(1200);
  await shot('x_pane_again');
  const lit = await p.evaluate(
    () => eseat.scene.ready && document.querySelector('#glass').contains(document.querySelector('#view')),
  );
  assert(lit, '窗外回到玻璃后面');
  // 抓住玻璃拖，窗跟着走，画不倒着走，也不算点了一下；松了手，新位置记住
  const g = await p.locator('#glass').boundingBox(),
    from = [st.at.x + g.x + g.width / 2, st.at.y + g.y + g.height / 2],
    was = { ...st.at },
    go = async (x, y) => {
      st.mouse = [from[0] + x, from[1] + y];
      await p.mouse.move(st.mouse[0] - st.at.x, st.mouse[1] - st.at.y);
    };
  await p.evaluate(() => (eseat.pane.msg = null));
  await go(0, 0);
  await p.mouse.down();
  for (let i = 1; i <= 15; i++) {
    await go(-12 * i, -6 * i);
    await sleep(40);
  }
  await sleep(400);
  await p.mouse.up();
  st.mouse = null;
  const far = [st.at.x - was.x, st.at.y - was.y];
  log('拖着走', far);
  assert(Math.hypot(far[0] + 180, far[1] + 90) < 30, '窗跟着鼠标走：' + far); // 机器慢的时候，认出是在拖要晚一两步
  assert.equal(await p.evaluate(() => !!eseat.con.back || !!eseat.pane.msg), false, '画没有倒着走，也不算点了一下');
  await until('新位置记住了', (x) => JSON.parse(localStorage.getItem('eseat.at')).x === x, st.at.x);
  await pick('移到', '左上角');
  await sleep(400);
  assert(
    st.log.some((x) => /^place .*"anchor":"top_left"/.test(x)),
    '从菜单送到左上角',
  );
  // 季节：留在秋天，或者跟着日子走。记着，下回打开还是它
  const turn = (t) =>
    p.evaluate((t) => {
      const find = (m, t) => m.find((x) => x.label?.startsWith(t));
      find(find(find(window.__tray.menu, '走哪条线').submenu, '季节').submenu, t).click();
    }, t);
  await turn('秋');
  await until('留在秋天', () => eseat.scene.season === 'autumn' && !eseat.scene.winter);
  assert.equal(await p.evaluate(() => localStorage.getItem('eseat.season')), '9');
  await until(
    '菜单里圈着秋',
    () =>
      window.__tray.menu
        .find((x) => x.label === '走哪条线')
        .submenu.find((x) => x.label === '季节')
        .submenu.find((x) => x.label === '秋').checked,
  );
  await turn('跟着日子走');
  const m = new Date().getMonth(),
    now = m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
  await until('又跟着日子走', (now) => eseat.scene.season === now && eseat.set.season === null, now);
  log('换放法全部通过');
};
