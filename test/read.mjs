// 立轴上看全文：话长的往下放，全文照原样摆；问你之前说的那一段，接着问话一口气读下来；卷回去、收起来，不留东西
import assert from 'assert';
import { browser, URL_ } from './env.mjs';
import { LINES } from '../js/lines/index.js';

const b = await browser(),
  bad = [],
  p = await b.newPage({ viewport: { width: 1100, height: 760 } }),
  sleep = (ms) => p.waitForTimeout(ms),
  till = (what, f, a, ms = 20e3) =>
    p.waitForFunction(f, a, { timeout: ms }).catch(() => assert.fail(`没等到：${what}`));
p.on('pageerror', (e) => bad.push(e.message.slice(0, 300)));
p.on('console', (m) => {
  const t = m.text();
  if (/error|warning/.test(m.type()) && !/404|GPU stall|swiftshader/i.test(t)) bad.push(t.slice(0, 300));
});
await p.goto(URL_ + '?form=tags');
await till('打开', () => window.eseat?.scene?.ready && window.eseat.form === 'tags' && window.eseat.demo, null, 60e3);

// 它写的那几种记号都认得；话里的标签只当字看，不会变成真的
const got = await p.evaluate(async () => {
  const { prose } = await import('./js/prose.js'),
    d = document.createElement('div');
  d.append(
    prose(
      '开头<img src=x onerror="window.hit=1">，**重的**和`a<b>`\n第二行\n\n# 标题 #\n- 一\n  - 里头\n  接着说\n2) 二\n\n---\n> 引的\n> 两行\n\n```js\nconst a = "<i>";\n\n  b();\n```\n\n| 名 | 数 |\n|---|:-:|\n| `x\\|y` | 3 |\n\n[去看](https://a.b/c_(d))\n\n```\n没写完',
    ),
  );
  const T = (q) => [...d.querySelectorAll(q)].map((e) => e.textContent);
  return {
    tags: [...d.children].map((e) => e.tagName.toLowerCase() + (e.className ? '.' + e.className : '')).join(' '),
    p: T('p:not(.li)'),
    li: [...d.querySelectorAll('.li')].map((e) => [e.dataset.b, e.style.getPropertyValue('--in'), e.innerText]),
    b: T('b'),
    code: T('code'),
    pre: T('pre'),
    cell: T('th, td'),
    q: d.querySelectorAll('blockquote p br').length,
    live: d.querySelectorAll('img, i, a, script').length + (window.hit || 0),
  };
});
assert.equal(got.tags, 'p h4 p.li p.li p.li hr blockquote pre div.biao p pre');
assert.equal(got.p[0], '开头<img src=x onerror="window.hit=1">，重的和a<b>第二行');
assert.deepEqual(
  got.li.map((x) => x.slice(0, 2)),
  [
    ['', '0'],
    ['', '1'],
    ['2.', '0'],
  ],
);
assert.match(got.li[1][2], /里头\s*接着说/);
assert.deepEqual([got.b, got.code], [['重的'], ['a<b>', 'x|y']]);
assert.deepEqual(got.pre, ['const a = "<i>";\n\n  b();', '没写完']);
assert.deepEqual(got.cell, ['名', '数', 'x|y', '3']);
assert.deepEqual([got.q, got.live, got.p.at(-1)], [1, 0, '去看']);

const open = async (k) => {
    await p.evaluate((k) => {
      const { demo, hang } = window.eseat;
      demo.need();
      hang.open(demo[k], 'pin');
    }, k);
    await till('立轴展开', () => window.eseat.hang.up && window.eseat.hang.o > 0.99);
    await sleep(450);
  },
  look = () =>
    p.evaluate(() => {
      const h = window.eseat.hang,
        r = (e) => e.getBoundingClientRect(),
        [z, s, j, x, a] = [h.el, h.shi, h.juan, h.xia, h.art].map(r),
        end = [...h.juan.children].filter((e) => e.offsetHeight).at(-1);
      return {
        whole: h.whole,
        fold: h.xia.hidden ? '' : h.xia.textContent.trim(),
        up: x.bottom < j.top + 2, // 折痕在字的上头
        text: h.wen.textContent.length,
        body: !!h.p.body.offsetHeight,
        in: z.left >= 0 && z.right <= innerWidth && z.bottom <= innerHeight,
        fit: s.width - h.wen.offsetWidth,
        over: h.juan.scrollWidth - h.juan.clientWidth,
        clash: Math.max(a.bottom - s.top, h.whole ? j.bottom - x.top : 0),
        end: end && r(end).bottom - j.bottom, // 最后一行离纸边还差多少
        at: h.juan.scrollTop,
        pic: a.height,
      };
    }),
  pull = async (to) => {
    await p.evaluate((to) => window.eseat.hang.unfurl(to), to);
    await till(to ? '拉开' : '卷回去', (to) => window.eseat.hang.whole === to, to);
    await sleep(650);
  };

// 到了站，话很长
await open('e');
let v = await look();
assert.deepEqual([v.fold, v.whole, v.up, v.text, v.body], ['往下还有', false, false, 0, true], '平常只摆头尾');
await p.locator('#zhou .xia').click();
await till('点一下拉开', () => window.eseat.hang.whole);
await sleep(650);
v = await look();
assert.deepEqual([v.fold, v.body, v.in, v.at], ['卷回去', false, true, 0]);
assert(v.fit > 20 && v.over <= 1 && v.clash < 1 && v.end > 60, '字在纸里，不压着别的：' + JSON.stringify(v));
assert.equal(await p.evaluate(() => document.activeElement === window.eseat.hang.pen), true, '照样能写');
await p.keyboard.press('PageDown');
await till('翻一页', () => window.eseat.hang.juan.scrollTop > 100);
await p.evaluate(() => window.eseat.hang.juan.scrollTo(0, 1e5));
await sleep(200);
assert((await look()).end <= 8, '滚到底，最后一句看得见');
await p.keyboard.type('删掉吧');
await p.keyboard.press('Escape');
await till('写了一半，Esc也先卷回去', () => !window.eseat.hang.whole && window.eseat.hang.up);
await sleep(650);
v = await look();
assert.deepEqual([v.fold, v.text], ['往下还有', 0]);
assert.equal(await p.evaluate(() => window.eseat.hang.pen.value), '删掉吧', '写着的还在');
// 在纸上往下滚也能拉开；滚在画上是翻路，不算
const at = async (q, dy) => {
  const z = await p.locator(q).boundingBox();
  await p.mouse.move(z.x + z.width / 2, z.y + 40);
  for (let i = 0; i < 3; i++) await p.mouse.wheel(0, dy);
  await sleep(300);
};
await at('#zhou .hua', 60);
assert.equal((await look()).whole, false);
await at('#zhou .shi', 60);
await till('滚开了', () => window.eseat.hang.whole);
await p.keyboard.press('Enter');
await till('寄出去，自己收了', () => !window.eseat.hang.up && window.eseat.hang.o < 0.02);
await till('不留东西', () => !window.eseat.hang.wen.childNodes.length && !document.querySelector('#zhou.quan'));

// 停下来问你，前面还说了一大段：折痕在问话上头，往上滚拉开，一口气读到选项，按数字圈上
await open('d');
v = await look();
assert.deepEqual([v.fold, v.up, v.whole, v.body], ['前面还说了一段', true, false, true]);
await at('#zhou .shi', 60);
assert.equal((await look()).whole, false, '往下滚的是选项');
await at('#zhou .shi', -60);
await till('往上拉开', () => window.eseat.hang.whole);
await sleep(700);
v = await look();
assert.deepEqual([v.fold, v.body, v.in], ['卷回去', true, true]);
assert(v.over <= 1 && v.clash < 1, JSON.stringify(v));
const order = await p.evaluate(() => {
  const { wen, p, pick } = window.eseat.hang;
  return [wen, p.body, pick.xuan].map((e) => e.getBoundingClientRect().top);
});
assert.deepEqual(
  order,
  [...order].sort((a, b) => a - b),
  '先是那一段，再是问话，再是选项',
);
await p.keyboard.press('2');
const mark = await p.evaluate(() => {
  const { ink, xuan } = window.eseat.hang.pick,
    b = [...xuan.querySelectorAll('.tiao b')][1];
  return Math.abs(ink.mid[1][1] - b.offsetTop - b.offsetHeight / 2);
});
assert(mark < 1, '纸宽了，朱笔还圈得准');
await till('答完自己收了', () => !window.eseat.hang.up && window.eseat.demo.d.state === 'run');

// 一连问两问：答了第一问，翻过来看见的是第二问，不是又从头读
await p.evaluate(() => {
  const { demo } = window.eseat,
    q = (t) => ({ question: t, options: [{ label: '好' }, { label: '不好' }] });
  demo.q = [];
  demo._say(demo.d, 'tool_use', '先说清楚前因后果。'.repeat(60));
  const s = demo.d,
    k = 'two';
  demo._ev(s, 'T', Date.now(), 'AskUserQuestion', '', k);
  s.asked = k;
  s.apply('Q', 0, JSON.stringify({ questions: [q('第一问？'), q('第二问？')] }), k);
});
await p.evaluate(() => window.eseat.hang.open(window.eseat.demo.d, 'pin'));
await till('立轴展开', () => window.eseat.hang.up && window.eseat.hang.o > 0.99);
await sleep(450);
await pull(true);
await p.evaluate(() => {
  const { pick } = window.eseat.hang;
  pick.sheet.tap(0);
  pick.next();
});
const two = await p.evaluate(() => {
  const h = window.eseat.hang,
    a = h.p.body.getBoundingClientRect(),
    j = h.juan.getBoundingClientRect();
  return [h.p.body.textContent, a.top - j.top, j.bottom - a.bottom];
});
assert.equal(two[0], '第二问？');
assert(two[1] > -2 && two[2] > 0, '第二问看得见：' + two);
await p.keyboard.press('Escape');
await till('卷回去', () => !window.eseat.hang.whole);
await p.keyboard.press('Escape');
await till('收了', () => !window.eseat.hang.up && window.eseat.hang.o < 0.02);

// 换一趟看，从头来；车开了，自己卷回去
await p.evaluate(() => {
  const { demo } = window.eseat;
  demo._ev(demo.d, 'R', Date.now(), '', 'two');
});
await open('e');
await pull(true);
await p.evaluate(() => window.eseat.hang.open(window.eseat.demo.a, 'pin'));
await till('换过去', () => window.eseat.hang.s === window.eseat.demo.a && window.eseat.hang.o > 0.99);
v = await look();
assert.deepEqual([v.whole, v.fold, v.text], [false, '', 0]);
await p.evaluate(() => window.eseat.hang.close());
await till('收了', () => !window.eseat.hang.up && window.eseat.hang.o < 0.02);
await open('e');
await pull(true);
await p.evaluate(() => window.eseat.demo._ev(window.eseat.demo.e, 'P', Date.now(), '接着干', ''));
await till('车开了，卷回去', () => !window.eseat.hang.whole && window.eseat.hang.up);
await p.evaluate(() => window.eseat.hang.close());

// 七条线、矮一点的屏幕：都在窗口里，画不压着纸
for (const { id } of LINES) {
  await p.setViewportSize({ width: 1100, height: id === 'france' ? 700 : 760 });
  await p.evaluate((id) => void window.eseat.act('line', id), id);
  await till('换线', (id) => window.eseat.here === id && !document.querySelector('.bore'), id, 60e3);
  await open('e');
  await pull(true);
  v = await look();
  assert(v.in && v.over <= 1 && v.clash < 1 && v.pic >= 150 && v.end > 0, id + JSON.stringify(v));
  await p.evaluate(() => window.eseat.hang.close());
  await till('收了', () => !window.eseat.hang.up && window.eseat.hang.o < 0.02);
}
assert.deepEqual(bad, []);
await b.close();
console.log('立轴看全文通过');
