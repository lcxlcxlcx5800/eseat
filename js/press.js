// 给小组件印画：照着会话此刻的样子，画小、中、大三张，存成图片挂到桌面和通知中心里。
// 图是死的，所以上面只写不会过时的话：几点几分到的站，而不是“七分钟前”。
import { Slips, CELL } from './slips.js';
import { letter, clockCn, SEAL } from './words.js';
import { hash } from './audio.js';
import { kit, dice } from './kits/index.js';
import { TYPE } from './type.js';
export const SIZE = { small: [170, 170], medium: [364, 170], large: [364, 382] };
const K = 2,
  Z = 1.24; // 签在屏幕上比画里略大，和名签架上一样
const need = (s) => s.state !== 'run';
// 一趟车现在怎么样，用钟点说
export const moment = (s, short) =>
  s.state === 'run'
    ? `${clockCn(s.turns[s.turns.length - 1]?.t0 || s.last)}发车`
    : `${clockCn(s.since)}${{ wait: '到站', ask: short ? '在问你' : '停下来问你', err: '红灯停车' }[s.state] || '收车'}`;
const sheet = ([w, h]) => {
  const c = Object.assign(document.createElement('canvas'), { width: w * K, height: h * K }),
    g = c.getContext('2d', { alpha: false, willReadFrequently: true }); // 要存成图片，画在内存里
  g.scale(K, K);
  g.imageSmoothingQuality = 'high';
  return [c, g];
};

export class Press {
  constructor({ scene, con, stitch, cloth }) {
    Object.assign(this, { scene, con, stitch, cloth, idle: ['线上没有车'] });
    this.paint = new Slips();
    if (scene) scene.flat = true; // 印出来的是死的，人用画好的那一张就够
  }
  // 窗外：裁出w×h的一块。撑伞的人、红灯笼要站在to那个位置，别被签挡住；moon是月亮可以待的那一段
  view(s, w, h, to, moon, say, hz) {
    const { scene, con } = this,
      H = h * 1.15,
      // 主角在整幅画的几分之几，以及画要多宽，裁出来才既有它、又没有左边那块站牌
      [px, min] = !s ? [0.5, w] : s.state === 'wait' ? [0.665, w * 0.5 + 340] : need(s) ? [0.435, w + 60] : [0.5, w],
      W = Math.max(min, (w - to) / (1 - px), to / px) + 4,
      x = px === 0.5 ? (W - w) / 2 : px * W - to,
      cut = { x: x / W, y: 0.11, w: w / W, h: h / H };
    // 别的线地平线低，小张的底下又横着一朵云：把地抬高一点，人才露得出来；月亮不动
    const up = scene.line && hz ? hz - scene.view.hz : 0;
    if (scene.line) [scene.hz, scene.W] = [scene.view.hz + up, 0];
    scene.resize(W, H, K, cut);
    scene.lens = { x: cut.x + cut.w * moon[0], w: cut.w * moon[1] };
    scene._sky();
    scene.my -= up * 0.6;
    if (s) {
      con.turn(s);
      scene.settle(); // 刚到站的，不画它进站的路上
    } else {
      con.cur = null;
      con.build(null);
      scene.fade = 1;
    }
    scene.glass?.clear();
    scene.haze = scene.hazeT = 0;
    scene.xia.wipe();
    if (say) scene.xia.say(...say);
    for (let i = 0, t = Date.now(); i < 50; i++) {
      con.frame(1 / 30, t);
      scene.step(1 / 30);
    }
    scene.render();
    return scene.photo();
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
      g.strokeStyle = kit().cord;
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
  // 纸上写几行字，[话, x, y, 字号]
  write(g, L, ink) {
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillStyle = g.strokeStyle = ink;
    for (const [t, x, y, px] of L) {
      g.font = `400 ${px}px ${TYPE}`;
      g.lineWidth = 0.16;
      g.fillText(t, x, y);
      g.strokeText(t, x, y);
    }
  }
  small(s) {
    const [w, h] = SIZE.small,
      [c, g] = sheet(SIZE.small),
      say = [[{ t: s ? moment(s, true) : this.idle[0], z: 12.5 }], { side: 'l', edge: 13, foot: 13, front: 1 }];
    g.drawImage(this.view(s, w, h, 117, [0.3, 0.7], say, 0.37), 0, 0, w, h);
    return { c, spots: s ? this.hang(g, [{ s }], [31], 0, w, h, 1.06) : [] };
  }
  medium(s, list) {
    const [w, h] = SIZE.medium,
      [c, g] = sheet(SIZE.medium),
      high = s?.state === 'wait', // 到站的画，人站在下面，字题到天上去，月亮让一让
      at = high ? { side: 'l', edge: 17, top: 14 } : { side: 'l', edge: 17, foot: 12, front: 1 };
    let L = this.idle.map((t, n) => ({ t, z: n ? 12 : 14.5 }));
    if (s) {
      const room = w * 0.53 - 40; // 右边一半挂签
      L = [
        ...this.wrap(g, letter(s, Date.now()).body, room, 14, 2).map((t) => ({ t, z: 14 })),
        { t: moment(s), z: 11.5, a: 0.86 },
      ];
    }
    g.drawImage(this.view(s, w, h, 112, high ? [2, 1] : [0, 0.55], [L, at]), 0, 0, w, h);
    return { c, spots: s ? this.row(g, s, list, w - 15, 0, w, h, w * 0.47) : [] };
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
  // 大的那张就是一幅立轴：上面是画，下面一张纸写着它的话
  large(s, list) {
    const [w, h] = SIZE.large,
      [c, g] = sheet(SIZE.large),
      px = 15,
      top = 15,
      ph = 206,
      sh = 124;
    const T = kit(),
      M = T.mount;
    // 裱布
    if (M) this._bolt(g, w, h, M.tile);
    else this._indigo(g, w, h);
    const frame = (x, y, W, H) => {
      const [a, b, c] = M?.frame || ['#a5803f', '#0f1a39', '#c7a25e'];
      g.fillStyle = a;
      g.fillRect(x - 6, y - 6, W + 12, H + 12);
      g.fillStyle = b;
      g.fillRect(x - 5, y - 5, W + 10, H + 10);
      g.fillStyle = c;
      g.fillRect(x - 1, y - 1, W + 2, H + 2);
    };
    const pw = w - px * 2;
    frame(px, top, pw, ph);
    g.drawImage(this.view(s, pw, ph, 92, [0, 0.55]), px, top, pw, ph);
    const y = top + ph + 11;
    frame(px, y, pw, sh);
    const P = g.createLinearGradient(0, y, 0, y + sh),
      Q = T.sheet;
    Q.bg.forEach((c, i) => P.addColorStop([0, 0.6, 1][i], c));
    g.fillStyle = P;
    g.fillRect(px, y, pw, sh);
    g.save();
    g.beginPath();
    g.rect(px, y, pw, sh);
    g.clip();
    g.translate(px, y);
    g.scale(0.5, 0.5);
    Q.fleck?.(g, pw * 2, sh * 2, dice('立轴'));
    g.restore();
    if (!s) {
      this.write(
        g,
        this.idle.map((t, n) => [t, px + 15, y + 34 + n * 25, 16]),
        Q.ink,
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
    this.write(g, [[moment(s), px + 15, y + 25, 12.5]], Q.when);
    const L = letter(s, Date.now()),
      fs = [...L.body].length > 52 ? 14 : 16,
      lh = fs * 1.5,
      rows = this.wrap(g, L.body, pw - 30, fs, L.trail ? 2 : 3);
    this.write(
      g,
      rows.map((t, n) => [t, px + 15, y + 26 + lh * (n + 1), fs]),
      Q.ink,
    );
    if (L.trail && rows.length < 3) {
      const t = this.wrap(g, L.trail, pw - 74, 12, 1)[0];
      this.write(g, [[t, px + 15, y + sh - 15, 12]], Q.trail);
    }
    const a = 25,
      zi = SEAL[s.state] || '行',
      zx = px + pw - a / 2 - 13,
      zy = y + sh - a / 2 - 10.4 + a * (T.sealDrop || 0);
    T.seal(g, px + pw - a - 13, y + sh - a - 11, a);
    g.fillStyle = g.strokeStyle = T.sealInk;
    g.font = `400 ${a * (T.sealFont || 0.76)}px ${TYPE}`;
    g.lineWidth = 0.62;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(zi, zx, zy);
    g.strokeText(zi, zx, zy);
    g.textAlign = 'left';
    return { c, spots };
  }
  // 别的线：用那条线的帘子布来裱
  _bolt(g, w, h, tile) {
    if (this.cloth) {
      const p = g.createPattern(this.cloth, 'repeat'),
        k = tile / this.cloth.width;
      p.setTransform(new DOMMatrix().translate(w / 2 - tile / 2, 0).scale(k));
      g.fillStyle = p;
      g.fillRect(0, 0, w, h);
    }
    const G = g.createLinearGradient(0, 0, w, 0);
    G.addColorStop(0, 'rgba(0,0,0,.24)');
    G.addColorStop(0.07, 'rgba(0,0,0,0)');
    G.addColorStop(0.93, 'rgba(0,0,0,0)');
    G.addColorStop(1, 'rgba(0,0,0,.24)');
    g.fillStyle = G;
    g.fillRect(0, 0, w, h);
  }
  // 靛青布上金线绣：日本那条线的裱布
  _indigo(g, w, h) {
    const B = g.createLinearGradient(0, 0, 0, h);
    B.addColorStop(0, '#17264d');
    B.addColorStop(0.45, '#101b3b');
    B.addColorStop(1, '#14214a');
    g.fillStyle = B;
    g.fillRect(0, 0, w, h);
    if (!this.stitch) return;
    const t = Object.assign(document.createElement('canvas'), { width: w * K, height: h * K }),
      q = t.getContext('2d', { willReadFrequently: true }),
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
  wrap(g, t, w, fs, n) {
    g.font = `400 ${fs}px ${TYPE}`;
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
