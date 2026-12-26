// 窗里漏出来的光。画面缩成十几个像素再放大，自然是糊的；按离窗边的远近淡下去，到窗口边上正好没有。
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  Q = 6, // 一个像素管屏幕上几点
  // 高斯糊过的边，离边x个标准差的地方还剩多少
  edge = (x) => {
    const t = 1 / (1 + 0.2316419 * Math.abs(x)),
      q =
        0.3989423 *
        Math.exp((-x * x) / 2) *
        t *
        (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? q : 1 - q;
  };
export class Halo {
  constructor(cv) {
    this.cv = cv;
    this.g = cv.getContext('2d');
  }
  // 玻璃多大（w、h），放大到几倍，四周留了多宽
  size(w, h, s, pad) {
    const key = [w, h, s, pad].join();
    if (key === this.key || w < 10) return;
    this.key = key;
    const W = (this.W = Math.round((w + pad * 2) / Q)),
      H = (this.H = Math.round((h + pad * 2) / Q)),
      soft = Math.min(20 * s, pad / 2.1),
      out = 9 * s,
      end = edge((pad - out) / soft),
      R = 27 * s,
      fall = (d) => clamp((edge((d - out) / soft) - end) / (1 - end)),
      M = (this.M = new Uint8Array(W * H));
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = ((i + 0.5) / W) * (w + pad * 2) - pad,
          y = ((j + 0.5) / H) * (h + pad * 2) - pad,
          dx = Math.max(-x, x - w),
          dy = Math.max(-y, y - h),
          // 离圆角的玻璃边多远，里面是负的。玻璃底下只留窄窄一圈，反正看不见
          d = Math.hypot(Math.max(0, dx + R), Math.max(0, dy + R)) + Math.min(0, Math.max(dx + R, dy + R)) - R;
        if (d > -Q * 1.6) M[j * W + i] = fall(dx) * fall(dy) * 148;
      }
    this.cv.width = W;
    this.cv.height = H;
    this.cv.parentElement.style.setProperty('--pad', pad + 'px');
    this.im = this.g.createImageData(W, H);
    if (this.last) this.paint(this.last, this.fade);
  }
  // p：缩小的画面，从下往上一行行排
  paint(p, fade = 1) {
    if (!p || !this.im) return;
    if (p !== this.last) this.last = { ...p, d: p.d.slice() };
    this.fade = fade;
    const { W, H, M, im } = this,
      D = im.data,
      { w, h, d } = p;
    for (let y = 0; y < H; y++) {
      const v = clamp((1 - (y + 0.5) / H) * h - 0.5, 0, h - 1),
        a = Math.floor(v),
        b = Math.min(h - 1, a + 1),
        t = v - a;
      for (let x = 0; x < W; x++) {
        const m = M[y * W + x];
        if (!m) continue;
        const u = clamp(((x + 0.5) / W) * w - 0.5, 0, w - 1),
          l = Math.floor(u),
          n = Math.min(w - 1, l + 1),
          r = u - l,
          A = (a * w + l) * 4,
          B = (a * w + n) * 4,
          C = (b * w + l) * 4,
          E = (b * w + n) * 4,
          c = (k) => (d[A + k] * (1 - r) + d[B + k] * r) * (1 - t) + (d[C + k] * (1 - r) + d[E + k] * r) * t,
          red = c(0),
          green = c(1),
          blue = c(2),
          gray = (red * 0.213 + green * 0.715 + blue * 0.072) * 0.5, // 比画里再浓一半
          o = (y * W + x) * 4;
        D[o] = red * 1.5 - gray;
        D[o + 1] = green * 1.5 - gray;
        D[o + 2] = blue * 1.5 - gray;
        D[o + 3] = m * fade;
      }
    }
    this.g.putImageData(im, 0, 0);
  }
}
