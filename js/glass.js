// 玻璃这一层：隧道里的倒影，雨天的水珠。
// 画布都要交给显卡当贴图：画在内存里，有的系统上放在显卡里的画布交不出来（macOS 27）
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export class Glass {
  constructor() {
    this.rc = document.createElement('canvas');
    this.rg = this.rc.getContext('2d', { alpha: false, willReadFrequently: true });
    this.resize(0.52);
  }
  resize(A) {
    this.A = A;
    this.free();
  }
  // 出了隧道，这几张画布就不留着
  free() {
    this.rc.width = this.rc.height = 1;
    if (this.cb) this.cb.width = this.cb.height = 0;
    this.cb = null;
    this.on = this.rd = false; // on：上面有倒影；rd：画过了，还没交给显卡
  }
  clear() {
    this.free();
  }
  // 隧道里的倒影
  mirror(draw) {
    const g = this.rg;
    if (!this.on) {
      this.rc.width = 1024;
      this.rc.height = Math.round(1024 * this.A);
      this.on = true;
    }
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
      g = c.getContext('2d', { willReadFrequently: true }),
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
    this.g = this.c.getContext('2d', { willReadFrequently: true });
    this.s = document.createElement('canvas');
    this.sg = this.s.getContext('2d', { willReadFrequently: true });
    this.big = [];
    this.live = false;
    this.dirty = false;
    this.w = 2;
    this.h = 2;
    this.level = 0;
    const D = 64,
      t = document.createElement('canvas');
    t.width = t.height = D;
    const g = t.getContext('2d', { willReadFrequently: true }),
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
    this.w = Math.max(2, w);
    this.h = Math.max(2, h);
    this.free();
  }
  // 不下雨就不占地方
  free() {
    this.c.width = this.c.height = this.s.width = this.s.height = 1;
    this.big = [];
    this.level = 0;
    this.live = this.dirty = false;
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
    if (this.c.width !== this.w || this.c.height !== this.h) {
      this.c.width = this.s.width = this.w;
      this.c.height = this.s.height = this.h;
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
