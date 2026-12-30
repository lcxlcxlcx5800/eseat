// 网页：四种放法点了就换，名签能点开、能写，手机上也放得下；安装那一行和README里的一致
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { fileURLToPath } from 'url';
import { TMP, URL_, browser, putBack, midway } from './env.mjs';
const b = await browser();
let bad = 0;
const open = async (o, q = '') => {
    const c = await b.newContext({ timezoneId: 'America/Los_Angeles', ...o }),
      p = await c.newPage();
    await c.grantPermissions(['clipboard-read', 'clipboard-write']);
    p.on('pageerror', (e) => {
      bad++;
      console.log('[pageerror]', e.message, e.stack?.split('\n')[1]);
    });
    await p.goto(URL_ + '?t=1270&m=0' + q);
    await p.waitForFunction('window.eseat && eseat.scene?.ready', null, { timeout: 60000 });
    return p;
  },
  full = (p) =>
    p.waitForFunction(() => [...eseat.tags.it.values()].some((i) => i.at === 'full' && i.d > 0.97), null, {
      timeout: 20000,
    }),
  tag = (p) =>
    p.evaluate(() => {
      const i = [...eseat.tags.it.values()].filter((i) => i.at === 'full' && i.s.state === 'wait')[0],
        r = i.el.getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2, i.s.title];
    });

let p = await open({ viewport: { width: 1280, height: 860 } });
assert.equal(await p.locator('#purse .fen').count(), 0, '没走到票夹跟前，先不画');
const line = (await p.locator('#line').textContent()).trim(),
  read = fs.readFileSync(fileURLToPath(new URL('../README.md', import.meta.url)), 'utf8');
assert(read.includes(line), '网页和README里的安装命令要一样');
assert.match(await p.locator('#get').getAttribute('href'), /\/releases\/latest/);
await p.locator('#line').click();
await p.waitForTimeout(300);
assert.equal(await p.evaluate(() => navigator.clipboard.readText()), line, '点一下就抄好');
// 名签
await p.locator('#forms [data-f=tags]').click();
await full(p);
await p.waitForTimeout(900);
let q = await tag(p);
await p.mouse.click(q[0], q[1]);
await p.waitForFunction('eseat.hang.up && eseat.hang.o > .98', null, { timeout: 15000 });
assert.equal(await p.evaluate(() => eseat.hang.s.title), q[2]);
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(TMP, 'x_page_tags.png') });
await p.keyboard.type('好，接着做');
await p.keyboard.press('Enter');
await p.waitForFunction('!eseat.hang.up && eseat.hang.o < .02', null, { timeout: 15000 });
assert.equal(
  await p.evaluate((t) => eseat.con.sessions.find((s) => s.title === t).state, q[2]),
  'run',
  '回了一句，那趟车就开走',
);
console.log('名签', q[2]);
// 问你选哪个的那一趟：圈一条就答过去了
await p.waitForFunction(() =>
  [...eseat.tags.it.values()].some((i) => i.at === 'full' && i.d > 0.97 && i.s.state === 'ask'),
);
q = await p.evaluate(() => {
  const i = [...eseat.tags.it.values()].find((i) => i.at === 'full' && i.s.state === 'ask'),
    r = i.el.getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2, i.s.title];
});
await p.mouse.click(q[0], q[1]);
await p.waitForFunction('eseat.hang.up && eseat.hang.o > .98', null, { timeout: 15000 });
await p.waitForTimeout(600);
await p.locator('#zhou .tiao >> nth=1').click();
await p.waitForFunction('!eseat.hang.up && !eseat.hang.s', null, { timeout: 15000 });
assert.equal(
  await p.evaluate((t) => eseat.con.sessions.find((s) => s.title === t).state, q[2]),
  'run',
  '圈了一条，那趟车就开走',
);
console.log('圈了一条', q[2]);
// 桌面
await p.locator('#where [data-f=desk]').click();
await p.waitForFunction(() => {
  const r = document.querySelector('#view').getBoundingClientRect();
  return eseat.form === 'desk' && r.width >= innerWidth - 1 && r.height >= innerHeight - 1;
});
await full(p);
await p.mouse.move(420, 420);
await p.mouse.move(430, 424);
await p.waitForFunction('eseat.pane.on', null, { timeout: 8000 });
await p.waitForTimeout(1600);
await p.screenshot({ path: path.join(TMP, 'x_page_desk.png') });
console.log('桌面');
// 换回来
await p.locator('#where [data-f=pane]').click();
await p.waitForFunction(() => eseat.form === 'pane' && document.querySelector('#where').hidden);
const g = await p.locator('#glass').boundingBox();
assert(g.width > 600 && g.width < 1280);
// 沿途十景：一景一扇长窗，七格七条线。指到哪一格说哪条线，点一下就过去看
await p.waitForFunction(() => document.querySelectorAll('#prints button').length === 70);
await p.evaluate(() => document.querySelectorAll('#prints img').forEach((i) => (i.loading = 'eager')));
await p.waitForFunction(() => [...document.querySelectorAll('#prints img')].every((i) => i.naturalWidth));
const pane = (k, id) => p.locator(`#prints figure:nth-child(${k}) button[data-line=${id}]`),
  said = (k) => p.locator(`#prints figure:nth-child(${k}) small`).textContent(),
  spot = await pane(4, 'norway').boundingBox(),
  long = await p.locator('#prints figure:nth-child(4) img').boundingBox();
assert(Math.abs(spot.x + spot.width / 2 - long.x - (long.width * 3.5) / 7) < 3, '第四格正好盖在挪威上');
await pane(4, 'norway').hover();
assert.match(await said(4), /挪威·峡湾.*峡湾边/);
await pane(4, 'china').hover();
assert.match(await said(4), /中国·江渡/);
await pane(5, 'norway').click();
await p.waitForFunction("eseat.here === 'norway' && eseat.scene.burstAt !== undefined", null, { timeout: 30000 });
assert.equal(await p.evaluate(() => document.querySelector('#ten .lit').textContent), '极光');
assert.equal(await p.locator('#prints button[aria-current]').count(), 10, '每扇长窗上都标出正走着的那条');
assert(
  !/日本|鹤|富士/.test(
    await p.evaluate(() => [...document.querySelectorAll('.hands, #cap')].map((e) => e.textContent).join()),
  ),
  '怎么用那几条不只说日本',
);
console.log('十景');
// 横着一年，竖着一天：二十八格，每格一条线的一个季节；点一下就过去
await p.waitForFunction(() => document.querySelectorAll('#year button').length === 28);
await p.evaluate(() => (document.querySelector('#year img').loading = 'eager'));
await p.waitForFunction(() => document.querySelector('#year img').naturalWidth);
const cell = (id, m) => p.locator(`#year button[data-line=${id}][data-m="${m}"]`),
  [box, all] = [await cell('usa', 0).boundingBox(), await p.locator('#year img').boundingBox()];
assert(
  Math.abs(box.x + box.width - all.x - all.width) < 2 && Math.abs(box.y + box.height - all.y - all.height) < 2,
  '最后一格盖在右下角',
);
await cell('swiss', 9).hover();
assert.match(await p.locator('#year figcaption').textContent(), /瑞士·秋天的正午.*落叶松/);
await cell('swiss', 9).click();
await p.waitForFunction("eseat.here === 'swiss' && eseat.scene.season === 'autumn' && eseat.scene.fujiOn", null, {
  timeout: 30000,
});
await p.waitForFunction(() => /落叶松/.test(document.querySelector('#cap').textContent));
assert.equal(await p.evaluate(() => document.querySelector('#seasons [aria-pressed=true]').textContent), '秋');
console.log('四季');
// 车票：走到跟前才把票夹摆出来；点一张拿到眼前，翻面，换下一张，放回去；按项目翻
await p.evaluate(() => document.querySelector('#purse').scrollIntoView({ block: 'center' }));
await p.waitForFunction(() => document.querySelectorAll('#purse .fen.on').length > 7, null, { timeout: 60000 });
const flat = () => p.waitForFunction(() => Math.abs(web().q.k.v) + Math.abs(web().q.y.v) / 200 + Math.abs(web().q.f.v) / 90 < 0.02), // prettier-ignore
  held = () => p.evaluate(() => [web().big, web().t?.title, Math.round(Math.abs(web().q.f.p / 180)) % 2]);
await p.evaluate(() => (window.web = () => eseat.purse.card));
await p.locator('#purse .fen >> nth=1').click();
await p.waitForFunction(() => web().big && web().cv[1].width);
await flat();
assert.deepEqual(await held(), [true, '重构登录页', 0]);
const card = await p.locator('.shou .yi').boundingBox();
assert(Math.abs(card.x + card.width / 2 - 640) < 6 && card.width > 700, '在眼前，正当中');
assert.match(await p.locator('.shou .lan span').textContent(), /一／二/, '这一摞两张');
await p.mouse.click(card.x + 200, card.y + 90);
await p.waitForFunction(() => Math.abs(Math.abs(web().q.f.p) - 180) < 1, null, { timeout: 15000 }); // 翻过来了
await p.screenshot({ path: path.join(TMP, 'x_page_ticket.png') });
await p.keyboard.press('ArrowRight');
await p.keyboard.press('ArrowRight');
await p.waitForFunction(() => web().t.title === '审一遍改动');
await p.keyboard.press('Escape'); // 还没画好就放下，也放得下
await p.waitForFunction(() => !web().on);
await p.waitForTimeout(600);
assert.equal((await held())[0], false);
await p.locator('#purse .fen >> nth=2').click();
await p.waitForFunction(() => web().big && document.querySelector('.qu'));
await flat();
await p.keyboard.press('Escape');
await p.waitForFunction(() => !web().on && !document.querySelector('.qu') && !web().cv[0].width);
await p.locator('#purse [role=tab] >> nth=1').click();
assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#purse .ji b')].map((b) => b.textContent)), [
  'shop-web',
  'eseat',
  'auth',
  'orders-api',
  'docs',
  'dotfiles',
  'design-kit',
]);
await p.locator('#purse [role=tab] >> nth=0').click();
// 放回去的路上就往下滚：嵌在网页里，票也跟着票夹走；半路上又点，不跳
await p.waitForFunction(() => document.querySelectorAll('#purse .fen.on').length > 7);
const ride = await p.evaluate(putBack, '#purse'),
  mid = await p.evaluate(midway, '#purse');
console.log('放回去的路上就滚', ride, mid);
assert(ride.rolled > 70 && ride.stray < 26 && ride.land < 10, '票没跟着票夹走');
assert.deepEqual([ride.seen, ride.left], [1, 0], '放下以后空了一下');
assert(mid.again < 2 && mid.back < 2 && mid.away > 20 && mid.other < 4 && !mid.out && mid.home < 0.1, '半路上跳了一下');
assert.deepEqual([mid.same, mid.left], [true, 0]);
await p.evaluate(() => (document.querySelector('#purse').scrollTop = 0));
// 窗上那张：到站插上，点开，点“票夹”，就夹进去、翻到它。手别停在天上，不然把鹤召来了，票先让着
await p.mouse.move(4, 850);
await p.evaluate(() => {
  scrollTo(0, 0);
  Object.assign(eseat.demo, { auto: false, q: [] });
  eseat.demo.press('arrive');
});
await p.waitForFunction(() => eseat.card.at === 'tuck' && !eseat.card.el.hidden, null, { timeout: 90000 });
await p.waitForTimeout(700);
await p.locator('#glass .yi').click();
await p.waitForFunction(() => eseat.card.big);
await p.waitForTimeout(700);
await p.locator('#glass .lan [data-k=book]').click();
await p.waitForFunction(() => web().big && web().t.n === 149 && !eseat.card.big, null, { timeout: 20000 });
await p.keyboard.press('Escape');
await p.waitForFunction(() => !web().on);
assert.equal(await p.evaluate(() => document.querySelector('#purse .ji b').textContent), await p.evaluate(() => eseat.purse.fens[0].closest('.ye1').querySelector('.ji b').textContent)); // prettier-ignore
console.log('车票');
await p.context().close();
// 手机
p = await open(
  { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  '&form=tags',
);
await full(p);
await p.waitForTimeout(900);
q = await tag(p);
await p.touchscreen.tap(q[0], q[1]);
await p.waitForFunction('eseat.hang.up && eseat.hang.o > .98', null, { timeout: 15000 });
await p.waitForTimeout(700);
const z = await p.evaluate(() => {
  const r = eseat.hang.el.getBoundingClientRect();
  return [r.left, r.right, r.bottom, innerWidth, innerHeight, document.documentElement.scrollWidth];
});
await p.screenshot({ path: path.join(TMP, 'x_page_phone.png') });
assert(z[0] >= 0 && z[1] <= z[3] && z[2] <= z[4] + 2, '立轴放得进手机：' + z);
assert(z[5] <= z[3], '页面没有横着溢出去');
await p.waitForFunction(() => eseat.card.at === 'tuck' && !eseat.card.el.hidden, null, { timeout: 60000 });
await p.waitForTimeout(600);
await p.locator('#zhou .yi').tap();
await p.waitForFunction(() => eseat.card.big && Math.abs(eseat.card.q.k.v) < 0.01);
const w = await p.locator('#zhou .yi').boundingBox();
await p.screenshot({ path: path.join(TMP, 'x_page_phone2.png') });
assert(w.x >= 0 && w.x + w.width <= z[3], '票也放得进手机：' + JSON.stringify(w));
console.log('手机', z.map(Math.round));
assert.equal(bad, 0);
console.log('网页通过');
await b.close();
process.exit(0);
