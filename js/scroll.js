// 横卷：一趟车跑完，留下的一整幅风景。画心还是活的，右边题名，左边题跋。
import { colophon, clockCn, note, dayCn, cn } from './words.js';
import { hash } from './audio.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Scroll {
  constructor(o) {
    Object.assign(this, o);
    this.on = false;
    this.i = 0;
    this.list = [];
    const E = this.el;
    E.addEventListener(
      'wheel',
      (e) => {
        if (!this.on || !this.wheel()) return;
        e.preventDefault();
        const t = performance.now();
        if (t - (this.wt || 0) > 380) this.wy = 0;
        this.wt = t;
        this.wy = (this.wy || 0) + (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX);
        if (Math.abs(this.wy) > 60 && t - (this.sw || 0) > 900) {
          this.sw = t;
          this.go(this.wy > 0 ? 1 : -1);
          this.wy = 0;
        }
      },
      { passive: false },
    );
    this.heart.addEventListener('pointermove', (e) => this.on && this._slip(e));
    this.heart.addEventListener('pointerleave', () => this.slip.classList.remove('on'));
  }
  // 把一趟车摆进一幅画：从右往左读，右边出发，左边到站
  paint(t) {
    const sc = this.scene();
    if (!sc) return;
    const t0 = t.t0,
      t1 = Math.max(t.t1, t0 + 60e3),
      mid = new Date(t0 + (t1 - t0) * 0.55),
      wx = (T) => 0.925 - 0.74 * clamp((T - t0) / (t1 - t0));
    sc.world(hash(t.id), 4000 + (hash(t.id) % 9000));
    sc.plain = true;
    sc.setClock(mid);
    this.sky(sc, mid);
    sc.v = sc.vT = 0;
    sc.mode = 'stop';
    sc.ra = 0;
    sc.moon = 0.5 + (1 - clamp(t.left ?? 0.7)) * 0.475;
    const A = (t.tl || []).map(([s, k, l, d]) => ({ t: t0 + s * 1000, k, l, d: d * 1000 })),
      P = (this.pts = []);
    const put = (e, px, z) => {
      P.push({ ...e, px });
      return sc.at(px, z);
    };
    // 灯火：同一段时间里的几户错开前后
    const ed = A.filter((e) => e.k === 'edit'),
      n = ed.length,
      pick = n > 15 ? ed.filter((_, i) => Math.floor((i * 15) / n) !== Math.floor(((i - 1) * 15) / n)) : ed;
    const w0 = A.find((e) => e.k === 'web'),
      bx = w0 ? clamp(wx(w0.t), 0.34, 0.82) : -9,
      used = [];
    pick.forEach((e, i) => {
      let z = [132, 168, 120, 196, 148][i % 5];
      let px = wx(e.t);
      for (let k = 0; k < 24; k++) {
        const q = px + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.012;
        if (q > 0.22 && q < 0.95 && !used.some((u) => Math.abs(u[0] - q) < (Math.abs(u[1] - z) < 20 ? 0.062 : 0.03))) {
          px = q;
          break;
        }
      }
      if (Math.abs(px - bx) < 0.15) z = [104, 96, 112][i % 3];
      if (Math.abs(px - bx) < 0.055) px += px < bx ? -0.05 : 0.05;
      used.push([px, z]);
      const it = sc.edit(e.l, put(e, px, z));
      it.z = z;
      it.x = sc.at(px, z);
      it.born = -99;
    });
    for (const e of A) {
      if (e.k === 'bash' && e.d > 20e3) {
        const px = clamp(wx(e.t - e.d / 2), 0.22, 0.9),
          z = 236;
        const x = put(e, px, z),
          k = clamp(0.95 + e.d / 900e3, 0.95, 1.5),
          f = hash(e.l + e.t) % 2,
          m = sc._it('mound', x, z, { sc: k, fl: f });
        sc.ev.push(m);
        for (let i = 0; i < 4; i++) {
          const u = [-0.2, -0.07, 0.05, 0.3][i] * (f ? -1 : 1);
          sc.ev.push(
            sc._it('ced' + (1 + (hash(e.l + i) % 5)), x + u * 52 * k, z - 0.5 - i * 0.1, {
              y: k * [8.4, 10.6, 10.4, 5.0][i] - 1,
              sc: 0.42 + 0.1 * (i % 2),
              ac: 0,
            }),
          );
        }
        for (let i = 0; i < 5; i++)
          sc.trains.push(sc._it('car', x + (i - 2) * 19.2, z + 4, { y: 1.2, nf: 0.2, li: 1.2 }));
      } else if (e.k === 'agent') {
        const px = clamp(wx(e.t), 0.2, 0.94),
          z = 215;
        put(e, px, z);
        for (let i = 0; i < 2; i++) sc.trains.push(sc._it('car', sc.at(px, z) + i * 19.2, z, { y: 1.6, nf: 0.2 }));
      } else if (e.k === 'commit' || e.k === 'err' || e.k === 'stop') put(e, clamp(wx(e.t), 0.06, 0.95), 90);
    }
    const web = A.filter((e) => e.k === 'web');
    if (web.length) {
      const px = clamp(wx(web[0].t), 0.34, 0.82);
      P.push({ ...web[0], px });
      sc.bay = { px, w: 0.17 };
      const S = (n, q, z, p) => sc.ev.push(sc._it(n, sc.at(q, z), z, { sea: 1, ...p }));
      S('torii', px + 0.012, 150, { sc: 1.5, y: -1.4 });
      S('sail', px - 0.06, 176, { sc: 1.6, bob: 1 });
      S('sail', px + 0.066, 262, { sc: 1.7, bob: 3, fl: 1 });
      S('isle1', px - 0.03, 560, { sc: 1.3 });
    }
    const er = A.filter((e) => e.k === 'err');
    sc.showers = er.slice(0, 4).map((e) => clamp(wx(e.t), 0.12, 0.95));
    const cm = A.filter((e) => e.k === 'commit').slice(0, 5);
    const lit = sc.night > 0.35;
    sc.fly = lit
      ? []
      : cm.map((e, i) => ({
          x: clamp(wx(e.t), 0.2, 0.92),
          y: 0.225 + (i % 2) * 0.035,
          w: 0.046,
          ph: (hash(e.l + i) % 100) / 100,
          a: 1,
        }));
    sc.still = !lit
      ? null
      : cm.map((e, i) => ({
          px: clamp(wx(e.t), 0.2, 0.92),
          y: 0.205 + (i % 2) * 0.04,
          r: 0.062 + (hash(e.l + i) % 20) / 1000,
          c: [
            [1, 0.78, 0.46],
            [1, 0.55, 0.52],
            [0.66, 0.82, 1],
          ][i % 3],
          s: hash(e.l + i),
        }));
    if (t.long >= 40 * 60e3) {
      sc.fujiHold = true;
      sc.fujiA = 1;
      sc.fujiX = 0.58;
    }
    sc.terminal(0.1);
    P.sort((a, b) => a.px - b.px);
  }
  async open(list, i = 0) {
    if (!list.length || this.busy) return false;
    this.busy = true;
    this.list = list;
    this.i = clamp(i, 0, list.length - 1);
    this.con.frozen = true;
    await this.con._fade(0, 240);
    this.on = true;
    await this.before();
    this.el.classList.add('open');
    this.fit();
    this._fill();
    this._trim();
    this.fit();
    await this._show();
    await new Promise((r) => setTimeout(r, 40));
    this.el.classList.add('wide');
    await this.con._fade(1, 1000);
    this.busy = false;
    return true;
  }
  async _show() {
    const sc = this.scene();
    if (!sc) return;
    this.paint(this.cur);
    await sc.loading;
    sc.fade = 0;
  }
  async repaint() {
    await this._show();
    await this.con._fade(1, 500);
  }
  frame(dt) {
    const sc = this.scene();
    if (sc) for (const b of sc.fly) b.ph += dt * 0.85;
  }
  async close() {
    if (!this.on || this.busy) return;
    this.busy = true;
    this.el.classList.remove('wide');
    this.slip.classList.remove('on');
    await new Promise((r) => setTimeout(r, this.fast ? 0 : 760));
    this.on = false;
    this.el.classList.remove('open');
    const sc = this.scene();
    if (sc) {
      sc.showers = sc.still = null;
      sc.fly = [];
      sc.fade = 0;
    }
    await this.after();
    if (sc) this.con.build(this.con.cur && this.con.cur.live ? this.con.cur : null);
    this.fit();
    await sc?.loading;
    this.con.frozen = false;
    this.busy = false;
    if (sc) this.con._fade(1, 700);
  }
  async go(d) {
    const n = this.i + d;
    if (n < 0 || n >= this.list.length || this.busy) return;
    this.busy = true;
    this.el.classList.add('turn');
    this.slip.classList.remove('on');
    await this.con._fade(0, 260);
    this.i = n;
    this._fill();
    this._trim();
    this.fit();
    await this._show();
    this.el.classList.remove('turn');
    await this.con._fade(1, 620);
    this.busy = false;
  }
  say(t) {
    const h = this.el.querySelector('#hem i');
    h.textContent = t;
    clearTimeout(this.st);
    this.st = setTimeout(() => (h.textContent = ''), 2600);
  }
  get cur() {
    return this.list[this.i];
  }
  // 题跋里的标点靠右上，也不让它跑到下一行开头
  _fill() {
    const t = this.cur,
      q = (s) => this.el.querySelector(s);
    {
      const n = q('.name'),
        w = (x) => [...x].reduce((a, c) => a + (/[\x20-\x7e]/.test(c) ? 0.73 : 1.14), 0);
      let x = t.title;
      while (w(x) > 15) x = x.slice(0, -1);
      if (x !== t.title) x = x.trimEnd() + '…';
      n.textContent = x;
      const H = this.heart.clientHeight || 240;
      n.style.fontSize = Math.min(29, H * 0.108, (H - H * 0.15 - 34) / w(x)).toFixed(1) + 'px';
    }
    const s = q('.words');
    const line = (l, c = '') => {
      const p = Object.assign(document.createElement('p'), { className: c });
      const E = (t, k) => Object.assign(document.createElement(t), k);
      for (const x of l.split(/([^，。、：；？！][，。、：；？！]+)/))
        if (/[，。、：；？！]$/.test(x)) {
          const b = E('b', {});
          b.append(x[0], E('span', { textContent: x.slice(1) }));
          p.append(b);
        } else if (x) p.append(x);
      return p;
    };
    s.replaceChildren(...colophon(t).map((l) => line(l)));
    if (t.final) {
      const f = String(t.final)
        .replace(/[*_`#]+/g, '')
        .replace(/\s+/g, ' ');
      s.append(line('临别留言：' + (f.length > 54 ? f.slice(0, 53) + '…' : f), 'last'));
      this.lw = line;
    }
    q('.no').textContent = `第${cn(this.list.length - this.i)}卷`;
    for (const b of this.el.querySelectorAll('#hem [data-k]'))
      if (b.dataset.k !== 'save' && b.dataset.k !== 'roll')
        b.disabled = b.dataset.k === 'older' ? this.i >= this.list.length - 1 : this.i <= 0;
    this.el.setAttribute('aria-label', `${t.title}。${colophon(t).join('')}`);
  }
  // 题跋太长就先缩短临别留言，还放不下就不写
  _trim() {
    const w = this.el.querySelector('.words'),
      l = w.querySelector('.last'),
      over = () => {
        const f = this.el.querySelector('.foot').getBoundingClientRect(),
          t = this.el.querySelector('.tail').getBoundingClientRect();
        let x = 1e9;
        for (const p of w.children) x = Math.min(x, p.getBoundingClientRect().left);
        return x < f.right + 4 || f.left < t.left + 6;
      };
    if (!l) return;
    for (let n = 44; over() && n >= 18; n -= 6)
      l.replaceChildren(...this.lw(l.textContent.slice(0, n).replace(/[，。、：；…]+$/, '') + '…').childNodes);
    if (over()) l.remove();
  }
  _slip(e) {
    const b = this.heart.getBoundingClientRect(),
      u = (e.clientX - b.left) / b.width,
      P = this.pts || [];
    let m = null,
      d = 0.03;
    for (const p of P) {
      const q = Math.abs(p.px - u);
      if (q < d) {
        d = q;
        m = p;
      }
    }
    const s = this.slip;
    if (!m) {
      s.classList.remove('on');
      return;
    }
    const [a, w] = note(m);
    s.replaceChildren(
      Object.assign(document.createElement('small'), { textContent: a }),
      w.length > 22 ? w.slice(0, 21) + '…' : w,
    );
    s.style.left = clamp(m.px * 100, 3, 95) + '%';
    s.classList.add('on');
  }
  // 整卷存成一张图：纸、界栏、画、字、印、轴，和屏幕上看到的一样
  async image() {
    const E = this.el,
      k = 2,
      M = 26,
      B = E.getBoundingClientRect(),
      cs = getComputedStyle(E),
      V = (n) => cs.getPropertyValue(n).trim(),
      $ = (q) => E.querySelector(q),
      R = (e) => {
        const r = (e.getBoundingClientRect ? e : $(e)).getBoundingClientRect();
        return [r.left - B.left + M, r.top - B.top + M, r.width, r.height];
      },
      load = (u) =>
        new Promise((ok) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.onerror = () => ok(null);
          i.src = u;
        }),
      pap = await load((V('--pap').match(/url\(["']?(.*?)["']?\)/) || [])[1]),
      pc = V('--pc'),
      pl = V('--pl');
    const c = Object.assign(document.createElement('canvas'), {
        width: Math.round((B.width + M * 2) * k),
        height: Math.round((B.height + M * 2) * k),
      }),
      g = c.getContext('2d'),
      box = ([x, y, w, h], col, d = 0) => {
        g.strokeStyle = col;
        g.lineWidth = 1;
        g.strokeRect(x - 0.5 - d, y - 0.5 - d, w + 1 + d * 2, h + 1 + d * 2);
      };
    g.scale(k, k);
    const Z = R(E),
      h = R(this.heart),
      G = g.createLinearGradient(0, Z[1], 0, Z[1] + Z[3]);
    G.addColorStop(0, V('--mt2'));
    G.addColorStop(1, V('--mt'));
    g.save();
    g.shadowColor = 'rgba(6,10,26,.36)';
    g.shadowBlur = 22 * k;
    g.shadowOffsetY = 8 * k;
    g.fillStyle = G;
    g.fillRect(...Z);
    g.restore();
    const S = [Z[0] + 34, h[1] - 11, Z[2] - 68, h[3] + 22];
    if (pap) {
      const p = g.createPattern(pap, 'repeat');
      p.setTransform(new DOMMatrix().translate(S[0], S[1]).scale(440 / pap.width));
      g.fillStyle = p;
    } else g.fillStyle = V('--mt2');
    g.fillRect(...S);
    box(S, pl);
    box(S, pl, -5);
    const sc = this.scene();
    if (sc) {
      sc.render();
      g.drawImage(sc.cv, ...h);
    }
    box(h, pl);
    g.strokeStyle = pl;
    for (const x of [h[0] - 5, h[0] + h[2] + 5]) {
      g.beginPath();
      g.moveTo(x, S[1] + 5);
      g.lineTo(x, S[1] + S[3] - 5);
      g.stroke();
    }
    const w = R('.words'),
      cw = parseFloat(getComputedStyle($('.words p')).lineHeight);
    g.save();
    g.globalAlpha = 0.62;
    for (let x = w[0] + w[2] - cw; x > w[0] - 1; x -= cw) {
      g.beginPath();
      g.moveTo(x + 0.5, w[1]);
      g.lineTo(x + 0.5, w[1] + w[3]);
      g.stroke();
    }
    g.restore();
    box(R('.name'), pl);
    box(R('.name'), pl, 3);
    const rg = document.createRange(),
      text = (el) => {
        const s = getComputedStyle(el),
          fs = parseFloat(s.fontSize),
          W = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        g.save();
        g.globalAlpha = +s.opacity || 1;
        g.font = `${s.fontWeight} ${fs}px ${s.fontFamily}`;
        g.fillStyle = pc;
        g.textBaseline = 'middle';
        g.textAlign = 'center';
        for (let nd; (nd = W.nextNode());)
          for (let i = 0; i < nd.length; i++) {
            const ch = nd.data[i];
            if (!ch.trim()) continue;
            rg.setStart(nd, i);
            rg.setEnd(nd, i + 1);
            const r = rg.getClientRects()[0];
            if (!r) continue;
            const x = r.left - B.left + M + r.width / 2,
              y = r.top - B.top + M + r.height / 2;
            if (/[，。、]/.test(ch)) g.fillText(ch, x + fs * 0.52, y - fs * 0.52);
            else if (/[：；？！]/.test(ch)) {
              const m = g.measureText(ch);
              g.fillText(
                ch,
                x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
                y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
              );
            } else if (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch)) g.fillText(ch, x, y);
            else {
              g.save();
              g.translate(x, y);
              g.rotate(Math.PI / 2);
              g.fillText(ch, 0, 0);
              g.restore();
            }
          }
        g.restore();
      };
    for (const e of E.querySelectorAll('.name,.words p,.no')) text(e);
    const a = R('.chop');
    g.fillStyle = '#b23a2b';
    g.beginPath();
    g.roundRect(...a, 2.5);
    g.fill();
    g.fillStyle = '#fbf3e6';
    g.font = `700 ${a[2] * 0.6}px "Songti SC","Noto Serif SC","Noto Serif CJK SC",serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('E', a[0] + a[2] / 2, a[1] + a[3] * 0.3);
    g.fillText('席', a[0] + a[2] / 2, a[1] + a[3] * 0.71);
    for (const q of ['.rod.l', '.rod.r']) {
      const [x, y, w, hh] = R(q),
        G = g.createLinearGradient(x, 0, x + w, 0);
      [
        [0, '#04060c'],
        [0.3, '#39415a'],
        [0.62, '#12182c'],
        [1, '#03050a'],
      ].forEach(([o, c]) => G.addColorStop(o, c));
      g.fillStyle = G;
      g.beginPath();
      g.roundRect(x, y, w, hh, 3);
      g.fill();
      for (const yy of [y, y + hh - 8]) {
        const Q = g.createLinearGradient(0, yy, 0, yy + 8);
        Q.addColorStop(0, '#e6c680');
        Q.addColorStop(1, '#8c6a34');
        g.fillStyle = Q;
        g.beginPath();
        g.roundRect(x, yy, w, 8, 2.5);
        g.fill();
      }
    }
    return c;
  }
  get name() {
    const t = this.cur;
    return `E席 ${dayCn(t.t0)} ${t.title}`.replace(/[^\p{L}\p{N} ._-]+/gu, '').slice(0, 60);
  }
}
void clockCn;
