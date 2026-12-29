// 立轴的纸上，它问、你答的那一块：几条选项，朱笔圈选；要你批准的，把原样摆出来，盖“准”或“不准”。
import { cn, cq } from './words.js';
import { Ink } from './ink.js';
import { Sheet, yes, no } from './ask.js';
const T = () => performance.now(),
  WAIT = 820, // 圈上以后停一停再寄，好反悔
  CALM = 380; // 纸上刚换了东西，这一会儿的点击不算
const el = (tag, cls, t) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (t) e.textContent = t;
  return e;
};
// 命令按词断行，“--”不会从中间折开；抄走的时候还是原来那一串。改文件的，删的和添的分两样颜色
const words = (t, diff) =>
  t.split('\n').flatMap((l, i) => {
    const w = l.split(/(\s+)/).map((w) => (w && !/^\s/.test(w) ? el('span', '', w) : document.createTextNode(w))),
      way = diff && /^([-+]) /.exec(l)?.[1];
    if (way) {
      const r = el('i', way === '-' ? 'cut' : 'add');
      r.append(...w);
      w.splice(0, w.length, r);
    }
    return i ? [document.createTextNode('\n'), ...w] : w;
  });
export class Pick {
  // o：juan可以卷动的那一块、top()这一问从哪儿起、xuan放选项、ling放原样、zhun两方印；send(json)寄、join()接上、tall()量高矮、say(话)写在下面
  constructor(o) {
    Object.assign(this, o);
    this.k = null;
    this.key = '';
    this.at = 0;
    this.bi = el('canvas', 'bi'); // 朱笔落在这一层
    this.ink = new Ink(this.bi, { still: this.still });
    this.xuan.addEventListener('pointerover', (e) => this.over(this._row(e)));
    this.xuan.addEventListener('pointerleave', () => this.over(-1));
    this.xuan.addEventListener('click', (e) => {
      const j = this._row(e);
      if (j >= 0 && this._fit(e)) this.tap(j);
    });
    this.juan.addEventListener('scroll', () => this._seen(), { passive: true });
    const [n, y] = this.zhun.children;
    y.onclick = (e) => this._fit(e) && this.let(true);
    n.onclick = (e) => this._fit(e) && this.let(false);
  }
  get on() {
    return !!this.k;
  }
  // 立轴收了：朱笔那一层还掉，不占着
  rest() {
    clearTimeout(this.due);
    this.show(null);
    this.xuan.replaceChildren();
    this.ling.replaceChildren();
    this.ink.rest();
  }
  // 点的是真的鼠标，而且纸上的字已经看得见一会儿了
  _fit(e) {
    return (e.isTrusted || this.loose) && T() - this.at > CALM && !this.done;
  }
  _row(e) {
    const r = e.target.closest?.('.tiao');
    return r ? +r.dataset.i : -1;
  }
  // 摆上一问。way：go能在这儿答；join还没接上；there只能去那边
  show(k, way) {
    const key = k ? `${k.id || ''}|${k.kind}|${k.kind === 'pick' ? k.qs.map((q) => q.key).join('|') : k.body}` : '';
    this.way = way;
    if (key === this.key) {
      if (k) this.k = k;
      if (this.sheet && k) this.sheet.k = k;
      return false;
    }
    // 同一问，只是信这会儿才到：圈好的留着
    const same =
      k &&
      this.k &&
      k.kind === 'pick' &&
      this.k.kind === 'pick' &&
      key.split('|').slice(1).join() === this.key.split('|').slice(1).join();
    this.key = key;
    this.k = k;
    if (same) {
      this.sheet.k = k;
      return false;
    }
    clearTimeout(this.due);
    this.done = false;
    this.asking = false;
    this.sheet = k?.kind === 'pick' ? new Sheet(k) : null;
    this._lay();
    return true;
  }
  _lay() {
    const { k, xuan, ling, zhun, juan } = this;
    this.at = T();
    juan.scrollTop = 0;
    xuan.hidden = !this.sheet;
    ling.hidden = zhun.hidden = k?.kind !== 'let';
    juan.classList.toggle('ask', !!k);
    if (this.sheet) this._rows();
    if (k?.kind === 'let') {
      ling.replaceChildren(...words(k.body, /Edit$/.test(k.tool)));
      this.seen = false;
      zhun.classList.remove('ok', 'nay');
    }
    this.tall();
    this._seen();
    requestAnimationFrame(() => this._seen());
  }
  // 整幅展开了，纸上的字才算看得见
  bare() {
    this.at = T();
    this._seen();
  }
  _rows() {
    const { xuan, sheet, bi } = this,
      q = sheet.q;
    this.at = T();
    this.ink.rest(); // 先收起来，不然上一问那么高会撑着纸
    bi.style.height = '0';
    xuan.replaceChildren(
      ...q.opts.map((o, i) => {
        const r = el('button', 'tiao');
        r.type = 'button';
        r.dataset.i = i;
        r.setAttribute('aria-pressed', 'false');
        r.append(el('b', '', cn(i + 1)), el('span', '', o.t));
        if (o.d) r.append(el('small', '', o.d));
        return r;
      }),
      bi,
    );
    this.size();
    this._press(true);
  }
  // 翻到上一问、下一问
  turn(d) {
    clearTimeout(this.due);
    this.sheet.turn(d);
    this.xuan.classList.remove('flip');
    void this.xuan.offsetWidth;
    this.xuan.classList.add('flip');
    this._rows();
    this.say?.();
    this.tall();
    this.juan.scrollTop = this.top?.() || 0;
  }
  // 朱笔那层和选项一样高，跟着一起卷
  size() {
    const h = this.xuan.offsetHeight;
    if (!h) return;
    this.ink.lay(
      [...this.xuan.querySelectorAll('.tiao b')].map((b) => [
        b.offsetLeft + b.offsetWidth / 2 + 6,
        b.offsetTop + b.offsetHeight / 2,
      ]),
      58,
      h,
      Math.min(3, (devicePixelRatio || 1) * Math.max(1, this.zoom?.() || 1)),
    );
  }
  over(j) {
    if (this.done || !this.sheet) return;
    this.ink.over(j);
    for (const r of this.xuan.querySelectorAll('.tiao')) r.classList.toggle('near', +r.dataset.i === j);
  }
  tap(j) {
    if (this.done || !this.sheet?.q.opts[j]) return;
    if (this.way === 'there') return this.there?.();
    const { sheet } = this,
      on = sheet.tap(j);
    clearTimeout(this.due);
    this.wipe?.(); // 圈了就不算自己写的
    this._press();
    if (this.way === 'join') {
      if (on) this.due = setTimeout(() => this.join?.(), 520);
      return;
    }
    const go = () => (this.ink.wet ? (this.due = setTimeout(go, 50)) : this.next());
    if (on && !sheet.q.multi) this.due = setTimeout(go, WAIT);
    this.say?.();
  }
  // 数字键直接圈；上下键挪笔尖，回车圈上
  key4(e) {
    if (!this.sheet || this.done || e.isComposing || e.metaKey || e.ctrlKey) return false;
    if (e.key === 'Enter' && e.target.closest?.('button')) return false; // 正落在哪个按钮上，那就是按它
    const n = +e.key;
    if (n >= 1 && n <= this.sheet.q.opts.length) (this.over(n - 1), this.tap(n - 1));
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') this.step(e.key === 'ArrowDown' ? 1 : -1);
    else if (e.key === 'Enter' && this.ink.dot.on && !(this.sheet.q.multi && this.ink.marks[this.ink.dot.i]?.on))
      this.tap(this.ink.dot.i);
    else if (e.key === 'Enter' && this.ripe) this.next();
    else return false;
    return true;
  }
  step(d) {
    if (!this.sheet) return;
    const n = this.sheet.q.opts.length,
      i = this.ink.dot.on ? this.ink.dot.i : d > 0 ? -1 : n;
    this.over(Math.max(0, Math.min(n - 1, i + d)));
    this.xuan.children[this.ink.dot.i]?.scrollIntoView({ block: 'nearest' });
  }
  get ripe() {
    return !!this.sheet?.full && !this.done;
  }
  // 这一问答好了：还有就翻到下一问，没有就寄
  next(own) {
    clearTimeout(this.due);
    const { sheet } = this;
    if (!sheet || this.done) return;
    if (own) sheet.write(own);
    if (!sheet.full) return;
    if (!sheet.last) return this.turn(1);
    this.done = true;
    this.ink.over(-1);
    return this.send(this.k, sheet.json);
  }
  // 准、不准。看完了才给盖准
  let(ok, why) {
    if (this.done || this.k?.kind !== 'let' || this.way !== 'go') return;
    if (ok && (!this.seen || this.k.long))
      return this.say?.(this.k.long ? '太长了，点上面的画，去那边看全再定' : '还没看完，往下看到底再盖');
    this.done = true;
    this.zhun.classList.add(ok ? 'ok' : 'nay');
    return this.send(this.k, ok ? yes(this.k) : no(why, this.k));
  }
  // 没寄成：重新能点
  undo() {
    this.done = false;
    this.zhun.classList.remove('ok', 'nay');
    this.sheet?.set.clear();
    if (this.sheet) this._press();
  }
  _press(now) {
    const S = this.sheet.set;
    this.ink.press(S, now);
    for (const r of this.xuan.querySelectorAll('.tiao')) {
      const on = S.has(+r.dataset.i);
      r.classList.toggle('on', on);
      r.setAttribute('aria-pressed', on);
    }
    this.xuan.classList.toggle('some', S.size > 0);
  }
  _seen() {
    const j = this.juan,
      over = j.scrollHeight - j.clientHeight;
    j.classList.toggle('more', over > 2 && j.scrollTop < over - 2);
    j.classList.toggle('past', j.scrollTop > 2);
    const was = this.seen,
      deep = over > 2; // 一屏摆不下，底下还有
    if (this.clear?.() && j.clientHeight && j.scrollTop >= over - 3 && !this.k?.long) this.seen = true;
    this.zhun.classList.toggle('wait', !this.seen);
    if (this.seen === was && this.deep === deep) return;
    this.deep = deep;
    if (this.k) this.say?.();
  }
  // 第几问、一共几问
  get page() {
    const n = this.sheet?.k.qs.length || 0;
    return n > 1 ? `一共${cq(n)}问，这是第${cn(this.sheet.i + 1)}问` : '';
  }
}
