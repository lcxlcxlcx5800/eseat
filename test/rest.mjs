// 歇着再醒：没人看的时候显卡里不留东西，再看的时候画得和原来一样；来回多少趟都不越攒越多
import assert from 'assert';
import { browser, URL_ } from './env.mjs';
import { Strain } from '../js/strain.js';

// 什么时候降清晰度。hz：屏幕多快；due：打算隔多久画一张；cost：画一张实际要多久；sec：开多少秒
const drive = (hz, due, cost, sec, s = new Strain(), px = 2) => {
  let t = s.at ?? 0,
    last = 0,
    busy = 0;
  for (const end = t + sec * 1e3; t < end;) {
    t += 1000 / hz;
    if (t < busy) continue;
    s.tick(t);
    if (last && t - last < due) continue;
    s.frame(last ? t - last : 16, due, px);
    last = t;
    busy = t + cost(t);
  }
  return s.q;
};
for (const [what, ...a] of [
  ['停在站里，每两秒卡一下', 60, 39, (t) => (t % 2000 < 40 ? 200 : 3), 300],
  ['低电量，屏幕一秒三十回', 30, 39, () => 3, 300],
  ['桌面只露一条边，本来就慢慢画', 60, 78, () => 3, 300],
  ['桌面用电池', 120, 117, () => 3, 300],
])
  assert.equal(drive(...a), 1, `${what}，不该降清晰度`);
const tired = new Strain();
assert(drive(60, 30, () => 80, 60, tired) < 0.6, '真走不动了，该降');
assert.equal(
  drive(60, 30, () => 80, 60, new Strain(), 1),
  1,
  '一倍的屏幕不能再降',
);
assert.equal(
  drive(60, 30, () => 3, 200, tired),
  1,
  '缓过来了，该还原',
);

const b = await browser(),
  bad = [],
  p = await b.newPage({ viewport: { width: 1200, height: 800 } });
p.on('pageerror', (e) => bad.push(e.message.slice(0, 300)));
p.on('console', (m) => {
  const t = m.text();
  if (/error|warning/.test(m.type()) && !/404|GPU stall|swiftshader|CONTEXT_LOST|no webgl2/i.test(t))
    bad.push(t.slice(0, 300));
});
// 数一数：开过几个显卡上下文，每个上面还留着几样东西。撤掉立轴本来要等一分半，这里快一点
await p.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype,
    get = HTMLCanvasElement.prototype.getContext,
    all = (window.gls = []),
    KEEP = ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'VertexArray', 'Program'],
    st = window.setTimeout;
  for (const k of KEEP) {
    const make = G['create' + k],
      drop = G['delete' + k];
    G['create' + k] = function () {
      const o = make.call(this);
      this.has[k].add(o);
      return o;
    };
    G['delete' + k] = function (o) {
      this.has[k].delete(o);
      return drop.call(this, o);
    };
  }
  window.down = 0; // 显卡还没缓过来：再要几回都要不到
  HTMLCanvasElement.prototype.getContext = function (k, ...a) {
    if (k === 'webgl2' && window.down > 0) return (window.down--, null);
    const g = get.call(this, k, ...a);
    if (k === 'webgl2' && g && !g.has) {
      g.has = Object.fromEntries(KEEP.map((k) => [k, new Set()]));
      all.push(g);
    }
    return g;
  };
  window.setTimeout = (f, ms, ...a) => st(f, ms === 90e3 ? 900 : ms, ...a);
  window.left = (g) => KEEP.slice(0, 5).map((k) => g.has[k].size);
});
await p.goto(URL_);
await p.waitForFunction(() => window.eseat?.scene?.ready && window.eseat.demo, null, { timeout: 60e3 });
await p.evaluate(() => {
  window.eseat.demo.auto = false;
  // 眼下这幅画有多亮、起伏多大：黑的、白的、空的都看得出来
  window.look = (s = window.eseat.scene) => {
    s.render();
    const c = s.photo(),
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let m = 0,
      q = 0;
    for (let i = 1; i < d.length; i += 4) ((m += d[i]), (q += d[i] ** 2));
    m /= d.length / 4;
    return [m, Math.sqrt(q / (d.length / 4) - m * m)];
  };
});
const ready = () => p.waitForFunction(() => window.eseat.scene?.ready, null, { timeout: 60e3 }),
  seen = async (what, s = '') => {
    const [m, d] = await p.evaluate((s) => window.look(s ? window.eseat[s] : undefined), s);
    assert(m > 20 && m < 250 && d > 8, `${what}，画是空的：${m.toFixed(1)} ${d.toFixed(1)}`);
  };

// 歇下来：画都还了，只留一张照片
await p.waitForTimeout(1500); // 等窗里漏出来的光也采过一回
const rest = await p.evaluate(async () => {
  const e = window.eseat;
  await e.park();
  const pic = document.querySelector('#glass img.view');
  return { parked: e.parked, scene: !!e.scene, left: window.left(window.gls[0]), pic: !!pic };
});
assert.deepEqual(rest, { parked: true, scene: false, left: [0, 0, 0, 2, 2], pic: true }, '歇着的时候显卡里还有东西');
await ready();
await seen('歇过再醒');
// 来回十几趟，还是那一个上下文，着色器也没有重编
const n0 = await p.evaluate(() => [window.gls.length, window.gls[0].has.Program.size]);
for (let i = 0; i < 12; i++) {
  await p.evaluate(() => window.eseat.park());
  await ready();
}
assert.deepEqual(await p.evaluate(() => [window.gls.length, window.gls[0].has.Program.size]), n0, '醒一回就多开一个');
await p.waitForTimeout(1800);
assert.deepEqual(
  await p.evaluate(() => [
    document.querySelectorAll('#glass canvas:not(.bi)').length,
    document.querySelectorAll('#glass img.view').length,
  ]),
  [1, 0],
  '照片没撤，或者多了一块画布',
);
await seen('来回十几趟');
assert.deepEqual(
  await p.evaluate(() => {
    const e = window.eseat,
      s = e.scene;
    e.fit();
    return [s.W / document.querySelector('#glass').clientWidth, s.plate.d >= s._want.d];
  }),
  [await p.evaluate(() => Math.min(devicePixelRatio, 2)), true],
  '醒来以后画得没有原来细',
);
console.log('歇醒', n0);

// 帘子拉着的时候换了线、换了季节，拉开就是新的
const shade = (on) => p.evaluate((on) => window.eseat.draw(on), on),
  shut = async () => {
    await shade(1);
    await p.waitForFunction(() => document.querySelector('#cord').getAttribute('aria-pressed') === 'true');
    await p.waitForTimeout(1600); // 帘子要落到底，才算没人看
    await p.evaluate(() => window.eseat.park());
    await p.waitForTimeout(300);
    assert(await p.evaluate(() => window.eseat.parked && !window.eseat.scene), '拉着帘子也没歇下来');
  };
for (const [line, mon, season] of [
  ['norway', 6, 'summer'],
  ['fuji', 9, 'autumn'],
]) {
  await shut();
  await p.evaluate(
    ([line, mon]) => {
      window.eseat.W.mon = mon;
      window.eseat.act('line', line);
    },
    [line, mon],
  );
  await p.waitForFunction((l) => window.eseat.here === l, line);
  assert(await p.evaluate(() => window.eseat.parked), '没人看就不用画');
  await shade(0);
  await ready();
  assert.deepEqual(await p.evaluate(() => [window.eseat.scene.line?.id || 'fuji', window.eseat.scene.season]), [
    line,
    season,
  ]);
  await seen(`歇着换到${line}`);
}
// 歇着的时候显卡把它弄丢了，另开一扇
await shut();
const n1 = await p.evaluate(() => {
  const g = window.gls.at(-1);
  g.getExtension('WEBGL_lose_context').loseContext();
  return window.gls.length;
});
await shade(0);
await ready();
assert.equal(await p.evaluate(() => window.gls.length), n1 + 1);
await seen('丢了再开');
console.log('换线换季、弄丢，都醒得过来');

// 正看着的时候断了，头两回都没重起来：接着试，直到画出来。不是这条线的错，线不换
await p.evaluate(() => window.eseat.act('line', 'norway'));
await p.waitForFunction(
  () => window.eseat.here === 'norway' && window.eseat.scene?.ready && !document.querySelector('.bore'),
  null,
  { timeout: 60e3 },
);
const shot = await p.evaluate(() => {
  const s = window.eseat.scene,
    take = () => [!!s.photo(40, 40), !!s.shoot([0.4, 0.3, 0.2, 0.4], 64)];
  s.render();
  const before = take();
  window.down = 4; // 没起来的时候，还要再问一遍是不是断着，所以一回算两次
  s.gl.getExtension('WEBGL_lose_context').loseContext();
  return [...before, ...take()];
});
assert.deepEqual(shot, [true, true, false, false], '断着的时候照出一张黑的，还当成画');
await p.waitForFunction(() => !window.eseat.scene);
await ready();
assert.deepEqual(await p.evaluate(() => [window.down, window.eseat.here, window.eseat.scene.line?.id]), [
  0,
  'norway',
  'norway',
]);
await seen('断了，第三回才起来');
// 断了又不报信：画送出去，那头一张也不接。看得出来，撤掉重起
const n3 = await p.evaluate(() => {
  const g = (window.stuck = window.eseat.scene.gl);
  g.clientWaitSync = () => g.TIMEOUT_EXPIRED;
  return window.gls.length;
});
await p.waitForFunction((n) => window.gls.length > n && window.eseat.scene?.ready, n3, { timeout: 60e3 });
assert(await p.evaluate(() => window.stuck.isContextLost()), '不接画的那扇没撤掉');
await seen('不报信的也重起');
assert.equal(await p.evaluate(() => document.querySelectorAll('#glass canvas:not(.bi)').length), 1);
console.log('断了接得回来');

// 桌面形式的立轴自己有一扇：收起来一阵就撤，再点开还是那支笔
await p.evaluate(() => window.eseat.act('form', 'desk'));
await p.waitForFunction(() => window.eseat.form === 'desk');
const hang = async (i = 0) => {
  await p.evaluate((i) => {
    const e = window.eseat;
    e.demo.need?.();
    e.hang.open(e.con.counts().all[i], 'pin');
  }, i);
  await p.waitForFunction(() => window.eseat.hang.o > 0.99 && window.eseat.scene2?.ready, null, { timeout: 30e3 });
  await seen('立轴', 'scene2');
  await p.evaluate(() => window.eseat.hang.close());
};
await hang();
const n2 = await p.evaluate(() => window.gls.length);
for (let i = 0; i < 3; i++) {
  await p.waitForFunction(() => !window.eseat.scene2, null, { timeout: 20e3 });
  assert.deepEqual(await p.evaluate(() => window.left(window.gls.at(-1))), [0, 0, 0, 2, 2], '立轴撤了，显卡里还有东西');
  await hang(i % 2);
}
assert.equal(await p.evaluate(() => window.gls.length), n2, '立轴开一回就多开一个');
// 正展着，它断了：撤掉重起，画的还是这一趟
await p.waitForFunction(() => !window.eseat.scene2, null, { timeout: 20e3 });
await p.evaluate(() => window.eseat.hang.open(window.eseat.con.counts().all[1], 'pin'));
await p.waitForFunction(() => window.eseat.hang.o > 0.99 && window.eseat.scene2?.ready, null, { timeout: 30e3 });
await p.evaluate(() => (window.was = window.eseat.scene2).gl.getExtension('WEBGL_lose_context').loseContext());
await p.waitForFunction(() => window.eseat.scene2?.ready && window.eseat.scene2 !== window.was, null, {
  timeout: 30e3,
});
await seen('立轴断了再起', 'scene2');
assert.deepEqual(
  await p.evaluate(() => {
    const e = window.eseat;
    return [e.con.also.cur === e.hang.s, document.querySelectorAll('#zhou .hua canvas.view').length];
  }),
  [true, 1],
);
await p.evaluate(() => window.eseat.hang.close());
await p.evaluate(() => window.eseat.act('form', 'tags'));
await p.waitForFunction(() => window.eseat.form === 'tags');
console.log('立轴撤了再开', n2);

// 鼠标从签上扫过去，正好赶上卡了一下：不算指着它。真停住了才算
const sweep = (busy, leave) =>
  p.evaluate(
    async ([busy, leave]) => {
      const e = window.eseat,
        i = [...e.tags.it.values()].find((i) => i.at === 'full' && i.d > 0.9),
        on = (type, x) =>
          i.el.dispatchEvent(
            new PointerEvent(type, { pointerType: 'mouse', screenX: x, screenY: 60, clientX: x, clientY: 60 }),
          );
      e.tags.shy = null;
      on('pointerenter', 500 + Math.random() * 300);
      const t = performance.now();
      setTimeout(() => leave && on('pointerleave', 200), 20); // 走开这句话，要排在这一卡后面
      while (performance.now() - t < busy);
      await new Promise((r) => setTimeout(r, 800));
      return e.hang.up;
    },
    [busy, leave],
  );
await p.evaluate(() => {
  const e = window.eseat;
  e.con.ack.clear();
  e.tags._over(true);
});
await p.waitForFunction(() => [...window.eseat.tags.it.values()].some((i) => i.at === 'full' && i.d > 0.95));
assert.equal(await sweep(600, true), false, '扫过去也算指着了');
assert.equal(await sweep(0, false), true, '停住了却没展开');

assert.deepEqual(bad, []);
console.log('歇着再醒通过');
await b.close();
process.exit(0);
