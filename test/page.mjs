// 网页：四种放法点了就换，名签能点开、能写，手机上也放得下；安装那一行和README里的一致
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import { fileURLToPath } from 'url';
import { TMP, URL_, browser } from './env.mjs';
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
console.log('手机', z.map(Math.round));
assert.equal(bad, 0);
console.log('网页通过');
await b.close();
process.exit(0);
