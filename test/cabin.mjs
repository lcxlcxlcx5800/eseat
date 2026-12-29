// 车轨声：七条线离线各跑一段来量。响得差不多、不破音；各有各的节奏；停下来就静；关掉一点不剩；半路换线接得上；不多占内存
import assert from 'assert';
import { URL_, browser } from './env.mjs';
const b = await browser(),
  p = await b.newPage(),
  bad = [];
p.on('pageerror', (e) => bad.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && bad.push(m.text()));
await p.goto(URL_.replace('index.html', 'js/words.js'));
// v：车速，一个数，或者[[第几秒, 多快]…]；sec：跑多长；from：从第几秒起量；to：[第几秒, 换到哪条线]
const ride = (J) =>
  p.evaluate(async (J) => {
    let q = 7;
    Math.random = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
    const { Cabin } = await import('./audio.js'),
      SR = 32000,
      { sec = 10, from = 2, on = true, snow = 0, tunnel = false } = J,
      c = new OfflineAudioContext(2, SR * sec, SR),
      k = new Cabin(),
      make = c.createBuffer;
    let bytes = 0;
    c.createBuffer = (n, len, r) => ((bytes += n * len * 4), make.call(c, n, len, r));
    Object.defineProperty(k, 'ready', { get: () => true });
    Object.assign(k, { c, vol: 0.55, noise: on, line: J.line });
    k._build(c);
    const v = (t) => (J.v.length ? J.v.findLast((x) => x[0] <= t)[1] : J.v),
      step = (t) => k.update({ v: v(t), tunnel, rain: 0, acc: 0, snow });
    step(0);
    for (let t = 0.1; t < sec - 0.05; t += 0.1)
      c.suspend(t).then(() => {
        if (J.to && t > J.to[0]) k.tone = J.to[1];
        step(t);
        c.resume();
      });
    const r = await c.startRendering();
    // 按耳朵的灵敏度（A计权）量：低音听着没有那么响
    const w = new OfflineAudioContext(2, r.length, SR),
      s = w.createBufferSource();
    s.buffer = r;
    let n = s;
    for (const f of [20.6, 20.6, 107.7, 737.9]) {
      const a = Math.tan((Math.PI * f) / SR);
      n = n.connect(w.createIIRFilter([1 / (1 + a), -1 / (1 + a)], [1, (a - 1) / (1 + a)]));
    }
    n.connect(w.destination);
    s.start();
    const a = await w.startRendering(),
      out = { peak: 0, nan: 0, bytes },
      [L, Q] = [0, 1].map((i) => a.getChannelData(i)),
      win = SR * 0.025,
      E = [];
    for (let ch = 0; ch < 2; ch++)
      for (const x of r.getChannelData(ch).subarray(from * SR)) {
        if (!Number.isFinite(x)) out.nan++;
        out.peak = Math.max(out.peak, Math.abs(x));
      }
    for (let i = from * SR; i + win <= L.length; i += win) {
      let e = 0;
      for (let j = i; j < i + win; j++) e += L[j] * L[j] + Q[j] * Q[j];
      E.push(e / win / 2);
    }
    const db = (x) => 10 * Math.log10(x + 1e-12) + 2,
      z = [...E].sort((a, b) => a - b);
    out.db = db(E.reduce((a, b) => a + b, 0) / E.length);
    out.beat = db(z[Math.floor(z.length * 0.95)]) - db(z[z.length >> 1]); // 过缝的那一下，比平时高出多少
    return out;
  }, J);
const { LINES, tunes } = await p.evaluate(async () => {
  const { CARS, beats } = await import('./cars.js');
  return {
    LINES: Object.keys(CARS),
    tunes: Object.fromEntries(
      Object.entries(CARS).map(([k, { rail }]) => [
        k,
        rail
          ? beats(rail)
              .map(([x]) => (((x % rail.gap) + rail.gap) % rail.gap) / rail.gap)
              .sort((a, b) => a - b)
          : [],
      ]),
    ),
  };
});

const run = {},
  ok = (x, why) => assert(!x.nan && x.peak < 0.9, `${why}破音了 ${x.peak}`);
for (const line of LINES) {
  const a = (run[line] = await ride({ line, v: 13 })),
    f = await ride({ line, v: 20 }),
    z = await ride({ line, v: [[0, 13], [2, 6], [3, 0]], from: 6 }), // prettier-ignore
    off = await ride({ line, v: 13, on: false }),
    hole = await ride({ line, v: 13, tunnel: true });
  ok(a, line);
  ok(f, `${line}跑快的时候`);
  ok(hole, `${line}过隧道`);
  assert(f.db > a.db + 2, `${line}：跑得快，该响一点`);
  assert(hole.db > a.db + 1, `${line}：隧道里该响一点`);
  assert(z.peak < 1e-4, `${line}：停下来还有声音 ${z.peak}`);
  assert(off.peak < 1e-4, `${line}：关了车轨声还在响 ${off.peak}`);
  assert(a.bytes < 5e6, `${line}：存的声音太多 ${(a.bytes / 1e6).toFixed(1)}MB`);
  if (tunes[line].length) assert(a.beat > 2.5, `${line}：过缝听不出来 ${a.beat.toFixed(1)}`);
  else assert(a.beat < 3.5, `${line}：没有缝，不该一下一下的 ${a.beat.toFixed(1)}`);
  console.log(line, ...[a, f].map((x) => x.db.toFixed(1)), `过缝高出${a.beat.toFixed(1)}`);
}
const D = Object.values(run).map((x) => x.db);
assert(Math.max(...D) - Math.min(...D) < 4, `七条线响得不一样 ${D.map((x) => x.toFixed(1))}`);
// 一节钢轨里轮子落在哪几处，没有哪两条线是一样的
for (const a of LINES)
  for (const b of LINES)
    if (a < b && tunes[a].length === tunes[b].length && tunes[a].length)
      assert(
        tunes[a].some((x, i) => Math.abs(x - tunes[b][i]) > 0.04),
        `${a}和${b}一个节奏`,
      );
// 雪地里闷一点；半路换线，一边退一边进，不断也不炸
const snow = await ride({ line: 'fuji', v: 13, snow: 1 });
assert(snow.db < run.fuji.db && snow.db > run.fuji.db - 4, `雪地里 ${snow.db.toFixed(1)}`);
const x = await ride({ line: 'usa', to: [3, 'norway'], v: 13, from: 3 });
ok(x, '换线');
assert(Math.abs(x.db - run.norway.db) < 3, `换线以后 ${x.db.toFixed(1)}`);

assert.deepEqual(bad, []);
await b.close();
console.log('车轨声通过');
