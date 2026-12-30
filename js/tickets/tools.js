// 画车票用的几样：铺纸、贴画、排字、打孔、盖戳，还有背面那本账
import { dice } from '../kits/index.js';
import { TYPE } from '../type.js';
import { cn, cq, how, opening } from '../words.js';
export { dice, cn, cq, how };
export const W = 440,
  H = 238; // 卡纸票全世界都差不多大：57.2×31毫米
export const pad = (n, k = 2) => String(n).padStart(k, '0');
export const hm = (t) => {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// 第几号：上了百就写数字，不然太长
export const no = (n) => `第${n < 100 ? cn(n) : n}号`;
export const WHO = { c: 'Claude Code', x: 'Codex', g: 'Antigravity' };
export const sheet = (w, h, k) => {
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }),
    g = c.getContext('2d', { willReadFrequently: true });
  g.scale(k, k);
  g.imageSmoothingQuality = 'high';
  return [c, g];
};

// ── 字 ──
const font = (g, z, ls = 0) => {
  g.font = `400 ${z}px ${TYPE}`;
  g.letterSpacing = `${(ls * z).toFixed(2)}px`;
};
const clip = (g, t, w, ls, z) => {
  const wide = (t) => g.measureText(t).width - ls * z;
  if (wide(t) <= w) return t;
  const L = [...t];
  let s = t;
  while (L.length > 1 && wide((s = L.join('').trimEnd() + '…')) > w) L.pop();
  return s;
};
// 写一行：a左l中c右r；w最宽多少，放不下先缩小，到min还放不下，省掉后头；ls字距；press凸版印的，油墨陷进纸里一点；bold描粗
export function put(g, s, x, y, z, ink, { a = 'l', w = 1e4, min = z * 0.62, ls = 0, press = 0, bold = 0 } = {}) {
  let t = String(s);
  g.textBaseline = 'alphabetic';
  g.textAlign = { l: 'left', c: 'center', r: 'right' }[a];
  font(g, z, ls);
  while (g.measureText(t).width - ls * z > w && z > min) font(g, (z = Math.max(min, z - 0.5)), ls);
  t = clip(g, t, w, ls, z);
  if (a === 'r') x += ls * z;
  if (press) {
    g.fillStyle = press > 0 ? `rgba(255,255,255,${press})` : `rgba(0,0,0,${-press})`;
    g.fillText(t, x, y + (press > 0 ? 0.7 : -0.7));
  }
  g.fillStyle = g.strokeStyle = ink;
  g.fillText(t, x, y);
  if (bold) {
    g.lineWidth = bold;
    g.lineJoin = 'round';
    g.strokeText(t, x, y);
  }
  const n = g.measureText(t).width - ls * z;
  g.letterSpacing = '0px';
  return n;
}
// 西文按词断，汉字一个个断，标点不放在行首；最多n行，再长省掉
export function wrap(g, t, w, z, n, ls = 0) {
  font(g, z, ls);
  const out = [''];
  for (const x of String(t).match(/[A-Za-z0-9_\-./:@#%+=&?'"()]+|\s+|[^]/gu) || []) {
    const c = out.at(-1);
    if (g.measureText(c + x).width > w && c && !/^[，。、；：？！…”’）》\s]/.test(x)) {
      if (out.length === n) {
        // 西文断在词上，汉字能多一个是一个
        out[n - 1] =
          /^[!-~]{2,}$/.test(x) && c.length > 12
            ? clip(g, c.trimEnd() + '…', w, ls, z)
            : clip(g, c + x + '…', w, ls, z);
        break;
      }
      out.push(x.trimStart());
    } else out[out.length - 1] += x;
    if (g.measureText(out.at(-1)).width > w + z) out[out.length - 1] = clip(g, out.at(-1), w, ls, z); // 一长串不断的
  }
  g.letterSpacing = '0px';
  return out;
}
// 站名：一行放得下就一行，放不下折成两行小一号的。y是一行时候的底线；two两行时候几成大，drop往下让多少
export function head(g, t, x, y, z, ink, { two = 0.6, drop = 0, ...o }) {
  const { w, ls = 0 } = o;
  font(g, z, ls);
  if (g.measureText(t).width - ls * z <= w / (two + 0.08)) return void put(g, t, x, y, z, ink, { ...o, min: z * two });
  const q = z * two;
  let L = wrap(g, t, w, q, 2, ls * 0.6);
  font(g, q, ls * 0.6);
  const [m, n] = L.map((s) => g.measureText(s).width);
  if (n < m * 0.4) L = wrap(g, t, (m + n) * 0.56, q, 2, ls * 0.6); // 第二行只剩一两个字，匀一匀
  L.forEach((s, i) => put(g, s, x, y + drop + q * (i * 1.2 - 0.9), q, ink, { ...o, w: w + 4, ls: ls * 0.6 }));
}
export const down = (g, s, x, y, z, ink, gap = 1.12) => {
  font(g, z);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = ink;
  [...s].forEach((c, i) => g.fillText(c, x, y + i * z * gap));
};

// ── 纸和画 ──
export const cover = (g, i, x, y, w, h, fx = 0.5, fy = 0.5, z = 1) => {
  if (!i) return;
  const k = Math.max(w / i.width, h / i.height) * z,
    a = w / k,
    b = h / k;
  g.drawImage(i, (i.width - a) * fx, (i.height - b) * fy, a, b, x, y, w, h);
};
// 铺纸：w一张多宽，[ox, oy]从哪儿铺起；[x, y, X, Y]只铺这一块
export const paper = (g, i, w, [ox, oy] = [0, 0], [x, y, X, Y] = [0, 0, W, H]) => {
  if (!i) return;
  const p = g.createPattern(i, 'repeat');
  p.setTransform(new DOMMatrix().translate(ox, oy).scale(w / i.width));
  g.fillStyle = p;
  g.fillRect(x, y, X, Y);
};
// 画贴上去，朝字那一边化进纸里。from、to：从哪儿起全淡，到哪儿全实（从画的左边数）；edge自己画边
export function melt(g, A, x, w, [from, to], fx = 0.5, edge) {
  const [q, h] = sheet(w, H, A.k);
  cover(h, A.pic, 0, 0, w, H, fx, 0.5);
  h.globalCompositeOperation = 'destination-in';
  if (edge) {
    const [m, n] = sheet(w, H, A.k);
    edge(n, w);
    h.drawImage(m, 0, 0, w, H);
    m.width = 0;
  } else {
    const G = h.createLinearGradient(from, 0, to, 0);
    for (let i = 0; i <= 8; i++) {
      const v = i / 8;
      G.addColorStop(v, `rgba(0,0,0,${(v * v * (3 - 2 * v)).toFixed(3)})`);
    }
    h.fillStyle = G;
    h.fillRect(0, 0, w, H);
  }
  g.drawImage(q, x, 0, w, H);
  q.width = 0; // 用完当场还，翻得快的时候，等回收就攒起来了
}
export const rule = (g, x0, y0, x1, y1, ink, w = 1, dash) => {
  g.save();
  if (dash) g.setLineDash(dash);
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.strokeStyle = ink;
  g.lineWidth = w;
  g.stroke();
  g.restore();
};
export const box = (g, x, y, w, h, ink, l = 1, r = 0) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.strokeStyle = ink;
  g.lineWidth = l;
  g.stroke();
};
export const shape = (g, P) => {
  g.beginPath();
  P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};

// ── 剪票 ──每家的剪子剪出来的口子不一样：梅花、菱角、水滴
export function nip(g, kind, x, y, r) {
  g.beginPath();
  if (kind === 'x') {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        q = i % 2 ? r * 0.5 : r;
      g[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * q, y - Math.cos(a) * q);
    }
    g.closePath();
  } else if (kind === 'g') {
    g.moveTo(x, y - r * 1.15);
    g.bezierCurveTo(x + r * 0.5, y - r * 0.4, x + r * 0.86, y, x + r * 0.8, y + r * 0.34);
    g.bezierCurveTo(x + r * 0.7, y + r * 1.1, x - r * 0.7, y + r * 1.1, x - r * 0.8, y + r * 0.34);
    g.bezierCurveTo(x - r * 0.86, y, x - r * 0.5, y - r * 0.4, x, y - r * 1.15);
  } else
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      g.moveTo(x + Math.sin(a) * r * 0.52 + r * 0.5, y - Math.cos(a) * r * 0.52);
      g.arc(x + Math.sin(a) * r * 0.52, y - Math.cos(a) * r * 0.52, r * 0.5, 0, 7);
    }
}
// 真剪掉：底下是什么就露出什么；纸有厚薄，口子里上沿压着一道影
export function punch(g, kind, x, y, r = 7) {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  nip(g, kind, x, y, r);
  g.fill();
  g.restore();
}

// ── 账 ──
export const did = (t) => {
  const n = t.files.length + (t.more || 0);
  if (n) return `改了${cq(n)}个文件`;
  if (t.commits.length) return '';
  return t.cmds ? `跑了${cq(t.cmds)}条命令` : t.webs ? `查了${cq(t.webs)}回网页` : `看了${cq(t.reads || 1)}处`;
};
export const sent = (t) =>
  t.commits.length ? `提交${cq(t.commits.length)}回` : t.files.length + (t.more || 0) ? '还没提交' : '';
export const both = (t, gap = '　') => [did(t), sent(t)].filter(Boolean).join(gap);
// 加了几行、删了几行，分成五格：a加，d删，o空着
export const five = (a, d) => {
  const n = a + d,
    k = Math.min(5, n);
  let p = Math.round((a / n) * k);
  if (a && !p) p = 1;
  if (d && p === k && k > 1) p = k - 1;
  return [...Array(5)].map((_, i) => (i < p ? 'a' : i < k ? 'd' : 'o'));
};
// 上下文还剩几成
const tenth = (v) => {
  const n = Math.round(v * 10);
  return n >= 10 ? '上下文几乎没动' : n < 1 ? '上下文快见底了' : `上下文还剩${cn(n)}成`;
};
export const facts = (t) => {
  const L = [[`${hm(t.t0)}—${hm(t.t1)}`]],
    [ok, bad] = t.tests || [0, 0];
  if (t.cmds) L.push([`跑了${cq(t.cmds)}条命令`]);
  if (ok + bad)
    L.push([
      bad
        ? ok
          ? `测试${cq(ok + bad)}回，${cq(bad)}回没过`
          : '测试没过'
        : ok > 1
          ? `测试${cq(ok)}回，都过了`
          : '测试过了',
      bad > 0 && !t.tests[2], // 末了过了的，就不算错
    ]);
  if (t.errs) L.push([`报错${cq(t.errs)}处`, 1]);
  if (t.webs) L.push([`查了${cq(t.webs)}回网页`]);
  if (t.agents) L.push([`派了${cq(t.agents)}个帮手`]);
  if (t.left !== undefined) L.push([tenth(t.left), t.left < 0.15]);
  return L;
};
// 背面那方印：提交了的“成”，没提交的“未”，测试没过的“误”，没动文件的“阅”
export const verdict = (t) =>
  t.tests?.[1] && !t.tests?.[2] ? '误' : t.commits.length ? '成' : t.files.length ? '未' : '阅';
// 背面：左上是你说的，底下一行一个文件，右边是别的几样，最底下是提交。
// o：x0,x1左右边，y0,y1上下边，ink、dim、hot、line几样颜色，mark画那五格，kit盖印用
export function ledger(g, t, o) {
  const { ink, dim, hot, line, mark, kit, press = 0 } = o,
    { x0 = 24, x1 = W - 24, y0 = 22, y1 = H - 18, mid = x0 + 264 } = o,
    z = 12.6,
    lh = 17.4,
    nar = o.tight ? 34 : 0, // 纸窄，名字那一列收一收
    ruled = o.rule || ((y, a, b) => rule(g, a, y, b, y, line, 0.7));
  // 你说的
  put(g, '你说', x0, y0 + 11, 11, dim, { ls: 0.06 });
  const say = wrap(g, t.prompt || '接着走', x1 - x0 - 34, 13.4, 2);
  say.forEach((s, i) => put(g, s, x0 + 32, y0 + 11.6 + i * 17.6, 13.4, ink, { press, w: x1 - x0 - 30 }));
  const top = y0 + 20 + (say.length - 1) * 17.6;
  ruled(top, x0, x1);
  // 最底下：提交
  const cs = t.commits.slice(0, 2),
    more = t.commits.length - cs.length,
    cut = y1 - Math.max(1, cs.length) * lh - 5;
  ruled(cut, x0, x1);
  if (cs.length)
    cs.forEach(([h, m], i) => {
      const y = cut + 14.6 + i * lh,
        n = put(g, h, x0, y, z - 0.6, dim, { ls: 0.03 });
      put(g, m + (more && i === cs.length - 1 ? `，还有${cq(more)}回` : ''), x0 + n + 10, y, z + 0.4, ink, {
        w: x1 - x0 - n - 64,
        min: z * 0.84,
        press,
      });
    });
  else
    put(g, t.files.length ? '改完了，还没提交' : '这一趟没动文件', x0, cut + 14.6, z + 0.4, t.files.length ? hot : dim);
  // 一行一个文件
  const room = Math.floor((cut - top - 8) / lh),
    all = t.files.length + (t.more || 0),
    n = all > room ? room - 1 : t.files.length,
    y = (i) => top + 18 + i * lh;
  t.files.slice(0, n).forEach(([name, a, d, born], i) => {
    const nw = put(g, name, x0, y(i), z, ink, { w: 128 - nar, min: z * 0.86, press });
    if (born) put(g, '新', x0 + nw + 6, y(i) - 0.4, 9.4, hot);
    // 日志里没写改了几行的，这几格就空着
    if (a + d) five(a, d).forEach((k, j) => mark(g, k, x0 + 154 - nar + j * (nar ? 9 : 10.4), y(i) - 4.3, i * 5 + j));
    if (a) put(g, `+${a}`, x0 + 235 - nar * 1.1, y(i), z - 1, dim, { a: 'r' });
    if (d) put(g, `−${d}`, x0 + 267 - nar * 1.15, y(i), z - 1, dim, { a: 'r' });
  });
  if (all > n && all) put(g, `还有${cq(all - n)}个`, x0, y(n), z, dim);
  // 还有空，写它的话
  const from = all ? Math.min(room, n + (all > n ? 1 : 0)) + 0.35 : 0,
    free = Math.floor(room - from);
  if (free >= 1 && t.final) {
    put(g, '它说', x0, y(from), 11, dim, { ls: 0.06 });
    wrap(g, opening(t.final), mid - x0 - 46, z, free).forEach((s, i) =>
      put(g, s, x0 + 32, y(from + i), z, all ? dim : ink, { w: mid - x0 - 42 }),
    );
  }
  // 右边几样
  g.save();
  g.globalAlpha *= 0.8;
  rule(g, mid + 6, top + 7, mid + 6, cut - 7, line, 0.7);
  g.restore();
  // 几行一样大：照最长的那行定
  const F = facts(t).slice(0, o.tight ? 5 : room),
    fx = mid + (o.tight ? 15 : 20);
  font(g, z);
  const fz = Math.min(z, (z * (x1 - fx)) / Math.max(...F.map(([s]) => g.measureText(s).width)));
  F.forEach(([s, bad], i) => put(g, s, fx, y(i), fz, bad ? hot : ink, { press }));
  // 盖印
  if (kit) {
    const a = 33,
      sx = x1 - a + 4,
      sy = y1 - a + 6,
      s = verdict(t);
    g.save();
    g.translate(sx + a / 2, sy + a / 2);
    g.rotate(((dice(t.n + 'yin')() - 0.5) * 12 * Math.PI) / 180);
    g.globalAlpha *= 0.94;
    kit.seal(g, -a / 2, -a / 2, a);
    put(g, s, 0, a * 0.265 + a * (kit.sealDrop || 0), a * (kit.sealFont || 0.76) * 0.94, kit.sealInk, {
      a: 'c',
      bold: 0.5,
    });
    g.restore();
  }
}
