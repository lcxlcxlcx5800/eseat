// 暗房：没留下影的票，照着那一程到站的时刻重画一张窗外。走的哪条线，什么季节，几点钟，那天下不下雪，都照当时的来
import { Scene } from './scene.js';
import { lineOf } from './lines/index.js';
import { weather, air } from './weather.js';
import { hash } from './audio.js';
export const PIC = 640, // 影子多少个点见方
  // 站着人的那一方，在车窗里占哪儿。r是窗子的高比宽
  square = (r) => [0.672 - 0.29 * r, 0.347, 0.58 * r, 0.58];
const W = 620,
  H = 322;
export class Darkroom {
  constructor() {
    this.id = null; // 眼下支着的是哪条线
  }
  // 换线要重取素材，贵；同一条线的接着画就快
  async _open(id, d) {
    if (this.id === id && this.sc && !this.sc.gl.isContextLost()) return this.sc;
    this.quit();
    const line = await lineOf(id),
      cv = document.createElement('canvas'),
      sc = new Scene(cv, { date: d, line, least: (PIC / 0.58) * 1.9 });
    sc.flat = true; // 照的是死的，人用画好的那一张就够
    sc.resize(W, H, 1);
    this.id = id;
    return (this.sc = sc);
  }
  async develop(t) {
    const d = new Date(t.t1),
      sc = await this._open(t.line, d);
    sc.world(hash(t.sid || t.id), 0);
    air(sc, d, weather(d), true);
    await sc.loading;
    if (sc.lost) throw new Error('素材没取到');
    sc.moon = 0.5 + (1 - (t.left ?? 0.6)) * 0.475; // 月亮缺多少，是上下文用了多少
    sc.arrive({ name: t.title, sub: t.project, prev: '', next: '' });
    sc.settle();
    sc.wait = 5;
    for (let i = 0; i < 50; i++) sc.step(1 / 30);
    const c = sc.shoot(square(H / W), PIC);
    if (!c) throw new Error('显卡断了，没照成');
    return c;
  }
  quit() {
    this.sc?.quit();
    this.sc = this.id = null;
  }
}
