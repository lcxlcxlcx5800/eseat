// 画卷的存根：跑过的每一趟都有一张，几百上千张，平时用不着。压成一串字节收着，展开横卷、存盘的时候才一张张取出来。
const enc = new TextEncoder(),
  dec = new TextDecoder(),
  DAY = 864e5;
export class Stubs {
  constructor() {
    this.m = new Map(); // 日志文件 → { b字节, k什么版本, t1最后一次动, size日志多大, near这两天里跑的几段 }
  }
  get size() {
    return this.m.size;
  }
  // k：会话眼下是什么样。没变就不用重写
  same(path, k) {
    return this.m.get(path)?.k === k;
  }
  put(path, t, k = '') {
    if (!t) {
      // 一趟都没跑成的，不留；以前留过的，照旧
      const q = this.m.get(path) || { b: null, t1: 0, size: 0, near: [] };
      return void this.m.set(path, { ...q, k });
    }
    const t0 = Date.now() - 2 * DAY;
    this.m.set(path, {
      b: enc.encode(JSON.stringify(t)),
      k,
      t1: t.t1,
      size: t.size || 0,
      near: t.stops.filter(([a, d]) => a + d > t0).map(([a, d]) => [a, d]),
    });
  }
  get(path) {
    const q = this.m.get(path);
    return q?.b ? JSON.parse(dec.decode(q.b)) : null;
  }
  // 全取出来，最近的在前
  list() {
    return [...this.m.values()]
      .filter((q) => q.b)
      .sort((a, b) => b.t1 - a.t1)
      .map((q) => JSON.parse(dec.decode(q.b)));
  }
  // d0以来跑了几趟、一共多久
  since(d0) {
    let k = 0,
      run = 0;
    for (const q of this.m.values()) {
      let r = 0;
      for (const [a, d] of q.near) if (a >= d0) r += d;
      if (r) {
        k++;
        run += r;
      }
    }
    return { k, run };
  }
  // 存盘的两份：存根本身；还有每个日志读到多大，下回没长就不必再读
  text() {
    const L = [...this.m].filter(([, q]) => q.b).sort((a, b) => b[1].t1 - a[1].t1);
    return [
      `{"v":1,"stubs":[${L.map(([, q]) => dec.decode(q.b)).join(',')}]}`,
      L.filter(([, q]) => q.size)
        .map(([p, q]) => p + '\t' + q.size)
        .join('\n') + '\n',
    ];
  }
}
