// 等着的人：七条线八出戏，各演一遍。凑近会回头，移开又转回去；回了话先上车，车再开；走远了，那一小张图也还掉
import assert from 'assert';
import { browser, URL_ } from './env.mjs';
import { LINES } from '../js/lines/index.js';

const b = await browser(),
  bad = [],
  page = async (q) => {
    const p = await b.newPage({ viewport: { width: 1100, height: 760 } });
    p.on('pageerror', (e) => bad.push(e.message.slice(0, 300)));
    p.on('console', (m) => {
      const t = m.text();
      if (/error|warning/.test(m.type()) && !/404|GPU stall|swiftshader/i.test(t)) bad.push(t.slice(0, 300));
    });
    await p.goto(URL_ + q);
    await p.waitForFunction(() => window.eseat?.scene?.ready && window.eseat.demo, null, { timeout: 60e3 });
    await p.evaluate(() => (window.eseat.demo.auto = false));
    return p;
  };

// 瑞士冬天和别的季节是两出
for (const [id, mon] of [...LINES.map((l) => [l.id, 0]), ['swiss', 6]]) {
  const p = await page(`?line=${id}`);
  await p.evaluate((m) => {
    const e = window.eseat;
    Object.assign(e.W, { mon: m, tod: 780 });
    e.sky(true);
    e.con.frozen = true;
  }, mon);
  await p.waitForFunction(() => window.eseat.scene.ready);
  const come = () =>
    p.evaluate(() => {
      const s = window.eseat.scene;
      s.world(7);
      s.arrive({ name: '改登录页' });
      s.settle();
      return s.act?.busy;
    });
  await come();
  await p.waitForFunction(() => window.eseat.scene.act?.ready, null, { timeout: 20e3 });
  const r = await p.evaluate(() => {
    const s = window.eseat.scene,
      a = s.act,
      o = { miss: {}, gl: 0, jump: 0 },
      put = a.put,
      go = (sec, near = false, each) => {
        for (let i = 0; i < sec * 30; i++) {
          const v = s.v;
          s.near = near;
          s.step(1 / 30);
          o.jump = Math.max(o.jump, s.v - v);
          if (i % 6 === 0) s.render();
          if (each?.()) return i / 30;
        }
        o.gl ||= s.gl.getError();
        return sec;
      };
    // 摆的每一片都得真有
    a.put = function (n, ...q) {
      if (!this.map[n]) o.miss[n] = 1;
      return put.call(this, n, ...q);
    };
    go(3);
    o.idle = a.k;
    go(1.2, true);
    o.near = a.k;
    go(1.2);
    o.away = a.k;
    // 回了话：人动身，车不动；那边真跑起来了，也等人上了车再开
    go(0.8, true);
    o.board = s.board();
    o.twice = s.board() && a.g > 0;
    go(0.3);
    o.mode = s.mode;
    s.depart();
    o.held = 0.3 + go(9, false, () => !a.holds);
    o.v0 = s.v;
    o.parting = s.parting;
    o.to9 = go(12, false, () => s.v > 8);
    // 又到了一站
    s.arrive({ name: '再改一处' });
    go(12, false, () => s.mode === 'stop');
    o.again = [s.mode, a.g, a.out];
    return o;
  });
  assert.deepEqual(Object.keys(r.miss), [], `${id}缺了几片`);
  assert(r.idle < 0.05 && r.near > 0.95 && r.away < 0.05, `${id}该回头的时候回头：${[r.idle, r.near, r.away]}`);
  assert.deepEqual([r.board, r.mode, r.v0, r.parting, r.gl], [true, 'stop', 0, true, 0], `${id}先上车`);
  assert(r.held > 0.5 && r.held < 5, `${id}上车用了${r.held}秒`);
  assert(r.to9 < 9, `${id}上了车就开：${r.to9}`);
  assert.deepEqual(r.again, ['stop', -1, false], `${id}下一站又有人等`);
  // 还没上完车，下一站就到了：车从站着慢慢开起来，再进站，不会一下子就在跑
  const q = await p.evaluate(() => {
    const s = window.eseat.scene;
    let jump = 0,
      t = 0;
    s.depart();
    for (let i = 0; i < 20; i++) s.step(1 / 30);
    s.arrive({ name: '第三处' });
    const m = s.mode;
    for (; t < 30 && s.mode !== 'stop'; t += 1 / 30) {
      const v = s.v;
      s.step(1 / 30);
      jump = Math.max(jump, s.v - v);
      if (Math.round(t * 30) % 10 === 0) s.render();
    }
    return { m, jump, t, sign: s.signT.name, g: s.act.g };
  });
  assert.deepEqual([q.m, q.sign, q.g], ['run', '第三处', -1]);
  assert(q.jump < 2.5 && q.t < 20, `${id}一下子快了${q.jump}，${q.t}秒才停`);
  // 开走二十来秒，那张图还掉；不要动画的，说走就走
  const f = await p.evaluate(async () => {
    const s = window.eseat.scene;
    let gone = 0;
    s.depart();
    for (; gone < 60 && s.act; gone += 1 / 10) {
      s.step(1 / 10);
      if (Math.round(gone * 10) % 5 === 0) s.render();
    }
    s.world(9);
    s.arrive({ name: '静静的' });
    s.settle();
    await s.act.busy;
    s.calm = true;
    const no = s.board();
    s.depart();
    for (let i = 0; i < 12; i++) s.step(1 / 30);
    const r = [gone < 45, no, s.leave > 0.2, s.act.holds];
    s.calm = false;
    // 横卷和小组件用画好的那一张
    s.act = s.act.quit();
    s.flat = true;
    s.world(3);
    s.arrive({ name: '印' });
    s.settle();
    s.render();
    r.push(!!s.act, s.gl.getError());
    s.flat = false;
    return r;
  });
  assert.deepEqual(f, [true, false, true, false, false, 0], `${id}还图、静着、印画`);
  console.log(`  ${id}${mon ? '，夏天' : ''}　上车${r.held.toFixed(1)}秒`);
  await p.close();
}

// 网页里真的来一回：鼠标停在玻璃上，他回头；立轴里寄一句，等他上了车才卷起来
{
  const p = await page('?line=fuji'),
    till = (what, f, ms = 15e3) =>
      p.waitForFunction(f, null, { timeout: ms }).catch(() => assert.fail(`没等到：${what}`)),
    s = 'window.eseat.demo.a';
  await p.evaluate(() => window.eseat.demo.press('arrive'));
  await till('停在站上', () => window.eseat.scene.mode === 'stop' && window.eseat.scene.act?.ready, 40e3);
  const g = await p.locator('#glass').boundingBox();
  await p.mouse.move(g.x + g.width * 0.4, g.y + g.height * 0.6, { steps: 3 });
  await till('回头', () => window.eseat.scene.act.k > 0.9);
  await p.mouse.move(2, 2);
  await till('转回去', () => window.eseat.scene.act.k < 0.1);
  await p.evaluate(() => window.eseat.act('form', 'tags'));
  await till('换成名签', () => window.eseat.form === 'tags');
  await p.evaluate(`window.eseat.hang.open(${s}, 'pin')`);
  await till('立轴展开', () => window.eseat.hang.o > 0.99 && window.eseat.scene.act?.ready);
  await till('停稳', () => window.eseat.scene.mode === 'stop');
  await p.keyboard.type('好');
  await till('写着，他看着', () => window.eseat.scene.act.k > 0.9);
  await p.keyboard.press('Enter');
  await till('动身', () => window.eseat.scene.act.g > 0);
  await till('上了车', () => window.eseat.scene.act.out);
  assert.equal(await p.evaluate(() => window.eseat.hang.up), true, '看着他上车，立轴先不收');
  await till('自己卷起来', () => !window.eseat.hang.up);
  await p.close();
}
await b.close();
assert.deepEqual(bad, []);
console.log('等着的人通过');
