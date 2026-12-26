// 玻璃这一层：哈气、手写的字、擦痕、水珠、倒影。
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const HAND = '"WenKai","LXGW WenKai","Kaiti SC","STKaiti",serif',
  SONG = '"Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC",serif';
export class Glass {
  constructor() {
    const C = () => document.createElement('canvas');
    this.fc = C();
    this.fg = this.fc.getContext('2d', { alpha: false });
    this.wc = C();
    this.wg = this.wc.getContext('2d', { alpha: false });
    this.rc = C();
    this.rg = this.rc.getContext('2d', { alpha: false });
    this.puffs = [];
    this.k = 0;
    this.wa = 0;
    this.waT = 0;
    this.ink = [];
    this.drip = [];
    this.resize(0.52, 1200);
  }
  resize(A, W = 1200) {
    this.A = A;
    this.fw = this.fc.width = 384;
    this.fh = this.fc.height = Math.max(8, Math.round(384 * A));
    this.w = this.wc.width = clamp(Math.round(W / 4) * 4, 640, 1536);
    this.h = this.wc.height = Math.round(this.w * A);
    this.rc.width = 1024;
    this.rc.height = Math.round(1024 * A);
    this.dens = new Float32Array(this.fw * this.fh);
    this.wipe = new Float32Array(this.fw * this.fh);
    this.im = this.fg.createImageData(this.fw, this.fh);
    this.clear();
  }
  clear() {
    if (!this.dens) return;
    this.puff = null;
    this.bl = null;
    this.key = '';
    this.dens.fill(0);
    this.wipe.fill(0);
    this.any = false;
    this.wg.fillStyle = '#000';
    this.wg.fillRect(0, 0, this.w, this.h);
    this.rg.fillStyle = '#000';
    this.rg.fillRect(0, 0, this.rc.width, this.rc.height);
    this.ink = [];
    this.drip = [];
    this.wa = this.waT = 0;
    this.fd = this.wd = this.rd = true;
    this.dirty();
  }
  dirty() {
    const d = this.im.data;
    for (let i = 0, j = 0; i < this.dens.length; i++, j += 4) {
      d[j] = this.dens[i] * 255;
      d[j + 1] = this.wipe[i] * 255;
      d[j + 3] = 255;
    }
    this.fg.putImageData(this.im, 0, 0);
    this.fd = true;
  }
  // 哈一口气：以某点为心，慢慢散开
  breath(u, v, r, amt = 0.9, q = 1.7) {
    this.puff = { u, v, r, amt, q };
  } // q越大越扁
  noBreath() {
    this.puff = null;
  }
  rub(u0, v0, u1, v1, r = 0.017) {
    const w = this.fw,
      h = this.fh,
      n = Math.ceil(Math.hypot((u1 - u0) * w, (v1 - v0) * h) / 2) + 1,
      R = r * w;
    for (let k = 0; k <= n; k++) {
      const x = (u0 + ((u1 - u0) * k) / n) * w,
        y = (v0 + ((v1 - v0) * k) / n) * h;
      for (let j = Math.max(0, (y - R) | 0); j <= Math.min(h - 1, y + R + 1); j++)
        for (let i = Math.max(0, (x - R) | 0); i <= Math.min(w - 1, x + R + 1); i++) {
          const d = Math.hypot(i - x, j - y) / R;
          if (d < 1) {
            const q = j * w + i,
              a = clamp((1 - d) * 2.4);
            if (a > this.wipe[q]) this.wipe[q] = a;
          }
        }
    }
    this.any = true;
    this.nd = true;
  }
  step(dt, mist) {
    const D = this.dens,
      w = this.fw,
      h = this.fh,
      P = this.puff;
    this.tk = (this.tk || 0) + dt;
    if (this.tk > 0.033) {
      const q = this.tk;
      this.tk = 0;
      if (P) {
        const up = 1 - Math.exp(-q * 3.4),
          dn = Math.exp(-q * 0.75),
          A = 1 / this.A;
        for (let j = 0; j < h; j++) {
          const y = (j / h - P.v) / P.r;
          for (let i = 0; i < w; i++) {
            const x = ((i / w - P.u) / P.r) * 1.0,
              e = x * x + y * y * this.A * this.A * P.q;
            const g = P.amt * Math.max(0, 1 - e) ** 0.75,
              k = j * w + i,
              c = D[k];
            D[k] = g > c ? c + (g - c) * up : c * dn + g * (1 - dn);
          }
        }
        void A;
        this.any = true;
        this.nd = true;
      } else if (this.any) {
        let m = 0;
        const dn = Math.exp(-q * 1.15),
          wd = Math.exp(-q * (mist > 0.05 ? 0.012 : 1.4));
        for (let k = 0; k < D.length; k++) {
          D[k] = D[k] * dn - 0.0016;
          if (D[k] < 0) D[k] = 0;
          this.wipe[k] *= wd;
          if (D[k] > m) m = D[k];
          if (this.wipe[k] > m) m = this.wipe[k];
        }
        if (m < 0.006) {
          this.any = false;
          D.fill(0);
          this.wipe.fill(0);
        }
        this.nd = true;
      }
      if (this.nd) {
        this.dirty();
        this.nd = false;
      }
    }
    this._ink(dt);
    this.wa += clamp(this.waT - this.wa, -dt * 1.1, dt * 5);
    if (this.wa <= 0.001 && this.waT === 0 && this.ink.length) {
      this.ink = [];
      this.drip = [];
      this.wg.fillStyle = '#000';
      this.wg.fillRect(0, 0, this.w, this.h);
      this.wd = true;
      this.key = '';
    }
  }
  // 写字：lines=[{t,size,x,y,align,font}]，坐标按画面比例。同一段话不重写。
  write(lines, o = {}) {
    const key = JSON.stringify(lines);
    if (this.bl != null) {
      this.bl = null;
      this.ink = [];
      this.wa = 0;
    }
    this.waT = 1;
    if (key === this.key) return;
    const keep = o.keep && this.wa > 0.5;
    this.key = key;
    const g = this.wg,
      W = this.w;
    if (!keep) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, this.h);
      this.ink = [];
      this.drip = [];
      this.wd = true;
    }
    let t = o.delay ?? 0.1;
    const old = keep ? new Set(this.ink.map((c) => c.id)) : null,
      ink = [];
    for (const l of lines) {
      const fs = l.size * W,
        font = `${l.wt || 400} ${fs}px ${l.font || HAND}`;
      g.font = font;
      g.textBaseline = 'alphabetic';
      const cs = [...l.t],
        ws = cs.map((c) => g.measureText(c).width + fs * (l.sp ?? 0.015)),
        tot = ws.reduce((a, b) => a + b, 0);
      let x = l.x * W - (l.align === 'center' ? tot / 2 : l.align === 'right' ? tot : 0);
      cs.forEach((c, i) => {
        const id = c + '|' + x.toFixed(0) + '|' + (l.y * W).toFixed(0),
          had = old && old.has(id);
        if (c.trim())
          ink.push({
            c,
            x,
            y: l.y * W,
            w: ws[i],
            fs,
            font,
            t0: had ? -9 : t,
            d: o.fast ? 0.1 : clamp(ws[i] / fs, 0.35, 1) * 0.17,
            id,
            done: false,
          });
        if (c.trim() && !had) t += o.fast ? 0.02 : l.pace || 0.05;
        x += ws[i];
      });
      t += o.fast ? 0 : 0.1;
    }
    if (keep) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, this.h);
    }
    this.ink = ink;
    this.it = 0;
    this.end = t + 0.3;
    this.dr = o.drip ? 1 : 0;
  }
  fadeText() {
    this.waT = 0;
  }
  // 寄出去：风从左边来，把字一个个带走
  blow() {
    if (!this.ink.length) return;
    this.bl = 0;
    this.key = '';
    this.drip = [];
  }
  _blow(dt) {
    const g = this.wg,
      W = this.w;
    this.bl += dt;
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, this.h);
    let on = false;
    for (const c of this.ink) {
      const u = clamp((this.bl - (1 - c.x / W) * 0.42) / 0.95);
      if (u >= 1) continue;
      on = true;
      const e = u * u;
      g.save();
      g.globalAlpha = 1 - u ** 1.8;
      g.translate(c.x + c.w / 2 + e * W * 0.8, c.y - Math.sin(u * 4 + c.x * 0.013) * c.fs * 0.34 * u - e * c.fs * 0.5);
      g.rotate(0.3 * e * Math.sin(c.x));
      g.font = c.font;
      g.textBaseline = 'alphabetic';
      g.fillStyle = g.strokeStyle = '#fff';
      g.lineWidth = Math.max(0.9, c.fs * 0.026);
      g.lineJoin = 'round';
      g.fillText(c.c, -c.w / 2, 0);
      g.strokeText(c.c, -c.w / 2, 0);
      g.restore();
    }
    this.wd = true;
    if (!on) {
      this.bl = null;
      this.ink = [];
      this.wa = this.waT = 0;
    }
  }
  _ink(dt) {
    if (this.bl != null) {
      this._blow(dt);
      return;
    }
    if (!this.ink.length) return;
    this.it += dt;
    const g = this.wg;
    let ch = false;
    for (const c of this.ink) {
      if (c.done || this.it < c.t0) continue;
      const p = clamp((this.it - c.t0) / c.d);
      ch = true;
      g.save();
      g.beginPath();
      const L = c.x - c.fs * 0.1,
        T = c.y - c.fs * 1.02,
        w = c.w + c.fs * 0.2,
        h = c.fs * 1.36;
      if (p < 1) {
        const s = p * (w + h * 0.55);
        g.moveTo(L, T);
        g.lineTo(L + s, T);
        g.lineTo(L + s - h * 0.55, T + h);
        g.lineTo(L - h * 0.55, T + h);
        g.closePath();
      } else {
        g.rect(L, T, w, h);
        c.done = true;
      }
      g.clip();
      g.font = c.font;
      g.textBaseline = 'alphabetic';
      g.fillStyle = g.strokeStyle = '#fff';
      g.lineWidth = Math.max(0.9, c.fs * 0.026);
      g.lineJoin = 'round';
      g.fillText(c.c, c.x, c.y);
      if (!/Song|Serif/.test(c.font)) g.strokeText(c.c, c.x, c.y);
      g.restore();
    }
    if (this.dr && this.it > this.end) {
      this.dr = 0;
      const B = this.ink.filter((c) => c.fs > this.w * 0.03 && /[\u4e00-\u9fff]/.test(c.c));
      for (let i = 0; i < Math.min(2, B.length); i++) {
        const c = B[Math.floor(Math.random() * B.length)];
        this.drip.push({
          x: c.x + c.w * (0.3 + 0.4 * Math.random()),
          y: c.y - c.fs * 0.02,
          l: c.fs * (0.5 + Math.random() * 0.9),
          s: 0,
          w: 0.8 + Math.random() * 2.5,
        });
      }
    }
    for (const d of this.drip) {
      d.w -= dt;
      if (d.w > 0 || d.l <= 0) continue;
      const s = dt * this.w * (0.012 + 0.01 * Math.random());
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath();
      g.arc(d.x + Math.sin(d.y * 0.11) * 0.6, d.y, this.w * 0.0016, 0, 7);
      g.fill();
      d.y += s;
      d.l -= s;
      if (d.l <= 0) {
        g.beginPath();
        g.arc(d.x, d.y, this.w * 0.0027, 0, 7);
        g.fill();
      }
      ch = true;
    }
    if (ch) this.wd = true;
  }
  // 隧道里的倒影
  mirror(draw) {
    const g = this.rg;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this._cabin(), 0, 0);
    g.setTransform(1024, 0, 0, 1024, 0, 0);
    draw(g);
    this.rd = true;
  }
  // 倒影里的车厢：全用金线勾。窗边一盏台灯，一杯茶，椅背、行李架、挂着的红伞
  _cabin() {
    const H = this.rc.height;
    if (this.cb && this.cb.height === H) return this.cb;
    const c = (this.cb = Object.assign(document.createElement('canvas'), { width: 1024, height: H })),
      g = c.getContext('2d'),
      A = H / 1024,
      U = 1 / 1024;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, H);
    g.setTransform(1024, 0, 0, 1024, 0, 0);
    g.lineCap = g.lineJoin = 'round';
    const glow = (x, y, r, a, col = '255,184,104') => {
        const G = g.createRadialGradient(x, y, 0, x, y, r);
        G.addColorStop(0, `rgba(${col},${a})`);
        G.addColorStop(0.35, `rgba(${col},${a * 0.42})`);
        G.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = G;
        g.fillRect(0, 0, 1, A);
      },
      near = (x, y) => Math.max(0, 1 - Math.hypot(x - 0.735, (y - A * 0.56) * 1.2) / 0.42),
      ink = (a, w = 1.5) => {
        g.strokeStyle = `rgba(240,208,146,${a})`;
        g.lineWidth = w * U;
      },
      L = (P, a, w) => {
        ink(a, w);
        g.beginPath();
        P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
      },
      C = (p, a, w) => {
        ink(a, w);
        g.beginPath();
        g.moveTo(p[0], p[1]);
        p.length > 6 ? g.bezierCurveTo(...p.slice(2)) : g.quadraticCurveTo(...p.slice(2));
        g.stroke();
      },
      R = (x, y, w, h, r, a, lw) => {
        ink(a, lw);
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.stroke();
      };
    glow(0.735, A * 0.56, 0.4, 0.3);
    glow(0.735, A * 0.6, 0.17, 0.5, '255,196,124');
    void near;
    // 行李架和上面的箱子
    for (const [y, a] of [
      [0.15, 0.34],
      [0.158, 0.18],
    ])
      L(
        [
          [0.5, A * (y + 0.05)],
          [1.02, A * y],
        ],
        a,
        1.3,
      );
    for (let i = 0; i < 26; i++) {
      const x = 0.505 + i * 0.0205,
        y = A * (0.2 - (x - 0.5) * 0.096);
      L(
        [
          [x, y],
          [x + 0.012, y - A * 0.03],
        ],
        0.13,
        1,
      );
      L(
        [
          [x + 0.012, y],
          [x, y - A * 0.03],
        ],
        0.13,
        1,
      );
    }
    R(0.8, A * 0.07, 0.118, A * 0.098, 0.006, 0.36, 1.4);
    L(
      [
        [0.822, A * 0.07],
        [0.822, A * 0.168],
      ],
      0.22,
      1.1,
    );
    L(
      [
        [0.896, A * 0.07],
        [0.896, A * 0.168],
      ],
      0.22,
      1.1,
    );
    C([0.846, A * 0.07, 0.859, A * 0.04, 0.872, A * 0.07], 0.34, 1.4);
    // 椅背、头巾
    for (const [x, w, a] of [
      [0.545, 0.11, 0.26],
      [0.89, 0.17, 0.42],
    ]) {
      R(x, A * 0.395, w, A * 0.6, 0.022, a, 1.5);
      R(x + 0.006, A * 0.408, w - 0.012, A * 0.58, 0.018, a * 0.4, 1);
      g.fillStyle = `rgba(255,226,180,${a * 0.2})`;
      g.beginPath();
      g.roundRect(x + w * 0.14, A * 0.395, w * 0.72, A * 0.12, 0.006);
      g.fill();
      R(x + w * 0.14, A * 0.395, w * 0.72, A * 0.12, 0.006, a * 0.9, 1.2);
      for (let i = 0; i < 9; i++) {
        const q = (w * 0.72) / 9,
          X = x + w * 0.14 + i * q;
        C([X, A * 0.515, X + q / 2, A * 0.533, X + q, A * 0.515], a * 0.8, 1);
      }
    }
    // 挂在衣钩上的红伞
    {
      const x = 0.985,
        y = A * 0.245;
      g.fillStyle = 'rgba(196,62,43,.62)';
      g.beginPath();
      g.moveTo(x - 0.003, y);
      g.lineTo(x + 0.003, y);
      g.lineTo(x + 0.0125, y + A * 0.17);
      g.lineTo(x, y + A * 0.205);
      g.lineTo(x - 0.0125, y + A * 0.17);
      g.closePath();
      g.fill();
      ink(0.55, 1.1);
      g.stroke();
      for (const d of [-0.005, 0, 0.005])
        L(
          [
            [x + d * 0.3, y],
            [x + d * 1.6, y + A * 0.17],
          ],
          0.3,
          0.9,
        );
      C([x, y, x, y - A * 0.035, x - 0.01, y - A * 0.03], 0.5, 1.6);
    }
    // 小桌
    const ty = A * 0.872;
    {
      const G = g.createLinearGradient(0.48, 0, 0.8, 0);
      G.addColorStop(0, 'rgba(240,208,146,0)');
      G.addColorStop(1, 'rgba(240,208,146,.72)');
      g.strokeStyle = G;
      g.lineWidth = 1.7 * U;
      g.beginPath();
      g.moveTo(0.48, ty);
      g.lineTo(1.02, ty);
      g.stroke();
      g.lineWidth = 1 * U;
      g.beginPath();
      g.moveTo(0.5, ty + 0.01);
      g.lineTo(1.02, ty + 0.01);
      g.stroke();
    }
    // 台灯
    const x = 0.735,
      y = A * 0.56,
      sh = () => {
        g.beginPath();
        g.moveTo(x - 0.022, y - 0.034);
        g.lineTo(x + 0.022, y - 0.034);
        g.quadraticCurveTo(x + 0.031, y + 0.018, x + 0.056, y + 0.05);
        g.quadraticCurveTo(x, y + 0.06, x - 0.056, y + 0.05);
        g.quadraticCurveTo(x - 0.031, y + 0.018, x - 0.022, y - 0.034);
        g.closePath();
      };
    {
      const G = g.createLinearGradient(0, y - 0.034, 0, y + 0.056);
      G.addColorStop(0, 'rgba(255,190,112,.62)');
      G.addColorStop(0.75, 'rgba(255,226,170,.92)');
      G.addColorStop(1, 'rgba(255,206,136,.8)');
      g.fillStyle = G;
      sh();
      g.fill();
      ink(0.95, 1.5);
      g.stroke();
      g.save();
      sh();
      g.clip();
      g.strokeStyle = 'rgba(120,66,24,.42)';
      g.lineWidth = 1.1 * U;
      for (let i = -3; i <= 3; i++) {
        g.beginPath();
        g.moveTo(x + i * 0.0066, y - 0.034);
        g.quadraticCurveTo(x + i * 0.0094, y + 0.018, x + i * 0.0166, y + 0.056);
        g.stroke();
      }
      g.restore();
    }
    C([x - 0.055, y + 0.049, x, y + 0.059, x + 0.055, y + 0.049], 0.9, 1.3);
    for (let i = 0; i < 15; i++) {
      const q = -0.054 + i * 0.0077,
        yy = y + 0.0555 - q * q * 1.9;
      L(
        [
          [x + q, yy],
          [x + q, yy + 0.0062],
        ],
        0.55,
        0.9,
      );
    }
    L(
      [
        [x - 0.0024, y + 0.058],
        [x - 0.0024, ty - 0.012],
      ],
      0.8,
      1.3,
    );
    L(
      [
        [x + 0.0024, y + 0.058],
        [x + 0.0024, ty - 0.012],
      ],
      0.8,
      1.3,
    );
    ink(0.8, 1.3);
    for (const [yy, r] of [
      [ty - 0.085, 0.0065],
      [ty - 0.045, 0.005],
    ]) {
      g.beginPath();
      g.ellipse(x, yy, r, r * 0.8, 0, 0, 7);
      g.stroke();
    }
    g.beginPath();
    g.ellipse(x, ty - 0.006, 0.03, 0.0065, 0, 0, 7);
    g.stroke();
    g.beginPath();
    g.ellipse(x, ty - 0.012, 0.019, 0.0042, 0, 0, 7);
    g.stroke();
    // 灯下睡着的一只猫
    {
      const q = (u, v) => [0.857 + u * 0.06, ty - 0.001 - v * 0.06],
        P = (a, al, w, f) => {
          g.beginPath();
          a.forEach((p, i) =>
            i ? g.bezierCurveTo(...q(p[0], p[1]), ...q(p[2], p[3]), ...q(p[4], p[5])) : g.moveTo(...q(...p)),
          );
          if (f) {
            g.fillStyle = f;
            g.fill();
          }
          if (al) {
            ink(al, w);
            g.stroke();
          }
        },
        B = [
          [-0.86, 0.02],
          [-1.0, 0.26, -0.92, 0.46, -0.74, 0.52],
          [-0.5, 0.92, 0.16, 1.02, 0.56, 0.74],
          [0.9, 0.52, 1.02, 0.24, 0.9, 0.02],
        ],
        F = g.createLinearGradient(...q(-1, 0), ...q(1, 0));
      F.addColorStop(0, 'rgba(255,206,136,.40)');
      F.addColorStop(0.6, 'rgba(206,140,72,.20)');
      F.addColorStop(1, 'rgba(120,76,40,.12)');
      P(B, 0, 0, F);
      P(B, 0.92, 1.5);
      P(
        [
          [0.9, 0.02],
          [0.6, -0.02, 0.1, -0.02, -0.2, 0.03],
          [-0.42, 0.07, -0.4, 0.2, -0.18, 0.2],
          [0.16, 0.21, 0.46, 0.15, 0.66, 0.24],
        ],
        0.85,
        1.4,
      );
      P(
        [
          [0.4, 0.2],
          [0.5, 0.36, 0.46, 0.52, 0.3, 0.62],
        ],
        0.5,
        1.1,
      );
      P(
        [
          [-0.86, 0.34],
          [-0.93, 0.46, -0.9, 0.58, -0.86, 0.7],
          [-0.79, 0.66, -0.74, 0.61, -0.69, 0.57],
          [-0.61, 0.6, -0.54, 0.6, -0.47, 0.57],
          [-0.42, 0.62, -0.37, 0.66, -0.3, 0.7],
          [-0.28, 0.58, -0.28, 0.46, -0.34, 0.36],
          [-0.42, 0.16, -0.76, 0.14, -0.86, 0.34],
        ],
        0.95,
        1.5,
        'rgba(255,214,150,.30)',
      );
      for (const [u, w] of [
        [-0.72, 0.055],
        [-0.47, 0.055],
      ])
        P(
          [
            [u - w, 0.4],
            [u - w * 0.4, 0.35, u + w * 0.4, 0.35, u + w, 0.4],
          ],
          0.9,
          1.2,
        );
      P(
        [
          [-0.63, 0.325],
          [-0.6, 0.3, -0.58, 0.3, -0.555, 0.325],
        ],
        0.8,
        1,
      );
      for (const d of [-1, 1])
        for (const v of [0.33, 0.28])
          P(
            [
              [-0.595 + d * 0.13, 0.31],
              [-0.595 + d * 0.22, v + 0.01, -0.595 + d * 0.3, v, -0.595 + d * 0.38, v - 0.01],
            ],
            0.38,
            0.8,
          );
      for (const [x, k] of [
        [-0.2, 0.8],
        [0.04, 0.87],
        [0.27, 0.84],
        [0.5, 0.73],
      ])
        P(
          [
            [x, k],
            [x + 0.05, k - 0.1, x + 0.06, k - 0.18, x + 0.03, k - 0.27],
          ],
          0.48,
          1.1,
        );
    }
    // 茶杯和杯托，两缕热气
    const cx = 0.638;
    {
      const G = g.createLinearGradient(cx - 0.02, 0, cx + 0.02, 0);
      G.addColorStop(0, 'rgba(214,120,48,.16)');
      G.addColorStop(1, 'rgba(236,146,66,.50)');
      g.fillStyle = G;
      g.fillRect(cx - 0.0175, ty - 0.05, 0.035, 0.047);
    }
    ink(0.75, 1.2);
    g.beginPath();
    g.ellipse(cx, ty - 0.066, 0.019, 0.004, 0, 0, 7);
    g.stroke();
    g.beginPath();
    g.ellipse(cx, ty - 0.05, 0.0175, 0.0034, 0, 0, 7);
    g.stroke();
    L(
      [
        [cx - 0.019, ty - 0.066],
        [cx - 0.0172, ty - 0.001],
      ],
      0.7,
      1.2,
    );
    L(
      [
        [cx + 0.019, ty - 0.066],
        [cx + 0.0172, ty - 0.001],
      ],
      0.85,
      1.3,
    );
    for (const yy of [0.036, 0.003]) C([cx - 0.0185, ty - yy, cx, ty - yy + 0.005, cx + 0.0185, ty - yy], 0.7, 1.1);
    for (let i = 0; i < 6; i++) {
      const q = cx - 0.0165 + i * 0.0066;
      ink(0.55, 0.9);
      g.beginPath();
      g.arc(q, ty - 0.018, 0.0052, 0, 7);
      g.stroke();
    }
    C([cx + 0.018, ty - 0.036, cx + 0.04, ty - 0.034, cx + 0.034, ty - 0.006, cx + 0.0175, ty - 0.01], 0.8, 1.4);
    for (const [q, h, a] of [
      [-0.005, 0.105, 0.34],
      [0.007, 0.085, 0.26],
    ]) {
      ink(a, 1.2);
      g.beginPath();
      g.moveTo(cx + q, ty - 0.076);
      g.bezierCurveTo(
        cx + q + 0.016,
        ty - 0.076 - h * 0.35,
        cx + q - 0.016,
        ty - 0.076 - h * 0.65,
        cx + q + 0.008,
        ty - 0.076 - h,
      );
      g.stroke();
    }
    return c;
  }
}
// 雨打在玻璃上：每颗水珠存一份法线，着色器里折射窗外
export class Drops {
  constructor() {
    this.c = document.createElement('canvas');
    this.g = this.c.getContext('2d');
    this.s = document.createElement('canvas');
    this.sg = this.s.getContext('2d');
    this.big = [];
    this.live = false;
    this.dirty = false;
    this.w = 2;
    this.h = 2;
    this.level = 0;
    const D = 64,
      t = document.createElement('canvas');
    t.width = t.height = D;
    const g = t.getContext('2d'),
      im = g.createImageData(D, D);
    for (let y = 0; y < D; y++)
      for (let x = 0; x < D; x++) {
        const nx = ((x + 0.5) / D) * 2 - 1,
          ny = ((y + 0.5) / D) * 2 - 1,
          r = Math.hypot(nx, ny),
          i = (y * D + x) * 4;
        im.data[i] = 127.5 + nx * 127;
        im.data[i + 1] = 127.5 - ny * 127;
        im.data[i + 2] = 255 * (1 - r);
        im.data[i + 3] = r < 1 ? 255 * Math.min(1, (1 - r) * 3.2) : 0;
      }
    g.putImageData(im, 0, 0);
    this.d = t;
  }
  resize(w, h) {
    this.w = this.c.width = this.s.width = Math.max(2, w);
    this.h = this.c.height = this.s.height = Math.max(2, h);
    this.big = [];
    this.level = 0;
    this.live = false;
    this.dirty = true;
  }
  blob(g, x, y, r, sx = 1) {
    g.drawImage(this.d, x - r * sx, y - r, r * 2 * sx, r * 2);
  }
  step(dt, rain, v, dry) {
    const k = this.w / 460;
    if (rain < 0.02 && this.level <= 0 && !this.big.length) {
      this.live = false;
      return;
    }
    this.live = true;
    const fall = dry ? 0 : rain;
    this.level = clamp(this.level + (fall > 0.02 ? dt * 4 : -dt), 0, 24);
    const g = this.sg;
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = `rgba(0,0,0,${fall > 0.02 ? 0.0075 : 0.016})`;
    if (Math.random() < 0.5) g.fillRect(0, 0, this.w, this.h);
    g.globalCompositeOperation = 'source-over';
    let n = fall * dt * 60;
    while (n > 0) {
      if (Math.random() < n)
        this.blob(g, Math.random() * this.w, Math.random() * this.h, (0.75 + Math.random() ** 2.6 * 2.9) * k);
      n--;
    }
    if (fall > 0.02 && Math.random() < dt * 11 * fall && this.big.length < 54)
      this.big.push({
        x: Math.random() * this.w * 1.05 - this.w * 0.1,
        y: Math.random() * this.h * 0.85,
        r: (2.1 + Math.random() * 2.6) * k,
        vx: 0,
        vy: 0,
        w: Math.random() * 2.4,
        l: 0,
      });
    const wind = v * 2.6 * k,
      c = this.g;
    c.clearRect(0, 0, this.w, this.h);
    c.drawImage(this.s, 0, 0);
    for (const b of this.big) {
      b.w -= dt;
      if (b.w < 0) {
        b.vx += (wind * (0.8 + 0.4 * Math.sin(b.y * 0.07)) - b.vx) * dt * 2.2;
        b.vy += ((26 + b.r * 7) * k - b.vy) * dt * 1.8;
        if (Math.random() < dt * 0.5) b.w = Math.random() * 0.7;
      } else {
        b.vx *= 0.9;
        b.vy *= 0.9;
      }
      const ox = b.x,
        oy = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.l += Math.hypot(b.x - ox, b.y - oy);
      if (b.l > b.r * 1.7) {
        b.l = 0;
        g.globalCompositeOperation = 'destination-out';
        g.beginPath();
        g.arc(b.x, b.y, b.r * 0.9, 0, 7);
        g.fill();
        g.globalCompositeOperation = 'source-over';
        if (Math.random() < 0.8) {
          this.blob(g, ox + (Math.random() - 0.5) * b.r * 0.6, oy, b.r * (0.16 + Math.random() * 0.22));
          b.r *= 0.982;
        }
      }
      this.blob(c, b.x, b.y, b.r, 0.86);
    }
    this.big = this.big.filter((b) => b.x < this.w + 12 && b.y < this.h + 12 && b.r > 1.1 * k);
    this.dirty = true;
  }
}
