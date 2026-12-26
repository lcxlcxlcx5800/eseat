// 给小组件印画：照着会话此刻的样子，画小、中、大三张，存成图片挂到桌面和通知中心里。
// 图是死的，所以上面只写不会过时的话：几点几分到的站，而不是“七分钟前”。
import { Slips, CELL } from './slips.js';
import { letter, clockCn, SEAL } from './words.js';
import { hash } from './audio.js';
export const SIZE = { small: [170, 170], medium: [364, 170], large: [364, 382] };
const K = 2,
  Z = 1.24, // 签在屏幕上比画里略大，和名签架上一样
  KAI = 'WenKai,"LXGW WenKai","Kaiti SC","STKaiti",serif',
  SONG = '"Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC",serif';
const need = (s) => s.state !== 'run';
// 一趟车现在怎么样，用钟点说
export const moment = (s, short) =>
  s.state === 'run'
    ? `${clockCn(s.turns[s.turns.length - 1]?.t0 || s.last)}发车`
    : `${clockCn(s.since)}${{ wait: '到站', ask: short ? '在问你' : '停下来问你', err: '红灯停车' }[s.state] || '收车'}`;
const sheet = ([w, h]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w * K, height: h * K }),
    g = c.getContext('2d', { alpha: false });
  g.scale(K, K);
  g.imageSmoothingQuality = 'high';
  return [c, g];
};

export class Press {
  constructor({ scene, con, stitch }) {
    Object.assign(this, { scene, con, stitch, idle: ['线上没有车'] });
    this.paint = new Slips();
  }
  // 窗外：裁出w×h的一块。撑伞的人、红灯笼要站在to那个位置，别被签挡住；moon是月亮可以待的那一段
  view(s, w, h, to, moon) {
    const { scene, con } = this,
      H = h * 1.15,
      // 主角在整幅画的几分之几，以及画要多宽，裁出来才既有它、又没有左边那块站牌
      [px, min] = !s ? [0.5, w] : s.state === 'wait' ? [0.665, w * 0.5 + 340] : need(s) ? [0.435, w + 60] : [0.5, w],
      W = Math.max(min, (w - to) / (1 - px), to / px) + 4,
      x = px === 0.5 ? (W - w) / 2 : px * W - to,
      cut = { x: x / W, y: 0.11, w: w / W, h: h / H };
    scene.resize(W, H, K, cut);
    scene.lens = { x: cut.x + cut.w * moon[0], w: cut.w * moon[1] };
    scene._sky();
    if (s) {
      con.turn(s);
      scene.settle(); // 刚到站的，不画它进站的路上
    } else {
      con.cur = null;
      con.build(null);
      scene.fade = 1;
    }
    scene.glass?.clear();
    scene.mist = scene.mistT = 0;
    for (let i = 0, t = Date.now(); i < 50; i++) {
      con.frame(1 / 30, t);
      scene.step(1 / 30);
    }
    scene.render();
    return scene.cv;
  }
  // 挂一排签，x是每张签的中线；返回各张占了哪里
  hang(g, L, x, y, w, h, z = Z) {
    this.paint.set(L.map((q) => q.s));
    return L.map(({ s, up = 0 }, i) => {
      const q = this.paint.at.get(s),
        a = (((hash(s.id) % 100) - 50) / 50) * 0.028;
      if (!q) return null;
      g.save();
      g.translate(x[i], y);
      g.rotate(a);
      g.strokeStyle = '#b5382a';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, -30);
      g.lineTo(0, -up * z + 2);
      g.stroke();
      g.drawImage(
        this.paint.c,
        q.i * CELL.w * 3,
        0,
        CELL.w * 3,
        CELL.h * 3,
        (-CELL.w / 2) * z,
        -up * z,
        CELL.w * z,
        CELL.h * z,
      );
      g.restore();
      const b = [x[i] - (q.w * z) / 2 - 3, 0, q.w * z + 6, y + (q.h - up) * z + 3];
      return { id: s.sid, x: b[0] / w, y: b[1] / h, w: b[2] / w, h: b[3] / h };
    }).filter(Boolean);
  }
  // 画上题几行字，[话, x, y, 字号]。字底下先垫一层化开的雾，什么景上都看得清
  write(g, L, o = {}) {
    const night = this.scene.elev < -2,
      m = night ? '12,22,52' : '246,243,234';
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    if (!o.ink)
      for (const [t, x, y, px] of L) {
        g.font = `400 ${px}px ${KAI}`;
        const w = g.measureText(t).width,
          G = g.createRadialGradient(0, 0, 0, 0, 0, 100);
        g.save();
        g.translate(x + w / 2, y - px * 0.34);
        g.scale((w * 0.5 + px * 2.6) / 100, (px * 1.75) / 100);
        G.addColorStop(0, `rgba(${m},.80)`);
        G.addColorStop(0.62, `rgba(${m},.64)`);
        G.addColorStop(0.84, `rgba(${m},.22)`);
        G.addColorStop(1, `rgba(${m},0)`);
        g.fillStyle = G;
        g.fillRect(-100, -100, 200, 200);
        g.restore();
      }
    g.fillStyle = g.strokeStyle = o.ink || (night ? '#f3deaa' : '#26211f');
    for (const [t, x, y, px] of L) {
      g.font = `400 ${px}px ${KAI}`;
      g.lineWidth = px * 0.02;
      g.fillText(t, x, y);
      g.strokeText(t, x, y);
    }
  }
  small(s) {
    const [w, h] = SIZE.small,
      [c, g] = sheet(SIZE.small);
    g.drawImage(this.view(s, w, h, 117, [0.3, 0.7]), 0, 0, w, h);
    if (!s) {
      this.write(g, [[this.idle[0], 14, h - 14, 12.5]]);
      return { c, spots: [] };
    }
    const spots = this.hang(g, [{ s }], [31], 0, w, h, 1.06);
    this.write(g, [[moment(s, true), 14, h - 14, 12.5]]);
    return { c, spots };
  }
  medium(s, list) {
    const [w, h] = SIZE.medium,
      [c, g] = sheet(SIZE.medium);
    const high = s?.state === 'wait'; // 到站的画，人站在下面，字题到天上去，月亮让一让
    g.drawImage(this.view(s, w, h, 112, high ? [2, 1] : [0, 0.55]), 0, 0, w, h);
    if (!s) {
      this.write(
        g,
        this.idle.map((t, n) => [t, 17, h - 37 + n * 20, 13]),
      );
      return { c, spots: [] };
    }
    const spots = this.row(g, s, list, w - 15, 0, w, h, w * 0.47);
    this.words(g, s, 17, high ? 0 : h - 17, Math.min(...spots.map((q) => q.x)) * w - 24, high);
    return { c, spots };
  }
  // 签从右往左排：要你处理的线放得长，垂得低一点
  row(g, s, list, right, y, w, h, most) {
    const z = 1.1,
      L = [s, ...list.filter((q) => q !== s).sort((a, b) => need(b) - need(a) || b.last - a.last)].slice(0, CELL.n);
    this.paint.set(L);
    const out = [],
      X = [];
    let x = right;
    for (const q of L) {
      const b = this.paint.at.get(q).w * z;
      if (right - (x - b) > most) break;
      X.push(x - b / 2);
      out.push({ s: q, up: need(q) ? -7 : 5 - (hash(q.id) % 4) });
      x -= b + 8;
    }
    return this.hang(g, out, X, y, w, h, z);
  }
  words(g, s, x, y, wide, high) {
    const px = 13.5,
      R = this.wrap(g, letter(s, Date.now()).body, wide, px, 2);
    if (high) y = 28 + R.length * 19;
    this.write(g, [
      ...R.map((t, n) => [t, x, y - (R.length - 1 - n) * 19, px]),
      [moment(s), x, y - R.length * 19 - 2, 11.5],
    ]);
  }
  // 大的那张就是一幅立轴：上面是画，下面一张纸写着它的话
  large(s, list) {
    const [w, h] = SIZE.large,
      [c, g] = sheet(SIZE.large),
      px = 15,
      top = 15,
      ph = 206,
      sh = 124;
    // 裱布
    const B = g.createLinearGradient(0, 0, 0, h);
    B.addColorStop(0, '#17264d');
    B.addColorStop(0.45, '#101b3b');
    B.addColorStop(1, '#14214a');
    g.fillStyle = B;
    g.fillRect(0, 0, w, h);
    if (this.stitch) {
      const t = Object.assign(document.createElement('canvas'), { width: w * K, height: h * K }),
        q = t.getContext('2d'),
        G = q.createLinearGradient(0, 0, w * K, h * K);
      for (const [a, b] of [
        [0, '#9a7740'],
        [0.3, '#c9a765'],
        [0.48, '#f3dca4'],
        [0.66, '#c09a58'],
        [1, '#8f6d38'],
      ])
        G.addColorStop(a, b);
      const n = 60 * K,
        r = this.stitch.height / this.stitch.width;
      for (let y = 0; y < h * K; y += n * r)
        for (let x = -((n * 3 - (w * K) / 2) % n); x < w * K; x += n) q.drawImage(this.stitch, x, y, n, n * r);
      q.globalCompositeOperation = 'source-in';
      q.fillStyle = G;
      q.fillRect(0, 0, w * K, h * K);
      g.globalAlpha = 0.6;
      g.drawImage(t, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    const frame = (x, y, W, H) => {
      g.fillStyle = '#a5803f';
      g.fillRect(x - 6, y - 6, W + 12, H + 12);
      g.fillStyle = '#0f1a39';
      g.fillRect(x - 5, y - 5, W + 10, H + 10);
      g.fillStyle = '#c7a25e';
      g.fillRect(x - 1, y - 1, W + 2, H + 2);
    };
    const pw = w - px * 2;
    frame(px, top, pw, ph);
    g.drawImage(this.view(s, pw, ph, 92, [0, 0.55]), px, top, pw, ph);
    const y = top + ph + 11;
    frame(px, y, pw, sh);
    const P = g.createLinearGradient(0, y, 0, y + sh);
    P.addColorStop(0, '#f6ebcd');
    P.addColorStop(0.6, '#efdfb8');
    P.addColorStop(1, '#e8d4a4');
    g.fillStyle = P;
    g.fillRect(px, y, pw, sh);
    let r = hash('立轴');
    const R = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
    g.save();
    g.beginPath();
    g.rect(px, y, pw, sh);
    g.clip();
    for (let n = 0; n < 150; n++) {
      const v = R(),
        z = 0.5 + R() * R() * 2.6;
      g.fillStyle = `rgba(${186 + R() * 30},${142 + R() * 26},${66 + R() * 20},${0.14 + R() * 0.36})`;
      g.fillRect(px + R() * pw, y + sh * (v < 0.7 ? 1 - v * v * 0.5 : (1 - v) * 0.4), z, z * (0.5 + R() * 0.7));
    }
    g.restore();
    if (!s) {
      this.write(
        g,
        this.idle.map((t, n) => [t, px + 15, y + 34 + n * 25, 16]),
        { ink: '#221c1a' },
      );
      return { c, spots: [] };
    }
    // 画的顶边挂着签，纸上写它的话
    g.save();
    g.beginPath();
    g.rect(px, top, pw, ph);
    g.clip();
    const spots = this.row(g, s, list, w - px - 13, top, w, h, pw * 0.62);
    g.restore();
    this.write(g, [[moment(s), px + 15, y + 25, 12.5]], { ink: '#855f25' });
    const L = letter(s, Date.now()),
      fs = [...L.body].length > 52 ? 14 : 16,
      lh = fs * 1.5,
      rows = this.wrap(g, L.body, pw - 30, fs, L.trail ? 2 : 3);
    this.write(
      g,
      rows.map((t, n) => [t, px + 15, y + 26 + lh * (n + 1), fs]),
      { ink: '#221c1a' },
    );
    if (L.trail && rows.length < 3) {
      const t = this.wrap(g, L.trail, pw - 74, 12, 1)[0];
      this.write(g, [[t, px + 15, y + sh - 15, 12]], { ink: '#7d6335' });
    }
    const a = 25;
    g.fillStyle = '#b8352a';
    g.beginPath();
    g.roundRect(px + pw - a - 13, y + sh - a - 11, a, a, 3);
    g.fill();
    g.fillStyle = '#fbf1e2';
    g.font = `700 16.5px ${SONG}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(SEAL[s.state] || '行', px + pw - a / 2 - 13, y + sh - a / 2 - 10.5);
    g.textAlign = 'left';
    return { c, spots };
  }
  wrap(g, t, w, fs, n) {
    g.font = `400 ${fs}px ${KAI}`;
    const out = [''];
    // 西文按词走，汉字一个个走，标点不放在行首
    for (const x of String(t).match(/[A-Za-z0-9_\-./:@#%+=&?]+|\s+|[^]/gu) || []) {
      const c = out[out.length - 1];
      if (g.measureText(c + x).width > w && c && !/^[，。、；：？！…”’）》\s]/.test(x)) {
        if (out.length === n) {
          out[n - 1] = c.replace(/.{1}$/u, '') + '…';
          return out;
        }
        out.push(x.trimStart());
      } else out[out.length - 1] += x;
    }
    return out;
  }
  // 三张一起印
  all(s, list, idle) {
    if (idle) this.idle = idle;
    return { small: this.small(s), medium: this.medium(s, list), large: this.large(s, list) };
  }
}
