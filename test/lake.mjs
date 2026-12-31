// 走了好几轮的横卷：站高了看一片湖。人家一户不少，都在画里，越近的越是刚做完的；雨云不遮月亮，天上的不压着诗，
// 题跋说的和画上是一个天色；指着谁就说谁。翻到只走一轮的、卷起来，眼睛都坐回车里；近岸的屋顶够清楚，卷起来不多占显存
import assert from 'assert';
import { browser, URL_ } from './env.mjs';
import { LINES } from '../js/lines/index.js';

const b = await browser(),
  bad = [],
  only = process.argv[2],
  T1 = +new Date(2027, 6, 14, 21, 10);
// n轮，每轮改per个文件；隔几轮跑一回测试、查一回网页、报一回错、提交一回、叫一回帮手
const trip = (n, per, t1 = T1) => {
  const tl = [],
    stops = [],
    t0 = t1 - n * 15 * 60e3 + 5 * 60e3;
  for (let i = 0; i < n; i++) {
    const s = i * 900;
    stops.push([t0 + s * 1e3, 600e3]);
    for (let j = 0; j < per; j++) tl.push([s + 60 + (j * 480) / per, 'edit', `f${i}-${j}.ts`, 0]);
    if (i % 3 === 1) tl.push([s + 300, 'bash', `跑测试${i}`, 90]);
    if (i % 4 === 2) tl.push([s + 320, 'web', `查网页${i}`, 0]);
    if (i % 5 === 3) tl.push([s + 340, 'err', `报错${i}`, 0]);
    if (i % 3 === 0) tl.push([s + 560, 'commit', `提交${i}`, 0]);
    if (i % 6 === 4) tl.push([s + 360, 'agent', `帮手${i}`, 0]);
  }
  tl.sort((a, b) => a[0] - b[0]);
  const c = (k) => tl.filter((e) => e[1] === k).length;
  return {
    ...{
      id: `t${n}-${per}`,
      title: `${n}轮`,
      project: 'web',
      agent: 'Claude Code',
      t0,
      t1,
      turns: n,
      stops,
      tl,
      left: 0.4,
    },
    ...{ run: n * 600e3, long: 600e3, files: c('edit'), errs: c('err'), webs: c('web'), commits: c('commit') },
    ...{ agents: c('agent'), final: '好了。', kind: 'c' },
  };
};
// 头两趟在夏天的六点四十，过了六点，天还亮着；九轮的那趟在冬天，别的在夏天夜里
const DUSK = T1 - 150 * 60e3,
  TRIPS = [trip(1, 4, DUSK), trip(2, 1, DUSK), trip(5, 4), trip(9, 3, T1 - 181 * 864e5 - 9 * 36e5), trip(40, 3)];

for (const l of LINES) {
  if (only && l.id !== only) continue;
  const p = await b.newPage({ viewport: { width: 1400, height: 760 } });
  p.on('pageerror', (e) => bad.push(e.message.slice(0, 300)));
  p.on('console', (m) => {
    const t = m.text();
    if (/error|warning/.test(m.type()) && !/404|GPU stall|swiftshader|CONTEXT_LOST|no webgl2/i.test(t))
      bad.push(t.slice(0, 300));
  });
  await p.goto(`${URL_}?line=${l.id}`);
  await p.waitForFunction(() => window.eseat?.scene?.ready && window.eseat.demo, null, { timeout: 60e3 });
  const until = async (what, fn, a) => {
      try {
        await p.waitForFunction(fn, a, { timeout: 30e3 });
      } catch {
        assert.fail(`${l.id}等不到：${what}`);
      }
    },
    still = () => until('画卷停稳', () => eseat.scroll.on && !eseat.scroll.busy),
    // 眼睛多高、地平线在哪儿、月亮多高，近岸的那几样多留了没有
    eye = () =>
      p.evaluate(() => {
        const { hc, hz, yh, my, lake, keen, plate } = eseat.scene;
        return { hc, hz, yh, my: +my.toFixed(3), lake: !!lake, keen: !!keen, fine: plate.keen };
      });
  await p.evaluate(() => {
    const e = eseat,
      s = e.scene,
      it = s._it;
    e.demo.auto = false;
    window.miss = {};
    s._it = function (n, ...a) {
      const r = it.call(this, n, ...a);
      if (!r) miss[n] = 1;
      return r;
    };
  });
  const sit = await eye();
  await p.evaluate((L) => void eseat.scroll.open(L, 0), TRIPS);
  await still();
  assert.deepEqual({ ...(await eye()), my: 0 }, { ...sit, my: 0 }, `${l.id}只走一轮的，还坐在车里看`);
  // 题跋说的是灯还是炊烟，画上天黑了没有
  const tone = () =>
    p.evaluate(() => [/添灯/.test(document.querySelector('.words').textContent), eseat.scene.night > 0.35]);
  assert.deepEqual(await tone(), [false, false], `${l.id}只走一轮的，题跋和画上不是一个天色`);
  let high = sit.hc;
  for (const t of TRIPS.slice(1)) {
    await p.evaluate(() => void eseat.scroll.go(1));
    await until('翻过去', (id) => !eseat.scroll.busy && eseat.scroll.cur.id === id, t.id);
    const r = await p.evaluate(() => {
      const s = eseat.scene,
        { pts, cur } = eseat.scroll,
        a = cur.turns - 1,
        H = s.ev.filter((o) => o.hs === 2),
        wet = s.showers || [],
        z = (f) => ((L) => L[L.length >> 1])(H.filter((o) => f(+/^f(\d+)/.exec(o.lb)[1])).map((o) => o.z).sort((a, b) => a - b)); // prettier-ignore
      s.render();
      return {
        homes: H.length,
        lit: pts.filter((q) => q.k === 'edit').length,
        out: pts.filter((q) => !(q.px > 0 && q.px < 1 && q.y > 0 && q.y < 1)).map((q) => q.l),
        kinds: [...new Set(pts.map((q) => q.k))].sort().join(' '),
        moon: wet.some((x) => Math.abs((x - s.mx) * s.XR - 0.05) < 0.199),
        verse: !!s.line?.lake.verse && pts.some((q) => q.k === 'commit' && q.px > 1 - 0.18 / s.XR),
        now: z((i) => i === a),
        then: z((i) => i < a),
        err: s.gl.getError(),
      };
    });
    assert.equal(r.homes, t.files, `${l.id} ${t.title}，改过的文件一户一盏灯`);
    assert.equal(r.lit, t.files);
    assert.deepEqual(r.out, [], `${l.id} ${t.title}，有的跑到画外头去了`);
    assert.equal(r.kinds, [...new Set(t.tl.map((e) => e[1]))].sort().join(' '), `${l.id} ${t.title}，少画了东西`);
    assert(r.now < r.then, `${l.id} ${t.title}，刚做完的该在眼前`);
    assert(!r.moon, `${l.id} ${t.title}，雨云遮着月亮`);
    assert(!r.verse, `${l.id} ${t.title}，天上的压着题的诗`);
    const [said, dark] = await tone();
    assert.equal(said, dark, `${l.id} ${t.title}，题跋和画上不是一个天色`);
    assert.equal(r.err, 0, `${l.id} ${t.title} WebGL出错`);
    // 前一卷是夏天，这一卷是冬天：摆的时候得照这一卷的季节来。再摆一回，一样样都还是那些
    const put = () => p.evaluate(() => eseat.scene.ev.map((o) => [o.name, Math.round(o.z), o.w.toFixed(1)].join()));
    const was = await put();
    await p.evaluate(() => eseat.scroll.repaint());
    assert.deepEqual(await put(), was, `${l.id} ${t.title}，头一回摆的季节不对`);
    const e = await eye();
    assert(e.lake && e.hc > high, `${l.id} ${t.title}，多走几轮就站得更高`);
    high = e.hc;
  }
  const [words, ti] = await p.evaluate(() => ['.words', '.name'].map((q) => document.querySelector(q).textContent));
  assert.match(words, /歇脚三十九站.*入夜止于/s);
  assert.equal(ti, '40轮');
  // 指着谁，旁边就挂出一张纸条，说的是它，也不挡着它
  await p.evaluate(() => void eseat.scroll.go(-2));
  await until('翻回五轮的', () => !eseat.scroll.busy && eseat.scroll.cur.turns === 5);
  await p.evaluate(() => eseat.scroll.el.scrollIntoView({ block: 'center' }));
  const P = await p.evaluate(() => {
    const b = eseat.scroll.heart.getBoundingClientRect();
    return eseat.scroll.pts.map((q) => [b.left + q.px * b.width, b.top + (1 - q.y) * b.height, q.l]);
  });
  let said = 0;
  for (const [x, y] of P) {
    await p.mouse.move(x, y);
    const r = await p.evaluate(
      ([x, y]) => {
        const s = document.querySelector('#slip'),
          b = s.getBoundingClientRect(),
          h = eseat.scroll.heart.getBoundingClientRect();
        for (const a of s.getAnimations()) a.finish();
        return {
          on: s.classList.contains('on') && getComputedStyle(s).opacity === '1',
          text: s.textContent,
          over: x > b.left && x < b.right && y > b.top && y < b.bottom,
          in: b.left >= h.left && b.right <= h.right && b.top >= h.top && b.bottom <= h.bottom,
        };
      },
      [x, y],
    );
    assert(r.on && r.text && r.in && !r.over, `${l.id}的纸条：${JSON.stringify(r)}`);
    said++;
  }
  // 窗拉窄了，人家重新摆到岸上
  const xr = await p.evaluate(() => eseat.scroll.xr);
  await p.setViewportSize({ width: 1100, height: 760 });
  await until(
    '照新的宽窄重摆',
    (xr) => eseat.scroll.xr !== xr && Math.abs(eseat.scroll.xr - eseat.scene.XR) < 0.004,
    xr,
  );
  assert.equal(await p.evaluate(() => eseat.scene.ev.filter((o) => o.hs === 2).length), 20);
  // 卷起来，什么都还回去
  await p.evaluate(() => void eseat.scroll.close());
  await until('卷起来', () => !eseat.scroll.on && !eseat.scroll.busy);
  await until('多留的那点细也还了', () => !eseat.scene.plate.keen);
  const up = await eye();
  assert.deepEqual({ ...up, my: 0 }, { ...sit, my: 0 }, `${l.id}卷起来，坐回车里`);
  assert(Math.abs(up.my - sit.my) < 0.01, `${l.id}的月亮没回到原来那么高`);
  assert.deepEqual(await p.evaluate(() => Object.keys(miss)), [], `${l.id}缺这些画`);
  assert.deepEqual(bad, []);
  console.log(l.name, `四趟，最多${TRIPS.at(-1).files}户，指过${said}处`);
  await p.close();
}
await b.close();
