// 着色器。先铺纸，再上底色，最后勾线；夜里的线是泥金，会反光。
// 单位：画高=.52；窗外=米。列车向左开，风景向右走。
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform float uA, uYh, uF, uHc, uT, uNight, uXR, uGd;
uniform vec3 uPt; // uGd: 0墨 1金；uPt: 光照过来的地方和强弱
#define XC (uXR * .5)
uniform vec3 K[24];
uniform sampler2D uN;
#define cT K[0]
#define cM K[1]
#define cH K[2]
#define cC K[3]
#define cG K[4]
#define cF K[19]
#define cL K[20]
#define cO K[21]
#define cR K[22]
#define cS K[23]
float h1(int n) {
  uint x = uint(n) * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return float(x) * (1. / 4294967295.);
}
float h2(ivec2 p) {
  return h1(p.x * 7919 + p.y * 104729 + 17);
}
vec4 sn(vec2 uv) {
  vec2 p = uv * 64. + .5, i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return textureLod(uN, (i + f - .5) / 64., 2.);
}
float river(float X, float Z) {
  float p = smoothstep(.47, .57, sn(vec2(X / 2560., .13)).g);
  if (p < .01) return 0.;
  float zc = 51. + (sn(vec2(X / 1280., .41)).r - .5) * 46., w = (7. + 9. * sn(vec2(X / 640., .77)).g) * p;
  return smoothstep(w + .8 + Z * .006, w - .8 - Z * .006, abs(Z - zc)) * smoothstep(.015, .30, p);
}
vec3 scr(vec3 a, vec3 b) {
  return 1. - (1. - min(a, vec3(1.))) * (1. - clamp(b, 0., 1.));
}
// 一根线在这里是什么颜色：墨有浓淡；金有颗粒，斜斜一道光扫过去的地方更亮
vec3 aur(vec2 p, float n, vec3 lo, vec3 hi) {
  float g = h2(ivec2(gl_FragCoord.xy));
  vec2 d = p - uPt.xy;
  float a = dot(d, vec2(.894, .447)), s = exp(-a * a / .0052) * .55 + exp(-dot(d, d) / .030) * .62;
  float w = clamp(.44 + (n - .5) * 1.0 + s * uPt.z, 0., 1.);
  return mix(lo, hi, w) * (.86 + .22 * g) + vec3(1., .93, .74) * pow(g, 26.) * (.25 + 1.3 * s * uPt.z);
}
vec3 pen(vec2 p) {
  float n = texture(uN, p * vec2(1.3, 1.9)).g;
  float gd = smoothstep(-.10, .10, uGd * 1.2 - .1 - n * .999 + .001);
  vec3 ink = mix(K[17], K[18], smoothstep(.34, .70, n) * .8);
  return gd < .004 ? ink : mix(ink, aur(p, n, K[17], K[18]), gd);
}
`;
export const VS_FULL = `#version 300 es
layout(location = 0) in vec2 q;
uniform float uA, uXR;
out vec2 v;
void main() {
  v = vec2(q.x * uXR, q.y * uA);
  gl_Position = vec4(q * 2. - 1., 0., 1.);
}
`;

// ── 纸、金屑、日月、远山、富士、丘、地、水 ──
export const FS_BG =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform float uCam, uCl, uStar, uWet, uEl, uLf;
uniform vec3 uScr, uBay;
uniform vec4 uMo, uSu, uFu, uSn;
uniform vec2 uBx;
uniform sampler2D uFarT, uHillT, uFujiT, uBio;
vec3 paper(vec2 p, vec3 c) { // 纸纹：几层方向不同的纤维
  float k = mix(1.9, 1., uGd);
  float f = texture(uN, vec2(p.x * 2.1 + p.y * .9, p.y * 7.7 - p.x * 2.6) * k).g - .5,
        g = texture(uN, vec2(p.x * 7.3 - p.y * 3.1, p.y * 2.3 + p.x * 1.7) * k).g - .5,
        b = texture(uN, p * .55 + .3).r - .5;
  c *= 1. + (f * mix(.020, .046, uGd) + g * mix(.020, .034, uGd)) + b * mix(.022, .05, uGd);
  return c;
}
vec3 foil(vec2 p, vec3 c, float am) { // 金笺：一张张金箔接起来，接缝处叠出细线
  if (am > .01) {
    vec2 q = vec2(p.x + uScr.z * .02, p.y) / .118;
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 i = floor(q), e = fract(q);
    float r = h2(ivec2(i) + 31), m = min(min(e.x, 1. - e.x), min(e.y, 1. - e.y));
    float k = (r - .5) * .070;
    k += smoothstep(.024, .0, e.x) * .090 + smoothstep(.024, .0, e.y) * .070;
    float cr = texture(uN, p * vec2(2.7, 3.3) + r).b;
    k += smoothstep(.86, .99, cr) * .020;
    vec2 d = p - uPt.xy;
    float a = dot(d, vec2(.894, .447));
    k += uPt.z * .10 * exp(-a * a / .020) * (.6 + .8 * r);
    c *= 1. + k * am;
  }
  return c;
}
float dust(vec2 p, float dens) { // 洒金：疏密随云走，每一片朝向不同，光扫到时亮一下
  float a = 0.;
  for (int k = 0; k < 3; k++) {
    float s = k == 0 ? 74. : k == 1 ? 132. : 230.;
    vec2 g = p * s;
    ivec2 i = ivec2(floor(g)) + k * 131;
    vec2 f = fract(g) - .5;
    float r = h2(i);
    float th = dens * (k == 0 ? .10 : k == 1 ? .20 : .30);
    if (r > th) continue;
    float r2 = h2(i + 77), r3 = h2(i + 191);
    vec2 of = vec2(r2, r3) * .5 - .25;
    f -= of;
    float an = r2 * 6.28;
    f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
    float R = (k == 0 ? .13 : k == 1 ? .14 : .17) * (.55 + .75 * r3);
    float m = smoothstep(R, R * .55, max(abs(f.x), abs(f.y) * (1. + r2)));
    vec2 d = p - uPt.xy;
    float q = dot(d, vec2(.894, .447));
    float gl = .42 + .58 * pow(.5 + .5 * cos(r3 * 40. + dot(p, vec2(9., 5.)) + uPt.x * 14. + uT * .25), 6.) +
               uPt.z * 1.1 * exp(-q * q / .010);
    a += m * gl * (k == 0 ? 1. : k == 1 ? .85 : .7);
  }
  return min(a, 1.4);
}
vec3 sky(vec2 p) {
  float h = (p.y - uYh) / (uA - uYh),
        hh = h + (texture(uN, vec2(p.x * .16 + uScr.z * .2, h * .22 + .2)).r - .5) * .14;
  vec3 c = mix(cH, cM, smoothstep(-.04, .60, hh));
  c = mix(c, cT, smoothstep(.40, 1.15, hh));
  c = foil(p, paper(p, c), uLf);
  if (uSu.w > .004) {
    vec2 d = (p - uSu.xy) / uSu.z;
    float r = length(d);
    c = mix(c, cG, uSu.w * .34 * exp(-r * .34));
    c = mix(c, cO * (1. + .06 * (texture(uN, d * .12).r - .5)), uSu.w * smoothstep(1.02, .98, r));
  }
  float mr = 1e3;
  if (uMo.w > .004) {
    vec2 m = (p - uMo.xy) / .0330;
    mr = length(m);
    float ph = uMo.z, full = .5 - .5 * cos(ph * 6.2832);
    c = mix(c, cG,
            uMo.w * uGd * (.16 + .84 * full) * (.30 * exp(-max(mr - 1., 0.) * .62) + .10 * exp(-mr * .14)));
    {
      float dy = uMo.w * (1. - uGd) * (1. - uLf * .55);
      c *= 1. - dy * .155 * exp(-max(mr - 1., 0.) * .46) * (.72 + .56 * texture(uN, p * vec2(1.1, 1.6) + .2).r);
    }
    if (mr < 1.12) {
      float tx = cos(ph * 6.2832), lim = tx * sqrt(max(0., 1. - m.y * m.y));
      float lit = ph < .5 ? smoothstep(-.03, .03, m.x - lim) : smoothstep(-.03, .03, -m.x - lim);
      float cr = texture(uN, m * .16 + .37).b, mar = texture(uN, m * .13 + .6).r;
      vec3 ag = mix(vec3(.62, .63, .62), vec3(.93, .935, .92), smoothstep(.30, .62, mar + .12 * cr));
      vec3 mc = mix(mix(vec3(1., .996, .984), ag, uLf), cO, uGd) *
                (1. + (.12 * mar - .07 + .045 * smoothstep(.86, .99, cr)) * uGd);
      float in_ = smoothstep(1.02, .985, mr);
      c = mix(c, mc, in_ * lit * uMo.w);
      float rg = smoothstep(.055, .0, abs(mr - .985));
      c = mix(c, pen(p), rg * mix(mix(.42, .62, 1. - lit), (1. - lit) * .55, uGd) * uMo.w);
    }
  }
  // 霞：一层薄薄的雾带，夜里里面全是金屑
  float cl = sn(vec2(p.x * .26 + uScr.z * 1.6, h * .62 + .15)).r * .72 +
             sn(vec2(p.x * .62 + uScr.z * 2.4, h * 1.5 + .5)).g * .28;
  float bd = smoothstep(.40 - .10 * uCl, .86, cl) * smoothstep(.0, .22, h) * smoothstep(1.30, .62, h);
  c = mix(c, cC, bd * mix(.55, .34, uGd) * (.35 + .9 * uCl));
  if (uStar > .01) {
    float dn = dust(vec2(p.x + uScr.z * .8, p.y),
                    (.045 + .30 * smoothstep(.10, .62, h) * .4 + 1.05 * bd * bd) * uStar) *
               smoothstep(1.0, 1.25, mr) * smoothstep(.02, .14, h);
    c = mix(c, mix(K[18], cS, .18), min(dn, 1.) * .86);
    c += vec3(1., .90, .66) * max(dn - 1., 0.);
  }
  return c;
}
vec2 PX, PY; // 画面坐标的导数，进main就先求好：在分支里现求，图的边上会取错清晰度，露出一条细线
vec4 tx(sampler2D t, float u, float q, float su, float sq) {
  if (q <= .002 || q >= .998) return vec4(0.);
  vec4 s = textureGrad(t, vec2(u, 1. - q), PX * vec2(su, sq), PY * vec2(su, sq));
  s.rgb /= max(s.a, 1e-3);
  return s;
}
// 一重山：底色分阴阳，山头留雪或上石色，山脚化进雾里
vec3 hill(vec3 c, vec4 s, vec2 p, vec3 a, vec3 b, float sn, float q, float f0, float f1, float ln) {
  float t = smoothstep(.10, .86, s.g);
  vec3 m = mix(a, b, t);
  m = mix(m, mix(K[14], b, .25), sn * smoothstep(.36, .66, s.b) * smoothstep(.18, .62, t));
  float fg = smoothstep(f1, f0, q);
  m = mix(m, a * .86, (1. - uGd) * (1. - uSn.x) * .34 * smoothstep(.30, .95, q) * (1. - t * .5));
  m = mix(m, cF, fg);
  m = mix(m, pen(p), mix(s.r, smoothstep(.03, .66, s.r), uGd) * ln * (1. - fg * .92));
  return mix(c, m, s.a);
}
vec3 back(vec2 p) {
  vec3 c = sky(p);
  float y = p.y - uYh;
  float fj = uFu.y;
  float q = (y + .006) / .1736;
  vec4 s = tx(uFarT, uScr.x - p.x * .525, q, .525, 1. / .1736);
  if (s.a > .003) {
    vec3 m = hill(c, s, p, K[5], K[6], uSn.x * mix(1., .62, uGd), q, .02, .50, 1.);
    c = mix(c, m, 1. - .82 * fj);
  }
  if (fj > .003) {
    float w = 1.08 * uFu.z;
    float u = (p.x - uFu.x) / w + .5, qq = (y + .004) / (w * .2344);
    if (u > 0. && u < 1.) {
      vec4 f = tx(uFujiT, u, qq, 1. / w, 1. / (w * .2344));
      if (f.a > .003) {
        vec3 m = hill(c, f, p, K[5], K[6], max(uSn.x, .75) * smoothstep(uFu.w - .1, uFu.w + .1, qq), qq, .0,
                      .40, .95);
        c = mix(c, m, fj);
      }
    }
  }
  float mn = texture(uN, vec2(p.x * .45 + uT * .0020, y * 2.6 + .4)).r;
  c = mix(c, cF, smoothstep(.110, .0, y) * (.22 + .78 * smoothstep(.34, .66, mn)) * .60);
  q = (y + .010) / .1135;
  s = tx(uHillT, uScr.y - p.x * .5734, q, .5734, 1. / .1135);
  if (s.a > .003) c = hill(c, s, p, K[7], K[8], uSn.x * mix(1., .45, uGd), q, .0, .62, .86);
  mn = texture(uN, vec2(p.x * .8 - uT * .0028 + .3, y * 4. + .1)).r;
  c = mix(c, cF, smoothstep(.046, .0, y) * (.40 + .60 * smoothstep(.38, .62, mn)) * .86);
  return c;
}
// 水：一道道起伏的水纹，近疏远密
float waves(float X, float Z, out float al) {
  float n = sn(vec2(X / 210., Z / 150. + uT * .006)).r, m = sn(vec2(X / 44., Z / 30. - uT * .016)).g;
  float L = 15. * log(Z) + 3.4 * (n - .5) * 3. + 1.1 * (m - .5) * 2. +
            .34 * sin(X * .62 + Z * .21 + uT * .7 + n * 9.);
  float w = fwidth(L), f = abs(fract(L) - .5);
  al = smoothstep(.70, .20, w) * smoothstep(.30, .62, m + .25 * sin(X * .05 + floor(L) * 2.4));
  return smoothstep(w * 1.15 + .02, w * .15, f);
}
vec3 water(vec2 p, float X, float Z, float calm) {
  float d = uYh - p.y;
  float r1 = texture(uN, vec2(X / 26., Z / 9. - uT * .030)).r - .5;
  vec2 q = vec2(p.x + r1 * .022 * clamp(26. / Z, .1, 1.),
                uYh + d * .97 + r1 * .030 * clamp(26. / Z, .1, 1.) + .0015);
  vec3 c = mix(back(q), K[11], .52);
  float al, l = waves(X, Z, al);
  vec3 lc = mix(K[12], pen(p), uGd);
  c = mix(c, lc, l * al * mix(.50, .62, uGd) * mix(.7, 1., calm));
  float lx = uMo.w > uSu.w ? uMo.x : uSu.x,
        li = max(uMo.w * (.35 + .65 * (.5 - .5 * cos(uMo.z * 6.2832))) * uNight, uSu.w * .8);
  float g = exp(-pow((p.x - lx) / (.018 + .12 * d / uYh), 2.));
  float sp = smoothstep(.54, .66, texture(uN, vec2(X / 9., Z / 1.7 + uT * .06)).g);
  c = mix(c, uMo.w > uSu.w ? mix(K[14], cO, uGd) : cO,
          li * g * sp * mix(.55, .80, uGd) * smoothstep(.0, .015, d));
  return c;
}
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d, X = uCam + (XC - p.x) * Z / uF;
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  if (uBay.y > 0.) {
    float q = abs(p.x - uBay.x) + (sn(vec2(p.x * 1.7 + uBay.z, Z / 900.)).r - .5) * .20 * uBay.y;
    b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, q));
  }
  float far = smoothstep(14., 230., Z);
  float br = texture(uN, vec2(X / 900., Z / 520.)).g, dr = texture(uN, vec2(X / 42., Z / 20.)).r;
  vec3 c = foil(p, paper(vec2(X * .004, Z * .006), mix(K[9], K[10], clamp(far + (br - .5) * .55, 0., 1.))),
                uLf * .6);
  // 田埂、雪垄：几道长长的线
  float lZ = log(Z),
        H = lZ * 2.55 + sn(vec2(X / 1050., lZ * .034)).r * 2.7 + sn(vec2(X / 380., lZ * .052 + .4)).g * .62;
  float f = fract(H), w = fwidth(H), bd = min(f, 1. - f);
  int L = int(floor(H)), L1 = int(floor(H + .5));
  float br0 = sn(vec2(X / (120. + Z * 3.), float(L1) * .37)).g, brk = smoothstep(.36, .60, br0 + .08);
  float ln = smoothstep(w * mix(.9, 1.7, br0) + .002, w * .10, bd) * smoothstep(.62, .16, w) * brk;
  float sh = smoothstep(.26, .0, f) * smoothstep(.62, .16, w);
  c = mix(c, mix(K[9], K[7], .30), sh * .34 * (1. - far));
  // 草点、雪点：一小截一小截的短线
  float lz = log(Z) * 9.;
  int ir = int(floor(lz));
  float fz = fract(lz) - .5;
  float cw = Z * .055;
  float cx = X / cw + h1(ir * 31) * 7.;
  int ic = int(floor(cx));
  float hr = h2(ivec2(ic, ir));
  float da = step(hr, .17 + .30 * smoothstep(.5, .72, dr) * (1. - uSn.x * .7)) *
             smoothstep(.36, .30, abs(fract(cx) - .5) * (1.1 + hr * 3.)) *
             smoothstep(.13, .03, abs(fz - (hr * 3. - .4) * .12)) * smoothstep(160., 60., Z);
  float riv = river(X, Z) * (1. - smoothstep(.05, .25, b.r));
  float wt = uWet * step(h1(L * 31 + 7), .62) * smoothstep(.02, .06 + w, f) * smoothstep(.02, .06 + w, 1. - f) *
             (1. - smoothstep(.3, .7, b.b));
  float shore = mix(5200., 58., smoothstep(.10, .60, b.r)) + 34. * (sn(vec2(X / 1500., .3)).r - .5) +
                7. * (sn(vec2(X / 420., .6)).g - .5),
        sw = 2. + Z * Z * .0008;
  float sea = smoothstep(-sw, sw, Z - shore) * step(.10, b.r);
  float wa = max(max(riv, wt), sea);
  vec3 lc = pen(p);
  c = mix(c, lc, max(ln * mix(.50, .64, uGd), da * mix(.26, .60, uGd)) * (1. - wa));
  if (wa > .004) {
    vec3 q = water(p, X, Z, mix(.4, 1., sea));
    c = mix(c, q, wa);
    float e0 = abs(riv - .5) / max(fwidth(riv), 2e-3);
    c = mix(c, lc, smoothstep(1.9, .5, e0) * step(.02, riv) * .82 * (1. - sea));
    if (b.r > .10) {
      float zp = fwidth(Z) + .02, vis = smoothstep(900., 200., shore);
      float k = abs(Z - shore - 1.4 * sin(uT * .5 + X * .05)) / zp;
      c = mix(c, lc, smoothstep(1.5, .4, k) * .78 * vis);
      float k2 = abs(Z - shore - 6. - 2.0 * sin(uT * .42 + X * .04 + 1.)) / zp;
      c = mix(c, lc, smoothstep(1.2, .3, k2) * .40 * vis * smoothstep(.36, .6, dr));
    }
  }
  float D = mix(560., 900., 1. - uNight) * mix(1., 2.2, sea);
  c = mix(c, cF, (1. - exp(-max(Z - 60., 0.) / D * 1.6)) * .97);
  return c;
}
void main() {
  PX = dFdx(v);
  PY = dFdy(v);
  o = vec4(v.y < uYh ? ground(v) : back(v), 1.);
}
`;

// ── 景物（实例化） ──
export const VS_SPR = `#version 300 es
layout(location = 0) in vec2 q;
layout(location = 1) in vec4 a0;
layout(location = 2) in vec4 a1;
layout(location = 3) in vec4 a2;
layout(location = 4) in vec4 a3;
layout(location = 5) in vec4 a4;
uniform float uA, uYh, uF, uHc, uV, uXR;
out vec2 t, uv0, P0;
flat out vec4 vR, vC, vK;
flat out vec3 vZ;
out float wy;
void main() {
  float z = a0.y;
  float kd = a2.z;
  vec2 sz = vec2(a0.w, a1.x) * uF / z;
  vec2 b = vec2(uXR * .5 - uF * a0.x / z, uYh - uF * (uHc - a0.z) / z);
  float bl =
      kd < 1.5 || (kd > 5.5 && kd < 6.5) ? min(uV * uF / z * mix(.0044, .0008, smoothstep(16., 48., z)), sz.x * 1.2) : 0.;
  vec2 c = q;
  vec2 p = vec2((c.x - .5) * (sz.x + bl * 2.), c.y * sz.y);
  if (kd > 6.5) p.y -= sz.y;
  float s = sin(a4.y), k = cos(a4.y);
  p = vec2(k * p.x - s * p.y, s * p.x + k * p.y);
  if (kd > 5.5 && kd < 6.5) p.y = -p.y;
  vec2 P = b + p;
  float ux = ((c.x - .5) * (sz.x + bl * 2.) / sz.x) + .5;
  if (a2.y > .5) ux = 1. - ux;
  t = vec2(ux, 1. - c.y);
  uv0 = c;
  P0 = P;
  vR = vec4(a1.yzw, a2.x);
  vC = a3;
  vK = vec4(kd, a4.xzw);
  vZ = vec3(z, bl / max(sz.x, 1e-5), a2.w);
  wy = a0.z + c.y * a1.x;
  gl_Position = vec4(P.x / uXR * 2. - 1., P.y / uA * 2. - 1., 0., 1.);
}
`;
export const FS_SPR =
  HEAD +
  `
in vec2 t, uv0, P0;
in float wy;
flat in vec4 vR, vC, vK;
flat in vec3 vZ;
out vec4 o;
uniform sampler2D uAt, uSg, uSl;
uniform vec2 uRz;
uniform vec3 uFg;
uniform vec3 aS[6], aL[6];
uniform float uCam, uWin;
vec2 GX, GY; // 同样先求好导数，图的边上才不会露线
vec4 S(vec2 q) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return textureGrad(uAt, vR.xy + q * vR.zw, GX, GY);
}
void main() {
  GX = dFdx(t) * vR.zw;
  GY = dFdy(t) * vR.zw;
  float k = vK.x, z = vZ.x;
  if (k > 6.5) {
    vec4 s = texture(uSl, vR.xy + t * vR.zw);
    if (s.a < .004) discard;
    vec3 c = s.rgb / s.a * (1. + (texture(uN, P0 * vec2(9., 3.5)).g - .5) * .11) * vC.rgb;
    float l = exp(-dot(P0 - uPt.xy, P0 - uPt.xy) * 60.);
    c += vec3(.20, .15, .06) * l * vC.a;
    o = vec4(c, 1.) * s.a * vK.y;
    return;
  }
  if (k > 2.5 && k < 3.5) {
    vec2 p = (uv0 - .5) * 2.;
    float d = dot(p, p);
    if (d > 1.) discard;
    float g = pow(1. - d, 2.2) * vC.a * vK.y;
    o = vec4(vC.rgb * g, g * vK.w);
    return;
  }
  if (k > 1.5 && k < 2.5) {
    float x = uv0.x * 2. - 1.;
    float y = mix(uv0.y, 1. - uv0.y, 0.) - mix(.06, .94, x * x);
    float w = fwidth(uv0.y);
    float a = smoothstep(w * 1.25, w * .25, abs(y)) * vK.y;
    if (a < .004) discard;
    o = vec4(pen(P0) * a, a);
    return;
  }
  if (k > 4.5 && k < 5.5) {
    float y = uv0.y, x = abs(uv0.x - .5) * 2.;
    float hw = mix(1., .16, y);
    float a = smoothstep(hw, hw * .10, x) * pow(y, 1.3) * smoothstep(0., .10, y);
    o = vec4(vC.rgb * vC.a * a, 0.);
    return;
  }
  float bl = vZ.y;
  vec4 s;
  bool sg = k > 3.5 && k < 4.5;
  if (sg)
    s = texture(uSg, t);
  else if (bl < .006)
    s = S(t);
  else {
    s = vec4(0.);
    int n = bl < .05 ? 5 : 9;
    for (int i = 0; i < n; i++) s += S(vec2(t.x + (float(i) / float(n - 1) - .5) * 2. * bl, t.y));
    s /= float(n);
  }
  if (s.a < .004) discard;
  vec3 m = s.rgb / s.a;
  int ac = int(vK.z + .5);
  if (ac > 8) ac = 0;
  bool hs = ac == 4 || ac == 5 || sg;
  float tn = m.g;
  vec3 lo = hs ? K[13] : mix(K[7], K[13], .35), hi = hs ? K[14] : mix(mix(K[8], K[7], .18), K[14], uWin);
  vec3 c = mix(lo, hi, smoothstep(.10, .94, tn));
  if (sg)
    c = mix(vec3(.060, .046, .046), K[13], uGd * .8) + tn * .10 * vec3(1., .86, .80);
  else if (ac == 4)
    c *= mix(mix(.84, .94, uGd), 1.05, uv0.y);
  c *= 1. + (texture(uN, P0 * vec2(3.1, 2.3)).g - .5) * .07;
  if (ac > 0 && ac != 4) {
    float r = texture(uN, P0 * 9. + vZ.z).g;
    vec3 q = mix(aS[ac], aL[ac], ac == 5 ? .35 + .65 * tn : smoothstep(.30, .68, r));
    c = mix(c, q, m.b * .96);
  }
  c = mix(c,
          sg ? aur(P0, texture(uN, P0 * vec2(1.3, 1.9)).g, mix(vec3(.66, .50, .25), K[17], uGd),
                   mix(vec3(.97, .86, .62), K[18], uGd))
             : pen(P0),
          mix(m.r, smoothstep(.02, .62, m.r), sg ? 1. : uGd) * .97);
  if (ac == 0 || ac == 4) c = mix(c, mix(vC.rgb, vec3(1., .95, .84), .22), min(1., m.b * vC.a));
  float f = 1. - exp(-max(z - uFg.x, 0.) / uFg.y);
  f = max(f, uFg.z * smoothstep(7., 0., wy) * smoothstep(50., 300., z));
  f = max(f, .90 * smoothstep(1.1, -.2, wy) * smoothstep(24., 60., z));
  f *= (1. - vK.w);
  vec3 fc = mix(cF, mix(K[9], K[10], smoothstep(14., 230., z)),
                smoothstep(3., .0, wy) * (1. - smoothstep(60., 300., z)));
  c = mix(c, fc, f * .97);
  float a = vK.y;
  if (k > 5.5) {
    vec2 fp = gl_FragCoord.xy / uRz;
    float d = max(uYh - fp.y * uA, 1e-4), Zg = uHc * uF / d;
    float w = vK.z > 8.5 ? 1. : river(uCam + (.5 - fp.x) * uXR * Zg / uF, Zg);
    a *= w * .30 * smoothstep(1., .25, uv0.y);
    if (a < .004) discard;
    c = mix(c, K[11], .35);
  }
  o = vec4(c, 1.) * s.a * a;
}
`;

// ── 月台：几道透视线、一排栏杆、灯下一圈暖光、快被盖住的脚印 ──
export const FS_STA =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp;
uniform float uCov;
#define HF 1.72
#define ZB 19.5
void main() {
  float ye = uYh - uF * HF / ZB, ed = 1.;
  float dy = uYh - v.y;
  vec3 c;
  float a = 1.;
  vec3 lc = pen(v);
  vec3 g0 = mix(K[9], K[13], .10), g1 = mix(K[10], K[14], .62 * uCov);
  if (v.y > ye) { // 栏杆
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    ed = smoothstep(0., 1.2, min(X - uSt.x, uSt.y - X));
    float h = (v.y - ye) * ZB / uF;
    if (h > 1.12) discard;
    float px = ZB / uF * fwidth(v.y);
    float w = X - uSt.x;
    float r = smoothstep(px * 1.2, px * .3, abs(h - .98)) + smoothstep(px * 1.0, px * .2, abs(h - .55)) * .8;
    float pf = abs(fract(w / 1.9) - .5) * 1.9;
    float ps = smoothstep(px * 1.1 + .022, px * .2 + .018, pf) * step(h, 1.06);
    float sm = abs(fract(w / .38) - .5) * .38;
    float th = smoothstep(px * 1.0, px * .2, sm) * step(h, .98) * step(.10, h) * .55;
    float l = clamp(max(max(r, ps), th), 0., 1.);
    float sn = uCov * smoothstep(px * .6, -px * .4, abs(h - 1.02) - .035 - .014 * sin(w * 3.1));
    c = mix(lc, K[14], sn);
    a = max(l * .86, sn * .95);
    if (a < .01) discard;
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float w = X - uSt.x;
    ed = smoothstep(.10, .75, min(w, uSt.y - X) + (texture(uN, vec2(Z * .21, .4)).r - .5) * .9);
    float n = texture(uN, vec2(w * .040, Z * .070)).r, m = texture(uN, vec2(w * .21, Z * .27)).g;
    c = mix(g0, g1, clamp(.30 + .62 * smoothstep(6., 17., Z) + (n - .5) * .30, 0., 1.));
    float px = Z / uF * fwidth(v.y) * Z / HF;
    float bare = mix(1., smoothstep(.52, .62, m * .6 + n * .4), uCov * .85);
    float e = smoothstep(px * 1.3, px * .3, abs(Z - 8.1)) + smoothstep(px * 1.3, px * .3, abs(Z - 8.75)) * .8 +
              smoothstep(px * 1.2, px * .2, abs(Z - ZB + .4)) * .7;
    float jx = abs(fract(w / 2.4) - .5) * 2.4, pw = Z / uF * fwidth(v.x);
    float j = smoothstep(pw * 1.2, pw * .2, jx) * step(8.75, Z) * .42;
    c = mix(c, lc, clamp(e * mix(.45, 1., bare) * .9 + j * bare, 0., 1.) * .86);
    c = mix(c, mix(K[9], K[7], .4), smoothstep(8.1, 7.6, Z) * .55);
    float lz = log(Z) * 13.;
    int ir = int(floor(lz));
    float cx = w / (Z * .060) + h1(ir * 31) * 7.;
    int ic = int(floor(cx));
    float hr = h2(ivec2(ic, ir));
    float da = step(hr, .10) * smoothstep(.34, .28, abs(fract(cx) - .5) * (1.2 + hr * 8.)) *
               smoothstep(.14, .04, abs(fract(lz) - .5));
    c = mix(c, lc, da * .42 * uCov);
    if (uSp.z * uCov > .3) {
      for (int i = 0; i < 9; i++) {
        float fx = uSp.x - .34 - float(i) * .46, fz = uSp.y + ((i & 1) == 0 ? .12 : -.12) - .04;
        vec2 q = vec2((X - fx) / .120, (Z - fz) / .080);
        float r = length(q);
        c = mix(c, lc,
                smoothstep(1.0, .80, r) * smoothstep(.55, .80, r) * .75 * uSp.z * smoothstep(9., 3., float(i)));
        c = mix(c, g0, smoothstep(1., .4, r) * .45 * uSp.z * smoothstep(9., 3., float(i)));
      }
    }
    float sh = exp(-pow((X - uSp.x + .16) / .42, 2.) - pow((Z - uSp.y + .12) / .26, 2.));
    c = mix(c, mix(K[9], K[13], .5), sh * .50 * uSp.w);
    vec2 q = vec2((X - uSt.z) / 2.5, (Z - 11.2) / 2.6);
    float L = exp(-dot(q, q) * .85) * uSt.w;
    c = scr(c, cL * L * mix(.10, .36, uGd));
    c = mix(c, scr(c, vec3(1., .9, .7) * .25), L * .4);
  }
  a *= ed;
  o = vec4(c * a, a);
}
`;

// ── 隧道：黑漆一样的墙，几根电缆，一盏盏掠过的灯 ──
export const FS_FX =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
void main() {
  float Z = 3.3, X = (XC - v.x) * Z / uF, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float w = X - uTun.x + uTun.w, y = (v.y - uYh) * Z / uF;
  vec3 c = mix(vec3(.018, .026, .050), vec3(.034, .046, .082), texture(uN, vec2(w * .0030, y * .55)).r);
  c *= .90 + .22 * texture(uN, vec2(w * .0011, y * 2.6)).g;
  float px = Z / uF * fwidth(v.y);
  float cb = 0.;
  for (int i = 0; i < 4; i++) {
    float fi = float(i), sp0 = 24., q = fract(w / sp0 + .5) * 2. - 1.;
    float yy = -.24 - fi * .060 - (1. - q * q) * (.070 + .018 * fi);
    cb += smoothstep(px * 1.35, px * .25, abs(y - yy)) * (.70 - .10 * fi);
  }
  c = mix(c, vec3(.80, .64, .38), clamp(cb, 0., 1.) * .44);
  float sp = 24., lx = (fract(w / sp) - .5) * sp, bl = .16 + uSpd * 1.15;
  float al = max(abs(lx) - bl, 0.);
  float g = exp(-al * .42) * (1. / (1. + uSpd * .45));
  float h = y - .80;
  c += vec3(1., .70, .36) * g * (.22 * exp(-h * h * 2.6) + .08 * exp(-h * h * .35));
  float lp = smoothstep(.030, .006, abs(h)) * smoothstep(bl + .55, bl * .45, abs(lx));
  c = scr(c, vec3(1., .84, .56) * lp * (1.3 / (1. + uSpd * .35)));
  float rim = exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4);
  c = mix(c, cF, clamp(rim * .40, 0., 1.));
  o = vec4(c * in0, in0);
}
`;

// ── 雪、雨、花瓣 ──（雪像弹上去的白粉，一粒一粒是清楚的）
export const FS_WX =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform vec4 uOx, uOy, uLm;
uniform float uSnowing, uRain, uStr, uPetal;
uniform vec3 uPc;
uniform vec4 uSh;
void main() {
  float a = 0.;
  float lit = 0.;
  if (uLm.z > .01) {
    float q = clamp((uLm.y - v.y) / .30, 0., 1.);
    lit = uLm.z * exp(-pow((v.x - uLm.x) / (.020 + .14 * q), 2.)) * step(v.y, uLm.y + .004) * (1. - .55 * q);
  }
  float am = max(uSnowing, uPetal * .55);
  if (am > .01) {
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float s = i == 0 ? .260 : i == 1 ? .150 : i == 2 ? .096 : i == 3 ? .062 : .040;
      float st = uStr * (i == 0 ? 1. : i == 1 ? .72 : i == 2 ? .46 : i == 3 ? .28 : .16);
      int j = i > 3 ? 3 : i;
      vec2 p = (v - vec2(uOx[j] * (i > 3 ? .62 : 1.), -uOy[j] * (i > 3 ? .62 : 1.))) / s;
      p.x += .22 * sin(uT * .55 + fi * 2. + p.y * 1.1);
      ivec2 b = ivec2(floor(p));
      for (int k = -1; k <= 1; k++) {
        ivec2 c = b + ivec2(k, 0);
        float r = h2(c + i * 331);
        if (r > am * (i == 0 ? .30 : .80)) continue;
        vec2 f = p - vec2(c) - vec2(h1(c.x * 31 + c.y * 17 + i), .2 + .6 * h1(c.x * 11 + c.y * 71 + i * 3));
        float R = (i == 0 ? .012 + .010 * fract(r * 17.3) : .013 + .021 * fract(r * 17.3));
        if (uPetal > .01) {
          float an = uT * (1. + r * 3.) + r * 40.;
          f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
          f.y *= 2.1;
          R *= 1.35;
        }
        float L = min(st / s * .030, .016);
        f.x = max(abs(f.x) - L * .5, 0.);
        float d = length(f);
        float w = fwidth(v.x) / s * 1.3;
        a += smoothstep(R + w, R - w, d) *
             (i == 0   ? .95
              : i == 1 ? .92
              : i == 2 ? .84
              : i == 3 ? .70
                       : .52) /
             (1. + L * 1.6);
      }
    }
  }
  float rn = 0., sh = 1.;
  if (uSh.x > -8.) {
    vec4 q = (vec4(v.x + (v.y - uYh) * .22) - uSh) / .085;
    sh = clamp(dot(exp(-q * q), vec4(1.)), 0., 1.);
  }
  if (uRain * sh > .01) {
    for (int i = 0; i < 3; i++) {
      float s = i == 0 ? .13 : i == 1 ? .080 : .050;
      vec2 dir = normalize(vec2(uStr * (i == 0   ? 1.
                                        : i == 1 ? .62
                                                 : .36) +
                                    .004 + (uSh.x > -8. ? .017 : 0.),
                                -.075));
      vec2 q = vec2(dot(v, vec2(-dir.y, dir.x)), dot(v, dir));
      q.y -= uOy[i] * 9. + uOx[i] * .2;
      vec2 p = q / vec2(s * .17, s * 4.6);
      ivec2 c = ivec2(floor(p));
      float r = h2(c + i * 719);
      if (r > uRain * sh * .56) continue;
      vec2 f = fract(p) - vec2(.2 + .6 * fract(r * 91.), .5);
      float w = fwidth(p.x);
      rn += smoothstep(w * 1.05, w * .1, abs(f.x)) * smoothstep(.48, .05, abs(f.y)) *
            (i == 0   ? .62
             : i == 1 ? .48
                      : .34);
    }
  }
  vec3 col = uPetal > .01 ? uPc : cS;
  a = clamp(a, 0., 1.);
  vec3 c = mix(col, cL, lit * .45);
  if (uSh.x > -8.) rn = rn * .72;
  rn = min(rn, 1.);
  float A = clamp(a + rn * .80, 0., 1.);
  if (A < .004 && uSh.x < -8.) discard;
  vec3 rc = mix(mix(K[18], K[12], .4), cS, mix(.0, .55, uGd));
  o = vec4(mix(c, rc, rn / max(a + rn, 1e-3)) * A, A);
  if (uSh.x > -8.) {
    float dk = sh * smoothstep(uYh + .055, uA * .98, v.y + .020 * (sn(vec2(v.x * 1.9, .3)).r - .5) * 4.) * .60;
    o += vec4(mix(cT, K[13], .55) * dk, dk) * (1. - A);
  }
}
`;

// ── 玻璃：雾、字、水珠、倒影 ──
export const FS_POST =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform sampler2D uS, uD, uFm, uWr, uRf;
uniform float uDrop, uMist, uFade, uFlash, uRa, uGy;
uniform vec4 uWa;
vec4 w4(float x) {
  float x2 = x * x, x3 = x2 * x;
  return vec4(-x3 + 3. * x2 - 3. * x + 1., 3. * x3 - 6. * x2 + 4., -3. * x3 + 3. * x2 + 3. * x + 1., x3) / 6.;
}
vec3 bic(vec2 uv, float l) {
  vec2 sz = vec2(textureSize(uS, int(l)));
  uv = uv * sz - .5;
  vec2 f = fract(uv);
  uv -= f;
  vec4 X = w4(f.x), Y = w4(f.y);
  vec4 c = vec4(uv.x - .5, uv.x + 1.5, uv.y - .5, uv.y + 1.5);
  vec4 s = vec4(X.x + X.y, X.z + X.w, Y.x + Y.y, Y.z + Y.w);
  vec4 of = (c + vec4(X.y, X.w, Y.y, Y.w) / s) / sz.xxyy;
  vec3 a = textureLod(uS, vec2(of.x, of.z), l).rgb, b = textureLod(uS, vec2(of.y, of.z), l).rgb,
       d = textureLod(uS, vec2(of.x, of.w), l).rgb, e = textureLod(uS, vec2(of.y, of.w), l).rgb;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(e, d, sx), mix(b, a, sx), sy);
}
void main() {
  vec2 uv = vec2(v.x / uXR, v.y / uA), fu = vec2(uv.x, 1. - uv.y);
  vec3 c = textureLod(uS, uv, 0.).rgb;
  if (uDrop > .004) {
    vec4 d = texture(uD, fu);
    float cv = smoothstep(.30, .62, d.a);
    if (cv > .001) {
      vec2 n = (d.rg / max(d.a, .01) - .5) * 2.;
      vec3 w = textureLod(uS, clamp(uv - n * vec2(.050, .095), .002, .998), 2.8).rgb;
      float sp = pow(max(0., dot(normalize(vec3(n, .62)), normalize(vec3(-.42, .62, .66)))), 26.);
      w = mix(w, w * w * 1.08, .34 * smoothstep(-.1, .9, n.y));
      w = scr(w, mix(cH, vec3(1.), .45) * (.24 * smoothstep(-.05, -.85, n.y) + sp * .34));
      c = mix(c, w, cv * .88);
    }
  }
  vec3 b3 = bic(uv, 3.), b5 = bic(uv, 5.);
  vec3 hot = max(b3 - vec3(.62, .60, .72), 0.) * uGd;
  c = scr(c, hot * .55 + max(b5 - .60, 0.) * .45 * uGd);
  vec4 fm = texture(uFm, fu);
  float n = sn(v * vec2(.62, .69)).g * .6 + texture(uN, v * vec2(1.7, 1.83)).g * .4;
  float wr = texture(uWr, fu).r * uWa.x;
  float dens = clamp(max(fm.r, uMist * (.84 + .62 * (n - .5))) * (1. - fm.g), 0., 1.);
  if (dens > .003 || wr > .003) {
    float ra = h2(ivec2(gl_FragCoord.xy)) * 6.2832;
    vec3 fb = vec3(0.);
    for (int i = 0; i < 10; i++) {
      float an = ra + float(i) * .6283, rr = .010 + .0046 * float(i);
      fb += textureLod(uS, clamp(uv + vec2(cos(an) / uXR, sin(an) / uA) * rr, .004, .996), 3.6).rgb;
    }
    fb = mix(bic(uv, 5.), fb / 10., .58);
    fb += max(b5 - .34, 0.) * vec3(.40, .31, .18) * uGd;
    vec3 veil = mix(mix(mix(cF, cH, .30), vec3(1.), .50), mix(cM, cF, .62), uGd);
    vec3 fg = mix(fb, veil, (.24 + .40 * dens) * mix(1.18, 1.15, uGd));
    float mg = h2(ivec2(gl_FragCoord.xy / 1.6) + 91);
    fg *= .988 + .024 * mg;
    fg = mix(fg, fg * 1.05, smoothstep(.45, .62, n) * .5);
    c = mix(c, fb, smoothstep(.02, .46, dens));
    c = mix(c, fg, smoothstep(.0, .70, dens));
    float gx =
              (texture(uWr, fu + vec2(.0012 / uXR, 0.)).r - texture(uWr, fu - vec2(.0012 / uXR, 0.)).r) * uWa.x,
          gy = (texture(uWr, fu + vec2(0., .0022)).r - texture(uWr, fu - vec2(0., .0022)).r) * uWa.x;
    vec3 cl = textureLod(uS, clamp(uv + vec2(gx, -gy) * vec2(.0045, .0080), .002, .998), 1.).rgb;
    vec3 pk = pen(v);
    cl = mix(mix(cl, K[17], uWa.y), pk * 1.06 + vec3(.05, .04, .02), smoothstep(.2, .8, uGd) * .97);
    c = mix(c, cl, wr * smoothstep(.02, .26, dens));
    c = mix(scr(c, vec3(1.) * clamp(gx + gy, 0., 1.) * .12 * dens * (1. - wr)),
            c * (1. - .34 * clamp(gx + gy, 0., 1.) * dens * (1. - wr)), uGd);
  }
  if (uRa > .004) {
    vec2 g0 = fu + vec2(-.0036, .0054);
    vec3 r = texture(uRf, fu).rgb +
             (texture(uRf, g0 + vec2(.0016, .0011)).rgb + texture(uRf, g0 + vec2(-.0016, .0011)).rgb +
              texture(uRf, g0 + vec2(.0016, -.0032)).rgb + texture(uRf, g0 + vec2(-.0016, -.0032)).rgb) *
                 .040 *
                 (1. - smoothstep(.60, .42, fu.x) * smoothstep(.20, .31, fu.y) * smoothstep(.54, .45, fu.y));
    c = scr(c, r * uRa);
  }
  vec2 e = uv * (1. - uv);
  float vg = pow(clamp(e.x * e.y * 22., 0., 1.), .20);
  c *= mix(mix(.93, .82, uGd), 1., vg);
  vec3 veil = mix(cF, vec3(1.), mix(.45, .08, uGd));
  c = mix(c, veil, uFlash * mix(1., .62, uGd));
  float lm = dot(c, vec3(.3, .55, .15));
  c = mix(c, vec3(lm) * mix(vec3(1.), cF / max(dot(cF, vec3(.33)), .05), .5), uGy);
  float g = h2(ivec2(gl_FragCoord.xy) + int(uT * 12.) * 131) - .5;
  c += g * .010;
  o = vec4(mix(cM * mix(.55, .97, 1. - uGd), c, uFade), 1.);
}
`;
