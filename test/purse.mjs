// 车票：头一回把一个月的补上；到站给一张，留影，插在窗角；点开翻面；回了话剪口收走；重开还是那一张；票夹里翻得着
import { LINES, today } from '../js/lines/index.js';
import { desktop } from './mac.mjs';
import { wipe, putBack, midway } from './env.mjs';
export default async ({ p, st, c, fs, path, assert, TMP, HOME, sleep, log, shot }) => {
  const dir = HOME + '/Library/Application Support/eseat/tickets',
    read = () =>
      fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
        .sort((a, b) => a.n - b.n),
    until = async (what, f, a, ms = 20000) => {
      try {
        await p.waitForFunction(f, a, { timeout: ms });
      } catch {
        assert.fail('没等到：' + what);
      }
    },
    wait = async (what, f, ms = 15000) => {
      for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) {
        const r = f();
        if (r) return r;
      }
      assert.fail('没等到：' + what);
    };
  await until('补完票', () => localStorage.getItem('eseat.till') === '1');
  await until('还停在站上的也有', () => eseat.till.m.size > 0);
  await sleep(500);
  let L = read();
  const old = L.filter((t) => t.nip),
    now = await p.evaluate(() => eseat.con.sessions.filter((s) => s.state === 'wait').map((s) => [s.sid, s.title]));
  log('补了', old.length, '张，还停在站上的', L.length - old.length);
  assert(old.length > 8, '一个月里跑过的，一程一张');
  assert.deepEqual(
    L.map((t) => t.n),
    L.map((_, i) => i + 1),
    '号挨着排',
  );
  assert(
    old.every((t, i) => !i || t.t1 >= old[i - 1].t1),
    '早到站的号在前',
  );
  assert(
    old.every((t) => t.line === today(new Date(t.t1)) && /^(night|gold|day)$/.test(t.mood)),
    '那时候没走哪条线，按日子轮',
  );
  assert(!L.some((t) => /exec|sub/.test(t.title)) && L.every((t) => t.files.length || t.commits.length || t.cmds >= 3 || t.t1 - t.t0 >= 18e4)); // prettier-ignore
  assert(
    L.some((t) => t.title === 'ledger' && t.commits.length === 2 && t.files.some(([, a, d]) => a && d) && t.tests),
    '账在背面',
  );
  // 还停着的那几趟：没剪过，走的是眼下这条线
  for (const t of L.filter((t) => !t.nip)) assert(now.some(([id]) => id === t.sid) && t.line === 'fuji', t.title);

  // 一趟车到站
  const sid = 'cccccccc-1111-2222-3333-444444444444',
    f = HOME + `/.claude/projects/-Users-me-Projects-web/${sid}.jsonl`,
    say = (o) =>
      fs.appendFileSync(
        f,
        JSON.stringify({
          parentUuid: null,
          isSidechain: false,
          cwd: '/Users/me/Projects/web',
          sessionId: sid,
          entrypoint: 'cli',
          uuid: 'c' + Math.random(),
          timestamp: new Date().toISOString(),
          ...o,
        }) + '\n',
      ),
    use = (id, name, input) =>
      say({
        type: 'assistant',
        message: { id: 'm' + id, model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'tool_use', id, name, input }], stop_reason: 'tool_use', usage: { output_tokens: 5 } },
      }), // prettier-ignore
    done = (id, r) =>
      say({
        type: 'user',
        message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content: 'ok' }] },
        toolUseResult: r,
      });
  say({ type: 'user', message: { role: 'user', content: '把页脚换成新的' } });
  say({ type: 'custom-title', customTitle: '换页脚', timestamp: undefined });
  await sleep(2600);
  use('t1', 'Edit', { file_path: '/Users/me/Projects/web/Footer.tsx', old_string: 'a', new_string: 'b' });
  done('t1', { filePath: '/Users/me/Projects/web/Footer.tsx', structuredPatch: [{ oldStart: 1, oldLines: 1, newStart: 1, newLines: 2, lines: ['-a', '+b', '+c'] }] }); // prettier-ignore
  await sleep(1500);
  await p.evaluate((sid) => eseat.con.look(eseat.con.sessions.find((s) => s.sid === sid)), sid);
  await until('换到这一趟', (sid) => eseat.con.cur?.sid === sid && !eseat.con.busy, sid);
  say({
    type: 'assistant',
    message: { id: 'mz', model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'text', text: '页脚换好了。' }], stop_reason: 'end_turn', usage: { output_tokens: 9 } },
  }); // prettier-ignore
  const n0 = L.length;
  await wait('开票', () => read().length > n0);
  await until('留了影，插在窗角', () => eseat.card.at === 'tuck' && !eseat.card.el.hidden, null, 90000);
  await sleep(900);
  let t = read().at(-1);
  assert.deepEqual(
    [t.n, t.title, t.files, t.shot, t.nip, t.line],
    [n0 + 1, '换页脚', [['Footer.tsx', 2, 1, 0]], 1, undefined, 'fuji'],
  );
  assert(fs.statSync(path.join(dir, t.id + '.jpg')).size > 9000, '画也存了');
  await shot('p_tuck');
  assert.deepEqual(
    await p.evaluate(() =>
      Object.keys(eseat.scene).filter((k) => typeof Object.getPrototypeOf(eseat.scene)[k] === 'function'),
    ),
    [],
    '照完相，没有哪一样把窗外的手艺盖住',
  );
  // 插稳了就平铺着，不单占图层；小的那张画铺满整张票
  await until('平铺着', () => eseat.card.el.classList.contains('luo'));
  assert.deepEqual(
    await p.evaluate(() => {
      const [a, b] = [eseat.card.yi, eseat.card.xiao].map((e) => e.getBoundingClientRect());
      return [
        getComputedStyle(eseat.card.yi).willChange,
        Math.round(a.width - b.width),
        Math.round(a.height - b.height),
      ];
    }),
    ['auto', 0, 0],
  );
  const yi = p.locator('.piao .yi'),
    b = await yi.boundingBox(),
    g = await p.locator('#glass').boundingBox();
  assert(b.x > g.x && b.x < g.x + g.width * 0.2 && b.y > g.y + g.height * 0.6 && b.y < g.y + g.height - 20, '左下角');
  await p.mouse.move(b.x + b.width / 2, b.y + 14);
  await until('往上抽', () => eseat.card.at === 'up');
  await sleep(3800);
  assert.deepEqual(await p.evaluate(() => [eseat.con.quiet(), eseat.card.at]), [true, 'up'], '手停在票上看着，别的车先等等'); // prettier-ignore
  await p.mouse.down();
  await p.mouse.up();
  await until('拿到眼前', () => eseat.card.big && Math.abs(eseat.card.q.k.v) < 0.01 && eseat.card.cv[1].width > 0);
  await shot('p_big');
  assert.equal(await p.evaluate(() => eseat.pane.live()), false, '看票的时候，云不来题字');
  // 露着哪一面：该看得见的看得见，另一面收着；停稳了是正的
  const sides = (pg, k) => pg.evaluate((k) => { const c = eval(k), v = (e) => getComputedStyle(e).visibility === 'visible'; return [...c.cv.map(v), c.go || /rotateY\(-?0(\.0+)?deg\)/.test(c.ye.style.transform)]; }, k); // prettier-ignore
  await p.mouse.move(g.x + 2, g.y + 2);
  await until('停正', () => !eseat.card.go);
  assert.deepEqual(await sides(p, 'eseat.card'), [true, false, true], '拿到眼前，是正面');
  await p.keyboard.press(' ');
  await until('翻面', () => eseat.card.q.f.p === 180 && !eseat.card.go);
  assert.deepEqual(await sides(p, 'eseat.card'), [false, true, true], '翻过去停稳了，是背面');
  await until('两面都画清楚了', () => Math.min(...eseat.card.made) > 1.4);
  await shot('p_back');
  await p.keyboard.press('Escape');
  await until('插回去', () => /^(tuck|up)$/.test(eseat.card.at));
  await p.mouse.move(g.x + g.width / 2, g.y + 40);
  await until('落稳', () => eseat.card.at === 'tuck');
  await sleep(3800);
  assert.equal(await p.evaluate(() => eseat.con.quiet()), false, '手停在别处，该换就换');

  // 重开：还是那一张，不另开
  const v = await p.evaluate(() => performance.timeOrigin);
  await p.reload();
  await until('重开', (v) => performance.timeOrigin !== v && window.eseat?.con?.sessions?.length > 0 && !eseat.parked, v, 60000); // prettier-ignore
  await p.evaluate((sid) => eseat.con.look(eseat.con.sessions.find((s) => s.sid === sid)), sid);
  await until('票还插着', () => eseat.card.at === 'tuck' && eseat.card.t?.title === '换页脚' && !eseat.card.el.hidden, null, 90000); // prettier-ignore
  assert.equal(read().length, n0 + 1);
  assert.match(await p.evaluate(() => eseat.card.t.pic), /^data:image\/jpeg/);
  assert.equal(await p.evaluate(() => eseat.till.n), n0 + 1);

  // 回了话：剪一个口，收走
  await p.evaluate(() => {
    const { card } = eseat,
      f = card._bit.bind(card);
    card._bit = (t) => ((window.bit = 1), f(t));
  });
  say({ type: 'user', message: { role: 'user', content: '颜色再浅一点' } });
  await wait('剪过', () => read().at(-1).nip === 1);
  await until('掉下一小片', () => window.bit);
  await until('收走了', () => !eseat.card.on && eseat.card.el.hidden && !eseat.card.cv[0].width);

  // 票夹，和它背后那间看不见的暗房。图要是一直不说“解好了”（苹果的网页引擎里，等到一半图收走了就这样），也不许堵住后面的
  const q = await c.newPage(),
    bad = [];
  let z = null;
  const open = async (pg, file) => {
    await desktop(pg);
    pg.on('pageerror', (e) => bad.push(e.message));
    await pg.addInitScript(() => {
      HTMLImageElement.prototype.decode = () => new Promise(() => {});
      const f = window.claude.use,
        bus = (m) => ((window.said = [...(window.said || []), m]), window.tell?.(m)),
        native = { hear: (n, f) => (window.hear = f), bus, book() {}, dark: (m) => window.wash?.(m) };
      window.claude.use = async (k) => ((k = await f(k)), k && { ...k, native });
    });
    await pg.goto(new URL(file, p.url()).href);
  };
  await q.setViewportSize({ width: 1040, height: 720 });
  let dark = null;
  await q.exposeFunction('wash', async (m) => {
    await (dark ||= (async () => {
      z = await c.newPage();
      await z.exposeFunction('tell', (m) => q.evaluate((m) => hear(m), m));
      await open(z, 'mac/set/dark.html');
      await z.waitForFunction(() => window.hear);
    })());
    z.evaluate((m) => void hear(m), m);
  });
  await open(q, 'mac/set/book.html');
  const ready = () => q.waitForFunction(() => window.book?.fens.length && book.fens.filter((f) => f.near).every((f) => f.classList.contains('on')), null, { timeout: 60000 }); // prettier-ignore
  await ready();
  const seen = await q.evaluate(() => ({
    n: book.list.length,
    days: document.querySelectorAll('.ye1').length,
    tot: document.querySelector('.zong').textContent,
    said: window.said,
    duo: document.querySelectorAll('.duo').length,
  }));
  log('票夹', seen);
  assert.equal(seen.n, n0 + 1);
  assert(seen.days > 1);
  assert.deepEqual(seen.said, [{ ask: 'page' }]);
  await q.screenshot({ path: path.join(TMP, 'p_book.png') });
  // 主窗说翻到哪一张，就翻到哪一张
  await q.evaluate((id) => hear({ page: id }), t.id);
  await q.waitForFunction((n) => book.card.big && book.card.t.n === n, t.n, { timeout: 20000 });
  assert.equal(await q.evaluate(() => document.querySelectorAll('.qu').length), 1, '原处空着');
  await q.keyboard.press(' ');
  await q.waitForFunction(() => book.card.q.f.p === 180 && !book.card.go);
  assert.deepEqual(await sides(q, 'book.card'), [false, true, true], '翻到背面，停稳了还是背面');
  await q.keyboard.press('ArrowRight');
  await q.waitForFunction((n) => book.card.t.n !== n && !book.card.go, t.n);
  assert.deepEqual(await sides(q, 'book.card'), [true, false, true], '换一张，从正面看起');
  // 画布全空了（系统里管画布的那个进程没了）：摆着的、手里的都回得来
  const full = () => q.waitForFunction(() => { const ok = (c) => c.width > 4 && c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] > 250; return book.fens.filter((f) => f.near).every((f) => f.classList.contains('on') && ok(f.cv.at(-1))) && (!book.card.big || book.card.cv.every(ok)); }, null, { timeout: 30000 }); // prettier-ignore
  await full();
  assert((await q.evaluate(wipe)) > 3);
  await full();
  // 正看着，又添了一张：手里的不动，原处还空着，前后照样翻得动；没变过的那几份不重画
  await q.evaluate(() => {
    const f = book._paint;
    window.again = 0;
    book._paint = function (...a) {
      if (had.has(a[0]) && had.get(a[0]) === a[0].S[0].shot) again++; // 暗房刚好冲出来的那张不算
      return f.apply(this, a);
    };
    window.had = new Map(book.fens.filter((f) => f.k).map((f) => [f, f.S[0].shot]));
    window.now = book.card.t.n;
    window.was = book.list;
    hear({ fare: 'x' });
  });
  await q.waitForFunction(() => book.list !== was && book.list.length);
  await sleep(700);
  assert.deepEqual(
    await q.evaluate(() => [had.size > 5, [...had.keys()].every((f) => f.isConnected && f.k && f.classList.contains('on')), again, document.querySelectorAll('.qu').length, book.card.t.n === now, book.card.big]), // prettier-ignore
    [true, true, 0, 1, true, true],
  );
  await q.keyboard.press('ArrowLeft');
  await q.waitForFunction((n) => book.card.t.n === n && document.querySelectorAll('.qu').length === 1, t.n);
  await q.keyboard.press('Escape');
  await q.waitForFunction(() => !book.card.on && !document.querySelector('.qu'));
  // 没留过影的，暗房里照当时的样子冲一张，存下来
  const raw = await q.waitForFunction(() => book.list.filter((t) => t.shot && t.nip).map((t) => t.id).length > 1 && book.list.find((t) => t.shot && t.nip && t.title !== '换页脚')?.id, null, { timeout: 180000 }); // prettier-ignore
  const id = await raw.jsonValue();
  await wait(
    '冲好的存了',
    () => fs.existsSync(path.join(dir, id + '.jpg')) && read().find((t) => t.id === id).shot === 1,
  );
  assert(z && !(await q.evaluate(() => performance.getEntriesByType('resource').some((r) => /darkroom/.test(r.name)))), '在另一扇里冲的'); // prettier-ignore
  const bill = (T) => ({ ...T.find((t) => t.id === id), shot: 0 });
  assert.deepEqual(bill(read()), bill(L), '别的账没动');
  // 放回去的路上就往下滚：票跟着票夹走，不钉在窗上；放下马上就在，不空一下
  await q.bringToFront(); // 排在后头的页，浏览器一秒才给一帧
  await q.evaluate(() => scrollTo(0, 0));
  await ready();
  const ride = await q.evaluate(putBack);
  log('放回去的路上就滚', ride);
  assert(ride.rolled > 70 && ride.stray < 26 && ride.land < 10, '票没跟着票夹走');
  assert.deepEqual([ride.seen, ride.left], [1, 0], '放下以后空了一下');
  const mid = await q.evaluate(midway);
  log('半路上又点', mid);
  assert(mid.again < 2 && mid.back < 2, '半路上又点它，跳了一下');
  assert(mid.away > 20 && mid.other < 4 && !mid.out && mid.home < 0.1, '半路上去点别的，这张没好好放下');
  assert.deepEqual([mid.same, mid.left], [true, 0]);
  // 点露出半截的那张，票夹不跟着跳
  const cut = await q.evaluate(async () => {
    const f = book.fens.filter((f) => f.near).at(-1),
      b = f.getBoundingClientRect();
    scrollBy(0, b.top + b.height / 2 - innerHeight);
    await new Promise((r) => setTimeout(r, 300));
    const y = scrollY;
    f.click();
    await new Promise((r) => setTimeout(r, 500));
    return [scrollY - y, book.card.big];
  });
  assert.deepEqual(cut, [0, true], '点露出半截的票，票夹跳了一下');
  await q.keyboard.press('Escape');
  await q.waitForFunction(() => !book.card.on);
  // 猛翻一阵，停下来，眼前没有空着的
  await q.mouse.move(500, 400);
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 14; k++) (await q.mouse.wheel(0, r % 2 ? -640 : 640), await sleep(12));
  await sleep(300);
  await ready();
  await q.waitForFunction(() => !book.busy && !book.jobs.length);
  await q.locator('.qie button').nth(1).click();
  await ready();
  const work = await q.evaluate(() => [...document.querySelectorAll('.ji b')].map((b) => b.textContent));
  assert(work.includes('web') && new Set(work).size === work.length, '按项目：' + work);
  // 又到一站，开着的票夹添上
  fs.writeFileSync(path.join(dir, 'new-one.json'), JSON.stringify({ ...t, id: 'new-one', n: n0 + 2, title: '新来的', project: '新项目', shot: 0 })); // prettier-ignore
  await q.evaluate(() => hear({ fare: 'new-one' }));
  await q.waitForFunction(() => [...document.querySelectorAll('.ji b')].some((b) => b.textContent === '新项目'));
  await q.screenshot({ path: path.join(TMP, 'p_book2.png') });
  // 存成图
  await q.evaluate(() => book.find('new-one'));
  await q.waitForFunction(() => book.card.big);
  await q.locator('.lan [data-k=save]').click();
  await wait('存成图', () => fs.existsSync(HOME + '/Pictures/E席') && fs.readdirSync(HOME + '/Pictures/E席').some((f) => /^车票 新来的 第\d+号\.png$/.test(f))); // prettier-ignore
  await q.waitForFunction(() => /存好了/.test(book.card.lan.textContent));
  assert.deepEqual(bad, []);
  await q.close();
  await z?.close();
  // 不要票了，就不开
  await p.evaluate(() => eseat.act('tickets', false));
  const n1 = read().length;
  say({
    type: 'assistant',
    message: { id: 'mq', model: 'claude-opus-5-6', role: 'assistant', content: [{ type: 'text', text: '浅了一点。' }], stop_reason: 'end_turn', usage: { output_tokens: 9 } },
  }); // prettier-ignore
  await sleep(4000);
  assert.equal(read().length, n1);
  assert(LINES.length === 7);
  log('车票全部通过');
};
