// 每样东西离窗最近的时候有多大：把七条线的各种场面、四个季节都走一遍，记下它一个纹素最多占画面多少
// （画面高的一个单位分一万份），写进js/near.js。制版时照这个决定每样东西留多细，所以加了东西、挪了远近，都要重量一遍：
// node brush/near.mjs
import fs from 'fs';
import { browser } from '../test/env.mjs';
import { serve } from '../test/serve.mjs';

const root = new URL('..', import.meta.url).pathname,
  port = 8792,
  s = await serve(root, port),
  b = await browser(),
  LINES = ['fuji', 'china', 'swiss', 'norway', 'france', 'portugal', 'usa'],
  out = {};
async function measure(line) {
  const p = await b.newPage({ viewport: { width: 620, height: 520 } });
  p.on('pageerror', (e) => console.log('[err]', e.message.slice(0, 300)));
  await p.goto(`http://127.0.0.1:${port}/index.html?line=${line}`);
  await p.waitForFunction('window.eseat?.scene?.ready && window.eseat.demo', null, { timeout: 90000 });
  out[line] = await p.evaluate(async () => {
    const e = window.eseat,
      S = e.scene,
      F = 0.8,
      R = {};
    e.demo.auto = false;
    e.demo.q = [];
    e.con.frozen = true;
    window.requestAnimationFrame = () => 0;
    const A = S.line ? null : (await import('/js/atlasmap.js')).default,
      all = S.line ? [S.line.map] : [A.g, A.w],
      key = (a, b) => a.toFixed(5) + ',' + b.toFixed(5),
      names = all.map((M) => Object.fromEntries(Object.entries(M).map(([k, v]) => [key(v[0], v[1]), k])));
    // 按原图的位置摆，不管这会儿的版；画也不必真画，只看每样东西多大
    Object.defineProperty(S, 'map', { get: () => S._map });
    S.load = async () => (S.ready = true);
    S.peak = async () => {};
    S._quads = function (n) {
      const I = this.inst,
        N = names[S.line ? 0 : +(S._map !== all[0])];
      for (let i = 0; i < n; i++) {
        const o = i * 20;
        if (I[o + 10] !== 0 && I[o + 10] !== 6) continue;
        const nm = N[key(I[o + 5], I[o + 6])];
        if (nm) R[nm] = Math.max(R[nm] || 0, (I[o + 3] * F) / I[o + 1] / (I[o + 7] * 4096));
      }
    };
    const G = S.gl,
      noop = () => {};
    S._b = S._bands = S._put = noop;
    S._u = () => noop;
    for (const k of ['drawArrays', 'generateMipmap', 'texSubImage2D', 'texImage2D']) G[k] = noop;
    const run = (dt = 1 / 30, n = 1) => {
      for (let i = 0; i < n; i++) S.step(dt);
      S.ready = true;
      S.render();
    };
    for (const [w, h, d, v] of [
      [620, 322, 2, 0],
      [1470, 956, 1.5, 1],
      [2560, 1440, 0.86, 1],
      [572, 415, 2, 0],
    ])
      for (const mon of [0, 3, 6, 9])
        for (let sd = 0; sd < 6; sd++) {
          e.W.mon = mon;
          e.W.tod = 780;
          S.vista = !!v;
          e.sky(true);
          S.resize(w, h, d);
          S.world(21 + sd * 131, 5000 + sd * 3300);
          for (let i = 0; i < 420; i++) {
            S.cam += 31;
            run();
          }
          if (sd > 4) continue;
          for (let k = 0; k < 2; k++) {
            S.world(21 + k + sd * 7, 9000 + k * 700);
            S.v = S.vT = 13;
            for (let i = 0; i < 14; i++) S.edit('x', S.at(0.05 + i * 0.07, 98 + i * 5));
            run(1 / 30, 3);
            S.coast(true);
            for (let i = 0; i < 70; i++) {
              S.cam += 25;
              run();
            }
            S.coast(false);
            S.cam += 400;
            S.meet();
            for (let i = 0; i < 40; i++) run(0.1);
            e.W.tod = k ? 780 : 1330;
            e.sky(true);
            S.bloom();
            for (let i = 0; i < 50; i++) run(0.12);
            S.v = 9;
            S.arrive({ name: '改', sub: 'e', prev: 'a', next: 'b' });
            for (let i = 0; i < 60; i++) run(0.1);
            S.depart();
            for (let i = 0; i < 40; i++) run(0.1);
            S.v = 9;
            S.halt();
            for (let i = 0; i < 60; i++) run(0.1);
            S.terminal(0.5);
            run();
            S.fly = [{ x: 0.5, y: 0.2, w: 0.2, ph: 0.2, a: 1, near: 1, open: 0, k: 0.3 }];
            for (let i = 0; i < 10; i++) {
              S.fly[0].ph += 0.1;
              run();
            }
            S.fly = [];
            S.depart();
          }
        }
    const wide = (n, i, f) => f(...all.filter((M) => M[n]).map((M) => M[n][i]));
    // 横卷里另摆的几样
    for (const [n, z, k] of [
      ['mound', 236, 1.5],
      ['torii', 150, 1.5],
      ['sail', 176, 1.6],
      ['isle1', 560, 1.3],
      ['car', 188, 1],
    ])
      if (all.some((M) => M[n]))
        R[n] = Math.max(R[n] || 0, (wide(n, 4, Math.max) * k * F) / z / (wide(n, 2, Math.min) * 4096));
    // 一只鸟的几个姿势要一样细
    for (const g of ['crane', 'flk', 'yu', 'bal']) {
      const L = Object.keys(R).filter((n) => n.startsWith(g)),
        m = Math.max(...L.map((n) => R[n]));
      if (L.length) for (const M of all) for (const n in M) if (n.startsWith(g)) R[n] = m;
    }
    const list = () =>
        Object.fromEntries(
          [...new Set(all.flatMap((M) => Object.keys(M)))].map((k) => [k, Math.ceil((R[k] || 0) * 1.04e6) / 100]),
        ),
      near = list(),
      lake = {};
    // 走了好几轮的横卷，近岸的人家比车窗外头的大，单记一份
    for (const k in R) R[k] = 0;
    e.scroll.scene = () => S;
    for (const [w, h] of [
      [970, 247],
      [654, 247],
      [942, 273],
    ]) {
      S.resize(w, h, 2);
      for (const mon of [0, 3, 6, 9])
        for (const n of [2, 3, 4, 5, 6, 8, 12, 40])
          for (let k = 0; k < 6; k++) {
            let q = n * 977 + k * 131 + mon * 7 + w;
            const dice = () => (q = (q * 48271) % 2147483647) / 2147483647,
              t0 = +new Date(2027, mon, 14, k % 2 ? 8 : 16),
              stops = [],
              tl = [];
            let t = 0;
            for (let i = 0; i < n; i++) {
              const d = 120 + dice() * 900;
              stops.push([t0 + t * 1e3, d * 1e3]);
              for (const [a, c] of [
                ['edit', 3.6],
                ['bash', 1.4],
                ['web', 1.3],
                ['commit', 1.4],
                ['agent', 1.2],
              ])
                for (let j = Math.floor(dice() * c); j > 0; j--) tl.push([t + dice() * d, a, a + i + j, 60]);
              t += d + 300;
            }
            tl.sort((a, b) => a[0] - b[0]);
            e.scroll.paint({ id: 'near' + q, t0, t1: t0 + t * 1e3, turns: n, stops, tl, left: 0.6 });
            S.ready = true;
            S.render();
          }
    }
    for (const [k, v] of Object.entries(list())) if (v > near[k]) lake[k] = v;
    return [near, lake];
  });
  const never = Object.keys(out[line][0]).filter((k) => !out[line][0][k]);
  console.log(line, never.join(' ') || '都见过', '｜湖边更近的', JSON.stringify(out[line][1]));
  await p.close();
}
for (const l of LINES) out[l] = null;
await Promise.all(LINES.map(measure));
await b.close();
s.close();
const table = (i) =>
  Object.entries(out)
    .map(
      ([k, o]) =>
        `  ${k}: {\n${Object.entries(o[i])
          .filter(([, v]) => v)
          .map(([n, v]) => `    ${n}: ${v},`)
          .join('\n')}\n  },`,
    )
    .join('\n');
fs.writeFileSync(
  root + 'js/near.js',
  `// 每样东西离窗最近的时候有多大：它的一个纹素最多占画面高一个单位的万分之几。制版的时候照它决定留多细。由brush/near.mjs量出来的
export default {
${table(0)}
};
// 走了好几轮的横卷是站高了看一片湖，近岸的这几样比上面记的还大
export const LAKE = {
${table(1)}
};
`,
);
