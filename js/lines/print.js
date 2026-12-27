// 印出来的画：瑞士的石版、挪威的木刻、美国的丝网共用这一套。一幅画拆成几块印版，一块版一种油墨；
// 换个时辰，就是换一套油墨再印一遍。素材里只有版，颜色都在配色里，砂目和木纹是料子自己的。
import { HEAD } from '../shaders.js';
// 头二十四种和日本那条线同名同位，场景里有几处要按位置取；后面是各种料子的亮、半、暗
const BASE = 'T M H C G fS fL hS hL gS gL W V iS iL aS aL ld ll F L O R S'.split(' '),
  MORE = 'P0 P1 P2 A0 A1 A2 B0 B1 B2 D0 D1 D2 K0 N0 N1 X E0 E1 E2 J0 J1 J2 Q0 Q1 Q2 U0 U1 U2 Z0 Z1 Z2 Z3'.split(' ');
export const KEYS = [...BASE, ...MORE];
const rgb = (h) => {
    const n = parseInt(h, 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  },
  ss = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
// 纸P 甲A 乙B 丙D（各有亮、半、暗） 深版K0 云N 星X 地E 远处的料子J 水Q 台面和云上的字U 各线自己的几种Z；没写的旧名字从这些里推
export function inks(sets) {
  const one = (s) => {
    const o = Object.fromEntries(
      s
        .trim()
        .split(/\s+/)
        .map((x) => x.split(':')),
    );
    const d = (k, v) => (o[k] ??= o[v] ?? v);
    (d('N0', 'P0'), d('N1', 'P1'), d('X', 'P0'), d('E0', 'P0'), d('E1', 'P1'), d('E2', 'P2'));
    for (const i of '012') (d('J' + i, 'P' + i), d('U' + i, 'P' + i));
    (d('Q0', 'M'), d('Q1', 'P2'), d('Q2', 'K0'));
    for (const i of '0123') d('Z' + i, 'M');
    for (const [k, v] of Object.entries({
      C: 'N0',
      G: 'O',
      fS: 'P2',
      fL: 'P0',
      hS: 'B2',
      hL: 'B1',
      gS: 'E2',
      gL: 'E0',
      W: 'Q1',
      V: 'Q0',
      iS: 'A2',
      iL: 'P0',
      aS: 'B1',
      aL: 'B0',
      ld: 'K0',
      ll: 'K0',
      F: 'H',
      S: 'P0',
      R: 'D0',
    }))
      d(k, v);
    return KEYS.map((k) => {
      if (!o[k]) throw new Error('缺油墨 ' + k);
      return rgb(o[k]);
    });
  };
  const S = {};
  for (const s in sets) S[s] = Object.fromEntries(['night', 'blue', 'gold', 'day'].map((t) => [t, one(sets[s][t])]));
  const any = Object.keys(S)[0];
  return (season, e) => {
    const P = S[season] || S[any],
      [a, b, k] =
        e < -5
          ? [P.night, P.blue, ss(-12, -5.5, e)]
          : e < 3.5
            ? [P.blue, P.gold, ss(-4.5, 2.8, e)]
            : [P.gold, P.day, ss(4, 19, e)];
    return a.map((c, i) => c.map((v, j) => v + (b[i][j] - v) * k));
  };
}
// 砂目：每个点一个门槛，深浅过了门槛才着墨。高频为主，不成团，铺开来是均匀的
export function grain(n = 512, seed = 7, soft = 0) {
  let s = seed;
  const R = () => {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      return s / 4294967296;
    },
    N = n * n,
    raw = () => Float32Array.from({ length: N }, R),
    blur = (a, r) => {
      // 首尾相接地糊一下，横竖各三遍，近似高斯
      const out = new Float32Array(N);
      let src = a;
      for (let k = 0; k < 3; k++) {
        const t = new Float32Array(N);
        for (let y = 0; y < n; y++) {
          let m = 0;
          for (let i = -r; i <= r; i++) m += src[y * n + ((i + n) % n)];
          for (let x = 0; x < n; x++) {
            t[y * n + x] = m / (2 * r + 1);
            m += src[y * n + ((x + r + 1) % n)] - src[y * n + ((x - r + n) % n)];
          }
        }
        for (let x = 0; x < n; x++) {
          let m = 0;
          for (let i = -r; i <= r; i++) m += t[((i + n) % n) * n + x];
          for (let y = 0; y < n; y++) {
            out[y * n + x] = m / (2 * r + 1);
            m += t[((y + r + 1) % n) * n + x] - t[((y - r + n) % n) * n + x];
          }
        }
        src = out.slice();
      }
      return src;
    },
    std = (a) => {
      let m = 0,
        q = 0;
      for (const v of a) m += v;
      m /= N;
      for (const v of a) q += (v - m) ** 2;
      q = Math.sqrt(q / N);
      return a.map((v) => (v - m) / q);
    },
    a = raw(),
    A = blur(a, 1),
    A3 = blur(a, 3),
    b = raw(),
    B = blur(b, 3),
    B7 = blur(b, 8),
    f = std(A.map((v, i) => a[i] * (0.62 - soft) + v - A3[i] * 1.5)),
    g = std(B.map((v, i) => v - B7[i])),
    h = f.map((v, i) => v + 0.26 * g[i]);
  // 排成均匀的：名次就是门槛
  const ix = new Uint32Array(N).map((_, i) => i).sort((p, q) => h[p] - h[q]),
    d = new Uint8Array(N * 4),
    m = std(blur(raw(), 12)),
    w = std(blur(raw(), 2));
  ix.forEach((p, r) => (d[p * 4] = Math.floor((r / N) * 256)));
  for (let i = 0; i < N; i++) {
    d[i * 4 + 1] = Math.max(0, Math.min(255, 128 + m[i] * 42));
    d[i * 4 + 2] = Math.max(0, Math.min(255, 128 + w[i] * 42));
    d[i * 4 + 3] = 255;
  }
  return { w: n, h: n, d };
}
export const PRINT =
  HEAD.replace('uniform vec3 K[24]', `uniform vec3 K[${KEYS.length}]`) +
  KEYS.map((k, i) => `#define k${k} K[${i}]`).join('\n') +
  `
uniform sampler2D uMd;
uniform vec2 uPix; // 一个像素多大，屏幕几倍
float gn(vec2 q) { return texture(uMd, q / 512.).r; } // 这一点的门槛
float ink(float t, float n) { return smoothstep(n - .11, n + .11, t * 1.22 - .11); }
float mot(vec2 q) { return texture(uMd, q / 512. * .5).g - .5; } // 墨有薄有厚
vec3 m3(vec3 a, vec3 b, vec3 c, float t, float n, float n2) { // 亮、半、暗，中间的过渡是一粒粒的
  return mix(mix(a, b, ink(clamp(t * 2., 0., 1.), n)), c, ink(clamp(t * 2. - 1., 0., 1.), n2));
}
`;
export const fl = (x) => (Number.isInteger(+x) ? x + '.' : String(x));
// ── 景物 ── wet：这一点（世界里的横、纵）是不是水面，倒影只落在水上
const LOOK = `
  vec3 P = m3(kP0, kP1, kP2, m.g, n, n2), Aa = m3(kA0, kA1, kA2, m.g, n, n2), Bb = m3(kB0, kB1, kB2, m.g, n, n2), D = m3(kD0, kD1, kD2, m.g, n, n2);
  vec3 c = mix(mix(P, Aa, z3.r), mix(Bb, D, z3.r), z3.g);
  c = mix(c, kK0, m.r);
  c = mix(c, mix(mix(kK0, kP2, .45), vC.rgb, clamp(vC.a, 0., 1.)), z3.b);
  c = mix(c, m3(kP0, kP1, kP2, m.b, n, n2), sn);
`;
// sign：站牌上六种颜色各是哪一种（字、底之外的五种）；dot：灯光有几分是一粒粒的
export const DECODE = ([base, two, red, gold, five]) => `
    float g2 = smoothstep(.25, .95, m.g);
    vec3 c = mix(${base}, ${two}, g2 * (1. - m.b));
    c = mix(c, ${gold}, m.b * (1. - m.r) * (1. - g2));
    c = mix(c, ${red}, min(m.r, m.b) * (1. - g2));
    c = mix(c, ${five}, min(g2, m.b) * (1. - m.r));
    c = mix(c, kU2, m.r * (1. - m.b));`;
export const FS_SPR = (
  wet = 'return 0.;',
  look = LOOK,
  coat = '',
  pre = '',
  { sign = ['kU0', 'kB1', 'kA1', 'kD0', 'kP0'], dot = 0.62, grit = 0.5 } = {},
) =>
  PRINT +
  `
${pre}
float wet(float X, float Z, float q) { ${wet} }
in vec2 t, uv0, P0;
in float wy;
flat in vec4 vR, vC, vK;
flat in vec3 vZ;
out vec4 o;
uniform sampler2D uAt, uAx, uSg, uSl;
uniform vec2 uRz;
uniform vec3 uFg;
uniform float uCam, uWin;
vec2 GX, GY;
vec4 S(sampler2D s, vec2 q) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return textureGrad(s, vR.xy + q * vR.zw, GX, GY);
}
vec4 S2(vec2 q, float h) { // 料子那张上下两半
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return textureGrad(uAx, (vR.xy + q * vR.zw) * vec2(1., .5) + vec2(0., h), GX * vec2(1., .5), GY * vec2(1., .5));
}
void main() {
  GX = dFdx(t) * vR.zw;
  GY = dFdy(t) * vR.zw;
  float k = vK.x, z = vZ.x;
  vec2 fc = gl_FragCoord.xy, og = floor(fc - uv0 / max(fwidth(uv0), vec2(1e-6)) * vec2(1., 1.)); // 砂目跟着东西走，不在它身上爬
  vec2 fq = fc - og;
  float n = gn(fq + 37.), n2 = gn(fq + vec2(211., 97.)), n3 = gn(fc + vec2(91., 301.));
  if (k > 6.5) {
    vec4 s = texture(uSl, vR.xy + t * vR.zw);
    if (s.a < .004) discard;
    o = vec4(s.rgb / s.a * vC.rgb, 1.) * s.a * vK.y;
    return;
  }
  if (k > 2.5 && k < 3.5) { // 光：一圈疏密不同的点
    vec2 p = (uv0 - .5) * 2.;
    float d = dot(p, p);
    if (d > 1.) discard;
    float g = pow(1. - d, 2.) * vC.a * vK.y;
    g = mix(g * ${fl(1 - dot * 0.726)}, ink(clamp(g * 1.1, 0., 1.), n3) * .8, ${fl(dot)});
    o = vec4(vC.rgb * g, g * max(vK.w, .55));
    return;
  }
  if (k > 1.5 && k < 2.5) {
    float x = uv0.x * 2. - 1., y = uv0.y - mix(.06, .94, x * x), w = fwidth(uv0.y);
    float a = smoothstep(w * 1.2, w * .2, abs(y)) * vK.y;
    if (a < .004) discard;
    o = vec4(kK0 * a, a);
    return;
  }
  if (k > 4.5 && k < 5.5) {
    float y = uv0.y, x = abs(uv0.x - .5) * 2., hw = mix(1., .16, y);
    float a = smoothstep(hw, hw * .10, x) * pow(y, 1.3) * smoothstep(0., .10, y) * vC.a * 2.2;
    a = ${dot < 0.1 ? 'clamp(a, 0., 1.) * .30' : 'ink(clamp(a, 0., 1.), n3) * .55'};
    o = vec4(cL * a, a * .8);
    return;
  }
  if (k > 3.5 && k < 4.5) { // 站牌
    vec4 s = texture(uSg, t);
    if (s.a < .004) discard;
    vec3 m = s.rgb / s.a;
    ${DECODE(sign)}
    o = vec4(c, 1.) * s.a * vK.y;
    return;
  }
  float bl = vZ.y;
  vec4 s, x, y;
  if (bl < .006) s = S(uAt, t), x = S2(t, 0.), y = S2(t, .5);
  else {
    s = x = y = vec4(0.);
    int m = bl < .05 ? 5 : 9;
    for (int i = 0; i < m; i++) {
      vec2 q = vec2(t.x + (float(i) / float(m - 1) - .5) * 2. * bl, t.y);
      s += S(uAt, q);
      x += S2(q, 0.);
      y += S2(q, .5);
    }
    float w = 1. / float(m);
    s *= w;
    x *= w;
    y *= w;
  }
  float wn = step(.5, uWin), A = mix(min(y.g, s.a), s.a, wn);
  if (A < .004) discard;
  vec3 m = clamp(s.rgb / max(s.a, 1e-3), 0., 1.), z3 = clamp(x.rgb / max(y.g, 1e-3), 0., 1.);
  float sn = clamp(y.r / max(s.a, 1e-3), 0., 1.) * wn;
  ${look}
  float f = 1. - exp(-max(z - uFg.x, 0.) / uFg.y);
  // 远了就淡进天边的颜色里，也是一粒粒的
  f = max(f, uFg.z * smoothstep(7., 0., wy) * smoothstep(50., 300., z));
  f *= 1. - vK.w;
  c = mix(c, cF, mix(f, ink(f, n3), ${fl(grit)}));
  c *= 1. + mot(fq) * .05;
  ${coat}
  float a = vK.y;
  if (k > 5.5) {
    vec2 fp = gl_FragCoord.xy / uRz;
    float d = max(uYh - fp.y * uA, 1e-4), Zg = uHc * uF / d;
    float w = vK.z > 8.5 ? 1. : wet(uCam + (.5 - fp.x) * uXR * Zg / uF, Zg, vK.z);
    float ro = step(.34, fract(fp.y * 74. + .35 * sin(fp.x * 90.))); // 倒影被水纹切成一条条
    a *= w * .62 * smoothstep(.95, .15, uv0.y) * ro;
    if (a < .004) discard;
    c = mix(c, kQ1, .35);
  }
  o = vec4(c, 1.) * A * a;
}
`;
// 里程走满一圈，画也得正好转过整数圈，不然接头的地方会跳一下
const turns = (d, [, w]) => Math.max(1, Math.round(d / w));
// ── 天、山、地、水 ── o：sky ground 两段各线自己写；far hill fuji是三层山各占多高、多宽
export const FS_BG = ({ sun = 1, far, near, fuji, veil = 0, ...o }) =>
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform float uCam, uCl, uStar, uWet, uEl, uLf, uMt;
uniform vec3 uScr, uBay;
uniform vec4 uMo, uSu, uFu, uSn;
uniform vec2 uBx;
uniform sampler2D uFarT, uHillT, uFujiT, uBio;
vec2 PX, PY;
vec4 tx(sampler2D t, float u, float q, float su, float sq) {
  if (q <= .002 || q >= .998) return vec4(0.);
  vec4 s = textureGrad(t, vec2(u, 1. - q), PX * vec2(su, sq), PY * vec2(su, sq));
  s.rgb /= max(s.a, 1e-3);
  return s;
}
// 平平的一轮日，或者月（没亮的那一半比天略浅）
vec3 orb(vec3 c, vec2 p, float hid) {
  if (uSu.w > .004) {
    float r = length(p - uSu.xy) / (uSu.z * ${fl(sun)});
    c = mix(c, cO, uSu.w * (1. - hid) * smoothstep(1. + uPix.x / uSu.z * 1.2, 1., r));
  }
  if (uMo.w > .004 && uNight > .02) {
    vec2 m = (p - uMo.xy) / .0330;
    float r = length(m), e = uPix.x / .0330;
    if (r < 1.1) {
      float ph = uMo.z, tx_ = cos(ph * 6.2832), lim = tx_ * sqrt(max(0., 1. - m.y * m.y));
      float lit = ph < .5 ? smoothstep(-e, e, m.x - lim) : smoothstep(-e, e, -m.x - lim);
      float in_ = smoothstep(1. + e, 1. - e, r) * (1. - hid) * uMo.w * smoothstep(.0, .5, uNight);
      c = mix(c, mix(mix(cT, cM, .75), cO, lit), in_);
    }
  }
  return c;
}
// 星：一粒粒平涂的圆点，大小三种
float stars(vec2 p, float dens) {
  float a = 0.;
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? .034 : .062;
    vec2 q = p / s;
    ivec2 i = ivec2(floor(q));
    float r = h2(i + k * 57);
    if (r > dens * (k == 0 ? .42 : .30)) continue;
    vec2 f = (fract(q) - .2 - .6 * vec2(h2(i + 91), h2(i + 13))) * s;
    float R = (k == 0 ? .00075 : .00135) * (.7 + .8 * h2(i + 7)), tw = .72 + .28 * sin(uT * (.6 + r * 3.) + r * 90.);
    a = max(a, smoothstep(R + uPix.x * .8, R - uPix.x * .3, length(f)) * tw);
  }
  return a;
}
#define FC gl_FragCoord.xy
${o.sky}
${o.hill}
vec3 back(vec2 p) {
  vec2 r = vec2((p.x - XC) / uMt + XC, (p.y - uYh) / uMt);
  float y = r.y, fj = uFu.y, q = (y + .004) / ${fl(far[0])};
  vec4 s = tx(uFarT, uScr.x * ${fl(turns(1.905, far))} - r.x / ${fl(far[1])}, q, 1. / (${fl(far[1])} * uMt), 1. / (${fl(far[0])} * uMt));
  float hid = s.a;
  vec4 f = vec4(0.);
  float qq = 0.;
  if (fj > .003) {
    float w = ${fl(fuji[1])} * uFu.z, u = (p.x - uFu.x) / (w * uMt) + .5;
    qq = (y + .004) / (w * ${fl(fuji[0])});
    if (u > 0. && u < 1.) f = tx(uFujiT, u, qq, 1. / (w * uMt), 1. / (w * ${fl(fuji[0])} * uMt));
    hid = max(hid, f.a * fj);
  }
  vec3 c = sky(p, hid);
  if (s.a > .003) c = mix(peak(c, s, p, q, floor(FC + vec2(uScr.x * ${fl((turns(1.905, far) * far[1]).toFixed(4))} / uPix.x, 0.))), mix(c, mix(cH, cM, .45), s.a * .85), fj); // 主角一来，身后的山退成淡淡一片
  ${veil ? 'c = veil(c, p, 0);' : ''}
  if (f.a > .003) c = mix(c, land(c, f, p, qq, FC), fj);
  ${veil ? 'if (fj > .003) c = mix(c, veil(c, p, 1), fj);' : ''}
  q = (y + .008) / ${fl(near[0])};
  s = tx(uHillT, uScr.y * ${fl(turns(1.744, near))} - r.x / ${fl(near[1])}, q, 1. / (${fl(near[1])} * uMt), 1. / (${fl(near[0])} * uMt));
  if (s.a > .003) c = slope(c, s, p, q, floor(FC + vec2(uScr.y * ${fl((turns(1.744, near) * near[1]).toFixed(4))} / uPix.x, 0.)));
  return ${veil ? 'veil(c, p, 2)' : 'c'};
}
${o.ground}
void main() {
  PX = dFdx(v);
  PY = dFdy(v);
  vec3 c = v.y < uYh ? ground(v) : back(v);
  o = vec4(c * (1. + mot(FC) * .045), 1.);
}
`;
// ── 站台：平涂的台面、一道护栏、灯下一圈光 ──
export const FS_STA =
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp;
uniform float uCov;
#define HF 1.72
#define ZB 19.5
void main() {
  float ye = uYh - uF * HF / ZB, dy = uYh - v.y, n = gn(gl_FragCoord.xy + 17.), n2 = gn(gl_FragCoord.xy + 233.);
  vec3 c;
  float a = 1.;
  if (v.y > ye) {
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float h = (v.y - ye) * ZB / uF, px = ZB / uF * fwidth(v.y), w = X - uSt.x;
    if (h > 1.3) discard;
    float pf = abs(fract(w / 2.1) - .5) * 2.1, ps = step(pf, .075) * step(h, 1.12);
    float r = step(abs(h - .92), .065) + step(abs(h - .52), .065);
    float l = clamp(max(r, ps), 0., 1.), sn = uCov * (step(abs(h - 1.03), .055) + step(abs(h - 1.17), .055) * step(pf, .11));
    c = mix(mix(kA1, kA2, step(.02, fract(w / 2.1) - .5)), kP0, clamp(sn, 0., 1.));
    a = max(l, min(sn, 1.));
    if (a < .01) discard;
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float w = X - uSt.x, wob = (sn(vec2(w * .05, Z * .09)).r - .5) * 1.6;
    // 台面：远处亮，近处一道边，边底下是暗的
    float t = smoothstep(15.5, 8.6, Z + wob) * .52;
    c = m3(kU0, kU1, kU2, t, n, n2);
    c = mix(c, m3(kE0, kE1, kE2, t, n, n2), uCov);
    float px = Z / uF * fwidth(v.y) * Z / HF;
    c = mix(c, mix(kD0, kP0, uCov * .75), smoothstep(px, .0, abs(Z - 8.75) - .16));
    c = mix(c, kU2, step(Z, 8.15));
    if (uSp.z * uCov > .3)
      for (int i = 0; i < 9; i++) { // 雪上一串脚印
        vec2 q = vec2((X - uSp.x + .34 + float(i) * .46) / .13, (Z - uSp.y - ((i & 1) == 0 ? .12 : -.12) + .04) / .085);
        c = mix(c, kE2, step(length(q), 1.) * uSp.z * step(float(i), 8. * uSp.z));
      }
    float sh = exp(-pow((X - uSp.x - .5) / .95, 2.) - pow((Z - uSp.y + .10) / .20, 2.));
    c = mix(c, mix(kE1, kE2, .8), ink(sh * 1.3, n) * uSp.w);
    vec2 q = vec2((X - uSt.z) / 2.6, (Z - 11.2) / 2.8);
    float L = exp(-dot(q, q) * .8) * uSt.w * uNight;
    c = mix(c, mix(c, cL, .75), ink(L * .9, n2));
  }
  o = vec4(c * a, a);
}
`;
// ── 隧道：深色的壁，一盏盏平涂的灯掠过去 ──
export const FS_FX =
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
void main() {
  float Z = 3.3, X = (XC - v.x) * Z / uF, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float w = X - uTun.x + uTun.w, y = (v.y - uYh) * Z / uF, n = gn(gl_FragCoord.xy), n2 = gn(gl_FragCoord.xy + 133.);
  vec3 c = mix(kK0 * .62, kK0 * .92, ink(smoothstep(-.9, 1.1, y + .4 * (sn(vec2(w * .004, .3)).r - .5)) * .8, n));
  float px = Z / uF * fwidth(v.y), cb = 0.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i), q = fract(w / 24. + .5) * 2. - 1., yy = -.26 - fi * .085 - (1. - q * q) * (.075 + .02 * fi);
    cb = max(cb, smoothstep(px * 1.6, px * .4, abs(y - yy)));
  }
  c = mix(c, mix(kP2, kK0, .35), cb * .8);
  float lx = (fract(w / 24.) - .5) * 24., bl = .16 + uSpd * 1.15, al = max(abs(lx) - bl, 0.), h = y - .80;
  float g = exp(-al * .42) / (1. + uSpd * .45) * (.5 * exp(-h * h * 2.2) + .22 * exp(-h * h * .3));
  c = mix(c, mix(kK0, cL, .72), ink(clamp(g * 1.25, 0., 1.), n2));
  c = mix(c, cL, smoothstep(.034, .020, abs(h)) * smoothstep(bl + .55, bl * .45, abs(lx)));
  c = mix(c, cF, ink(clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.), n));
  o = vec4(c * in0, in0);
}
`;
// ── 云和云上的字 ──云是平涂的两块：上面亮，底下用油墨笔扫暗一道
export const CAPS = `
uniform vec4 uB[24], uC[24], uE;
uniform int uNb;
uniform float uPx, uSo;
float cap(vec2 p, vec4 b) {
  p.x -= clamp(p.x, min(b.x + b.w, b.y - b.w), b.y - b.w);
  p.y -= b.z;
  return length(p) - b.w;
}
float wisp(vec2 p, vec4 b) {
  vec2 r = vec2((b.y - b.x) * .5, b.w);
  p = vec2(p.x - (b.x + b.y) * .5, p.y - b.z);
  float a = length(p / r), q = length(p / (r * r));
  return a * (a - 1.) / max(q, 1e-4);
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
// 整朵云离边多远（里面是负的）；e另算两头尖的那几缕；A浓淡
float body(vec2 w, float k, out float e, out float A) {
  float d = 1e3;
  e = 1e3;
  A = 0.;
  for (int i = 0; i < uNb; i++) {
    if (uC[i].x < .004) continue;
    if (uC[i].y > .5) e = min(e, wisp(w, uB[i]));
    else d = smin(d, cap(w, uB[i]), k);
    A = max(A, uC[i].x);
  }
  return d;
}
`;
export const FS_XIA =
  PRINT +
  CAPS +
  `
in vec2 v;
out vec4 o;
void main() {
  float e, A, e2, A2, d = body(v, .010, e, A);
  o = vec4(0.);
  if (min(d, e) > .02) discard;
  float n = gn(gl_FragCoord.xy + 61.), px = uPx;
  float foot = smoothstep(uE.z - uE.w, uE.z, v.y);
  float in_ = smoothstep(px * .7, -px * .7, d) * mix(mix(.0, 1., step(n, foot * 1.15)), 1., uSo), ie = smoothstep(px * .7, -px * .7, e);
  float up = body(v + vec2(-.0035, .0075), .010, e2, A2); // 往左上挪一点，没盖住的就是背光的底
  vec3 c = mix(kN0, kN1, ink(smoothstep(-.0045, .0005, up) * .95, n));
  float a = max(in_ * .985, ie * .9);
  o = vec4(c * a, a) * A;
}
`;
// 印字：油墨从砂目里一粒粒吃实；散的时候反过来
// 题字：云亮就用深的墨，云暗（夜里）就用浅的
export const FS_ROW_ = (n = 'gn(gl_FragCoord.xy + 141.)', yun = 'kN0') =>
  PRINT +
  `
in vec2 v, t;
out vec4 o;
uniform sampler2D uTx;
uniform vec4 uR, uM, uG;
uniform vec2 uEm;
float inkd(vec2 q) { return texture(uTx, q).r * step(uM.y + .0008, q.y) * step(q.y, uM.y + uM.w - .0008) * step(0., q.x); }
void main() {
  if (uEm.x > 0.) {
    vec2 d = (v - uR.xy - uR.zw * .5) / (uR.w * .5);
    float bar = step(abs(d.x), .07) * step(abs(d.y), .62) * (.55 + .45 * sin(uEm.y * 5.));
    o = vec4(kD0, 1.) * bar * uEm.x;
    return;
  }
  vec3 s = texture(uTx, t).rgb;
  float p = max(step(.5, s.b), clamp((uG.x - s.g * 3.) / .42, 0., 1.)), q = clamp(uG.y * 1.45 - (v.x - uR.x) / uR.z * .45, 0., 1.);
  float n = ${n}, a = inkd(t);
  float k = p * (1. - q);
  if (k < .999) a *= smoothstep(n - .12, n + .12, k * 1.24 - .12);
  a *= 1. - .10 * smoothstep(.55, 1., texture(uMd, gl_FragCoord.xy / 512. + .4).b);
  if (a < .004) discard;
  o = vec4(dot(${yun}, vec3(.3, .6, .1)) > .5 ? kU2 : mix(kX, vec3(1.), .25), 1.) * a * uG.z;
}
`;
export const FS_ROW = FS_ROW_();
// ── 雪、雨、花瓣 ── 平涂的圆点、斜线
// cloud：横卷上那一阵雨头顶的云，D是该有多浓；默认是一粒粒的墨点
export const FS_WX_ = (
  rain = 'mix(kP1, kP2, .25)',
  heavy = 0.8,
  cloud = ['ink(D * .75, gn(gl_FragCoord.xy + 81.)) * .7', 'kK0'],
) =>
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uOx, uOy, uLm, uSh;
uniform float uSnowing, uRain, uStr, uPetal;
uniform vec3 uPc;
void main() {
  float a = 0., am = max(uSnowing, uPetal * .55);
  if (am > .01)
    for (int i = 0; i < 5; i++) {
      float fi = float(i), s = i == 0 ? .230 : i == 1 ? .135 : i == 2 ? .086 : i == 3 ? .056 : .036;
      int j = min(i, 3);
      vec2 p = (v - vec2(uOx[j] * (i > 3 ? .62 : 1.), -uOy[j] * (i > 3 ? .62 : 1.))) / s;
      p.x += .22 * sin(uT * .55 + fi * 2. + p.y * 1.1);
      ivec2 b = ivec2(floor(p));
      float r = h2(b + i * 331);
      if (r > am * .74) continue;
      vec2 f = p - vec2(b) - vec2(.2 + .6 * h1(b.x * 31 + b.y * 17 + i), .2 + .6 * h1(b.x * 11 + b.y * 71 + i * 3));
      float R = (i == 0 ? .016 : .020) + .020 * fract(r * 17.3), L = min(uStr * (i == 0 ? 1. : i == 1 ? .72 : i == 2 ? .46 : .22) / s * .030, .02);
      if (uPetal > .01) { // 花瓣一边落一边翻身
        float an = r * 97. + uT * (.25 + .7 * fract(r * 31.));
        f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
        f.y *= 1.45 + 1.1 * abs(sin(an * .7 + r * 40.));
      } else f.x = max(abs(f.x) - L * .5, 0.);
      float w = uPix.x / s;
      a = max(a, smoothstep(R + w, R - w, length(f)) * (i > 2 ? .85 : 1.));
    }
  float rn = 0., sh = 1.;
  if (uSh.x > -8.) {
    vec4 q = (vec4(v.x + (v.y - uYh) * .22) - uSh) / .085;
    sh = clamp(dot(exp(-q * q), vec4(1.)), 0., 1.);
  }
  if (uRain * sh > .01)
    for (int i = 0; i < 3; i++) {
      float s = i == 0 ? .13 : i == 1 ? .080 : .050;
      vec2 dir = normalize(vec2(uStr * (i == 0 ? 1. : i == 1 ? .62 : .36) + .012, -.075)), q = vec2(dot(v, vec2(-dir.y, dir.x)), dot(v, dir));
      q.y -= uOy[i] * 9. + uOx[i] * .2;
      vec2 p = q / vec2(s * .17, s * 3.6);
      ivec2 c = ivec2(floor(p));
      float r = h2(c + i * 719);
      if (r > uRain * sh * .42) continue;
      vec2 f = fract(p) - vec2(.2 + .6 * fract(r * 91.), .5);
      rn = max(rn, step(abs(f.x), max(fwidth(p.x) * .8, .035)) * step(abs(f.y), .16 + .2 * fract(r * 37.)));
    }
  vec3 col = uPetal > .01 ? uPc : cS;
  float A = max(a, rn * ${fl(heavy)});
  if (A < .004 && uSh.x < -8.) discard;
  o = vec4(mix(${rain}, col, step(rn, a)) * A, A);
  if (uSh.x > -8.) {
    float D = sh * smoothstep(uYh + .055, uA * .98, v.y), dk = ${cloud[0]};
    o += vec4(${cloud[1]} * dk, dk) * (1. - A);
  }
}
`;
export const FS_WX = FS_WX_();
// ── 最后过一遍：水珠、倒影、纸 ── 印出来的画没有暗角，也不发光，只有纸的一点起伏
export const FS_POST = (extra = '', shade = 'vec3(.2)') =>
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform sampler2D uS, uD, uRf;
uniform float uDrop, uFade, uFlash, uRa, uGy, uIn;
void main() {
  vec2 uv = vec2(v.x / uXR, v.y / uA), fu = vec2(uv.x, 1. - uv.y);
  vec3 c = textureLod(uS, uv, 0.).rgb;
  ${extra}
  if (uDrop > .004) {
    vec4 d = texture(uD, fu);
    float cv = smoothstep(.42, .50, d.a);
    if (cv > .001) {
      vec2 n = (d.rg / max(d.a, .01) - .5) * 2.;
      vec3 w = textureLod(uS, clamp(uv - n * vec2(.060, .11), .002, .998), 1.5).rgb;
      w = mix(w, kK0, .30 * smoothstep(.1, .8, n.y));
      w = mix(w, kP0, step(.80, dot(normalize(vec3(n, .62)), normalize(vec3(-.42, .62, .66)))) * .9);
      c = mix(c, w, cv);
    }
  }
  if (uRa > .004) {
    // 台灯在右边。左半边的壁暗下去，玻璃上的字才浮得出来
    c *= mix(vec3(1.), ${shade}, smoothstep(1., .16, length((uv - vec2(.17, .5)) * vec2(1.42, .86))) * uRa);
    c = scr(c, texture(uRf, fu).rgb * uRa);
  }
  c = mix(c, mix(cF, vec3(1.), .4), uFlash * .85);
  float lm = dot(c, vec3(.3, .55, .15));
  c = mix(c, vec3(lm) * mix(vec3(1.), cF / max(dot(cF, vec3(.33)), .05), .5), uGy);
  c += (h2(ivec2(gl_FragCoord.xy)) - .5) * .008;
  o = vec4(mix(mix(cM, kK0, .35), c, uFade), 1.);
}
`;
// 木刻的刀痕：深浅过了门槛就下刀。浅的地方是几道细短线，越深线越粗越长，最深只剩细细几条白
export function gouge(n = 512, rows = 48, seed = 3) {
  let s = seed;
  const R = () => {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      return s / 4294967296;
    },
    N = n * n,
    lat = (cx, cy) => {
      // 首尾相接的柔和起伏
      const g = Float32Array.from({ length: cx * cy }, R),
        q = (t) => t * t * (3 - 2 * t);
      return (x, y) => {
        const u = (x / n) * cx,
          v = (y / n) * cy,
          i = Math.floor(u),
          j = Math.floor(v),
          a = q(u - i),
          b = q(v - j),
          G = (p, r) => g[((((j + r) % cy) + cy) % cy) * cx + ((((i + p) % cx) + cx) % cx)];
        return (G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b;
      };
    },
    w1 = lat(5, 9),
    w2 = lat(14, 24),
    m = lat(7, 7),
    long = lat(9, rows),
    long2 = lat(23, rows),
    gr = lat(3, 128),
    gr2 = lat(8, 256),
    h = new Float32Array(N),
    d = new Uint8Array(N * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = y * n + x,
        yy = (y / n) * rows + (w1(x, y) - 0.5) * 1.5 + (w2(x, y) - 0.5) * 0.5,
        i = ((Math.floor(yy) % rows) + rows) % rows,
        f = Math.abs(yy - Math.floor(yy) - 0.5) * 2,
        row = ((i + 0.5) / rows) * n; // 同一刀上取同一行的起伏，刀痕才一整条
      h[p] = f * 0.62 + long(x, row) * 0.62 + long2(x, row) * 0.3 + R() * 0.03;
      d[p * 4 + 1] = 128 + (m(x, y) - 0.5) * 120;
      const g = gr(x, y) * 0.65 + gr2(x, y) * 0.35;
      d[p * 4 + 2] = Math.max(0, Math.min(255, (Math.abs(((g * 5 + w1(x, y) * 0.6) % 1) - 0.5) * 2) ** 1.4 * 255));
      d[p * 4 + 3] = 255;
    }
  const ix = new Uint32Array(N).map((_, i) => i).sort((a, b) => h[a] - h[b]);
  ix.forEach((p, r) => (d[p * 4] = Math.floor((r / N) * 256)));
  return { w: n, h: n, d };
}
// 画一张小图塞进料子的一个通道：先描在画布上，再糊开一点。着色器里过一道门槛，放大了边也是利落的
export function stamp(n, r, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), // OffscreenCanvas在macOS 27上时好时坏，读不回像素
    g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineCap = g.lineJoin = 'round';
  // 左右相接：出了边的从另一头再画一遍
  for (const x of [-n, 0, n]) (g.save(), g.translate(x, 0), draw(g), g.restore());
  const p = g.getImageData(0, 0, n, n).data;
  let a = Float32Array.from({ length: n * n }, (_, i) => p[i * 4 + 3] / 255);
  for (let k = 0; k < 2; k++)
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ]) {
      const b = new Float32Array(n * n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let s = 0;
          for (let j = -r; j <= r; j++) s += a[((y + j * dy + n) % n) * n + ((x + j * dx + n) % n)];
          b[y * n + x] = s / (2 * r + 1);
        }
      a = b;
    }
  return a;
}
