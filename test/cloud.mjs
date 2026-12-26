// 云上的字：凑近就题，挪开就散；从没有月亮的那边来；指着云不会招来鹤；打字写在云上，回车顺着电线走；再长的话也不出画
import path from 'path';
import assert from 'assert';
import { TMP, URL_, browser } from './env.mjs';
const b = await browser();
let bad = 0;
const c = await b.newContext({ timezoneId: 'America/Los_Angeles', viewport: { width: 1000, height: 760 } }),
  p = await c.newPage();
p.on('pageerror', (e) => {
  bad++;
  console.log('[pageerror]', e.message, e.stack?.split('\n')[1]);
});
await p.goto(URL_ + '?t=1270&m=0');
await p.waitForFunction('window.eseat && eseat.scene?.ready', null, { timeout: 60000 });
await p.evaluate(() => {
  const d = eseat.demo;
  Object.assign(d, { auto: false, q: [], beat: 1e12 });
  eseat.pane.tips = {};
});
const g = await p.locator('#glass').boundingBox(),
  at = async (u, v) => {
    await p.mouse.move(g.x + g.width * u, g.y + g.height * v - 3);
    await p.mouse.move(g.x + g.width * u, g.y + g.height * v);
  },
  // 软件渲染一秒没几帧，动画自己往前推
  run = (s = 2) =>
    p.evaluate((n) => {
      for (let i = 0; i < n; i++) eseat.scene.step(1 / 30);
    }, s * 30),
  look = () =>
    p.evaluate(() => {
      const x = eseat.scene.xia,
        L = x.rows.filter((r) => !r.out0).sort((a, b) => a.i - b.i);
      return {
        on: x.on,
        want: x.want,
        side: x.side,
        say: L.map((r) => r.t),
        box: L.map((r) => {
          const q = x.quad(r).at;
          return [q[0], q[1], q[0] + r.w * x.px, q[1] + q[3]];
        }),
        tip: Math.max(0, ...x.bars.map((b) => b.x)) / x.w,
        XR: eseat.scene.XR,
        moon: eseat.scene.mx,
        mode: eseat.pane.mode,
        flock: eseat.con.muster,
      };
    });
const inside = (s, why) => {
  for (const [x0, y0, x1, y1] of s.box)
    assert(
      x0 > -0.02 && x1 < s.XR && y0 > -0.02 && y1 < 0.54,
      `${why}：字出了画 ${[x0, y0, x1, y1].map((v) => v.toFixed(2))}`,
    );
};

// 凑近
await at(0.4, 0.62);
await p.waitForFunction('eseat.pane.mode === "hover"', null, { timeout: 15000 });
await run();
let s = await look();
assert.equal(s.say[0], await p.evaluate(() => eseat.con.cur.title));
assert.match(s.say[1], /^(走了|刚出发)/);
assert.equal(s.side, s.moon > 0.5 ? 'l' : 'r', '月亮在这边，云就从那边来');
inside(s, '凑近');
await p.screenshot({ path: path.join(TMP, 'x_cloud.png') });
console.log('题字', s.say.join(' / '), s.side);
// 指着云上的字，不算指着天
await at(s.side === 'r' ? 0.9 : 0.1, 0.18);
await p.waitForTimeout(900);
await run(1);
s = await look();
assert(!s.flock && s.want, '指着云上的字，鹤不该来');
// 挪开，云散
await p.mouse.move(4, 4);
await p.waitForFunction('!eseat.scene.xia.want', null, { timeout: 8000 });
await run(1.5);
assert(!(await look()).on, '挪开以后云该散了');
// 指到没有云的那片天上，鹤照样来，云从地上低低地过
await at(s.side === 'r' ? 0.3 : 0.7, 0.12);
await p.waitForFunction('eseat.con.muster', null, { timeout: 15000 });
await p.mouse.move(4, 4);
await p.waitForFunction('!eseat.con.muster', null, { timeout: 15000 });

// 各种长短
for (const [why, L] of [
  ['长标题', [{ t: '把支付回调里重复的签名校验抽成一个公共函数，再给老接口补一层兼容', z: 22 }]],
  ['长英文', [{ t: 'Refactor the checkout flow and migrate every caller to the new client library', z: 22 }]],
  [
    '一串不断的',
    [{ t: 'apps/web/src/features/checkout/handlers/PaymentCallbackHandlerWithVeryLongName.test.tsx', z: 13.5 }],
  ],
  [
    '两行的话',
    [
      { t: '补了31个测试，有两个接口的返回和文档对不上，按哪边改？', z: 18, wrap: 1 },
      { t: '刚到站', z: 13.5 },
    ],
  ],
])
  for (const side of ['l', 'r']) {
    await p.evaluate(
      ([L, side]) => {
        const x = eseat.scene.xia;
        x.wipe();
        x.say(L, { side });
      },
      [L, side],
    );
    await run();
    s = await look();
    inside(s, why + side);
    assert(s.tip <= 1.01, `${why}：云头伸出画外 ${s.tip}`);
  }
assert.equal(s.say.length, 3, '太长的话分两行');

// 字和标点挨着，但谁也不压着谁
const press = await p.evaluate(() => {
  const x = eseat.scene.xia,
    g = x.g,
    out = [];
  for (const t of [
    '去“隐私与安全性”，点“仍要打开”。',
    '改了（一处）《说明》里的“E席”：好了！真的？',
    '在跑npm test，改了LoginForm.tsx（3处）和“nav.css”',
  ])
    for (const fs of [13, 19, 30]) {
      const L = x._set(t, fs, 0.1).out.filter((q) => q.s);
      g.setTransform(1, 0, 0, 1, 0, 0);
      const I = L.map((q) => {
        const m = g.measureText(q.s);
        return [q.x - m.actualBoundingBoxLeft, q.x + m.actualBoundingBoxRight];
      });
      for (let i = 1; i < I.length; i++) if (I[i][0] < I[i - 1][1] - fs * 0.03) out.push(L[i - 1].s + L[i].s);
    }
  return out;
});
assert.deepEqual(press, [], '有字叠在一起');

// 换一边：旧的那朵在原处散，不会跟着跳过去；散完就没了
const turn = await p.evaluate(() => {
  const x = eseat.scene.xia,
    go = (n) => {
      for (let i = 0; i < n; i++) eseat.scene.step(1 / 30);
    };
  x.wipe();
  x.say([{ t: '左边这句', z: 18 }], { side: 'l' });
  go(40);
  const at = x.quad(x.rows[0]).at[0];
  x.say([{ t: '右边这句', z: 18 }], { side: 'r' });
  go(2);
  eseat.scene.render();
  const o = x.past,
    r = { side: [o?.side, x.side], same: o && Math.abs(o.quad(o.rows[0]).at[0] - at) < 0.02 };
  r.slot = o && o.rows[0].slot !== x.rows[0].slot;
  go(40);
  r.gone = !x.past && x.rows.length === 1;
  x.wipe();
  return r;
});
assert.deepEqual(turn, { side: ['l', 'r'], same: true, slot: true, gone: true }, '换一边');

// 一行里只变了几个字：没动的不重来，也不跳
const morph = await p.evaluate(() => {
  const x = eseat.scene.xia,
    at = (r) => x.quad(r).at[0],
    say = (t) =>
      x.say(
        [
          { t: '重构登录页', z: 22 },
          { t, z: 13.5 },
        ],
        { side: 'r' },
      ),
    go = (n) => {
      for (let i = 0; i < n; i++) eseat.scene.step(1 / 30);
    };
  x.wipe();
  say('走了四十七分钟　在琢磨');
  go(40);
  const x0 = at(x.rows.find((r) => r.i === 1));
  say('走了四十七分钟　正在改LoginForm.tsx');
  const now = () => x.rows.find((r) => r.i === 1 && !r.out0),
    a = now(),
    out = {
      gone: x.rows
        .find((r) => r.out0)
        .out.map((q) => q.s)
        .join(''),
      jump: Math.abs(at(a) - x0) < 0.004,
    };
  out.kept = a.out
    .filter((q) => q.t0 < x.t)
    .map((q) => q.s)
    .join('');
  go(40);
  out.moved = at(now()) < x0 - 0.05;
  say('走了四十八分钟　正在改LoginForm.tsx');
  out.minute = x.rows.filter((r) => r.out0).map((r) => r.out.map((q) => q.s).join(''));
  go(40);
  out.n = x.rows.length;
  x.wipe();
  return out;
});
assert.deepEqual(
  morph,
  { gone: '在琢磨', jump: true, kept: '走了四十七分钟', moved: true, minute: ['七'], n: 2 },
  '只换变了的字',
);

// 一个字一个字地敲：先写的先聚好，后敲的字不会让前面的重来
const pace = await p.evaluate(() => {
  const x = eseat.scene.xia,
    out = [];
  x.type('', { side: 'l' });
  [...'旧的也留着，放进old文件夹'].forEach((c, i, A) => {
    x.type(A.slice(0, i + 1).join(''), { side: 'l' });
    for (let k = 0; k < 4; k++) eseat.scene.step(1 / 30);
    const L = x.rows.filter((r) => !r.out0);
    out.push([L.length, x.t - L[0].out[0].t0, x.t - L[0].out[L[0].out.length - 1].t0]);
  });
  x.wipe();
  return out;
});
assert(
  pace.every((q) => q[0] === 1 && q[2] < 0.2),
  '敲一个字，添一个字',
);
assert(pace[8][1] > 0.9, `先写的字早该聚好了 ${pace[8]}`);

// 打字：云跟着长，写长了折行，笔尖留在画里
await at(0.5, 0.6);
await p.evaluate(() => eseat.pane.write(''));
await p.waitForFunction('eseat.pane.writing', null, { timeout: 8000 });
await p.keyboard.type('按文档那边改');
await run(1);
const a = (await look()).tip;
await p.keyboard.type('，改完跑一遍全部测试，再把LoginForm.tsx里重复的校验抽出来，别动接口');
await run(1);
s = await look();
assert.equal(s.say.join(''), '按文档那边改，改完跑一遍全部测试，再把LoginForm.tsx里重复的校验抽出来，别动接口');
assert(s.tip > a + 0.1, '写得长，云也长');
assert(s.say.length >= 2, '写长了要折行');
inside(s, '打字');
const nib = await p.evaluate(() => eseat.scene.xia.nib.at);
assert(nib[0] > 0 && nib[0] + nib[2] < s.XR, '笔尖在画里');
await p.screenshot({ path: path.join(TMP, 'x_cloud_pen.png') });
// 回车：字散成金屑，顺着电线走，不会留在画上
await p.keyboard.press('Enter');
await p.waitForFunction('eseat.scene.letter && !eseat.pane.writing', null, { timeout: 8000 });
assert((await p.evaluate(() => eseat.scene.letter.g.length)) > 200);
await run(1);
await p.screenshot({ path: path.join(TMP, 'x_cloud_sent.png') });
await run(3.2);
assert.equal(await p.evaluate(() => (eseat.scene.render(), eseat.scene.letter)), null);
assert(!(await look()).say.length);
console.log('打字、寄出');

// 停站久了，云围上来；一开车就散
await p.evaluate(() => {
  const s = eseat.scene;
  s.haze = s.hazeT = 1;
  s.render();
});
assert((await p.evaluate(() => eseat.scene.xia.ring(1, 0).length)) > 6);
await p.evaluate(() => (eseat.scene.hazeT = 0));
await run(2);
assert.equal(await p.evaluate(() => eseat.scene.xia.ring(eseat.scene.haze, 0).length), 0);
assert.equal(await p.evaluate(() => eseat.scene.gl.getError()), 0, '显卡没报错');
await b.close();
if (bad) throw new Error('页面报错');
console.log('云通过');
