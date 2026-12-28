// 朱笔：在纸上圈一笔。笔尖先点下去，再绕一圈回来，收笔那一下带出去一点。
// 每条线的笔不一样：毛笔、版画的墨、刻刀、蜡笔、釉笔，都在kits里各写一份
const TAU = Math.PI * 2,
  ease = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
// 不随时间变的噪声：同一个圈每次画出来都一样
const rnd = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const wave = (x, n) => {
  const i = Math.floor(x),
    f = x - i,
    k = f * f * (3 - 2 * f);
  return rnd(i + n * 57) * (1 - k) + rnd(i + 1 + n * 57) * k;
};
export const PEN = {
  w: 3, // 笔画多粗
  turn: 396, // 绕多少度，过了360就压着起笔
  from: -132, // 从哪儿起笔
  wob: 0.05, // 手有多不稳
  out: 0.13, // 收笔比起笔往外多少
  vary: 0.55, // 提按
  dry: 0.62, // 飞白
  head: 0.5, // 起笔那一顿
  tail: 0.78, // 收笔出锋
  fade: 0.2, // 墨色越走越淡
  cut: 0, // 几刀刻成；0是笔画的
  grain: 0, // 纸纹咬掉多少
  hair: 13, // 几根毛
};
// 圈的中线走到u处：在哪儿、按得多重
function path(o, n) {
  const A0 = (o.from / 360) * TAU,
    A = (o.turn / 360) * TAU,
    f1 = rnd(n) * TAU,
    f2 = rnd(n + 9) * TAU;
  return (u) => {
    const a = A0 + A * u,
      r = 1 + o.wob * (0.6 * Math.sin(2 * a + f1) + 0.4 * Math.sin(3 * a + f2)) + o.out * (u - 0.5),
      w =
        (1 - o.vary * (0.5 + 0.5 * Math.cos(2 * a - 0.9)) * 0.7 + o.head * Math.exp(-((u / 0.05) ** 2))) *
        (1 - o.tail * ease(0.8, 1, u));
    return [Math.cos(a) * r, Math.sin(a) * r, w];
  };
}
let grit = null;
const paper = () => {
  if (grit) return grit;
  grit = document.createElement('canvas');
  const g = grit.getContext('2d'),
    N = (grit.width = grit.height = 96),
    d = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) {
    const x = i % N,
      y = (i / N) | 0,
      v = 0.55 * rnd(i * 1.7 + 3) + 0.45 * rnd(((x >> 1) + (y >> 1) * 61) * 2.3);
    d.data[i * 4 + 3] = 255 * ease(0.44, 0.7, v);
  }
  g.putImageData(d, 0, 0);
  return grit;
};
let tray = null; // 先在旁边画好一笔，再整个落到纸上，重叠的地方才不会一块深一块浅
// 笔放下了，这两张也收走，用的时候再裁
export function wash() {
  for (const c of [tray, grit]) if (c) c.width = c.height = 0;
  tray = grit = null;
}
// g：画布，坐标按CSS像素；k：一个CSS像素合几个点；x、y：圆心；r：多大；p：画到几成；d：整个淡到多少
export function ring(g, k, x, y, r, p, color, o = PEN, n = 1, d = 1) {
  if (p <= 0 || d <= 0) return;
  tray ||= document.createElement('canvas');
  const S = Math.ceil((r * 1.35 + o.w * 2) * 2 * k),
    q = tray.getContext('2d');
  if (tray.width !== S) tray.width = tray.height = S;
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = 'source-over';
  q.globalAlpha = 1;
  q.clearRect(0, 0, S, S);
  q.setTransform(k, 0, 0, k, S / 2, S / 2);
  q.fillStyle = q.strokeStyle = color;
  (o.cut ? carve : brush)(q, r, p, o, n);
  if (o.grain) {
    q.setTransform(k / 2, 0, 0, k / 2, 0, 0);
    q.globalCompositeOperation = 'destination-out';
    q.globalAlpha = o.grain;
    q.fillStyle = q.createPattern(paper(), 'repeat');
    q.fillRect(0, 0, (S * 2) / k, (S * 2) / k);
  }
  g.save();
  g.globalAlpha = d;
  g.drawImage(tray, x - S / 2 / k, y - S / 2 / k, S / k, S / k);
  g.restore();
}
function brush(g, r, p, o, n) {
  const at = path(o, n),
    N = Math.max(3, Math.round((o.turn / 4) * p)),
    P = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * p,
      [a, b, w] = at(u);
    P.push([a * r, b * r, w, u]);
  }
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const start = () => {
    const [a, b] = P[0],
      [c, e] = P[1];
    if (o.head) drop(g, a, b, o.w * (0.5 + o.head * 0.42), Math.atan2(e - b, c - a));
  };
  start();
  const H = o.dry > 0 ? o.hair : 1,
    lay = (from, to) => {
      for (let i = Math.max(1, from); i <= to; i++) {
        const [px, py, w, u] = P[i],
          [ax, ay, w0] = P[i - 1],
          [bx, by] = P[Math.min(N, i + 1)],
          l = Math.hypot(bx - ax, by - ay) || 1,
          nx = -(by - ay) / l,
          ny = (bx - ax) / l;
        if (H === 1) {
          g.lineWidth = o.w * w;
          g.beginPath();
          g.moveTo(ax, ay);
          g.lineTo(px, py);
          g.stroke();
          continue;
        }
        for (let h = 0; h < H; h++) {
          const q = (h / (H - 1)) * 2 - 1,
            // 越往后墨越少，边上的毛先干
            dry = o.dry * (0.08 + 0.92 * ease(0.12, 0.95, u) + 0.3 * q * q * ease(0, 0.3, u));
          if (wave(u * 17 + h * 5.3, h + n) < dry * 0.92) continue;
          const t = 1.5 / H,
            e = q * (1 - t / 2) * 0.5 * o.w;
          g.lineWidth = Math.max(0.28, o.w * w * t);
          g.beginPath();
          g.moveTo(ax + nx * e * w0, ay + ny * e * w0);
          g.lineTo(px + nx * e * w, py + ny * e * w);
          g.stroke();
        }
      }
    };
  // 墨色越走越淡：先画完，再从后头揭掉一层，最后把起笔那一段压在上面
  const over = o.fade ? Math.min(N, Math.ceil((N / p) * 0.13)) : 0;
  lay(over + 1, N);
  if (o.fade) {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    const R = r * 1.5,
      A0 = (o.from / 360) * TAU,
      A = (o.turn / 360) * TAU,
      last = Math.min(1, p),
      M = 40;
    for (let i = Math.floor(M * Math.max(0, o.turn / 360 - 1) * (360 / o.turn)); i < M * last; i++) {
      const u = i / M;
      g.globalAlpha = o.fade * ease(0.2, 1, u);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, R, A0 + A * u, A0 + A * Math.min(last, u + 1 / M));
      g.fill();
    }
    g.restore();
    start();
    lay(1, over);
  }
}
// 刻的：一刀一个尖核，刀刀相接
function carve(g, r, p, o, n) {
  const at = path(o, n),
    C = o.cut,
    all = p * C;
  for (let i = 0; i < C && i < all; i++) {
    const k = Math.min(1, all - i),
      a = at((i + 0.05) / C),
      b = at((i + 0.05 + 0.9 * k) / C),
      m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      l = Math.hypot(m[0], m[1]) || 1,
      w = (o.w * k * (0.85 + 0.3 * rnd(i + n))) / r,
      ux = m[0] / l,
      uy = m[1] / l;
    g.beginPath();
    g.moveTo(a[0] * r, a[1] * r);
    g.quadraticCurveTo((m[0] + ux * (w * 0.85 + 0.03)) * r, (m[1] + uy * (w * 0.85 + 0.03)) * r, b[0] * r, b[1] * r);
    g.quadraticCurveTo((m[0] - ux * w * 0.62) * r, (m[1] - uy * w * 0.62) * r, a[0] * r, a[1] * r);
    g.fill();
  }
}
// 一滴：尖头朝来的方向
function drop(g, x, y, r, a) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(-r * 1.7, -r * 0.35);
  g.bezierCurveTo(-r * 0.8, -r * 1.02, r * 0.3, -r * 1.12, r * 0.85, -r * 0.62);
  g.bezierCurveTo(r * 1.3, -r * 0.1, r * 1.0, r * 0.85, r * 0.2, r * 1.0);
  g.bezierCurveTo(-r * 0.7, r * 1.08, -r * 1.0, r * 0.35, -r * 1.7, -r * 0.35);
  g.fill();
  g.restore();
}
// 笔尖点在纸上，还没落笔。v：正往下还是往上挪，挪得越快拉得越长
export function dab(g, x, y, color, o = PEN, d = 1, v = 0) {
  if (d <= 0) return;
  g.save();
  g.globalAlpha = d;
  g.fillStyle = color;
  g.translate(x, y);
  const s = Math.min(0.8, Math.abs(v));
  g.scale(1 - s * 0.25, 1 + s);
  drop(g, 0, 0, Math.max(2.9, o.w) * 0.74, o.cut ? -0.4 : ((o.from + 90) / 360) * TAU);
  g.restore();
}
// 起笔在哪儿
export const tip = (r, o = PEN, n = 1) => {
  const [a, b] = path(o, n)(0);
  return [a * r, b * r];
};
