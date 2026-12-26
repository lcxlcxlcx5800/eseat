// 长跑：连续模拟窗外几小时，随机触发各种事件，看有没有越积越多、出现NaN或变慢
import assert from 'assert';
import { URL_, browser } from './env.mjs';
const b = await browser(),
  p = await b.newPage({ viewport: { width: 700, height: 420 } });
let bad = 0;
p.on('pageerror', (e) => {
  bad++;
  console.log('[pageerror]', e.message, e.stack?.split('\n')[1]);
});
p.on('console', (m) => {
  if (m.type() === 'error' && !/404|Failed to load/.test(m.text())) {
    bad++;
    console.log('[c]', m.text().slice(0, 300));
  }
});
await p.addInitScript(() => {
  window.requestAnimationFrame = () => 0;
});
await p.goto(URL_);
await p.waitForFunction('window.eseat && eseat.scene?.ready');
await p.evaluate(() => {
  eseat.demo.auto = false;
});
for (let h = 0; h < 5; h++) {
  const r = await p.evaluate((h) => {
    const s = eseat.scene,
      c = eseat.con,
      t0 = performance.now();
    let maxI = 0;
    c.frozen = true;
    for (let i = 0; i < 36000; i++) {
      const x = Math.random();
      if (x < 0.003) s.edit('file' + i + '.ts');
      else if (x < 0.0034) s.tunnel(!s.wantTunnel);
      else if (x < 0.0038) s.coast(!s.sea);
      else if (x < 0.0044) s.meet();
      else if (x < 0.0047) s.arrive({ name: '测试' + i, sub: 'x', prev: '', next: '' });
      else if (x < 0.005) s.halt();
      else if (x < 0.0068) s.depart();
      else if (x < 0.0072) s.bloom();
      else if (x < 0.0074) s.fuji(true);
      else if (x < 0.0078) s.rainT = Math.random();
      s.vT = 12 + 6 * Math.sin(i / 900);
      s.step(1 / 30);
      const L = s._collect(s.x).length;
      if (L > maxI) maxI = L;
      if (i % 9000 === 0) {
        s.setClock(new Date(2026, (h * 3 + i / 9000) % 12, 5, ((i / 9000) * 6 + h) % 24));
      }
      if (!(s.x > -1e9) || !(s.v >= 0)) throw new Error('NaN');
    }
    return {
      ms: Math.round(performance.now() - t0),
      km: +(s.cam / 1000).toFixed(1),
      ev: s.ev.length,
      chunks: s.chunks.size,
      tuns: s.tuns.length,
      trains: s.trains.length,
      fw: s.fw.length,
      maxI,
      mode: s.mode,
      season: s.season,
    };
  }, h);
  console.log(JSON.stringify(r));
  await p.evaluate(async () => {
    await eseat.scene.loading;
    eseat.scene.render();
    if (eseat.scene.gl.getError()) throw new Error('gl');
  });
  assert(r.ev <= 520 && r.chunks < 400 && r.maxI < 900 && r.tuns <= 61);
}
assert.equal(bad, 0);
console.log('长跑通过');
await b.close();
process.exit(0);
