// 机器吃不吃得消。接连几十帧都慢得走不动，才降一档清晰度（不低于屏幕本来的，不然字会糊）；
// 偶尔卡一下、本来就说好慢慢画的，都不算。缓过来了再还原，要是还原了又走不动，下回就多等一阵再试。
export class Strain {
  constructor() {
    this.q = 1; // 眼下画到几成细
    this.n = this.late = this.calm = 0;
    this.wary = 1;
    this.beat = SLOWEST; // 屏幕自己多久刷一回，看两回之间最短隔多久
  }
  // 屏幕每刷一回都来说一声，不管这一回画不画
  tick(t) {
    const d = t - (this.at ?? t);
    this.at = t;
    if (d > 3 && d < this.beat) this.beat = d;
  }
  // gap：这一帧隔了多久；due：本来打算隔多久；px：屏幕一个点合几个像素。清晰度变了就回true
  frame(gap, due, px) {
    if (gap > 400) return false; // 刚醒过来，或者刚换完一条线
    const want = Math.ceil(due / this.beat - 0.05) * this.beat; // 只能赶在屏幕刷新的点上，凑个整
    if (gap > Math.max(52, want + 18)) this.late++;
    if (++this.n < 50) return false;
    const bad = this.late > 30;
    this.n = this.late = 0;
    this.beat = SLOWEST;
    if (bad) {
      this.calm = 0;
      if (px * this.q * 0.75 < 0.99) return false;
      if (this.up) this.wary = Math.min(this.wary * 2, 16);
      this.up = false;
      this.q *= 0.75;
      return true;
    }
    if (this.q === 1 || ++this.calm < 24 * this.wary) return false;
    this.calm = 0;
    this.up = true;
    this.q = this.q > 0.7 ? 1 : this.q / 0.75;
    return true;
  }
}
const SLOWEST = 33.4; // 低电量模式里，屏幕一秒只刷三十回
