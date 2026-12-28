// 七条线挨个走一遍：十景、立轴、横卷都不能缺画；换线要真的换；每条再开上五十公里
import assert from 'assert';
import { browser, URL_ } from './env.mjs';
import { LINES, today } from '../js/lines/index.js';

const b = await browser(),
  bad = [],
  only = process.argv[2];
const page = async (q) => {
  const p = await b.newPage({ viewport: { width: 1100, height: 760 } });
  p.on('pageerror', (e) => bad.push(e.message.slice(0, 300)));
  p.on('console', (m) => {
    const t = m.text();
    if (/error|warning/.test(m.type()) && !/404|GPU stall|swiftshader/i.test(t)) bad.push(t.slice(0, 300));
  });
  await p.goto(URL_ + q);
  await p.waitForFunction(() => window.eseat?.scene?.ready && window.eseat.demo, null, { timeout: 60e3 });
  return p;
};
const TEN = ['edit', 'tunnel', 'rain', 'sea', 'commit', 'meet', 'fuji', 'crane', 'arrive', 'ask'];

for (const l of LINES) {
  if (only && l.id !== only) continue;
  const p = await page(`?line=${l.id}`);
  assert.equal(await p.evaluate(() => window.eseat.here), l.id);
  // 记下所有要不到的精灵
  await p.evaluate(() => {
    const s = window.eseat.scene,
      it = s._it;
    window.miss = {};
    s._it = function (n, ...a) {
      const r = it.call(this, n, ...a);
      if (!r) window.miss[n] = 1;
      return r;
    };
    window.eseat.demo.auto = false;
  });
  const step = (n) =>
    p.evaluate((n) => {
      const e = window.eseat;
      for (let i = 0; i < n; i++) {
        e.con.frame(1 / 15, Date.now());
        e.scene.step(1 / 15);
      }
      e.scene.render();
      const g = e.scene.gl;
      return g.getError();
    }, n);
  for (const k of TEN) {
    await p.evaluate((k) => window.eseat.demo.press(k), k);
    assert.equal(await step(40), 0, `${l.id} ${k} WebGL出错`);
  }
  // 四个时辰、四个季节都画一张
  for (const [m, h] of [
    [0, 90],
    [3, 420],
    [6, 780],
    [9, 1110],
    [11, 1300],
  ]) {
    await p.evaluate(
      ([m, h]) => {
        const e = window.eseat;
        e.W.mon = m;
        e.W.tod = h;
        e.sky(true);
      },
      [m, h],
    );
    await p.waitForFunction(() => window.eseat.scene.ready);
    assert.equal(await step(12), 0);
  }
  // 开五十公里：雨、海、隧道、远山都轮上
  const km = await p.evaluate(() => {
    const s = window.eseat.scene,
      a = s.cam;
    for (let i = 0; i < 26000; i++) {
      if (i % 2600 === 400) s.coast(true);
      if (i % 2600 === 1100) s.coast(false);
      if (i % 3100 === 900) s.tunnel(true);
      if (i % 3100 === 1000) s.tunnel(false);
      if (i % 1700 === 60) s.meet();
      if (i % 900 === 30) s.bloom();
      if (i % 40 === 0) s.edit('x' + i);
      s.v = 24;
      s.step(0.1);
      if (i % 900 === 0) s.render();
    }
    return (s.cam - a) / 1000;
  });
  // 立轴和横卷
  await p.evaluate(() => {
    window.eseat.act('form', 'tags');
  });
  await p.waitForFunction(() => window.eseat.form === 'tags');
  await p.evaluate(() => {
    const e = window.eseat;
    e.hang.open(e.demo.list[0], 'pin');
  });
  await p.waitForFunction(() => window.eseat.hang.o > 0.99, null, { timeout: 20e3 });
  const mo = await p.evaluate(() => getComputedStyle(document.querySelector('#zhou .mo')).backgroundImage);
  if (l.id !== 'fuji') assert.match(mo, new RegExp(`art/${l.id}/cloth`), `${l.id}的立轴没换裱布`);
  // 天上题的诗：只有中国那条线有
  const ti = (q) => p.evaluate((q) => document.querySelector(q).textContent, q);
  assert.match(await ti('#zhou .ti'), l.id === 'china' ? /席$/ : /^$/, `${l.id}立轴上的诗`);
  // 诗得看得清：黄昏里画裁矮了，它落在淡粉的雾上，用墨；夜里用粉；白天用墨
  if (l.id === 'china')
    assert.deepEqual(
      await p.evaluate(async () => {
        const { quill } = await import('./js/poem.js'),
          e = window.eseat;
        e.W.mon = 3;
        return [
          [1100, 0.286],
          [1320, 0.286],
          [720, 0],
        ].map(([h, brow]) => {
          e.W.tod = h;
          e.sky(true);
          return quill(e.scene, brow);
        });
      }),
      ['#22292c', '#e9eee6', '#22292c'],
    );
  await p.evaluate(() => {
    const e = window.eseat;
    e.hang.close();
    e.act('form', 'pane');
  });
  await p.waitForFunction(() => window.eseat.form === 'pane');
  await p.evaluate(() => {
    window.eseat.unroll();
  });
  await p.waitForFunction(() => document.querySelector('#hand.wide .words p'), null, { timeout: 20e3 });
  const words = await p.evaluate(() => document.querySelector('.words').textContent);
  if (l.id !== 'fuji') assert.ok(!/富士|鹤/.test(words), `${l.id}的题跋还在说富士`);
  if (l.id === 'china')
    await p.waitForFunction(() => /(万重山|云起时)席$/.test(document.querySelector('#ti').textContent));
  else assert.equal(await ti('#ti'), '');
  const miss = await p.evaluate(() => Object.keys(window.miss));
  console.log(l.name, `${km.toFixed(0)}公里`, words.slice(0, 60));
  assert.deepEqual(miss, [], `${l.id}缺这些画`);
  assert.deepEqual(bad, []);
  await p.close();
}

if (!only) {
  // 当场换：一条接一条，换到一半又改主意
  const p = await page('');
  for (const id of ['swiss', 'china', 'fuji']) {
    await p.evaluate((id) => {
      window.eseat.act('line', id);
    }, id);
    await p.waitForFunction((id) => window.eseat.here === id && !document.querySelector('.bore'), id, {
      timeout: 60e3,
    });
    assert.equal(await p.evaluate(() => document.documentElement.dataset.line || 'fuji'), id);
  }
  await p.evaluate(() => {
    for (const id of ['usa', 'norway', 'portugal']) window.eseat.act('line', id);
  });
  await p.waitForFunction(() => window.eseat.here === 'portugal' && !document.querySelector('.bore'), null, {
    timeout: 60e3,
  });
  // 换来换去，画布还是那一张；朱笔那一层没在问的时候是空的
  assert.equal(await p.evaluate(() => document.querySelectorAll('#glass canvas:not(.bi)').length), 1);
  assert.equal(await p.evaluate(() => document.querySelector('#glass .bi').width), 0);
  assert.equal(await p.evaluate(() => localStorage.getItem('eseat.line')), '"portugal"');
  // 立轴展着的时候换线：中国那两句诗不能留在葡萄牙的画上
  await p.evaluate(() => {
    window.eseat.act('line', 'china');
  });
  await p.waitForFunction(() => window.eseat.here === 'china' && !document.querySelector('.bore'), null, {
    timeout: 60e3,
  });
  await p.evaluate(async () => {
    const e = window.eseat;
    await e.act('form', 'tags');
    e.demo.need();
    e.hang.open(
      e.demo.list.find((s) => s.state === 'wait'),
      'pin',
    );
  });
  await p.waitForFunction(() => /席$/.test(document.querySelector('#zhou .ti').textContent), null, { timeout: 20e3 });
  await p.evaluate(() => {
    window.eseat.act('line', 'portugal');
  });
  await p.waitForFunction(
    () => window.eseat.here === 'portugal' && !document.querySelector('#zhou .ti').textContent && window.eseat.hang.up,
    null,
    { timeout: 60e3 },
  );
  await p.evaluate(() => {
    window.eseat.hang.close();
    window.eseat.act('form', 'pane');
  });
  await p.waitForFunction(() => window.eseat.form === 'pane');
  // 每天换一国
  await p.evaluate(() => {
    window.eseat.act('tour', true);
  });
  const to = today();
  await p.waitForFunction((to) => window.eseat.here === to && !document.querySelector('.bore'), to, { timeout: 60e3 });
  // 重开还记得
  await p.evaluate(() => window.eseat.act('line', 'france'));
  await p.waitForFunction(() => window.eseat.here === 'france');
  await p.goto(URL_);
  await p.waitForFunction(() => window.eseat?.scene?.ready);
  assert.equal(await p.evaluate(() => window.eseat.here), 'france');
  assert.deepEqual(bad, []);
  await p.close();

  // 有的机器画不出某一条：换不过去就留在原来那条，说一声；一打开就画不出来，先走日本那条，不空着窗
  const q = await b.newPage({ viewport: { width: 1100, height: 760 } });
  let fine = false; // 中国的素材先读不到，后来又好了
  await q.route('**/art/china/atlas.webp', (r) => (fine ? r.continue() : r.abort()));
  const ride = () => q.waitForFunction(() => window.eseat?.scene?.ready && window.eseat.demo, null, { timeout: 60e3 });
  await q.goto(URL_ + '?line=swiss');
  await ride();
  await q.evaluate(() => {
    window.eseat.act('line', 'china');
  });
  await q.waitForFunction(() => /中国这条线没画出来/.test(JSON.stringify(window.eseat.pane.msg)), null, {
    timeout: 30e3,
  });
  assert.deepEqual(
    await q.evaluate(() => [
      window.eseat.here,
      document.documentElement.dataset.line,
      document.querySelectorAll('#glass canvas:not(.bi)').length,
      window.eseat.scene.gl.isContextLost(),
    ]),
    ['swiss', 'swiss', 1, false],
  );
  fine = true;
  await q.evaluate(() => {
    window.eseat.act('line', 'china');
  });
  await q.waitForFunction(() => window.eseat.here === 'china' && !document.querySelector('.bore'), null, {
    timeout: 60e3,
  });
  fine = false;
  await q.goto(URL_ + '?line=china');
  await ride();
  assert.deepEqual(
    await q.evaluate(() => [window.eseat.here, document.documentElement.dataset.line, window.eseat.scene.line]),
    ['fuji', undefined, null],
  );
  // 换到一半，显卡把画弄丢了：重画好以后接着换
  await q.goto(URL_ + '?line=usa');
  await ride();
  await q.evaluate(() => {
    window.eseat.act('line', 'norway');
    window.eseat.scene.gl.getExtension('WEBGL_lose_context').loseContext();
  });
  await q.waitForFunction(
    () => window.eseat.here === 'norway' && window.eseat.scene?.ready && !document.querySelector('.bore'),
    null,
    { timeout: 60e3 },
  );
  assert.equal(await q.evaluate(() => document.querySelectorAll('#glass canvas:not(.bi)').length), 1);
}
await b.close();
console.log('七条线通过');
