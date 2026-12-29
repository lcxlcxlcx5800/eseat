// 立轴：从屏幕顶上垂下来的一幅。上面是这趟车的窗外，下面一张纸，写着它的话，也写你的回话。
import { letter, SEAL } from './words.js';
import { kit, dice } from './kits/index.js';
import { inscribe } from './poem.js';
import { Pick } from './pick.js';
import { prose } from './prose.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  T = () => performance.now(),
  soft = (k) => 1 - (1 - k) ** 3;
export const ART = {
  w: 276,
  h: 318,
  W: 572,
  H: 415,
  cut: { x: 0.438, y: 0.082, w: 276 / 572, h: 318 / 415 },
  lantern: 0.74,
}; // 画心多大，按多大一幅取景，红灯笼停在哪儿才在画里
// 各条线的地平线有高有低，取景跟着挪：人脚底下留的那条台面，就一样宽
export const crop = (hz) => ({ ...ART.cut, y: ART.cut.y + 0.372 - hz });
export const BOX = { w: 340, h: 664 }; // 整幅展开以后的大小，连两头的轴
export const WIDE = 112; // 摆全文的时候，纸宽出来多少
const PAPER = 176, // 纸至少多高
  RODS = 56, // 绳子和两根轴
  EASE = 196, // 纸长了，画心先让到这么矮；再不够，整幅就长一点
  LEAST = 150, // 屏幕也不够高了，画心最矮让到这儿
  LOW = 0.86, // 让的是天
  FEET = 0.94; // 站台上有人等着，脚底下就少裁一点
export class Hang {
  constructor(o) {
    Object.assign(this, { k: 1 }, o);
    const $ = (q) => this.el.querySelector(q);
    this.up = false; // 正挂着，或者正要挂出来
    this.pin = false; // 点过了，移开也不收
    this.o = 0; // 展开到几成
    this.s = null;
    this.art = $('.hua');
    this.pen = $('.pen');
    this.ti = $('.ti');
    this.mo = $('.mo');
    this.shi = $('.shi');
    this.p = { name: $('.qian'), when: $('.when'), body: $('.body'), trail: $('.trail'), seal: $('.yin') };
    this.juan = $('.juan');
    this.wen = $('.wen'); // 全文
    this.xia = $('.xia'); // 纸脚那道折痕：往下还有，卷回去
    this.whole = false; // 全文正摆着
    this.pick = new Pick({
      juan: this.juan,
      xuan: $('.xuan'),
      ling: $('.ling'),
      zhun: $('.zhun'),
      still: this.still,
      zoom: () => this.k,
      tall: () => this._tall(),
      top: () => (this.whole ? this.p.body.offsetTop - 6 : 0),
      clear: () => this.up && this.o > 0.98,
      say: (t) => (t ? this.note(t, 3200) : this._text(true)),
      send: (k, json) => this._answer(k, json),
      join: () => this._bond(true),
      there: () => this.jump(this.s),
      wipe: () => {
        this.pen.value = '';
        this._grow();
      },
    });
    this._bind();
    this._fleck();
  }
  // 纸上的底子：日本洒金，别的线各有各的。纸多高就画多高，不拉长；收起来就还掉，不占着
  _fleck(w = this.shi.offsetWidth, h = this.shi.offsetHeight) {
    const c = this.el.querySelector('.gold');
    this.fh = h = this.up ? h : 0;
    c.width = h && w * 2;
    c.height = h && Math.max(400, h * 2);
    if (h) kit().sheet.fleck?.(c.getContext('2d'), c.width, c.height, dice('立轴'));
  }
  _bind() {
    const a = this.art,
      p = this.pen;
    let d = null;
    a.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      d = { x: e.clientX, lx: e.clientX, far: 0 };
      a.setPointerCapture(e.pointerId);
    });
    a.addEventListener('pointermove', (e) => {
      if (!d) return;
      d.far = Math.max(d.far, Math.abs(e.clientX - d.x));
      if (d.far > 5) this.con().scrub(((d.lx - e.clientX) / a.clientWidth) * 4);
      d.lx = e.clientX;
    });
    a.addEventListener('pointerup', () => {
      if (d && d.far <= 5 && this.s) this.jump(this.s);
      d = null;
    });
    a.addEventListener('pointercancel', () => (d = null));
    a.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && this.s && !this.pick.ink.dot.on) this.jump(this.s);
    });
    this.el.addEventListener(
      'wheel',
      (e) => {
        const q = e.deltaMode ? 24 : 1,
          x = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * q,
          y = e.shiftKey ? 0 : e.deltaY * q,
          wide = Math.abs(x) > Math.abs(y) && e.target.closest('.wen :is(pre, .biao)');
        if (wide && wide.scrollWidth > wide.clientWidth) return; // 太宽的代码、表格，自己横着滚
        // 在纸上往下滚：话没摆全，就接着往下放。问你之前说的那一段在上头，往上滚
        const on = this.pick.sheet ? (this.juan.scrollTop > 0 ? 0 : -y) : y;
        if (!this.xia.hidden && !this.whole && this.shi.contains(e.target) && on > Math.abs(x)) {
          e.preventDefault();
          if ((this.wy = T() - (this.wt || 0) > 300 ? on : this.wy + on) > 40) this.unfurl(true);
          this.wt = T();
        }
        if (Math.abs(x) > Math.abs(e.shiftKey ? 0 : e.deltaY) && this.con().scrub(x / 150)) e.preventDefault();
      },
      { passive: false },
    );
    this.el.addEventListener('pointerenter', () => (this.over = true));
    this.el.addEventListener('pointerleave', () => (this.over = false));
    this.el.addEventListener('pointerdown', () => {
      this.hold();
      this.key?.();
    });
    // 右下角那方印：平时展开横卷；圈好了几条，它就变成“寄”
    this.p.seal.onclick = () => (this.pick.ripe ? this.pick.next() : this.unroll && this.unroll(this.s));
    const [no, yes] = this.el.querySelectorAll('.yue button');
    yes.onclick = () => this._bond('yes');
    no.onclick = () => this._bond(false);
    this.el.querySelector('.hui').onclick = () => this.pick.turn(-1);
    this.xia.onclick = () => this.unfurl();
    // 点纸上哪儿都能写；正在选字、点朱印、点选项的不算
    this.shi.addEventListener('click', (e) => {
      if (!e.target.closest('button, .ling, .yue, .wen') && !String(getSelection())) this.focus();
    });
    p.addEventListener('input', () => this._grow());
    p.addEventListener('focus', () => this.hold());
    p.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if ((e.key === 'Escape' || !p.value) && this.leaf(e)) e.preventDefault();
      else if (e.key === 'Escape') {
        e.preventDefault();
        this.close(true);
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._send();
      } else if (!p.value && this.pick.key4(e)) e.preventDefault();
      else if (!p.value && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        this.next && this.next(e.key === 'ArrowUp' ? -1 : 1);
      }
    });
  }
  // 点过、写过，就一直挂着，不再跟着鼠标收
  hold() {
    if (this.up) this.pin = true;
  }
  get busy() {
    return this.up && (this.pin || !!this.pen.value.trim());
  }
  // 鼠标在这一幅上，或者正写着：画里等着的人看得见
  get near() {
    return this.up && (!!this.over || !!this.pen.value.trim());
  }
  _grow() {
    const p = this.pen;
    p.style.height = 'auto';
    p.style.height = Math.min(p.scrollHeight, 82) + 'px';
    this.el.classList.toggle('wrote', !!p.value.trim());
    this._tall();
  }
  // 画心矮了，上头裁掉多少。问你的时候，把那盏灯整个留在当中；实在放不下，先保灯，柱子顶上让一点
  _sky(hua) {
    const off = ART.h - hua,
      [a, b] = kit().lamp;
    if (!/^(ask|err)$/.test(this.s?.state)) return off * (this.s?.state === 'wait' ? FEET : LOW);
    return clamp(Math.max((a + b - hua) / 2, b + 5 - hua), 0, off);
  }
  // 纸要是长了，画心让一让，整幅还是那么高；让到头还不够，纸上那一块自己卷
  _tall() {
    const { el, mo, art, shi, juan } = this,
      y = juan.scrollTop;
    el.classList.remove('man'); // 量的时候都松开，不然量到的是上一回定下的高矮
    juan.style.height = '';
    const all = mo.offsetHeight;
    if (all < 100) return;
    const rest = all - art.offsetHeight - shi.offsetHeight, // 裱的那几道边
      paper = shi.offsetHeight - juan.offsetHeight + juan.scrollHeight,
      most = Math.max(rest + ART.h + PAPER, (this.room?.() || 0) - RODS), // 屏幕够高，就许它长一点
      [a, b] = kit().lamp,
      ease = Math.max(EASE, b - a + 14), // 灯和柱子都得放得下
      hua = clamp(most - rest - paper, LEAST, clamp(ART.h + PAPER - paper, ease, ART.h)),
      cut = Math.max(0, rest + hua + paper - most),
      h = rest + hua + paper - cut;
    if (hua !== this.hh) el.style.setProperty('--hua', (this.hh = hua) + 'px');
    const up = -this._sky(hua).toFixed(1);
    if (up !== this.hy) el.style.setProperty('--up', (this.hy = up) + 'px');
    this.brow = -up / ART.h;
    this._ink();
    if (cut > 1) juan.style.height = juan.scrollHeight - cut + 'px';
    if (juan.scrollTop !== y) juan.scrollTop = y;
    this.pick._seen();
    // 正拉开、正卷回去：画还没长到位，差的那截由纸撑着，上下都不露空。底子先按最后的大小画好，免得停下来又跳一下
    if (Math.abs(paper - cut - this.fh) > 3) this._fleck(ART.w + (this.whole ? WIDE : 0), paper - cut);
    el.classList.toggle('man', el.classList.contains('fang'));
    if (h !== this.th) {
      el.style.setProperty('--H', (this.th = h) + 'px');
      this.grown?.();
    }
  }
  // 连两头的轴一共多高，窗口照着它留。都按最高的那一档：选项多一条少一条，窗口一样大，网页就一直用同一块内存。
  // 一回一个尺寸的话，每换一个就得另备一套，旧的那套还挂着不还
  get box() {
    return Math.max(BOX.h, (this.th || 0) + RODS, Math.round(this.room?.() || 0));
  }
  // 挂出一幅。how：peek只是看看，pin是要写
  async open(s, how = 'peek') {
    if (this.up && this.s === s) {
      if (how === 'pin') this.focus();
      return;
    }
    const turning = this.up && this.o > 0.5;
    this.leave?.();
    this.up = true;
    this.pin = how === 'pin' || (turning && this.pin);
    const id = (this.id = Symbol());
    if (turning) {
      await this._roll(0, 260, id);
      if (this.id !== id) return;
    }
    this.s = s;
    this.at = T();
    this.said = '';
    this.memo = null;
    this.pen.value = '';
    this._grow();
    this.el.classList.remove('sent', 'fail', 'bond');
    this.done = false;
    this._furl();
    this.pick.show(null);
    await this.ready(s); // 窗口先长到够大，画先铺好
    if (this.id !== id) return;
    inscribe(this.ti, ''); // 画展开了再题
    this._text(true);
    this.el.classList.add('on');
    this.el.inert = false;
    if (this.pin) this.focus(); // 等窗口的工夫里点下来的，也算
    await this._roll(1, 640, id);
    if (this.id === id) this.pick.bare();
  }
  focus() {
    this.pin = true;
    this.key?.(); // 独立版：先把键盘要过来
    if (this.el.inert) return;
    // 刚从藏着变成露出来，Safari的内核要过一两帧才认它能聚焦，所以多试几次
    const id = this.id;
    let n = 0;
    const go = () => {
      const to = this.can(this.s) === true ? this.pen : this.art;
      if (this.id !== id || document.activeElement === to) return;
      to.focus({ preventScroll: true });
      if (document.activeElement !== to && ++n < 20) requestAnimationFrame(go);
    };
    go();
  }
  // by：是按键收的，不是鼠标移开收的
  async close(by) {
    if (!this.up) return;
    if (by) this.shun?.();
    this.leave?.(); // 要卷起来了：别在画上的先撤下来
    this.up = false;
    this.pin = false;
    this.over = false;
    const id = (this.id = Symbol());
    this.pen.blur();
    this.el.inert = true;
    await this._roll(0, 380, id);
    if (this.id !== id) return;
    this.el.classList.remove('on', 'sent', 'fail', 'bond');
    this.was = this.s;
    this.s = null;
    this.done = false;
    this._furl();
    this.pick.rest();
    this._fleck();
    this.gone && this.gone();
  }
  // 挂稳了，没在展开，也没在卷回去：画边上才好插东西
  get firm() {
    return this.up && this.o > 0.985 && !this.whole && !this.el.classList.contains('fang');
  }
  // 连两头的轴一共多宽
  get w() {
    return BOX.w + (this.whole || this.wide ? WIDE : 0); // wide：车票拿到眼前了，比这幅宽
  }
  // 话长：底下那根轴接着往下放，纸也换一张宽的，全文摆出来；再来一下，卷回去
  async unfurl(on = !this.whole) {
    if (!this.up || on === this.whole || this.fetching) return;
    const { s, id } = this;
    if (on) {
      this.fetching = true;
      const t = await Promise.resolve(this.read?.(s)).catch(() => '');
      this.fetching = false;
      if (this.id !== id || !this.up) return;
      if (!t) return this.note('没读到全文，点上面的画，去那边看');
      this.wen.replaceChildren(prose(t));
    }
    this.focus();
    this.whole = on;
    this.el.classList.add('fang');
    this.el.classList.toggle('quan', on);
    this.juan.scrollTop = 0;
    this._text(true);
    if (this.pick.sheet) this.pick.size(); // 选项也跟着换了宽窄，朱笔要对得上
    this.grown?.(); // 纸宽了，窗口也要宽
    clearTimeout(this.ft);
    this.ft = setTimeout(() => {
      this.el.classList.remove('fang', 'man');
      if (!this.whole) this.wen.replaceChildren();
      if (!this.up) return;
      this._tall();
      this._fleck();
      if (this.pick.sheet) this.pick.size();
    }, 520);
  }
  // 全文摆着的时候：上下键翻纸，Esc先卷回去
  leaf(e) {
    if (!this.whole) return false;
    const J = this.juan,
      d = { ArrowUp: -66, ArrowDown: 66, PageUp: 40 - J.clientHeight, PageDown: J.clientHeight - 40 }[e.key];
    if (e.key === 'Escape') this.unfurl(false);
    else if (d) J.scrollBy({ top: d, behavior: this.still ? 'auto' : 'smooth' });
    else return false;
    return true;
  }
  // 换一趟、收起来：回到平常的样子
  _furl() {
    clearTimeout(this.ft);
    this.whole = false;
    this.el.classList.remove('quan', 'fang', 'man');
    this.wen.replaceChildren();
  }
  // 卷开、卷起：底下那根轴带着画走
  _roll(to, ms, id) {
    const from = this.o,
      t0 = T();
    this.to = to;
    if (this.still) ms = 1;
    return new Promise((r) => {
      const f = () => {
        if (this.id !== id) return r();
        const k = clamp((T() - t0) / ms);
        this.o = from + (to - from) * (to ? soft(k) : k * k * (3 - 2 * k));
        this.el.style.setProperty('--o', this.o.toFixed(4));
        this.moved && this.moved();
        k < 1 ? requestAnimationFrame(f) : r();
      };
      f();
    });
  }
  // 纸上临时插一句，过几秒换回来
  note(t, ms = 5000) {
    this.said = '';
    this.memo = { t, until: T() + ms };
    this._text(true);
  }
  // 每秒两次：纸上的字
  tick() {
    if (!this.up || !this.s) return;
    this._ink();
    this._text();
  }
  // 诗题在天上：露着的那一段亮，用墨写；暗，用粉写
  _ink() {
    const c = this.quill?.(this.brow);
    if (c && c !== this.tc) this.ti.style.setProperty('--tc', (this.tc = c));
  }
  _text(hard) {
    const s = this.s,
      c = this.con(),
      now = Date.now(),
      here = c.cur === s && c.back ? c.here : null,
      m = this.memo && T() < this.memo.until ? this.memo.t : (this.memo = null),
      can = this.can(s);
    if (this.done) return; // 已经寄出去了，等着收起来，纸上别再变
    const A = here ? null : this.ask?.(s) || null,
      K = this.pick;
    if (K.show(A?.k || null, A?.way)) this.el.classList.remove('bond');
    const L = letter(s, now, here, K),
      k = JSON.stringify([s.title, s.state, L, can, m, K.ripe, A?.way, this.whole]);
    if (this.whole && !L.long) return this.unfurl(false); // 车又开了
    if (k === this.said && !hard) return;
    this.said = k;
    const P = this.p;
    P.name.textContent = s.title;
    P.when.textContent = L.when;
    P.body.textContent = L.body;
    const n = [...L.body].length;
    P.body.className = 'body' + (n > 66 ? ' l' : n > 40 ? ' m' : '');
    P.trail.textContent = m || L.trail;
    this.xia.hidden = !L.long;
    this.xia.firstElementChild.textContent = this.whole ? '卷回去' : L.fold || '往下还有';
    this.xia.setAttribute('aria-expanded', this.whole);
    const send = K.ripe && (K.sheet.q.multi || !K.sheet.last);
    P.seal.textContent = send ? (K.sheet.last ? '寄' : '下') : SEAL[s.state] || '行';
    P.seal.classList.toggle('send', send);
    this.el.querySelector('.hui').hidden = !(K.sheet?.i > 0);
    this.el.dataset.ask = K.k?.kind || '';
    this.el.dataset.s = here ? 'back' : s.state;
    inscribe(this.ti, here ? '' : s.state);
    this.pen.placeholder =
      can !== true
        ? can || ''
        : K.k?.kind === 'let'
          ? '不准，就写怎么改'
          : K.k
            ? '都不合适，就自己写一句'
            : s.state === 'run'
              ? '写一句给它，回车寄出'
              : '写一句回它，回车寄出';
    this.pen.disabled = can !== true;
    this.el.setAttribute('aria-label', `${s.title}。${L.when}，${L.body}`);
    this._tall();
  }
  async _send() {
    const t = this.pen.value.trim();
    if (!t || this.sending || this.done) return;
    // 正问着呢：写的就是答案；要批准的，写了就是不准
    if (this.pick.k) {
      if (this.pick.k.kind === 'let') return this.pick.let(false, t);
      const more = !this.pick.sheet.last;
      this.pick.next(t);
      if (more) {
        this.pen.value = '';
        this._grow();
      }
      return;
    }
    this.sending = true;
    this.el.classList.add('sending');
    const r = await this.send(this.s, t);
    this.sending = false;
    this.el.classList.remove('sending');
    if (r.ok) {
      this.el.classList.add('sent');
      const id = this.id;
      setTimeout(() => {
        if (this.id !== id || !this.el.classList.contains('sent')) return;
        if (!r.stay) return this.close(true);
        this.el.classList.remove('sent');
        this.pen.value = '';
        this._grow();
        this._see(id);
      }, 1150);
      return;
    }
    this.el.classList.add('fail');
    this.p.trail.textContent = (r.lines || ['没能送到']).join('，');
  }
  // 有人正收拾东西上车：看他走了、车开了，再卷起来。这会儿又写起来，就先不收
  _see(id, t0 = T()) {
    if (this.id !== id || this.pen.value.trim() || this.pick.k) return;
    if (this.parting?.() && T() - t0 < 6000) setTimeout(() => this._see(id, t0), 120);
    else this.close(true);
  }
  // 把圈好的、盖好的递回去
  async _answer(k, json) {
    this.hold();
    this.el.classList.add('sending');
    this.done = true;
    const r = await this.answer(this.s, k, json);
    this.el.classList.remove('sending');
    if (r.ok) {
      this.el.classList.add('sent');
      setTimeout(() => {
        if (this.el.classList.contains('sent')) this.close(true);
      }, 1250);
      return;
    }
    this.done = false;
    this.pick.undo();
    this.note((r.lines || ['没递过去，点上面的画，去那边答']).join('，'), 9000);
  }
  // 还没跟Claude Code打过招呼：先说清楚要加什么，点了才加
  async _bond(go) {
    const E = this.el;
    this.hold();
    if (go === 'yes') {
      const r = await this.join();
      E.classList.remove('bond');
      this.pick.undo();
      this.note(r.ok ? '加好了。下一问起就能在这儿答，这一问还得点上面的画，过去选' : r.t, 12e3);
    } else {
      E.classList.toggle('bond', !!go);
      if (!go) {
        this.pick.undo();
        this.decline?.(); // 说过先不用，就不再每回都问；设置里还能打开
      }
    }
    this._tall();
  }
}
