// 窗外的世界。风景按种子和里程生成，前进后退看到的都是同一片地；发生过的事钉在各自的里程上。
import MAP from './atlasmap.js';
import { palette, flat } from './palette.js';
import * as GLSL from './shaders.js';
const { VS_FULL, VS_SPR, VS_ROW } = GLSL;
import { Glass, Drops } from './glass.js';
import { Plates } from './plates.js';
import NEAR, { LAKE } from './near.js';
import { Cloud } from './cloud.js';
import { TYPE } from './type.js';
import { Slips, CELL } from './slips.js';
import { Act } from './act.js';

const P = 20480,
  F = 0.8,
  AH = 0.52,
  HC = 7.6, // 坐在车里，眼睛离地多高
  HF = 1.72,
  CH = 240,
  MAXI = 2800,
  STRIDE = 20,
  NB = 512,
  STEP = 10,
  WIRE = { z: 21.5, gap: 48 }, // 路边的电线：离轨道多远，隔多少米一根杆
  // 铺满整块屏幕时换一套取景：退远一点看，屏幕越大退得越远。村子和日月小下去，山还是那么高；
  // 地平线放低，多露一些天，最近的屋子也不至于落到程序坞后面
  FAR = { a: 0.64, high: 1.3, fuji: 1.05, foot: 0.13, drop: 0.075, moon: 1.35 };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mod = (a, n) => ((a % n) + n) % n;
const hash = (a, b = 0, c = 0) => {
  let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 - 58)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
};
const rng = (s) => {
  let a = s | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export function sunElevation(h, doy, lat = 35.2) {
  const r = Math.PI / 180,
    d = -23.44 * Math.cos((2 * Math.PI * (doy + 10)) / 365) * r,
    H = 15 * (h - 12) * r;
  return Math.asin(Math.sin(lat * r) * Math.sin(d) + Math.cos(lat * r) * Math.cos(d) * Math.cos(H)) / r;
}
const hoursOf = (d) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600,
  doyOf = (d) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5),
  darkAt = (e) => ss(1, -7, e); // 太阳多高，天就多黑
// d那一刻天有多黑：0是白天，1是夜里
export const nightAt = (d) => darkAt(sunElevation(hoursOf(d), doyOf(d)));
export const LIT = 0.35; // 天黑到几成，横卷上就点灯、放花火，不飞鹤了
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const seasonOf = (d) => {
  const m = d.getMonth();
  return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
};
const img = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('图没读到 ' + u));
    i.src = u;
  });
export const HORIZON = 0.405;
// 素材比画面细几倍，合缩掉几级；差一点点就满一级的，也算一级
const fine = (r, k = 0.1) => Math.max(0, Math.min(3, Math.floor(Math.log2(Math.max(r, 1e-3)) + k)));
let GRAIN = {}; // 眼下这条线的料子
const HOUSE = ['ga', 'gb', 'gc', 'gd', 'ge', 'ma', 'mb'];
// 编好的着色器和顶点，叫它笔。歇着的时候画都还掉，笔留在显卡里：没多大，重新编却要等
const PROG = ['pBG', 'pSP', 'pST', 'pFX', 'pWX', 'pPO', 'pXI', 'pRO'],
  PENS = [...PROG, 'vF', 'vS', 'inst', 'bI', 'plates', 'mt'];

export class Scene {
  // by：同一条线上歇着的那一扇，画都还了，笔还在，接过来就能画
  constructor(canvas, o = {}) {
    this.cv = canvas;
    const gl = (this.gl =
      o.by?.gl ||
      canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false, // 一层层按远近画，用不着深度，省下一整块
        powerPreference: 'low-power',
        preserveDrawingBuffer: !!o.keep,
      }));
    if (!gl) throw new Error('no webgl2');
    // 走哪条线：不给就是日本。别的线各有各的素材、着色、配色和沿途的摆法（js/lines/）
    this.line = o.line || null;
    this.base = o.base || this.line?.base || 'art/';
    this.view = this.line?.view || {};
    this.t = 0;
    this.fade = 1;
    this.flash = 0;
    this.rain = this.rainT = 0;
    this.snowing = this.snowingT = 0;
    this.cover = this.coverT = 1;
    this.cloud = this.cloudT = 0.4;
    this.haze = this.hazeT = 0;
    this.ra = 0;
    this.gray = 0;
    this.moon = 0.5;
    this.fujiA = 0;
    this.fujiX = -0.2;
    this.fujiOn = false;
    this.fly = [];
    this.fw = [];
    this.ox = [0, 0, 0, 0];
    this.oy = [0, 0, 0, 0];
    this.lit = 0;
    this.leave = 0;
    this.tex = {};
    this.sy = [1, 1, 1];
    this.plate = null; // 眼下这副版：多细、什么季节、每样东西在哪儿
    this.raw = o.raw; // 不压，只在比对的时候用
    this.least = o.least || 0; // 版至少印多细
    this.hz = o.horizon || this.view.hz || 0.372;
    this.vista = false; // 铺满整块屏幕
    this.brow = 0; // 立轴的画，上头让纸挤掉几成
    this.hc = HC;
    this.lake = null; // 走了好几轮的横卷：站高了看，地上是一片湖
    this.lx = o.lantern || 0.435; // 红灯笼的柱子停在画面横向的什么位置
    this.pt = [0.5, 0.4, 0.5];
    this.ptT = null;
    this.gd = 1;
    this.lf = 0;
    this.world(o.seed || 7);
    if (o.by) for (const k of PENS) this[k] = o.by[k];
    else this._pens();
    this._gl();
    this.setClock(o.date || new Date());
  }
  // ── 世界 ──
  world(seed, cam = 0) {
    if (this.lake) this.rise();
    this.seed = seed;
    this.cam = cam;
    this.off = 0;
    this.v = 13;
    this.vT = 13;
    this.mode = 'run';
    this.goal = null;
    this.ev = [];
    this.seas = [];
    this.tuns = [];
    this.sta = null;
    this.sig = null;
    this.man = this.man2 = null;
    this.then = null;
    this.act?.reset();
    this.chunks = new Map();
    this.bx = null;
    this.trains = [];
    this.haze = this.hazeT = 0;
    this.rain = this.rainT = 0;
    this.fujiOn = false;
    this.fujiA = 0;
    this.fw = [];
    this.bay = null;
    this.plain = false;
    this.still = null;
    this.showers = null;
    this.fujiHold = false;
    this.scr0 = [(hash(seed, 1) % 1000) / 1000, (hash(seed, 2) % 1000) / 1000];
    this.leave = 0;
    this.wait = 0;
    if (this.glass) this.glass.clear();
    this.xia?.wipe();
    if (this.drops) this.drops.resize(this.drops.w, this.drops.h);
  }
  // 站高一层看：眼睛抬到hc米，地平线跟着往上（hz），地上铺一片湖。不给就坐回车里。
  // map是湖的样子，w格宽h格高，横是画面，竖是离地平线多远（取对数，从top起，一共管span）：水里大过.5，岸上小于.5
  rise(o = null) {
    const gl = this.gl;
    if (this.tLk) gl.deleteTexture(this.tLk);
    this.tLk = null;
    this.hz0 ??= this.hz; // 坐着的时候地平线在哪儿
    this.hz = o ? o.hz : this.hz0;
    this.hc = o ? o.hc : HC;
    this.lake = o;
    this.yh = this._yh;
    if (o) this.keen = true; // 横卷收起来才作罢，一卷一卷翻的时候就不用来回重印
    if (!o) {
      this.hz0 = undefined;
      return void this._sky(); // 月亮回到它自己的高度
    }
    this.tLk = this._tx();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, o.w, o.h, 0, gl.RED, gl.FLOAT, o.map);
    o.map = null; // 进了显卡就不留着
  }
  // 地平线在画面多高
  get _yh() {
    return this.vista ? FAR.foot * this.A + FAR.drop : AH * this.hz;
  }
  n1(x, s) {
    const i = Math.floor(x),
      f = x - i,
      u = f * f * (3 - 2 * f),
      a = hash(i, s, this.seed) / 4294967296,
      b = hash(i + 1, s, this.seed) / 4294967296;
    return a + (b - a) * u;
  }
  bio(x) {
    let s = 0;
    for (const q of this.seas)
      s = Math.max(s, ss(q.a, q.a + 170, x) * (q.b === Infinity ? 1 : 1 - ss(q.b, q.b + 170, x)));
    const t = ss(0.56, 0.7, this.n1(x / 620, 11)),
      f = ss(0.52, 0.66, this.n1(x / 540 + 9, 12)) * (1 - t);
    return { s, t: t * (1 - s), f: f * (1 - s) };
  }
  get x() {
    return this.cam + this.off;
  }
  // 横卷里的海湾按画面位置定：返回这一处岸线有多远
  _shore(px) {
    const B = this.bay;
    return B ? 5200 - 5142 * ss(0.1, 0.6, 0.575 * (1 - ss(B.w * 0.5, B.w, Math.abs(px - B.px)))) : 5200;
  }
  // 每240米一段，段内由种子决定；离开视野就丢，回来还是原样
  _chunk(L, k) {
    const key = L * 100000 + k;
    let c = this.chunks.get(key);
    if (c) return c;
    const R = rng(hash(k, L + 3, this.seed)),
      a = k * CH,
      o = [],
      rr = (p, q) => p + (q - p) * R(),
      pk = (A) => A[Math.floor(R() * A.length)],
      W = this.winter,
      put = (n, x, z, p) => {
        const i = this._it(n, x, z, p);
        if (i) o.push(i);
      },
      B = this.bio(a + CH / 2);
    if (this.line?.world) {
      this.line.world({
        L,
        k,
        a,
        R,
        rr,
        pk,
        put,
        B,
        W,
        CH,
        sn: snAt,
        bio: (x) => this.bio(x),
        season: this.season,
        scene: this,
      });
      this.chunks.set(key, o);
      return o;
    }
    const house = (x, z, p) => put(pk(HOUSE), x, z, { hs: 1, ac: 4, sd: R(), fl: R() < 0.5, sc: rr(0.68, 0.86), ...p }),
      ced = (x, z, p) => put('ced' + (1 + Math.floor(R() * 5)), x, z, { fl: R() < 0.5, sc: rr(0.62, 1), ...p }),
      leaf = (x, z, p) =>
        W
          ? put('bare' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.25), ...p })
          : put('leaf' + (1 + Math.floor(R() * 4)), x, z, {
              fl: R() < 0.5,
              sc: rr(0.8, 1.3),
              ac: this._leaf(R()),
              ...p,
            }),
      pine = (x, z, p) => put('pine' + (1 + Math.floor(R() * 4)), x, z, { fl: R() < 0.5, sc: rr(0.9, 1.4), ...p }),
      grove = (x, z, p) => put('grove' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.15), ...p });
    if (L === 0) {
      for (let i = 0; i < 3; i++)
        if (R() < 0.42 + B.f * 0.5) grove(a + ((i + R()) * CH) / 3, rr(560, 880), { sc: rr(0.9, 1.5) });
      if (B.t > 0.3) for (let i = 0; i < 4; i++) house(a + R() * CH, rr(420, 640));
    } else if (L === 1) {
      const n = B.f > 0.4 ? 4 : R() < 0.55 ? 1 : 0;
      for (let i = 0; i < n; i++) grove(a + ((i + R()) * CH) / Math.max(1, n), rr(280, 400));
      if (B.t > 0.3) for (let i = 0; i < 3; i++) house(a + R() * CH, rr(230, 330));
    } else if (L === 2) {
      if (B.t > 0.3) {
        const n = 2 + Math.floor(R() * 2),
          c0 = a + rr(40, 120);
        for (let i = 0; i < n; i++) {
          const z = rr(140, 205);
          house(c0 + i * rr(30, 44), z);
          if (R() < 0.5) ced(c0 + i * 38 + rr(12, 20), z + 9);
        }
      } else if (B.f > 0.4) {
        for (let i = 0; i < 3; i++) grove(a + (i + R()) * 80, rr(170, 220), { sc: rr(0.66, 0.9) });
      } else if (R() < 0.8) {
        const c0 = a + R() * CH,
          z = rr(140, 210),
          n = 1 + Math.floor(R() * 4.6);
        for (let i = 0; i < n; i++) ced(c0 + rr(-9, 9) * (1 + i * 0.3), z + rr(-8, 8));
        if (R() < 0.3) house(c0 + rr(16, 26), z - 5);
      }
    } else if (L === 3) {
      if (B.t > 0.3) {
        const n = 1 + Math.floor(R() * 2),
          c0 = a + rr(30, 150);
        for (let i = 0; i < n; i++) {
          const z = rr(92, 126);
          house(c0 + i * rr(34, 50), z);
          if (R() < 0.6) leaf(c0 + i * 40 + rr(13, 19), z - 4);
        }
      } else if (B.f > 0.4) {
        const c0 = a + R() * CH;
        for (let i = 0; i < 4; i++) ced(c0 + i * rr(6, 12), rr(100, 125));
      } else if (R() < 0.74) (R() < 0.5 ? leaf : pine)(a + R() * CH, rr(84, 122));
    } else if (L === 4) {
      const r = R();
      if (B.f > 0.45) {
        for (let i = 0; i < 2; i++) ced(a + R() * CH, rr(56, 76));
      } else if (r < 0.26) pine(a + R() * CH, rr(54, 74));
      else if (r < 0.48) leaf(a + R() * CH, rr(54, 74));
      else if (r < 0.56) put('torii', a + R() * CH, rr(64, 78), { fl: R() < 0.5 });
    } else if (L === 5) {
      if (R() < (B.f > 0.45 ? 0.55 : 0.1)) ced(a + R() * CH, rr(30, 42), { sc: rr(0.62, 0.82) });
      for (let i = 0; i < 3; i++)
        if (R() < 0.6)
          put('grs' + (1 + Math.floor(R() * 2)), a + R() * CH, rr(19, 27), {
            fl: R() < 0.5,
            sc: rr(0.9, 1.5),
            ac: W ? 0 : 3,
          });
    } else if (L === 6)
      for (let i = 0; i < 3; i++)
        if (R() < 0.45)
          put('grs' + (1 + Math.floor(R() * 2)), a + R() * CH, rr(12.6, 16), {
            fl: R() < 0.5,
            sc: rr(0.8, 1.2),
            y: -0.9,
            ac: W ? 0 : 3,
          });
    if (!W && this.season !== 'summer' && L > 1 && L < 5) {
      const n = Math.floor(R() * [3.4, 3.2, 1.6][L - 2]),
        c0 = a + R() * CH,
        z = [rr(150, 200), rr(88, 120), rr(56, 74)][L - 2];
      for (let i = 0; i < n; i++) leaf(c0 + i * rr(9, 15) * (L === 2 ? 1.5 : 1), z + rr(-6, 6));
    } // 春天的花、秋天的叶，成片才好看
    this.chunks.set(key, o);
    return o;
  }
  _leaf(r) {
    return this.season === 'spring' ? (r < 0.86 ? 1 : 2) : this.season === 'autumn' ? (r < 0.72 ? 1 : 2) : 2;
  }
  _it(name, x, z, p = {}) {
    const m = this._map[name]; // 多高多宽照这一季的原图：换季的时候，新的版还没印好
    if (!m) return null;
    const s = p.sc || 1;
    return {
      name,
      x,
      z,
      y: (p.y || 0) + m[7] * s,
      w: m[4] * s,
      h: m[5] * s,
      cx: m[6] * s,
      m,
      fl: p.fl ? 1 : 0,
      ac: p.ac ?? this.line?.tone?.(name, hash(Math.round(x * 5), Math.round(z), 9) / 4294967296, this) ?? 0,
      hs: p.hs || 0,
      sd: p.sd ?? 0.5,
      k: p.k || 0,
      a: p.a ?? 1,
      rot: 0,
      li: p.li ?? 1,
      tint: p.tint || null,
      nf: p.nf ?? (p.sea ? 0.62 : 0),
      born: p.born,
      sea: p.sea || 0,
      dry: p.dry || 0,
      vx: p.vx || 0,
      st: p.st || 0,
      lb: p.lb,
      sc: s,
    };
  }

  // 图集里每样东西在哪儿。版印好了，位置以版上的为准
  get map() {
    return this.plate?.map || this._map;
  }
  get _map() {
    return this.line ? this.line.map : MAP[this.winter ? 'w' : 'g'];
  }

  // ── GL ──
  _prog(vs, fs, n) {
    const gl = this.gl,
      sh = (t, s) => {
        const x = gl.createShader(t);
        gl.shaderSource(x, s);
        gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(n + ': ' + gl.getShaderInfoLog(x));
        return x;
      },
      p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ': ' + gl.getProgramInfoLog(p));
    const u = {},
      c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < c; i++) {
      const a = gl.getActiveUniform(p, i),
        nm = a.name.replace('[0]', '');
      u[nm] = gl.getUniformLocation(p, a.name);
    }
    return { p, u };
  }
  _tx(o = {}) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    const q = (a, b) => gl.texParameteri(gl.TEXTURE_2D, a, b);
    q(gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    q(gl.TEXTURE_WRAP_T, o.rep === 2 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    q(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    q(gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    if (o.mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  _put(t, src, pm, mip) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, t);
    const mx = this.mt || (this.mt = gl.getParameter(gl.MAX_TEXTURE_SIZE)),
      sw = src.naturalWidth || src.width;
    if (sw > mx) {
      const k = mx / sw,
        c = document.createElement('canvas');
      c.width = mx;
      c.height = Math.round((src.naturalHeight || src.height) * k);
      c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
      src = c;
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pm);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  }
  _pens() {
    const gl = this.gl,
      G = { ...GLSL, ...this.line?.shaders };
    this.pBG = this._prog(VS_FULL, G.FS_BG, '远景');
    this.pSP = this._prog(VS_SPR, G.FS_SPR, '景物');
    this.pST = this._prog(VS_FULL, G.FS_STA, '月台');
    this.pFX = this._prog(VS_FULL, G.FS_FX, '隧道');
    this.pWX = this._prog(VS_FULL, G.FS_WX, '天气');
    this.pPO = this._prog(VS_FULL, G.FS_POST, '玻璃');
    this.pXI = this._prog(VS_FULL, G.FS_XIA, '霞');
    this.pRO = this._prog(VS_ROW, G.FS_ROW, '题字');
    const q = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, q);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vF = gl.createVertexArray();
    gl.bindVertexArray(this.vF);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vS = gl.createVertexArray();
    gl.bindVertexArray(this.vS);
    gl.bindBuffer(gl.ARRAY_BUFFER, q);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inst = new Float32Array(MAXI * STRIDE);
    this.bI = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bI);
    gl.bufferData(gl.ARRAY_BUFFER, this.inst.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(1 + i);
      gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(1 + i, 1);
    }
    gl.bindVertexArray(null);
    this.plates = new Plates(gl, this.vF, this.raw);
  }
  _gl() {
    const gl = this.gl;
    this.tN = this._tx({ rep: 2, mip: 1 });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, waves());
    gl.generateMipmap(gl.TEXTURE_2D);
    this.tB = this._tx();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NB, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.bioB = new Uint8Array(NB * 4);
    this.tMd = this._tx({ rep: 2 }); // 料子本身的纹理：石版的砂目、木板的木纹、画布上的油彩……
    if (this.line?.medium) {
      const m = (GRAIN.of === this.line ? GRAIN : (GRAIN = { of: this.line, m: this.line.medium() })).m; // 算一张要两三百毫秒，歇过再醒就不重算
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.d);
    }
    this.tO = this._tx(); // 空的一张。站牌、名签、水珠、倒影、云上的字，用到了才开，闲下来就收，平时拿它顶着
    this.used = {};
    this.slips = new Slips();
    this.tS = this._tx({ mip: 1 });
    this.fb = gl.createFramebuffer();
    this.drops = new Drops();
    this.glass = new Glass();
    this.xia = new Cloud();
  }
  // 临时要用的一张：没有就开，记下什么时候用的
  _hold(n, o) {
    this.used[n] = this.t;
    return (this[n] ||= this._tx(o));
  }
  // 二十秒没用着的，收掉
  _tidy() {
    const st = this.sta && (this.mode !== 'run' || Math.abs(this.x - this.sta.s) < 90); // 站还在眼前
    // 往回拖，又看见那一站了：牌子重新写，人重新请来
    if (st && this.signI && !this.tSg && this.signT) {
      this.sign(this.signT);
      this._cast();
    }
    if (Math.abs(this.t - (this._td ?? -99)) < 4) return;
    this._td = this.t;
    if (st) this.used.tSg = this.actAt = this.t;
    if (this.act && !this.act.busy && Math.abs(this.t - this.actAt) > 20) this.act = this.act.quit();
    for (const n in this.used) {
      if (!this[n] || Math.abs(this.t - this.used[n]) < 20) continue;
      this.gl.deleteTexture(this[n]);
      this[n] = null;
      if (n === 'tRf') this.glass.free();
      if (n === 'tD') this.drops.free();
      if (n === 'tSl') this.slips.free();
    }
    if (this.tex.fuji && !(this.fujiA > 0.003) && Math.abs(this.t - (this._pt0 ?? this.t)) > 20) {
      this.gl.deleteTexture(this.tex.fuji);
      this.tex.fuji = null;
    }
  }
  // 这扇窗不要了：显卡里的东西一样样还回去。只把上下文关掉的话，它们要等到下一回垃圾回收才真放掉。
  // rest：只是歇一歇，画都还掉，笔留着，再醒的时候新的那一扇接过去用
  quit(rest) {
    const gl = this.gl,
      y = this.tiny;
    this.ready = false;
    this.gone = true;
    clearTimeout(this._rt);
    this.act = this.act?.quit();
    if (!gl.isContextLost()) {
      this.cv.width = this.cv.height = 1; // 画布自己也占着两三张
      for (const t of [
        ...['far', 'hill', 'fuji', 'atlas'].map((k) => this.tex[k]),
        ...['tN', 'tB', 'tMd', 'tO', 'tS', 'tSg', 'tSl', 'tD', 'tRf', 'tXi', 'tLk'].map((k) => this[k]),
      ])
        if (t) gl.deleteTexture(t);
      gl.deleteFramebuffer(this.fb);
      if (y) {
        // 它还牵着整张画，不撤掉，那张画就还不回去
        gl.deleteFramebuffer(y.from);
        gl.deleteFramebuffer(y.to);
        gl.deleteRenderbuffer(y.rb);
        gl.deleteSync(y.sync);
      }
      if (this.flag?.f) gl.deleteSync(this.flag.f);
      if (!rest)
        for (const o of [...PROG.map((k) => this[k]), ...Object.values(this.plates?.p || {})]) gl.deleteProgram(o?.p);
      if (rest) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.clear(gl.COLOR_BUFFER_BIT); // 交一张小的上去，屏幕才肯放下原来那张大的
      }
      gl.finish();
      if (!rest) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.glass.free();
    this.drops.free();
    this.slips.free();
  }
  // 眼下要一副什么样的版：画面高的一个单位合多少像素，什么季节
  get _want() {
    const L = this.line;
    return {
      d: Math.max(this.least, this.H ? this.H / this.A : 2400),
      high: this.high || 1,
      s: L ? (L.leaf ? L.leaf(this) : this.winter ? 1 : 0) : this.winter ? 'w' : 'g',
      keen: !!this.keen,
    };
  }
  // 图集里的一样东西，照这副版的细法要缩几级。湖近岸的人家比车窗外头的大，keen：连它们也要看得清
  _cut(n, { d, keen }) {
    const id = this.line?.id || 'fuji',
      k = fine(1e4 / (NEAR[id][n] || 6) / d),
      m = keen && LAKE[id][n];
    return m ? Math.min(k, fine(1e4 / m / d, 0.26)) : k;
  }
  // 湖近岸的那几样，a这副版比b粗吗
  _rough(a, b) {
    return Object.keys(LAKE[this.line?.id || 'fuji']).some((n) => this._cut(n, a) > this._cut(n, b));
  }
  // 素材读进来，照眼下的大小和季节制成版，原图就放掉
  async load() {
    const w = this._want,
      L = this.line,
      gl = this.gl,
      p = this.plate,
      keep = p && p.sd === w.d && p.sh === w.high, // 只换了季节，山不用重印
      N = [...(keep ? [] : ['far', 'hill']), L ? 'atlas' : 'atlas_' + w.s, ...(L ? ['aux'] : [])];
    this.due = (this.due || 0) + 1; // 有几回正等着图
    const I = await Promise.all(N.map((n) => img(this.base + n + '.webp'))).finally(() => this.due--),
      now = this._want;
    if (this.gone || gl.isContextLost()) return;
    if (now.s !== w.s) return this.loading; // 等图的时候又换了季节，那一回会接着印
    if (!keep) {
      this._strip('far', I.shift(), 0, now);
      this._strip('hill', I.shift(), 1, now);
      if (this.tex.fuji) this.peak(1);
    }
    const a = this.plates.sheet(I[0], I[1], this._map, (n) => this._cut(n, now), L ? w.s : 1);
    if (this.tex.atlas) gl.deleteTexture(this.tex.atlas);
    this.tex.atlas = a.t;
    // sd、sh：山那几张是照多细印的。等图的时候窗又换了大小，山就还是原来那副，得另外记着，好回头重印
    this.plate = {
      ...now,
      sd: keep ? p.sd : now.d,
      sh: keep ? p.sh : now.high,
      keen: this._rough({ d: now.d }, now), // 近岸的那几样有没有真多留
      map: a.map,
      W: a.W,
      H: a.H,
      bytes: a.bytes,
    };
    this.ready = true;
    this.act?.load().catch((e) => console.warn(e));
  }
  // 三张长条各有多宽，和着色器里写的一样
  _strip(n, im, i, w) {
    const span = (this.view.span || [1.905, 1.744, 1.08])[i] * w.high * (i === 2 && w.high > 1 ? FAR.fuji : 1),
      r = this.plates.strip(im, fine(im.naturalWidth / span / w.d), i < 2);
    if (this.tex[n]) this.gl.deleteTexture(this.tex[n]);
    this.tex[n] = r.t;
    this.sy[i] = r.y;
    (this.tex.size ||= {})[n] = r.bytes;
  }
  // 主峰平时不出来：要它的时候才印，隐下去就放掉
  peak(again) {
    this._pt0 = this.t;
    if (this.tex.fuji && !again) return Promise.resolve();
    return (this._pk ||= img(this.base + 'fuji.webp')
      .then((im) => this.gone || this.gl.isContextLost() || this._strip('fuji', im, 2, this._want))
      .catch((e) => console.warn(e))
      .finally(() => (this._pk = null)));
  }
  // 画布换了大小：比版上的细，就重印一副；粗得不多，将就着用。now：湖近岸的人家要是不够细，这就印，有人等着看
  _refit(now) {
    const p = this.plate,
      w = this._want,
      fits = (d, high) => w.d <= d * 1.02 && w.d > d * 0.55 && w.high === high;
    if (!p) return;
    const soft = w.keen && this._rough(p, w);
    if (fits(p.d, p.high) && fits(p.sd, p.sh) && !soft && (w.keen || !p.keen)) return; // 横卷收起来了，多留的也不留
    clearTimeout(this._rt);
    const go = () => (this.loading = this.load().catch((e) => console.warn(e)));
    if (!now || !soft) this._rt = setTimeout(go, 60);
    else if (!this.due) go(); // 正等着图的那一回，图到了会照那时候的样子印
  }
  // cut：只要画面里的一块（立轴的画心是竖的），按整幅取景，画布只留那一块
  resize(w, h, dpr = 1, cut = null) {
    this.sz = [w, h, dpr, cut];
    const W = Math.max(2, Math.round(w * dpr)),
      H = Math.max(2, Math.round(h * dpr)),
      c = cut
        ? [Math.round(W * cut.x), Math.round(H * (1 - cut.y - cut.h)), Math.round(W * cut.w), Math.round(H * cut.h)]
        : [0, 0, W, H];
    if (W === this.W && H === this.H && String(c) === String(this.cut) && this.vista === this._v) return;
    const gl = this.gl;
    this.cut = c;
    if (!!cut !== !!this.lens || this.vista !== this._v) {
      this.lens = cut;
      if (this.hours !== undefined) this._sky();
    }
    this._v = this.vista;
    this.W = W;
    this.H = H;
    this.cv.width = c[2];
    this.cv.height = c[3];
    const far = this.vista;
    this.A = far ? Math.max(clamp(FAR.a * (h / 956) ** 0.4, 0.6, 0.86), (0.62 * h) / w) : AH;
    this.high = far ? FAR.high : 1;
    this.XR = (W / H) * this.A;
    this.yh = this._yh;
    if (!this._sheet()) throw new Error('fbo');
    const dw = Math.min(660, Math.round(W * 0.62));
    this.drops.resize(dw, Math.round((dw * H) / W));
    this.glass.resize(H / W);
    this.xia.size(w, h, dpr, this.XR, cut);
    if (this.tSg && this.signT && this.slim !== this._slim) this.sign(this.signT);
    this._refit();
  }
  // 照眼下的大小铺一张画纸
  _sheet() {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tS);
    let ok = false;
    // 每种颜色十位，四个字节一个点：比八位的细，比半精度浮点省一半
    for (const [i, t] of [
      [gl.RGB10_A2, gl.UNSIGNED_INT_2_10_10_10_REV],
      [gl.RGBA8, gl.UNSIGNED_BYTE],
    ]) {
      gl.texImage2D(gl.TEXTURE_2D, 0, i, this.W, this.H, 0, gl.RGBA, t, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tS, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
        ok = true;
        break;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok;
  }
  // 给这一站留张影：画面里的一方[x, y, 宽, 高]（占几成，从左上角数起），另开一张纸照着细细画一遍，n个点见方。
  // 云、题字、凑到窗前的都不要，只留景和等着的人。屏幕上那张不动
  shoot([x, y, w, h], n) {
    const gl = this.gl,
      { W, H, cut, tS, fb, want } = this,
      z = n / (w * cut[2]);
    this.tS = this._tx({ mip: 1 });
    this.fb = gl.createFramebuffer();
    this.W = Math.round(W * z);
    this.H = Math.round(H * z);
    this.cut = [Math.round((cut[0] + x * cut[2]) * z), Math.round((cut[1] + (1 - y - h) * cut[3]) * z), n, n];
    const t = this._tx();
    this.out = gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let c = null;
    if (this._sheet()) {
      // 照相的往旁边挪了半步：正对着的地方，不许戳着一根电杆
      const at = this.at((cut[0] + (x + w / 2) * cut[2]) / W, WIRE.z) / WIRE.gap;
      this.bare = true;
      this.aside = (at - Math.floor(at) - 0.5) * WIRE.gap;
      this.want = false;
      this.render();
      c = this.photo(n, n);
      this.bare = false;
      this.aside = 0;
    }
    gl.deleteFramebuffer(this.out);
    gl.deleteFramebuffer(this.fb);
    gl.deleteTexture(t);
    gl.deleteTexture(this.tS);
    Object.assign(this, { W, H, cut, tS, fb, want, out: null });
    return c;
  }
  // 把刚画好的这一张取出来，小组件和存图用。没照成就是空。从显卡里一行行读，不拿WebGL画布直接往别的画布上画：macOS 27上那样得到的是空的
  photo(w = this.cv.width, h = this.cv.height) {
    const gl = this.gl,
      row = w * 4,
      d = new Uint8Array(row * h),
      c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
      g = c.getContext('2d', { alpha: false, willReadFrequently: true }),
      I = g.createImageData(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out || null);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // 显卡正好断了，读回来的全是零：画是不透明的，正中间那一点都没有，就是没照成。别把一张黑的当画存下来
    if (gl.isContextLost() || !d[((h >> 1) * w + (w >> 1)) * 4 + 3]) return null;
    for (let y = 0; y < h; y++) I.data.set(d.subarray((h - 1 - y) * row, (h - y) * row), y * row); // 显卡里是倒着放的
    g.putImageData(I, 0, 0);
    return c;
  }
  // 显卡那头还接不接得住：隔一会儿插一面小旗，看它举没举。好几秒还不举，就是断了又没报信：画照样往外送，那头一张也没画，还全堆在显存里。
  // 每一帧画完叫一回，一口气连画许多张的时候别叫：不让浏览器歇一下，旗子本来就举不起来
  stuck() {
    const gl = this.gl,
      t = performance.now(),
      b = (this.flag ||= { f: null, at: 0, look: 0, n: 0 });
    b.n++;
    if (t < b.look) return false;
    b.look = t + 1000;
    if (b.f) {
      if (gl.clientWaitSync(b.f, 0, 0) === gl.TIMEOUT_EXPIRED) return t - b.at > 8000 && b.n > 40; // 睡了一觉刚醒的不算，要真送出去过几十张
      gl.deleteSync(b.f);
    }
    b.f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    b.at = t;
    b.n = 0;
    return false;
  }
  // 画面缩成十几个像素，给窗里漏出来的光上色。这一帧画完顺手缩一份，过几帧再来取，不让显卡停下来等
  tint() {
    const gl = this.gl,
      p = this.tiny;
    let got = null;
    if (p?.sync) {
      if (gl.clientWaitSync(p.sync, 0, 0) === gl.TIMEOUT_EXPIRED) return got;
      gl.deleteSync(p.sync);
      p.sync = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.to);
      gl.readPixels(0, 0, p.w, p.h, gl.RGBA, gl.UNSIGNED_BYTE, p.d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      got = p;
    }
    this.want = true;
    return got;
  }
  _shrink() {
    const gl = this.gl,
      p = (this.tiny ||= { from: gl.createFramebuffer(), to: gl.createFramebuffer(), rb: gl.createRenderbuffer() }),
      k = Math.max(0, Math.round(Math.log2(this.W / 20))),
      w = Math.max(1, this.W >> k),
      h = Math.max(1, this.H >> k);
    if (w !== p.w || h !== p.h) {
      Object.assign(p, { w, h, d: new Uint8Array(w * h * 4) });
      gl.bindRenderbuffer(gl.RENDERBUFFER, p.rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, p.to);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, p.rb);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, p.from);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tS, k);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.to);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    p.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    this.want = false;
  }
  hw(z) {
    return (z * 0.5 * (this.XR || 1)) / F;
  }

  // ── 时辰、季节 ──
  setClock(d) {
    this.hours = hoursOf(d);
    this.doy = doyOf(d);
    const s = this.line?.season ? this.line.season(seasonOf(d), d) : seasonOf(d),
      had = this.season;
    if (s !== this.season) {
      const p = had === undefined ? null : this._want.s;
      this.season = s;
      if (p !== this._want.s) {
        this.ready = false;
        this.loading = this.load().catch((e) => {
          console.warn(e);
          this.lost = true;
        });
      }
      this.chunks.clear();
    }
    this.turn = Math.min(((d.getMonth() % 3) + d.getDate() / 31) / 3, 0.999); // 这一季过去几成：三、六、九、十二月是头一个月
    this.xmas = d.getMonth() === 11 && d.getDate() > 22 && d.getDate() < 27;
    this._sky();
  }
  get winter() {
    return this.season === 'winter';
  }
  _sky() {
    const h = this.hours,
      e = (this.elev = sunElevation(h, this.doy));
    this.pal = (this.line?.palette || palette)(this.season, e);
    this.night = darkAt(e);
    this.gd = 1 - ss(-2.6, -0.6, e);
    this.lf = ss(-2.2, 2.4, e) * (1 - ss(8, 16, e));
    const day = clamp((e + 2) / 30);
    this.sun = [
      this._in(h < 12 ? mix(0.2, 0.5, day) : mix(0.78, 0.5, day)),
      0.074 + Math.max(e, -6) * 0.0112,
      0.04,
      ss(-5, 1.5, e) * (1 - ss(9, 17, e)),
    ];
    const nh = mod(h - 16.5, 24) / 15;
    this.mx = this._in(nh < 1 ? mix(0.17, 0.83, nh) : mix(0.83, 0.17, (h - 7.5) / 9));
    this.my = (0.165 + 0.085 * Math.sin(Math.PI * clamp(nh, 0.08, 0.92))) * (this.vista ? FAR.moon : 1);
    this.mw = mix(0.86, 1, this.night);
    if (this.lake) this.my = Math.min(this.my, this.lake.moon); // 湖上湖里，两个月亮都要完整
  }

  // 只取一块画面时，日月也得落在那一块里
  _in(v) {
    const q = this.lens;
    return q ? q.x + q.w * (0.12 + (0.76 * (v - 0.17)) / 0.66) : v;
  }

  // 立轴的画让矮了，上头裁掉一截（brow，占这幅画的几成）。日月要是切剩不到一半，就整个让到画外去，不留一小牙
  _peep(y, r) {
    const q = this.lens;
    if (!q || !this.brow) return y;
    const top = this.A * (1 - q.y - q.h * this.brow);
    return y > top && y - r < top ? top + r * 1.1 : y;
  }

  // ── 会话里的事 ──
  at(px, z, c = this.cam) {
    return c - ((px - 0.5) * (this.XR || 1) * z) / F;
  } // 画面横坐标 → 里程
  edit(label, x) {
    const R = rng(hash(this.ev.length, 77, this.seed)),
      z = 98 + R() * 66,
      H = this.line?.houses || HOUSE,
      n = H[Math.floor(R() * H.length)],
      hw = this.hw(z);
    const it = this._it(n, x ?? this.cam + hw + 11, z, {
      hs: 2,
      ac: 4,
      sd: 0,
      fl: R() < 0.5,
      sc: 0.8 + R() * 0.14,
      born: x === undefined ? this.t : -99,
      lb: label,
    });
    this.ev.push(it);
    if (R() < 0.5) {
      const t = this._it(
        this.line
          ? this.line.trees[Math.floor(R() * this.line.trees.length)]
          : this.winter
            ? 'ced' + (1 + Math.floor(R() * 5))
            : 'leaf' + (1 + Math.floor(R() * 4)),
        it.x + 12 + R() * 6,
        z + 5,
        { sc: 0.7 + R() * 0.3, ac: this.line ? undefined : this.winter ? 0 : this._leaf(R()), fl: R() < 0.5 },
      );
      if (t) this.ev.push(t);
    }
    if (this.ev.length > 500) this.ev.splice(0, 60);
    return it;
  }
  tunnel(on) {
    const e = this.hw(3.3) + 0.9,
      T = this.tuns[this.tuns.length - 1];
    if (on && !(T && T.b === Infinity)) this.tuns.push({ a: this.cam + e, b: Infinity });
    else if (!on && T && T.b === Infinity) T.b = Math.max(this.cam + e, T.a + 34);
    if (this.tuns.length > 60) this.tuns.shift();
  }
  // 换了一条线：先在隧道里，过几秒才出去
  emerge(s = 2.6) {
    if (this.mode !== 'run') return;
    this.tuns.push({ a: this.x - 300, b: this.x + Math.max(this.v, 9) * s });
  }
  get wantTunnel() {
    const T = this.tuns[this.tuns.length - 1];
    return !!(T && T.b === Infinity);
  }
  _tun(x = this.x) {
    for (let i = this.tuns.length - 1; i >= 0; i--) {
      const T = this.tuns[i];
      if (T.a - x < 12 && T.b - x > -12) return T;
    }
    return null;
  }
  get inTunnel() {
    const T = this._tun();
    return T && T.a < this.x && T.b > this.x ? 1 : 0;
  }
  coast(on) {
    const S = this.seas[this.seas.length - 1];
    if (on) {
      if (S && S.b === Infinity) return;
      const a = this.cam + 60;
      this.seas.push({ a, b: Infinity });
      const R = rng(hash(this.seas.length, 5, this.seed));
      if (this.line?.coast) {
        this.line.coast({
          a,
          R,
          put: (n, x, z, p) => {
            const i = this._it(n, x, z, { sea: 1, ...p });
            if (i) this.ev.push(i);
          },
        });
        return;
      }
      for (let i = 0; i < 4; i++)
        this.ev.push(
          this._it('isle' + (1 + (R() < 0.5 ? 0 : 1)), a + 330 + i * 520 + R() * 260, 330 + R() * 330, {
            sea: 1,
            fl: R() < 0.5,
            sc: 1 + R() * 0.7,
          }),
        );
      this.ev.push(this._it('torii', a + 420, 128, { sea: 1, sc: 1.5, y: -1.4 }));
      for (let i = 0; i < 7; i++)
        this.ev.push(
          this._it(i % 3 === 1 ? 'boat' : 'sail', a + 260 + i * 300 + R() * 200, 170 + R() * 330, {
            sea: 1,
            fl: R() < 0.5,
            bob: R() * 6,
            sc: 1.1,
          }),
        );
      this.ev.push(this._it('light', a + 1050, 420, { sea: 1, sc: 1.5, y: 3 }));
    } else if (S && S.b === Infinity) S.b = this.cam + 90;
  }
  get sea() {
    const S = this.seas[this.seas.length - 1];
    return !!(S && S.b === Infinity);
  }
  meet() {
    const { z = 188, y = 1.6, n = 3 } = this.line?.meet || {},
      hw = this.hw(z);
    for (let i = 0; i < n; i++)
      this.trains.push(
        this._it(this.map.nose && (!i || i === n - 1) ? 'nose' : 'car', this.cam + hw + 16 + i * 19.2, z, {
          y,
          vx: -13,
          nf: 0.2,
          li: 1.15,
          fl: i > 0 && i === n - 1,
        }),
      );
  }
  bloom() {
    if (this.line?.bloom?.(this)) return;
    const n = this.night > 0.35 ? 3 : 0;
    for (let i = 0; i < n; i++)
      this.fw.push({
        t0: this.t + i * 0.85 + Math.random() * 0.2,
        px: 0.24 + Math.random() * 0.3 + i * 0.1,
        y: 0.15 + Math.random() * 0.06,
        s: 1e3 * Math.random(),
        n: 86,
        r: 0.08 + Math.random() * 0.035,
        c: [
          [1, 0.78, 0.46],
          [1, 0.52, 0.5],
          [0.62, 0.8, 1],
          [0.86, 0.66, 1],
        ][Math.floor(Math.random() * 4)],
      });
    if (!n) this.flock = { t0: this.t, px: 0.3 + Math.random() * 0.2 };
  }
  fuji(on = true) {
    if (on && !this.fujiOn) {
      this.fujiOn = true;
      this.fujiX = -0.12;
    } else if (!on) this.fujiOn = false;
  }
  // 人还在上车，车没起步，下一站就到了：等它开起来再进站，不然从站着一下子就成了跑着
  _later(f) {
    const w = this.mode === 'run' && this.leaving && this.v < 6 && this.act?.g >= 0;
    this.then = w ? f : null;
    return w;
  }
  arrive(o) {
    if (this._later(() => this.arrive(o))) return;
    if (o) this.sign(o);
    if (this.mode === 'stop' && this.sta) return;
    if (this.wantTunnel) this.tunnel(false);
    const a = 4.8,
      v = Math.max(this.v, 8),
      T = this._tun(this.cam),
      clear = T ? Math.max(0, T.b - this.cam) + 26 : 0,
      d = Math.max((v * v) / (2 * a) + 5, clear);
    this._clearStop();
    this.v = v;
    const s = this.cam + d;
    this.goal = s;
    this.dec = (v * v) / (2 * (d - 4));
    this.mode = 'brake';
    this._station(s);
    this.wait = 0;
    this.leave = 0;
  }
  _station(s) {
    const S = (n, px, z, p = {}) => {
      const i = this._it(n, this.at(px, z, s), z, { y: this.hc - HF, st: 1, nf: 1, ...p });
      if (i) this.ev.push(i);
      return i;
    };
    if (!this.tSg && this.signT) this.sign(this.signT);
    this.sta = { s, a: s - 40, b: s + 80, lamp: 0 };
    this.lampI = S('lamp', 0.815, 11.2, { ac: 4 });
    S('lamp', 0.055, 14.5, { ac: 4 });
    S('lamp', 1.62, 11.2, { ac: 4 });
    S('bench', 0.47, 16.5, { ac: 4 });
    this.man = S(this.winter && this._map.personc ? 'personc' : 'person', 0.665, 12.6, { ac: 5 });
    this.man2 = this.winter && !this.line ? S('person', 0.665, 12.59, { a: 0, ac: 5 }) : null;
    this.signI = {
      name: '#sign',
      x: this.at(0.262, 9.4, s),
      z: 9.4,
      y: this.hc - HF,
      w: 2.95,
      h: 2.43,
      cx: 0,
      fl: 0,
      k: 4,
      a: 1,
      rot: 0,
      st: 1,
      nf: 1,
      sd: 0,
      li: 1,
      ac: 0,
      hs: 0,
      sc: 1,
    };
    this.ev.push(this.signI);
    this._cast();
  }
  // 等着的人：进站的时候去取他那几片，一片片画
  // 横卷里、印给小组件的，用原来画好的那一张
  _cast() {
    this.actAt = this.t;
    if (!this.man || this.plain || this.flat) return;
    const a = (this.act ||= new Act(this, fine));
    a.reset();
    if (!a.ready && !a.busy)
      a.busy = a
        .load()
        .catch((e) => console.warn('等着的人没请来', e))
        .finally(() => (a.busy = null));
  }
  terminal(px) {
    const s = this.cam,
      z = 11.2;
    this._clearStop();
    this.sta = { s, a: this.at(px + 0.125, z, s), b: this.at(-0.4, z, s), lamp: 0, end: 1 };
    const S = (n, q, zz, p = {}) => {
      const i = this._it(n, this.at(q, zz, s), zz, { y: this.hc - HF, st: 1, nf: 1, ...p });
      if (i) this.ev.push(i);
      return i;
    };
    this.lampI = S('lamp', px + 0.04, 10.4, { ac: 4 });
    this.man = S(this.winter && this._map.personc ? 'personc' : 'person', px - 0.026, 9.8, { ac: 5 });
    this.man2 = this.winter && !this.line ? S('person', px - 0.026, 9.79, { a: 0, ac: 5 }) : null;
    this.leave = 0;
    this.wait = 70;
    this._cast();
  }
  halt() {
    if (this._later(() => this.halt())) return;
    if (this.mode === 'stop' && this.sig) return;
    if (this.wantTunnel) this.tunnel(false);
    const a = 4.8,
      v = Math.max(this.v, 7),
      T = this._tun(this.cam),
      clear = T ? Math.max(0, T.b - this.cam) + 20 : 0,
      d = Math.max((v * v) / (2 * a) + 3, clear);
    this._clearStop();
    this.v = v;
    this.goal = this.cam + d;
    this.dec = (v * v) / (2 * (d - 2));
    this.mode = 'brake';
    this.sig = this._it('sig', this.at(this.lx, 10.5, this.goal), 10.5, { y: this.hc - 3.9, st: 1, nf: 1, ac: 4 });
    this.lan = this._it('lan', this.sig.x + 0.74, 10.49, {
      y: this.hc - 3.9 + 3.54,
      st: 1,
      nf: 1,
      ac: 5,
      tint: this.line?.wait,
    });
    this.ev.push(this.sig, this.lan);
    this.wait = 0;
  } // 红灯：路边一盏写着“候”的红灯笼
  // 回了话，等着的人先收拾好上车。有人可等，才算
  board() {
    if (this.mode !== 'stop' || !this.man || !this.act?.ready || this.calm) return false;
    this.act.leave();
    return true;
  }
  // 画面上的一点，在不在等着的人跟前
  beside(u, v) {
    const m = this.man;
    return !!m && v > 0.4 && Math.abs(u - 0.5 - (0.8 * (this.x - m.x)) / m.z / this.XR) < 0.17;
  }
  // 正上着车，或者刚开走：先别把这一幅换掉
  get parting() {
    const g = this.act?.g ?? -1;
    return !!this.man && g >= 0 && g < (this.act.end ?? 9) + (this.act.play?.after ?? 1.5);
  }
  depart() {
    this.then = null;
    if (this.mode === 'run') return;
    this.mode = 'run';
    this.goal = null;
    this.leaving = true;
    this.leave = 0.001;
    if (this.man) this.act?.leave(); // 等着的人先上车
  }
  settle() {
    if (this.goal === null) return;
    this.cam = this.goal;
    this.v = 0;
    this.mode = 'stop';
  }
  _clearStop() {
    this.ev = this.ev.filter((o) => !o.st);
    this.sta = this.sig = this.lan = this.man = this.man2 = this.signI = this.lampI = null;
    this.act?.reset();
  }
  // 牌子在车窗、立轴里不到五百个点宽，显卡用的本来就是缩过一级的那份。先缩好了再交给它，画出来一样，省下三兆多
  get _slim() {
    return ((2.95 * F) / 9.4 / this.XR) * this.W <= 512;
  }
  sign(o) {
    this.signT = o;
    const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 844 });
    paintSign(c, o, this.line, this.season);
    const small = (this.slim = this._slim);
    let s = c;
    if (small) {
      s = Object.assign(document.createElement('canvas'), { width: 512, height: 422 });
      const g = s.getContext('2d', { willReadFrequently: true });
      g.imageSmoothingQuality = 'medium';
      g.drawImage(c, 0, 0, 512, 422);
    }
    this._put(this._hold('tSg', { mip: 1 }), s, 1, 1);
    this.gl.texParameterf(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAX_LOD, small ? 1.2 : 2.2);
    s.width = s.height = c.width = c.height = 1;
  }

  // ── 每帧 ──
  step(dt) {
    dt = Math.min(dt, 0.1);
    this.t += dt;
    if (this.mode === 'run') {
      const a = this.leaving && this.v < 9 ? 1.5 : 3.6;
      if (!this.leaving || this.leave > 0.55) this.v += clamp(this.vT - this.v, -a * dt, a * dt);
      if (this.v > 9) this.leaving = false;
      if (this.then && this.v >= 6) {
        const f = this.then;
        this.then = null;
        f();
      }
    } else if (this.mode === 'brake') {
      const rem = this.goal - this.cam;
      if (rem < 0.01) {
        this.v = 0;
        this.cam = this.goal;
        this.mode = 'stop';
        this.onstop && this.onstop();
      } else
        this.v = Math.min(this.v, Math.max(Math.sqrt(2 * this.dec * rem) * (rem < 4 ? 0.62 + 0.095 * rem : 1), 0.14));
      if (this.v * dt > rem && rem > 0) this.v = rem / dt;
    }
    const d = this.v * dt,
      x0 = this.x;
    this.cam += d;
    this.act?.step(dt);
    if (this.leave > 0 && !(this.man && this.act?.holds))
      this.leave = Math.min(1, Math.max(this.leave, this.act?.g >= 0 ? 0.3 : 0) + dt * 0.75);
    if (this.mode === 'stop') this.wait += dt;
    const dv = this.x - (this.px ?? this.x);
    this.px = this.x;
    this.vv = Math.abs(dv) / Math.max(dt, 1e-3);
    void x0;
    const Z = [8.5, 16, 29, 54];
    for (let i = 0; i < 4; i++) {
      this.ox[i] = mod(this.ox[i] + (clamp(dv, -4, 4) * F) / Z[i], 1000);
      this.oy[i] = mod(this.oy[i] + ((dt * (this.v < 2 ? 0.62 : 1.0) * F) / Z[i]) * 1.35, 1000);
    }
    const ap = (k, r) => {
      this[k] += clamp(this[k + 'T'] - this[k], -dt * r, dt * r);
    };
    ap('rain', 0.2);
    ap('snowing', 0.1);
    ap('cover', 0.04);
    ap('cloud', 0.05);
    ap('haze', this.hazeT > this.haze ? 0.03 : 0.7);
    if (!this.fujiHold && (this.fujiOn || this.fujiA > 0.003)) {
      this.fujiA = clamp(this.fujiA + (this.fujiOn ? dt / 7 : -dt / 9));
      this.fujiX += dt * (0.0045 + this.v * 0.00034);
      if (this.fujiX > 1.22) this.fujiOn = false;
    }
    {
      const T = this.ptT,
        k = 1 - Math.exp(-dt * (T ? 7 : 0.9)),
        a = T || [(0.5 + 0.42 * Math.sin(this.t * 0.13)) * this.XR, 0.33 + 0.09 * Math.sin(this.t * 0.19 + 1), 0.62];
      for (let i = 0; i < 3; i++) this.pt[i] += (a[i] - this.pt[i]) * k;
    }
    const tn = this.inTunnel;
    if (this._pt && !tn) this.flash = this.winter ? 0.8 : 0.66;
    this._pt = tn;
    this.flash = Math.max(0, this.flash - dt * 0.85 * (0.35 + this.flash));
    for (const o of this.trains) o.x += o.vx * dt;
    this.trains = this.trains.filter((o) => o.x > this.cam - 170);
    this.fw = this.fw.filter((f) => f.hold || this.t - f.t0 < (f.life || 4.4));
    if (this.flock && this.t - this.flock.t0 > 9) this.flock = null;
    this.drops.step(dt, this.rain, this.v, tn || (this.sta && Math.abs(this.x - this.sta.s) < 0));
    this.xia.step(dt);
  }
  _bio() {
    const c = Math.floor(this.x / STEP),
      k = c + ':' + this.seas.length + ':' + (this.seas[this.seas.length - 1]?.b ?? 0);
    if (k === this._bk) return;
    this._bk = k;
    this.bx = (c - NB / 2) * STEP;
    const b = this.bioB;
    for (let i = 0; i < NB; i++) {
      const q = this.bio(this.bx + (i + 0.5) * STEP);
      b[i * 4] = q.s * 255;
      b[i * 4 + 1] = q.t * 255;
      b[i * 4 + 2] = q.f * 255;
      b[i * 4 + 3] = 255;
    }
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tB);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
  }
  _u(p) {
    const gl = this.gl,
      u = p.u;
    gl.useProgram(p.p);
    const f = (n, ...v) => {
      const l = u[n];
      if (l) gl['uniform' + v.length + 'f'](l, ...v);
    };
    f('uA', this.A);
    f('uXR', this.XR);
    f('uYh', this.yh);
    f('uF', F);
    f('uHc', this.hc);
    f('uT', this.t % 3600);
    f('uNight', this.night);
    f('uGd', this.gd);
    f('uLeaf', this.lf);
    f('uPt', this.pt[0], this.pt[1], this.pt[2]);
    f('uPix', this.A / this.H, Math.min(4, Math.max(1, (this.dpr0 || 1) * 1)));
    f(
      'uSn',
      this.winter ? this.cover : 0,
      +(this.season === 'spring'),
      +(this.season === 'autumn'),
      SEASONS.indexOf(this.season) + this.turn,
    );
    if (u.K) gl.uniform3fv(u.K, this.K);
    if (u.uMd) {
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, this.tMd);
      gl.uniform1i(u.uMd, 7);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tN);
    if (u.uN) gl.uniform1i(u.uN, 0);
    if (u.uLq) {
      const o = this.lake;
      f('uLq', o ? 1 : 0, o ? o.top : 0, o ? 1 / o.span : 1, this.hc / HC);
      this._b(p, 'uLk', this.tLk || this.tO, 6);
    }
    return f;
  }
  _b(p, n, t, i, k) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(k ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t);
    if (p.u[n]) gl.uniform1i(p.u[n], i);
  }
  render() {
    const gl = this.gl;
    if (!this.W || !this.ready) return;
    const wet = Math.max(this.rain, this.snowing * 0.35),
      pal = this.pal.map((c, i) => {
        if (wet < 0.01 || (this.line ? this.line.dry?.has(i) : i > 16 && i !== 19)) return c;
        const l = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15,
          k = this.rain * 0.22 + this.snowing * 0.05;
        return c.map((v) => mix(v, l, k) * (1 - this.rain * 0.1));
      });
    this.K = flat(pal);
    if (this.fujiA > 0.003) this.peak();
    this._bio();
    const x = this.x,
      W = this.winter,
      XR0 = this.XR;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.viewport(0, 0, this.W, this.H);
    if (this.box) {
      // 只有这一块露在外面，别处不必重画；一旦露出来，看到的是上一帧
      const [x, y, w, h] = this.box;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(
        Math.floor(x * this.W),
        Math.floor((1 - y - h) * this.H),
        Math.ceil(w * this.W),
        Math.ceil(h * this.H),
      );
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vF);
    let f = this._u(this.pBG);
    f('uCam', mod(x, P));
    f('uBx', mod(x, P) - (x - this.bx), 1 / (NB * STEP));
    f('uScr', mod(this.scr0[0] + x / 52000, 1), mod(this.scr0[1] + x / 4600, 1), mod(x / 90000 + this.t * 0.00045, 1));
    f('uCl', clamp(this.cloud + this.rain * 0.5 + this.snowing * 0.2));
    f('uEl', this.elev);
    f('uMt', this.high);
    this.line?.uniforms?.(f, this);
    f('uLf', this.lf);
    f('uStar', this.gd * (1 - this.rain * 0.8));
    f('uWet', this.season === 'spring' ? 0.85 : this.season === 'summer' ? 0.1 : this.season === 'autumn' ? 0.06 : 0);
    f(
      'uMo',
      this.mx * XR0,
      this._peep(this.yh + this.my, 0.034),
      this.moon,
      this.mw * (1 - this.rain * 0.75) * (1 - (this.night < 0.3 ? 0.35 * wet : 0.2 * wet)),
    );
    const sun = this._peep(this.yh + this.sun[1], this.sun[2]);
    f('uSu', this.sun[0] * XR0, sun, this.sun[2], this.sun[3] * (1 - wet * 0.8));
    f(
      'uFu',
      this.fujiX * XR0,
      this.tex.fuji ? ss(0, 1, this.fujiA) * (1 - this.rain * 0.6) : 0,
      ((this.vista ? FAR.fuji : 1) / this.high) * (this.lake ? (this.A - this.yh) / (this.A - AH * this.hz0) : 1), // 站高了天就矮一截，主峰跟着收一点，峰顶才不出画
      { winter: 0.1, spring: 0.34, summer: 0.86, autumn: 0.55 }[this.season],
    );
    f('uBay', this.bay ? this.bay.px * XR0 : 0, this.bay ? this.bay.w * XR0 : 0, this.seed % 7);
    if (this.lake) this._glint(this.pBG.u);
    this._b(this.pBG, 'uBio', this.tB, 1);
    f('uSy', ...this.sy);
    this._b(this.pBG, 'uFarT', this.tex.far, 2, 1);
    this._b(this.pBG, 'uHillT', this.tex.hill, 3, 1);
    this._b(this.pBG, 'uFujiT', this.tex.fuji || this.tex.far, 4, 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const L = this._collect(x),
      st = this.sta && Math.abs(x - this.sta.s) < 90 ? this.sta : null;
    const T = this._tun(x);
    this._draw(L.filter((o) => o.z > 20));
    if (!this.plain) this._wires(x);
    if (!T && !this.bare) this._xia(0);
    if (!this.bare) this._mail();
    const on = st ? ss(0.1, 0.5, this.night + 0.25) : 0;
    const XR = this.XR,
      lh = this.lampI
        ? [XR * 0.5 - (F * (this.lampI.x - x + 0.62)) / this.lampI.z, this.yh + (F * (3.2 - HF)) / this.lampI.z]
        : [0, 0],
      act = this.man && this.act?.ready ? this.act : null,
      mp = this.man ? this.man.x - x : 0,
      ma = this.man ? (act ? 1 : 1 - ss(0.05, 0.5, this.leave)) : 0;
    if (this.snowing > 0.01 || this.rain > 0.01 || this.petal || this.showers?.length) {
      gl.bindVertexArray(this.vF);
      f = this._u(this.pWX);
      f('uOx', ...this.ox);
      f('uOy', ...this.oy);
      f('uSnowing', this.snowing);
      f('uRain', this.rain);
      f('uStr', (Math.min(this.v, 40) * F) / 9 / 46);
      f('uPetal', this.petal || 0);
      {
        const q = this.showers || [];
        f('uSh', ...[0, 1, 2, 3].map((i) => (q[i] === undefined ? -9 : q[i] * XR0)));
        f('uShY', ...[0, 1, 2, 3].map((i) => this.lake?.rain?.[i] ?? -1)); // 雨只下到那处村子
        f('uRain', q.length ? 0.95 : this.rain);
      }
      f('uLm', lh[0], lh[1], on, 0);
      {
        const A = this._acc()[1],
          v = this.season === 'autumn' ? 2 : 1;
        f('uPc', ...(this.line?.petal?.(this) || [0, 1, 2].map((i) => mix(A[v * 3 + i], 1, 0.15))));
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (st) {
      gl.bindVertexArray(this.vF);
      f = this._u(this.pST);
      f('uSt', st.a - x, st.b - x, this.lampI.x - x + 0.62, 0.2 + 0.8 * on);
      f('uSp', mp, this.man ? this.man.z : 12, ma * (1 - ss(20, 150, this.wait)), ma);
      f('uGo', act?.w || 0, act?.out ? 0 : 1, ...(act?.mate || [0, 0]));
      f('uCov', W ? this.cover : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const near = L.filter((o) => o.z <= 20 && !(act && o === this.man2)),
      i = act ? near.indexOf(this.man) : -1;
    if (i < 0) this._draw(near);
    else {
      this._draw(near.slice(0, i));
      this._quads(act.draw(this.man), 900, 0.3, act.tex);
      this._draw(near.slice(i + 1));
    }
    if (!this.bare) {
      if (!T) this._xia(1);
      if (this.haze > 0.004) this._ring();
      if (!T) this._front();
    }
    if (T) {
      gl.bindVertexArray(this.vF);
      f = this._u(this.pFX);
      f('uTun', T.a - x, Math.min(T.b - x, 200), 1, mod(x - T.a, 2500));
      const a0 = T.a - x;
      f('uTun', a0 < -60 ? -60 : a0, Math.min(T.b - x, 200), 1, a0 < -60 ? mod(-60 - a0, 2500) : 0);
      f('uSpd', Math.min(this.vv ?? this.v, 60) / 46);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // 隧道里，云是黑漆上的金莳绘，不论外面几点
      const K = this.K,
        g = this.gd;
      this.K = this.lac ||= flat(this.line ? this.line.palette(this.season, -20) : palette('winter', -20));
      this.gd = 1;
      this._xia();
      this.K = K;
      this.gd = g;
      this._front();
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out || null);
    gl.disable(gl.BLEND);
    gl.viewport(-this.cut[0], -this.cut[1], this.W, this.H);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.tS);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (this.drops.dirty) {
      this._put(this._hold('tD'), this.drops.c, 1);
      this.drops.dirty = false;
    }
    const G = this.glass;
    if (G.rd) {
      this._put(this._hold('tRf'), G.rc);
      G.rd = false;
    } else if (this.ra > 0.004) this.used.tRf = this.t;
    gl.bindVertexArray(this.vF);
    f = this._u(this.pPO);
    this._b(this.pPO, 'uS', this.tS, 1);
    this._b(this.pPO, 'uD', this.tD || this.tO, 2);
    this._b(this.pPO, 'uRf', (G.on && this.tRf) || this.tO, 3);
    f('uDrop', this.drops.live ? 1 : 0);
    f('uFade', this.fade);
    f('uFlash', this.flash * 0.92);
    f('uRa', this.ra);
    f('uGy', this.gray);
    {
      const T = this._tun(this.x); // 整个在隧道里了
      f('uIn', T ? ss(2.5, 6, this.x - T.a) * ss(2.5, 6, T.b - this.x) : 0);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (this.want) this._shrink();
    this._tidy();
  }
  // 花火映在湖里
  _glint(u) {
    const gl = this.gl,
      a = new Float32Array(32),
      c = new Float32Array(24);
    this.lake.glow.slice(0, 8).forEach((f, i) => {
      a.set([f.px * this.XR, f.y * 0.62, f.r * 1.25, f.al], i * 4);
      c.set(f.c, i * 3);
    });
    if (u.uFw) gl.uniform4fv(u.uFw, a);
    if (u.uFc) gl.uniform3fv(u.uFc, c);
    // 雨云画在天上的线路要知道哪几处在下雨
    const q = this.showers || [];
    if (u.uSh) gl.uniform4f(u.uSh, ...[0, 1, 2, 3].map((i) => (q[i] === undefined ? -9 : q[i] * this.XR)));
    if (u.uShY) gl.uniform4f(u.uShY, ...[0, 1, 2, 3].map((i) => this.lake.rain?.[i] ?? -1));
  }
  // 霞和云上的字：遮住电线和远山，近处的树、灯、雪都从它前面过
  _xia(front) {
    // front：1只画最前面的，0只画后面的，不写就都画
    const X = this.xia,
      gl = this.gl;
    if (X.rows.length || X.past) this.used.tXi = this.t;
    if (X.reset && !X.fresh.length) {
      if (this.tXi) gl.deleteTexture(this.tXi);
      this.tXi = null;
    } else if (X.fresh.length) {
      if (!this.tXi) X.reset = true;
      gl.bindTexture(gl.TEXTURE_2D, this._hold('tXi'));
      if (X.reset) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, X.c.width, X.tall, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const r of X.fresh) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r.slot * X.rh, gl.RGBA, gl.UNSIGNED_BYTE, r.im);
      X.reset = false;
      X.fresh = [];
    }
    for (const Y of [X.past, X]) {
      if (!Y?.on || (front !== undefined && !!Y.front !== !!front)) continue;
      const B = Y.bands;
      if (!B.length) continue;
      gl.bindVertexArray(this.vF);
      let f = this._u(this.pXI);
      this._bands(B);
      f('uPx', this.A / this.H);
      f('uE', ...Y.ends);
      f('uSo', Y.solid ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      f = this._u(this.pRO);
      this._b(this.pRO, 'uTx', this.tXi || this.tO, 1);
      f('uEm', 0, 0);
      for (const r of Y.rows) {
        const q = Y.quad(r);
        f('uR', ...q.at);
        f('uM', ...q.map);
        f('uG', ...q.g);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      const P = Y.nib;
      if (P) {
        f('uR', ...P.at);
        f('uEm', P.a, P.t);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
  }
  // 停站久了，云慢慢围上来，只留出中间等着的人，像古画里那样；车一开，云就散开
  _ring() {
    const B = this.xia.ring(this.haze, this.t);
    if (!B.length) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vF);
    const f = this._u(this.pXI);
    this._bands(B);
    f('uPx', this.A / this.H);
    f('uE', 0, 0.001, -9, 0.1);
    f('uSo', 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  _bands(B) {
    const gl = this.gl,
      b = (this.xb ||= new Float32Array(96)),
      c = (this.xc ||= new Float32Array(96)),
      n = Math.min(24, B.length);
    for (let i = 0; i < n; i++) {
      b.set(B[i].slice(0, 4), i * 4);
      c.set(B[i].slice(4), i * 4);
    }
    gl.uniform4fv(this.pXI.u.uB, b);
    gl.uniform4fv(this.pXI.u.uC, c);
    gl.uniform1i(this.pXI.u.uNb, n);
  }
  // 电线在画面这个横坐标上有多高；这一段没有电线就是null
  wire(sx) {
    const { z, gap: G } = WIRE,
      X = this.x + ((this.XR * 0.5 - sx) * z) / F,
      k = Math.floor(X / G);
    if (this.plain || this.bio(k * G).s >= 0.3 || this.bio((k + 1) * G).s >= 0.3) return null;
    const sag = 1.05 + 0.25 * ((hash(k, 3, this.seed) % 100) / 100),
      u = ((X - k * G) / G) * 2 - 1;
    return this.yh + (F * (4.28 - sag * (1 - u * u))) / z;
  }
  // 寄信：字散成金粉，落到电线上，顺着电线走了
  mail() {
    const X = this.xia,
      g = X.grains(460);
    if (!g.length) return;
    const m = Math.max(...X.bars.map((b) => b.x)) * X.px,
      x = clamp(m - 0.02, 0.3, this.XR * 0.7);
    for (const r of X.rows) r.out0 ||= X.t - 0.14;
    // 每一粒：从哪儿起，第几个走，落在线上哪一处，飘多高，多大
    this.letter = {
      t0: this.t,
      g: g.map(([a, b, q]) => [
        a,
        b,
        q * 0.46 + Math.random() * 0.1,
        x + Math.random() * 0.15,
        Math.random(),
        Math.random(),
      ]),
    };
  }
  _mail() {
    const M = this.letter,
      e = this.t - (M?.t0 ?? 0);
    if (!M) return;
    if (e > 3.4) {
      this.letter = null;
      return;
    }
    const I = this.inst,
      z = 60,
      q = z / F,
      gd = this.gd > 0.5,
      R = this.pal[22],
      U = 1 / 620,
      V = 0.66, // 在线上跑多快
      up = (x) => this.wire(x) ?? this.yh + 0.17 + x * 0.12; // 没有电线的地方，就往天上去
    let n = 0;
    const put = (x, y, s, a) => {
      if (n >= MAXI) return;
      const i = n++ * STRIDE,
        c = gd ? [1, 0.87, 0.58] : R;
      I.fill(0, i, i + STRIDE);
      I.set([-(x - this.XR * 0.5) * q, z, this.hc + (y - this.yh - s / 2) * q, s * q, s * q], i);
      I[i + 10] = 3;
      I.set([c[0], c[1], c[2], a, 1, 0, 0, gd ? 0.3 : 1], i + 12);
    };
    for (const [x0, y0, d, x1, h, r] of M.g) {
      const T = 0.78 + h * 0.16,
        u = (e - d) / T;
      if (u < 0) continue;
      let x,
        y,
        a = 1;
      if (u < 1) {
        // 先往上一扬，再顺着线的方向滑上去
        const b = u * u * (3 - 2 * u),
          k = u * u * u - u * u,
          w = Math.sin(u * Math.PI);
        x = x0 + (x1 - x0) * b + k * V * T + w * (r - 0.5) * 0.03;
        y = y0 + (up(x1) - y0) * b + w * (0.02 + (h - 0.4) * 0.055) * (1 - u * 0.4);
        a = ss(0, 0.14, u);
      } else {
        const g = (e - d - T) * V;
        x = x1 + g;
        y = up(x) + (h - 0.5) * 0.003 * (1 - ss(0, 0.25, g));
        a = 1 - 0.35 * h;
      }
      if (x > this.XR + 0.02) continue;
      const s = (1.25 + r ** 3 * 2.6) * U;
      put(x, y, s, a);
      if (r > 0.94) put(x, y, s * 4.2, a * (gd ? 0.34 : 0.1));
    }
    this._quads(n, 900, 0.3);
  }
  // 花叶的颜色：1主色 2配色 3草 5朱（伞、鹤顶）
  _acc() {
    const p = this.pal,
      N = this.night,
      k = (c, m) => c.map((v) => v * m),
      R = p[22];
    let a = [p[15], p[16]],
      b = a,
      g = [p[7], p[8]];
    if (this.season === 'autumn') b = [k([0.7, 0.47, 0.13], mix(1, 0.72, N)), k([0.95, 0.76, 0.3], mix(1, 0.82, N))];
    else if (this.season === 'spring')
      b = [k([0.42, 0.56, 0.36], mix(1, 0.52, N)), k([0.74, 0.82, 0.56], mix(1, 0.62, N))];
    const z = [0, 0, 0],
      r = [k(R, 0.66), R.map((v) => Math.min(1, v * 1.08))];
    return [flat([z, a[0], b[0], g[0], z, r[0]]), flat([z, a[1], b[1], g[1], z, r[1]])];
  }
  _collect(x) {
    const L = [],
      Z1 = [880, 420, 230, 130, 78, 44, 17],
      add = (o) => {
        const hw = this.hw(o.z) + o.w * 0.6 + Math.abs(o.cx) + 2;
        const dx = o.x - x;
        if (dx < hw && dx > -hw) L.push(o);
      };
    // 湖边长什么、立什么，全由这一趟说了算，沿途的不要
    for (let l = this.lake ? 7 : 0; l < 7; l++) {
      const hw = this.hw(Z1[l]) + 26,
        a = Math.floor((x - hw) / CH),
        b = Math.floor((x + hw) / CH);
      for (let k = a; k <= b; k++) for (const o of this._chunk(l, k)) add(o);
    }
    if (this.chunks.size > 260) {
      for (const [k, v] of this.chunks) {
        if (this.chunks.size < 160) break;
        if (!v.length || Math.abs(v[0].x - x) > 1500) this.chunks.delete(k);
      }
    }
    for (const o of this.ev) add(o);
    for (const o of this.trains) add(o);
    return L.sort((a, b) => b.z - a.z);
  }
  _draw(L) {
    const gl = this.gl,
      I = this.inst,
      x = this.x,
      N = this.night,
      lamp = this.pal[20],
      M = this.map;
    let n = 0;
    const send = () => {
      this._quads(
        n,
        mix(1150, 330, N) * (1 - this.rain * 0.35) * (1 - this.snowing * 0.22),
        0.3 + 0.3 * N + this.rain * 0.2,
      );
      n = 0;
    };
    const put = (dx, z, y, w, h, m, fl, kind, sd, r, g, b, e, al, rot, ac, nf) => {
      if (n >= MAXI) send(); // 一趟装不下，先画掉这一批
      const i = n++ * STRIDE;
      I[i] = dx;
      I[i + 1] = z;
      I[i + 2] = y;
      I[i + 3] = w;
      I[i + 4] = h;
      I[i + 5] = m ? m[0] : 0;
      I[i + 6] = m ? m[1] : 0;
      I[i + 7] = m ? m[2] : 1;
      I[i + 8] = m ? m[3] : 1;
      I[i + 9] = fl;
      I[i + 10] = kind;
      I[i + 11] = sd;
      I[i + 12] = r;
      I[i + 13] = g;
      I[i + 14] = b;
      I[i + 15] = e;
      I[i + 16] = al;
      I[i + 17] = rot;
      I[i + 18] = ac;
      I[i + 19] = nf;
    };
    const h = this.hours,
      late =
        N < 0.05
          ? 0
          : h > 16 && h < 22
            ? 0.86
            : h >= 22
              ? mix(0.86, 0.42, (h - 22) / 2)
              : h < 5
                ? mix(0.42, 0.16, h / 4)
                : 0.6,
      far = L.length && L[0].z > 20;
    for (const o of L) {
      const dx = o.x - x;
      let al = o.a;
      if (this.plain && o.hs === 1) continue;
      if (this.lake) {
        // 摆的时候就看好了哪儿是水、哪儿是岸
      } else if (this.bay && !o.st) {
        const e = this._shore(0.5 - (F * dx) / o.z / this.XR);
        if (o.sea ? o.z < e : o.z > e - 6) continue;
      } else if (!o.st) {
        const s = this.bio(x + dx * Math.min(1, 300 / o.z)).s;
        al *= o.sea ? ss(0.5, 0.9, s) : o.z > (this.line ? 43 : 60) ? 1 - ss(0.22, 0.5, s) : 1;
        if (al < 0.02) continue;
      }
      if (o.k === 4) {
        put(dx, o.z, o.y, o.w, o.h, null, 0, 4, 0, 1, 1, 1, 0, al, 0, 5, 1);
        continue;
      }
      const cx = o.fl ? -o.cx : o.cx,
        px = 0.5 - (F * dx) / o.z / this.XR;
      let li = 0;
      if (o.hs) {
        const on = o.hs === 2 ? 1 : o.sd < late ? 1 : 0;
        let k = on;
        if (o.hs === 2 && o.born > -50) k = ss(0.1, 0.24, px);
        li = k * mix(0.2, 1, N) * (o.hs === 2 ? 1.12 : 0.95);
      } else li = o.li * mix(o === this.lan && this.line?.wait ? 1 : 0.55, 1, N); // “候”那盏灯白天也点着
      const tc = o.tint || lamp;
      let rot = 0,
        ox = 0;
      if (o === this.man || o === this.man2) {
        rot = 0.01 * Math.sin(this.t * 0.83);
        al *= 1 - ss(0.05, 0.5, this.leave);
        if (o === this.man2) al *= ss(45, 110, this.wait);
        ox = 0;
      }
      if (o === this.lan) {
        rot =
          0.03 * Math.sin(this.t * 1.25) +
          0.016 * Math.sin(this.t * 2.1 + 1) +
          0.16 * Math.exp(-this.wait * 0.55) * Math.sin(this.t * 2.9);
        ox = -Math.sin(rot) * o.h;
      }
      if (o.bob !== undefined) rot = 0.02 * Math.sin(this.t * 0.7 + o.bob);
      const y = o.y + (o.sea && (o.name === 'boat' || o.name === 'sail') ? Math.sin(this.t * 0.9 + o.x) * 0.1 : 0);
      if (N > 0.12 && o.hs && li > 0.05 && o.z < 420)
        put(
          dx - cx,
          o.z - 0.2,
          -2.2,
          o.w * 1.35,
          5.2,
          null,
          0,
          3,
          0,
          lamp[0],
          lamp[1] * 0.86,
          lamp[2] * 0.72,
          0.34 * li * N * al,
          1,
          0,
          0,
          0,
        );
      if (this.lake && !o.st && N > 0.05 && li > 0.05 && (o.hs === 2 || o.name === 'car')) {
        // 窗里的灯落在湖里，拉成一道；对岸的隔着水，亮成一小团
        const [w, hh, y1] = o.hs ? [0.5, 1.9, 0] : [0.9, 2.6, 1];
        put(
          dx - cx,
          o.z - 0.3,
          -o.h * hh - y1,
          o.w * w,
          o.h * hh,
          null,
          0,
          5,
          0,
          1,
          0.72,
          0.38,
          0.95 * li * N,
          al,
          0,
          0,
          1,
        );
        if (o.z > 300)
          put(
            dx - cx,
            o.z - 0.4,
            o.y - 3,
            o.w * 1.1,
            o.h + 3,
            null,
            0,
            3,
            0,
            1,
            0.72,
            0.4,
            0.42 * li * N * al,
            1,
            0,
            0,
            0,
          );
      }
      if (o.sea || (!o.st && o.z > 60 && (this.lake ? !o.dry : o.z < 240))) {
        const b = !o.sea && this.line?.shore && this.bio(o.x);
        put(
          dx - cx + ox,
          o.z + 0.2,
          y,
          o.w,
          o.h * (o.sea ? 1 : 1.04),
          M[o.name],
          o.fl,
          6,
          o.sd,
          tc[0],
          tc[1],
          tc[2],
          li * 1.15,
          al,
          0,
          o.sea ? 9 : b ? Math.max(b.t, b.f * 0.8) : o.ac,
          o.nf,
        );
      }
      put(dx - cx + ox, o.z, y, o.w, o.h, M[o.name], o.fl, 0, o.sd, tc[0], tc[1], tc[2], li, al, rot, o.ac, o.nf);
      if (o.hs === 2 && N < 0.8 && o.z < 260) {
        const c = this.pal[3],
          f = this.pal[14],
          s = (1 - N) * al * 0.8;
        for (let i = 0; i < 14; i++) {
          const u = mod(this.t * 0.06 + i / 14 + o.sd + o.x * 0.013, 1),
            w = 1.2 + u * 5.4;
          put(
            dx - cx - 0.16 * o.w + u * u * 6 + Math.sin(u * 6.5 + this.t * 0.4 + o.x) * u * 1.3,
            o.z - 0.3,
            o.y + o.h * 0.95 + u * 15 - w / 2,
            w,
            w,
            null,
            0,
            3,
            0,
            mix(c[0], f[0], 0.6),
            mix(c[1], f[1], 0.6),
            mix(c[2], f[2], 0.6),
            s * Math.pow(1 - u, 1.3) * ss(0, 0.1, u),
            1,
            0,
            0,
            1,
          );
        }
      } // 白天看不出灯，就升一缕炊烟
      if (o === this.lan) {
        const g = 0.9 + 0.1 * Math.sin(this.t * 1.7) * Math.sin(this.t * 0.9 + 1),
          q = mix(this.line?.wait ? 0.52 : 0.3, 1, N),
          X0 = dx + ox * 0.5,
          Y0 = o.y + 0.96;
        put(X0, o.z - 0.02, Y0 - 0.62, 1.24, 1.24, null, 0, 3, 0, 1, 0.46, 0.18, 0.62 * g * q, 1, 0, 0, 0);
        put(X0, o.z - 0.03, Y0 - 1.9, 3.8, 3.8, null, 0, 3, 0, 1, 0.2, 0.1, 0.46 * g * q, 1, 0, 0, 0);
        put(X0, o.z + 8, this.hc - 12.2, 24, 6, null, 0, 3, 0, 1, 0.22, 0.12, 0.22 * g * N, 1, 0, 0, 0);
      }
      if (o.name === 'lamp' && N > 0.1) {
        const bx = dx + 0.62 * o.sc,
          by = o.y + 3.19 * o.sc,
          q = 0.5 + 0.5 * N;
        put(
          bx,
          o.z - 0.02,
          by - 3.15,
          3.0,
          3.15,
          null,
          0,
          5,
          0,
          lamp[0],
          lamp[1] * 0.94,
          lamp[2] * 0.84,
          0.2 * q,
          1,
          0,
          0,
          0,
        );
        put(
          bx,
          o.z - 0.03,
          by - 1.15,
          2.3,
          2.3,
          null,
          0,
          3,
          0,
          lamp[0],
          lamp[1] * 0.92,
          lamp[2] * 0.78,
          0.42 * q,
          1,
          0,
          0,
          0,
        );
        put(bx, o.z - 0.04, by - 0.24, 0.48, 0.48, null, 0, 3, 0, 1, 0.93, 0.78, 0.75 * q, 1, 0, 0, 0);
      }
      if (o.name === 'light') {
        const s = this.lake ? 0.25 : Math.pow(Math.max(0, Math.cos(this.t * 0.7)), 24);
        put(
          dx - cx,
          o.z - 1,
          this.lake ? o.y + o.h * 0.88 - 13 : o.y + o.h * 0.72,
          26,
          26,
          null,
          0,
          3,
          0,
          1,
          0.92,
          0.74,
          (0.12 + 0.8 * s) * N * al,
          1,
          0,
          0,
          0,
        );
      }
      if ((o.name === 'boat' || o.name === 'sail') && N > 0.2) {
        const lx = o.name === 'sail' ? (o.fl ? -2.25 : 2.25) * o.sc : 0;
        put(
          dx - cx + lx,
          o.z - 0.1,
          o.y + 1.08 * o.sc - 1.3,
          2.6,
          2.6,
          null,
          0,
          3,
          0,
          1,
          0.74,
          0.42,
          0.85 * N * al,
          1,
          0,
          0,
          0,
        );
        put(dx - cx + lx, o.z - 0.1, o.y - 2.6, 1.6, 3.2, null, 0, 3, 0, 1, 0.74, 0.42, 0.3 * N * al, 1, 0, 0, 0);
      }
      const G = N > 0.15 && this.line?.glows?.[o.name];
      if (G)
        for (const [gx, gy, w, a] of G) {
          const s = o.sc,
            x = dx - (o.fl ? -gx : gx) * s,
            q = a * N * al * (0.94 + 0.06 * Math.sin(this.t * 2.3 + gx * 3 + o.x));
          put(x, o.z - 0.1, o.y + (gy - w / 2) * s, w * s, w * s, null, 0, 3, 0, 1, 0.66, 0.3, q, 1, 0, 0, 0);
          if (o.sea || o.z > 60)
            put(
              x,
              o.z - 0.1,
              o.y - gy * s * 1.5,
              w * 0.5 * s,
              gy * s * 1.2,
              null,
              0,
              3,
              0,
              1,
              0.62,
              0.28,
              q * 0.5,
              1,
              0,
              0,
              0,
            );
        }
      if (o.name === 'car' || o.name === 'nose')
        put(dx - cx, o.z - 0.1, -3.4, o.w * 1.25, 8.5, null, 0, 3, 0, 1, 0.8, 0.52, 0.3 * N, 1, 0, 0, 0);
      if (this.xmas && o.name === 'ced3' && o.z < 210 && N > 0.2) {
        const R = rng((o.sd * 1e6 + o.x) | 0),
          C = [
            [1, 0.74, 0.36],
            [1, 0.42, 0.34],
            [0.6, 0.82, 1],
            [1, 0.92, 0.7],
          ];
        for (let i = 0; i < 26; i++) {
          const u = (i + 0.5) / 26,
            wv = Math.sin(i * 2.4) * (1 - u) * o.w * 0.42,
            c = C[Math.floor(R() * 4)],
            tw = 0.6 + 0.4 * Math.sin(this.t * (1 + R()) + i * 2);
          put(
            dx + wv,
            o.z - 0.1,
            o.y + o.h * (0.08 + 0.84 * u) - 0.45,
            0.95,
            0.95,
            null,
            0,
            3,
            0,
            c[0],
            c[1],
            c[2],
            0.95 * tw,
            1,
            0,
            0,
            0,
          );
        }
        put(dx, o.z - 0.12, o.y + o.h - 0.8, 2.0, 2.0, null, 0, 3, 0, 1, 0.86, 0.5, 0.95, 1, 0, 0, 0);
      }
    }
    if (far) {
      this._sky2(put);
    }
    send();
  }
  _quads(n, haze, low, tex = this.tex.atlas) {
    if (!n) return;
    const gl = this.gl;
    gl.bindVertexArray(this.vS);
    const f = this._u(this.pSP),
      A = this._acc();
    f('uV', this.vv ?? this.v);
    f('uCam', mod(this.x, P));
    f('uRz', this.W, this.H);
    f('uWin', this.line?.leaf ? this.line.leaf(this) : this.winter ? 1 : 0.08);
    f('uFg', 40, haze, low);
    if (this.pSP.u.aS) gl.uniform3fv(this.pSP.u.aS, A[0]);
    if (this.pSP.u.aL) gl.uniform3fv(this.pSP.u.aL, A[1]);
    this._b(this.pSP, 'uAt', tex, 1, 1);
    this._b(this.pSP, 'uSg', this.tSg || this.tO, 2);
    this._b(this.pSP, 'uSl', this.tSl || this.tO, 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bI);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.inst.subarray(0, n * STRIDE));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  // 飞到窗前的鹤，嘴里衔着名签：画在电线和近处的东西前面
  _front() {
    const B = this.fly.filter((b) => b.near && b.a > 0.01);
    if (!B.length) return;
    if (this.slips.dirty) {
      this._put(this._hold('tSl', { mip: 1 }), this.slips.c, 1, 1);
      this.gl.texParameterf(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAX_LOD, 1.6);
      this.slips.dirty = false;
    } else if (this.slips.at.size) this.used.tSl = this.t;
    const I = this.inst,
      z = 60,
      q = z / F,
      N = this.night,
      tone = [mix(1, 0.93, N), mix(1, 0.88, N), mix(1, 0.8, N)];
    let n = 0;
    const put = (...a) => {
      const i = n++ * STRIDE,
        m = a[5];
      I.set([a[0], a[1], a[2], a[3], a[4], m[0], m[1], m[2], m[3], ...a.slice(6)], i);
    };
    for (const b of B) {
      const s = b.slip && this.slips.at.get(b.slip),
        o = b.open * b.a;
      if (s && o > 0.01) {
        const [x, y] = this.beak(b),
          k = b.k * this.XR * q,
          h = (s.h / 620) * k * Math.min(1, b.open * 1.04),
          m = [
            (s.i * CELL.w + (CELL.w - s.w) / 2 - 2) / (CELL.w * CELL.n),
            0,
            (s.w + 4) / (CELL.w * CELL.n),
            (s.h + 2) / CELL.h,
          ],
          e = b.lit || 0;
        put(
          -(x - 0.5) * this.XR * q,
          z,
          this.hc + y * q,
          ((s.w + 4) / 620) * k,
          h * ((s.h + 2) / s.h),
          m,
          0,
          7,
          0,
          tone[0] * (1 + 0.1 * e),
          tone[1] * (1 + 0.1 * e),
          tone[2] * (1 + 0.1 * e),
          0.35 + 0.65 * N,
          ss(0, 0.25, o),
          b.tilt || 0,
          0,
          1,
        );
      }
      this._crane(put, b.x, b.y, b.w, b.ph, b.a, 0, ss(0.05, 0.16, b.w));
    }
    this._quads(n, 900, 0.3);
  }
  // 鹤嘴尖在画面上的位置
  beak(b) {
    const [x, y] = this.line?.beak || [-0.497, 0.017];
    return [b.x + (x * b.w) / this.XR, b.y + y * b.w];
  }
  _wires(x) {
    x -= this.aside || 0;
    const { z, gap: G } = WIRE,
      hw = this.hw(z) + G,
      a = Math.floor((x - hw) / G),
      b = Math.ceil((x + hw) / G),
      top = this.hc + 4.7,
      M = this.map.pole;
    if (!M) return;
    const gl = this.gl,
      I = this.inst;
    let n = 0;
    const on = (k) => {
        const s = this.bio(k * G).s;
        return s < 0.3;
      },
      put = (dx, zz, y, w, h, m, kind, al, ac, nf) => {
        const i = n++ * STRIDE;
        I.fill(0, i, i + STRIDE);
        I[i] = dx;
        I[i + 1] = zz;
        I[i + 2] = y;
        I[i + 3] = w;
        I[i + 4] = h;
        if (m) {
          I[i + 5] = m[0];
          I[i + 6] = m[1];
          I[i + 7] = m[2];
          I[i + 8] = m[3];
        }
        I[i + 10] = kind;
        I[i + 12] = I[i + 13] = I[i + 14] = 1;
        I[i + 16] = al;
        I[i + 18] = ac;
        I[i + 19] = nf;
      };
    for (let k = a; k < b; k++) {
      if (!on(k) || !on(k + 1)) continue;
      const sag = 1.05 + 0.25 * ((hash(k, 3, this.seed) % 100) / 100);
      for (const [h, dz] of [
        [-0.42, 0],
        [-0.36, 0.9],
        [-1.24, 0],
        [-1.18, 0.9],
      ]) {
        const y1 = top + h,
          H = sag / 0.88;
        put((k + 0.5) * G - x, z + dz, y1 - sag - H * 0.06, G, H, null, 2, dz ? 0.5 : 0.8, 0, 1);
      }
    }
    for (let k = a; k <= b; k++)
      if (on(k)) put(k * G - x + M[6], z, top - 14.2 + M[7] + 0.0, M[4], M[5], M, 0, 1, 4, 1);
    this._quads(n, 900, 0.3);
  }
  _crane(put, px, py, w, ph, al, dark, near = 0) {
    const i = Math.floor(mod(ph, 1) * 10),
      m = (dark && this.map['flk' + i]) || this.map['crane' + i],
      z = 60,
      q = z / F,
      s = (w * q) / 3.0,
      g = this.line?.lit && !dark ? this.night : 0,
      L = this.pal[20];
    if (!m) return;
    if (g > 0.05) {
      const X = -(px - 0.5) * this.XR * q,
        Y = this.hc + py * q;
      put(X + 0.25 * s, z + 0.1, Y - 1.9 * s, 3.8 * s, 3.8 * s, m, 0, 3, 0, 1, 0.56, 0.24, 0.5 * g * al, 1, 0, 0, 0);
    }
    put(
      -(px - 0.5) * this.XR * q - m[6] * s,
      z,
      this.hc + py * q + m[7] * s,
      m[4] * s,
      m[5] * s,
      m,
      0,
      0,
      0,
      g ? L[0] * 1.04 : 1,
      g ? L[1] * 1.02 : 1,
      g ? L[2] : 1,
      g,
      al,
      0,
      dark ? 3 : 5,
      dark ? 0.55 : mix(0.72, 1, near),
    );
  }
  // 从一处散开的花：先撒出去，再转着慢慢落
  _burst(put, f, q, X, Y) {
    if (f.fn) return f.fn(put, f, q, X, Y, this);
    const R = rng(f.s),
      hi = 1 - Math.exp(-q * 2.1),
      life = f.life || 4.4,
      fa = ss(0, 0.25, q) * (1 - ss(life - 1.6, life - 0.1, q));
    for (let i = 0; i < f.n; i++) {
      const a = R() * 6.283,
        r = f.r * (0.18 + 0.82 * Math.sqrt(R())),
        dr = 0.012 + 0.016 * R(),
        w = f.w * (0.7 + 0.7 * R()),
        m = this.map[f.sp[Math.floor(R() * f.sp.length)]],
        g = Math.max(0, q - 0.7),
        sw = R() * 6.283;
      if (!m) continue;
      const px = f.px + (Math.cos(a) * r * hi + 0.008 * Math.sin(q * 1.1 + sw) * hi) / this.XR,
        py = f.y + Math.sin(a) * r * hi * 0.8 - dr * g - 0.0016 * g * g,
        h = (w * m[5]) / m[4];
      put(X(px), 60, Y(py) - h / 2, w, h, m, 0, 0, R(), 1, 1, 1, 0, fa, (R() - 0.5) * 2 * q + sw, 0, 1);
    }
  }
  // 天上的东西：鹤、烟花、惊起的鸟
  _sky2(put) {
    const z = 60,
      X = (px) => (-(px - 0.5) * this.XR * z) / F,
      Y = (py) => this.hc + (py * z) / F,
      t = this.t;
    for (const b of this.fly)
      if (!b.near && b.a > 0.01) this._crane(put, b.x, b.y, b.w, b.ph, b.a, 0, ss(0.05, 0.16, b.w));
    if (this.flock) {
      const q = t - this.flock.t0;
      for (let i = 0; i < 13; i++) {
        const r = hash(i, 9, 3) / 4294967296,
          r2 = hash(i, 4, 3) / 4294967296,
          d = q - r * 0.5;
        if (d < 0) continue;
        this._crane(
          put,
          this.flock.px + (r - 0.5) * 0.06 - d * (0.035 + r2 * 0.02),
          0.012 + d * (0.03 + r * 0.012) + 0.004 * Math.sin(d * 5 + i),
          0.016 + r2 * 0.005,
          d * 2.6 + r,
          ss(0, 0.4, d) * (1 - ss(6, 8.5, d)),
          1,
        );
      }
    }
    if (this.still)
      for (const f of this.still) {
        // 横卷里定格的花火：一根根从心里放出去，梢头最亮，微微往下坠
        const R = rng(f.s),
          n = f.n || 26,
          K = f.k || 9, // 一根上头几粒
          r0 = f.r || 0.078,
          g0 = 0.3 + 0.75 * this.night;
        put(X(f.px), z, Y(f.y) - 6, 12, 12, null, 0, 3, 0, f.c[0], f.c[1], f.c[2], 0.2 * g0, 1, 0, 0, 0);
        for (let q = 0; q < 2; q++)
          for (let i = 0; i < (q ? (n * 0.55) | 0 : n); i++) {
            const a = ((i + 0.35 * R()) / (q ? (n * 0.55) | 0 : n)) * 6.283,
              r = r0 * (q ? 0.56 : 1) * (0.9 + 0.16 * R()),
              tw = 0.82 + 0.18 * Math.sin(t * (1 + R() * 2) + i * 3);
            for (let k = 0; k < K; k++) {
              const u = 0.22 + (0.78 * (k + 0.5)) / K,
                tip = k === K - 1,
                px = f.px + (Math.cos(a) * r * u) / this.XR,
                py = f.y + Math.sin(a) * r * u * 0.98 - 0.016 * u * u * (r / 0.078),
                w = tip ? 0.5 : 0.15 + 0.15 * u;
              put(
                X(px),
                z,
                Y(py) - w / 2,
                w,
                w,
                null,
                0,
                3,
                0,
                mix(f.c[0], 1, tip ? 0.34 : 0.05),
                mix(f.c[1], 1, tip ? 0.34 : 0.05),
                mix(f.c[2], 1, tip ? 0.26 : 0.04),
                (tip ? 1.1 : 0.22 + 0.8 * u * u) * g0 * tw,
                1,
                0,
                0,
                0,
              );
            }
          }
      }
    for (const f of this.fw) {
      // 升空的花火：先是一粒金点往上走，再一根根放开，从心里往外烧，梢头最亮，最后往下坠
      const q = f.hold ?? t - f.t0;
      if (q < 0) continue;
      if (f.sp || f.fn) {
        this._burst(put, f, q, X, Y);
        continue;
      }
      if (f.bal) {
        // 纸灯：晃晃悠悠往上升，越升越小
        const m = this.map[f.bal],
          u = q / f.life,
          w = f.w * (1 - 0.45 * u),
          h = (w * m[5]) / m[4],
          a = ss(0, 0.8, q) * (1 - ss(f.life - 2.5, f.life - 0.2, q)),
          px = f.px + 0.012 * Math.sin(q * 0.7 + f.s) - q * 0.0032,
          py = f.y + f.up * q,
          k = 0.86 + 0.14 * Math.sin(q * 3 + f.s);
        put(X(px), z - 0.5, Y(py) - w * 1.6, w * 3.2, w * 3.2, null, 0, 3, 0, ...f.c, 0.42 * a * k, 1, 0, 0, 0);
        put(X(px), z, Y(py) - h / 2, w, h, m, 0, 0, 0.5, ...f.c, 0.95 * k, a, 0.05 * Math.sin(q * 0.9 + f.s), 0, 1);
        continue;
      }
      if (q < 0.75) {
        const u = q / 0.75;
        for (let k = 0; k < 7; k++) {
          const v = clamp(u - k * 0.045),
            y = f.y * (1 - Math.pow(1 - v, 2.2)),
            w = (0.46 - k * 0.045) * (f.wd || 1);
          put(
            X(f.px),
            z,
            Y(y) - w / 2,
            w,
            w,
            null,
            0,
            3,
            0,
            1,
            0.86,
            0.6,
            (1.05 - k * 0.14) * (1 - u * 0.35),
            1,
            0,
            0,
            0,
          );
        }
        continue;
      }
      const p = q - 0.75,
        R = rng(f.s),
        hi = 1 - Math.exp(-p * 3.4),
        lo = clamp((p - 0.55) * 0.46),
        fa = Math.pow(1 - clamp((p - 1.5) / 2.0), 1.5),
        dr = 0.0085 * p * p;
      if (p < 0.5)
        put(
          X(f.px),
          z,
          Y(f.y) - 7,
          14,
          14,
          null,
          0,
          3,
          0,
          f.c[0],
          f.c[1],
          f.c[2],
          0.75 * Math.pow(1 - p / 0.5, 1.6),
          1,
          0,
          0,
          0,
        );
      put(X(f.px), z, Y(f.y) - 7.5, 15, 15, null, 0, 3, 0, f.c[0], f.c[1], f.c[2], 0.2 * fa, 1, 0, 0, 0);
      for (let s = 0; s < 2; s++) {
        const n = s ? 15 : 27;
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.4 * R()) / n) * 6.283,
            r = f.r * (s ? 0.56 : 1) * (0.88 + 0.17 * R()),
            sp = 1 + R() * 2;
          for (let k = 0; k < 10; k++) {
            const u = 0.1 + (0.9 * (k + 0.5)) / 10;
            if (u > hi + 0.06 || u < lo) continue;
            const tip = k === 9 ? 1 : ss(0.16, 0.0, hi - u) * (1 - ss(0.86, 0.98, hi)),
              px = f.px + (Math.cos(a) * r * u) / this.XR,
              py = f.y + Math.sin(a) * r * u * 0.98 - 0.015 * u * u * (r / 0.078) - dr * (0.35 + u),
              w = mix(0.16 + 0.16 * u, 0.54, tip) * (f.wd || 1),
              tw = p > 1.1 ? 0.55 + 0.45 * Math.sin(p * (9 + sp * 5) + i * 9 + k) : 1;
            put(
              X(px),
              z,
              Y(py) - w / 2,
              w,
              w,
              null,
              0,
              3,
              0,
              mix(f.c[0], 1, tip * 0.4),
              mix(f.c[1], 1, tip * 0.4),
              mix(f.c[2], 1, tip * 0.3),
              mix(0.26 + 0.8 * u * u, 1.25, tip) * fa * tw * ss(lo, lo + 0.1, u + 0.02),
              1,
              0,
              0,
              0,
            );
          }
        }
      }
      put(0, 200, -9, 260, 34, null, 0, 3, 0, f.c[0], f.c[1], f.c[2], 0.13 * fa, 1, 0, 0, 0);
    }
  }
}
// 站名匾：颜色由着色器按时辰上，这里只写是哪一种。日本：R线和字 G底色 B朱；别的线再多三种，用两个通道一起标
const LAC = { ink: '#ff2e00', base: '#002e00', red: '#00a0ff' },
  INKS = { ink: '#ff2e00', base: '#002e00', gold: '#002eff', two: '#00ff00', red: '#ff2eff', five: '#00ffff' };
function board(g, W, H, { ink: INK, base }) {
  const BH = 470;
  for (const x of [150, W - 150]) {
    g.fillStyle = base;
    g.fillRect(x - 10, BH - 26, 20, H - BH + 26);
    g.strokeStyle = INK;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - 10, BH - 14);
    g.lineTo(x - 10, H);
    g.moveTo(x + 10, BH - 14);
    g.lineTo(x + 10, H);
    g.stroke();
  }
  g.fillStyle = base;
  g.beginPath();
  g.moveTo(26, 40);
  g.lineTo(W / 2, 4);
  g.lineTo(W - 26, 40);
  g.lineTo(W - 8, 56);
  g.lineTo(8, 56);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 5;
  g.stroke();
  g.beginPath();
  g.rect(22, 56, W - 44, BH - 76);
  g.fill();
  g.lineWidth = 6.5;
  g.stroke();
  g.lineWidth = 2.6;
  g.strokeRect(38, 72, W - 76, BH - 108);
  for (const [x, y, a, b] of [
    [38, 72, 1, 1],
    [W - 38, 72, -1, 1],
    [38, BH - 36, 1, -1],
    [W - 38, BH - 36, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(x, y + b * 26);
    g.lineTo(x + a * 12, y + b * 26);
    g.lineTo(x + a * 12, y + b * 12);
    g.lineTo(x + a * 26, y + b * 12);
    g.lineTo(x + a * 26, y);
    g.stroke();
  }
}
// at：站名、小字、横线、前后站各在多高，左右让出多少，中间那个小记号怎么画
function paintSign(cv, { name = '', sub = '', prev = '', next = '' }, line, season) {
  const g = cv.getContext('2d', { willReadFrequently: true }),
    W = cv.width,
    H = cv.height,
    face = TYPE,
    C = line ? INKS : LAC;
  g.clearRect(0, 0, W, H);
  g.lineJoin = 'round';
  const at = {
      y: [196, 300, 346, 394],
      x: 74,
      fs: 146,
      ink: C.ink,
      dot: null,
      ...(line?.sign || board)(g, W, H, C, season),
    },
    [y1, y2, y3, y4] = at.y,
    M = at.x;
  const cut = (t, m) => {
    if (g.measureText(t).width <= m) return t;
    while (t.length > 1 && g.measureText(t + '…').width > m) t = t.slice(0, -1);
    return t + '…';
  };
  let fs = at.fs;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = g.strokeStyle = at.ink;
  do {
    g.font = `400 ${fs}px ${face}`;
    g.letterSpacing = fs * 0.12 + 'px';
    fs -= 4;
  } while (g.measureText(name).width > W - M * 2 - 22 && fs > 58);
  g.fillText(cut(name, W - M * 2 + 18), W / 2 + fs * 0.06, y1);
  g.letterSpacing = '6px';
  g.font = `400 36px ${face}`;
  g.fillText(cut(sub, W - M * 2 - 72), W / 2 + 3, y2);
  g.lineWidth = 2.6;
  g.beginPath();
  g.moveTo(M, y3);
  g.lineTo(W / 2 - 34, y3);
  g.moveTo(W / 2 + 34, y3);
  g.lineTo(W - M, y3);
  g.stroke();
  if (at.dot) at.dot(g, W / 2, y3, C);
  else {
    g.fillStyle = C.gold || C.red;
    g.beginPath();
    g.moveTo(W / 2, y3 - 18);
    g.lineTo(W / 2 + 18, y3);
    g.lineTo(W / 2, y3 + 18);
    g.lineTo(W / 2 - 18, y3);
    g.closePath();
    g.fill();
  }
  g.letterSpacing = '3px';
  g.font = `400 36px ${face}`;
  g.fillStyle = at.ink;
  g.textAlign = 'left';
  g.fillText(cut(prev, W * 0.4), M, y4);
  g.textAlign = 'right';
  g.fillText(cut(next, W * 0.4), W - M + 2, y4);
  g.letterSpacing = '0px';
}
// 着色器里那张起伏图，在这边也能查：岸线弯到哪儿，屋就摆到哪儿
let LAT;
function snAt(u, v) {
  if (!LAT) {
    const d = waves();
    LAT = new Float32Array(64 * 64 * 2);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++)
        for (let c = 0; c < 2; c++) LAT[((y >> 2) * 64 + (x >> 2)) * 2 + c] += d[(y * 256 + x) * 4 + c] / 4080;
  }
  const X = u * 64 + 0.5,
    Y = v * 64 + 0.5,
    i = Math.floor(X),
    j = Math.floor(Y),
    q = (t) => t * t * t * (t * (t * 6 - 15) + 10),
    a = q(X - i),
    b = q(Y - j),
    G = (p, r, c) => LAT[((((j - 1 + r) % 64) + 64) % 64) * 128 + ((((i - 1 + p) % 64) + 64) % 64) * 2 + c];
  return [0, 1].map(
    (c) => (G(0, 0, c) * (1 - a) + G(1, 0, c) * a) * (1 - b) + (G(0, 1, c) * (1 - a) + G(1, 1, c) * a) * b,
  );
}
let NOISE;
const waves = () => (NOISE ||= noise(256));
function noise(n) {
  let s = 1234567;
  const R = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    },
    out = new Uint8Array(n * n * 4),
    lay = (cells, oct) => {
      const acc = new Float32Array(n * n);
      let amp = 1;
      for (let o = 0; o < oct; o++) {
        const c = cells << o,
          g = new Float32Array(c * c * 2);
        for (let i = 0; i < c * c; i++) {
          const a = R() * 6.2832;
          g[i * 2] = Math.cos(a);
          g[i * 2 + 1] = Math.sin(a);
        }
        const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            const fx = (x / n) * c,
              fy = (y / n) * c,
              ix = Math.floor(fx),
              iy = Math.floor(fy),
              dx = fx - ix,
              dy = fy - iy,
              d = (a, b, u, v) => {
                const k = (((iy + b) % c) * c + ((ix + a) % c)) * 2;
                return g[k] * u + g[k + 1] * v;
              },
              u = q(dx),
              v = q(dy);
            acc[y * n + x] +=
              amp *
              ((d(0, 0, dx, dy) * (1 - u) + d(1, 0, dx - 1, dy) * u) * (1 - v) +
                (d(0, 1, dx, dy - 1) * (1 - u) + d(1, 1, dx - 1, dy - 1) * u) * v);
          }
        amp *= 0.5;
      }
      return acc;
    };
  const a = lay(4, 5),
    b = lay(8, 4),
    c = lay(6, 4),
    nr = (x, k) => clamp(Math.round((0.5 + x * k) * 255), 0, 255);
  let mx = 0;
  for (const v of c) mx = Math.max(mx, Math.abs(v));
  for (let i = 0; i < n * n; i++) {
    out[i * 4] = nr(a[i], 1.35);
    out[i * 4 + 1] = nr(b[i], 1.45);
    out[i * 4 + 2] = Math.round(255 * Math.pow(1 - Math.min(1, (Math.abs(c[i]) / mx) * 1.6), 1.25));
    out[i * 4 + 3] = Math.floor(R() * 256);
  }
  return out;
}
