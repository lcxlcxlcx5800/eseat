// 着色器。先铺纸，再上底色，最后勾线；夜里的线是泥金，会反光。
// 单位：画高=.52（铺满整块屏幕时按屏幕大小另算）；窗外=米。列车向左开，风景向右走。
export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
uniform float uA, uYh, uF, uHc, uT, uNight, uXR, uGd, uLeaf;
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
vec4 s3(vec2 p) { // 站高了看，一格一格的起伏会成台阶：左右各借半格，匀开
  vec2 e = vec2(.5 / 64., 0.);
  return sn(p) * .5 + (sn(p - e) + sn(p + e)) * .25;
}
vec4 pair(sampler2DArray t, vec2 p, float l, vec2 dx, vec2 dy) { // 四个通道两两一组，分在相邻的两层里
  return vec4(textureGrad(t, vec3(p, l), dx, dy).rg, textureGrad(t, vec3(p, l + 1.), dx, dy).rg);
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
`;
// 湖：走了好几轮的横卷，地上是一片湖（js/lake.js排的）。图上记着每一处离岸多远：水里为正，岸上为负。
// uLq：x有没有湖 y图顶上那一行离地平线多远（取对数） z整张图管多远 w眼睛抬高了几倍
export const LAKE = `
uniform sampler2D uLk;
uniform vec4 uLq;
float lake(float x, float d) { return texture(uLk, vec2(x / uXR, (log(d) - uLq.y) * uLq.z)).r - .5; }
float shoal(float x, float d) { // 岸边再弯几个小弯。弯子按画面上的大小来，线才是顺的
  float y = lake(x, d), l = log(d);
  return y + ((sn(vec2(x * .9, l * .35)).g - .5) * .034 + (sn(vec2(x * 2.4 + .4, l * .8)).r - .5) * .014) * smoothstep(.10, .0, abs(y));
}
`;
// 湖上那张画，台子立在水边：台沿底下只露矮矮一截壁，再往下是它落在水里的影子。
// dy离地平线多远，z台沿离眼睛多少米，w离台子尽头多少米
export const QUAY = `
uniform vec4 uLq;
float quay(float dy, float z, float w) {
  float h = dy * z / uF - 1.72;
  if (uLq.x < .5 || h < .09) return 1.;
  return .50 * smoothstep(.55, .09, h) * smoothstep(.0, .30, w + (sn(vec2(.3, h * .9 + uT * .02)).r - .5) * .22);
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
  LAKE +
  `
uniform vec4 uFw[8]; // 湖里映着的花火：xy在哪儿 z多大 w多亮
uniform vec3 uFc[8];
in vec2 v;
out vec4 o;
uniform float uCam, uCl, uStar, uWet, uEl, uLf, uMt; // uMt：山放大多少
uniform vec3 uScr, uBay;
uniform vec4 uMo, uSu, uFu, uSn;
uniform vec2 uBx;
uniform sampler2D uBio;
uniform sampler2DArray uFarT, uHillT, uFujiT;
uniform vec3 uSy; // 三张各自的画占了几成高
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
vec3 sky(vec2 p, float hid) { // hid：被山挡住的地方，日月不从山里透出来
  float h = (p.y - uYh) / (uA - uYh),
        hh = h + (texture(uN, vec2(p.x * .16 + uScr.z * .2, h * .22 + .2)).r - .5) * .14;
  vec3 c = mix(cH, cM, smoothstep(-.04, .60, hh));
  c = mix(c, cT, smoothstep(.40, 1.15, hh));
  c = foil(p, paper(p, c), uLf);
  if (uSu.w > .004) {
    vec2 d = (p - uSu.xy) / uSu.z;
    float r = length(d);
    c = mix(c, cG, uSu.w * .34 * exp(-r * .34));
    c = mix(c, cO * (1. + .06 * (texture(uN, d * .12).r - .5)), uSu.w * (1. - hid) * smoothstep(1.02, .98, r));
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
    if (mr < 1.12 && hid < .99) {
      float tx = cos(ph * 6.2832), lim = tx * sqrt(max(0., 1. - m.y * m.y));
      float lit = ph < .5 ? smoothstep(-.03, .03, m.x - lim) : smoothstep(-.03, .03, -m.x - lim);
      float cr = texture(uN, m * .16 + .37).b, mar = texture(uN, m * .13 + .6).r;
      vec3 ag = mix(vec3(.62, .63, .62), vec3(.93, .935, .92), smoothstep(.30, .62, mar + .12 * cr));
      vec3 mc = mix(mix(vec3(1., .996, .984), ag, uLf), cO, uGd) *
                (1. + (.12 * mar - .07 + .045 * smoothstep(.86, .99, cr)) * uGd);
      float in_ = smoothstep(1.02, .985, mr);
      c = mix(c, mc, in_ * lit * uMo.w * (1. - hid));
      float rg = smoothstep(.055, .0, abs(mr - .985));
      c = mix(c, pen(p), rg * mix(mix(.42, .62, 1. - lit), (1. - lit) * .55, uGd) * uMo.w * (1. - hid));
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
vec4 tx(sampler2DArray t, float y, float u, float q, float su, float sq) {
  if (q <= .002 || q >= .998) return vec4(0.);
  vec4 s = pair(t, vec2(u, (1. - q) * y), 0., PX * vec2(su, sq * y), PY * vec2(su, sq * y));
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
  vec2 r = vec2((p.x - XC) / uMt + XC, (p.y - uYh) / uMt); // 山单独有个大小：铺满整块屏幕时，村子退远了，山还是那么高
  float y = r.y, fj = uFu.y, q = (y + .006) / .1736;
  vec4 s = tx(uFarT, uSy.x, uScr.x - r.x * .525, q, .525 / uMt, 1. / (.1736 * uMt));
  vec3 c = sky(p, s.a * (1. - smoothstep(.55, 1., fj)));
  if (s.a > .003) {
    vec3 m = hill(c, s, p, K[5], K[6], uSn.x * mix(1., .62, uGd), q, .02, .50, 1.);
    c = mix(c, m, 1. - .82 * fj);
  }
  if (fj > .003) {
    float w = 1.08 * uFu.z;
    float u = (p.x - uFu.x) / (w * uMt) + .5, qq = (y + .004) / (w * .2344);
    if (u > 0. && u < 1.) {
      vec4 f = tx(uFujiT, uSy.z, u, qq, 1. / (w * uMt), 1. / (w * .2344 * uMt));
      if (f.a > .003) {
        vec3 m = hill(c, f, p, K[5], K[6], max(uSn.x, .75) * smoothstep(uFu.w - .1, uFu.w + .1, qq), qq, .0,
                      .40, .95);
        c = mix(c, m, fj);
      }
    }
  }
  float mn = texture(uN, vec2(r.x * .45 + uT * .0020, y * 2.6 + .4)).r;
  c = mix(c, cF, smoothstep(.110, .0, y) * (.22 + .78 * smoothstep(.34, .66, mn)) * .60);
  q = (y + .010) / .1135;
  s = tx(uHillT, uSy.y, uScr.y - r.x * .5734, q, .5734 / uMt, 1. / (.1135 * uMt));
  if (s.a > .003) c = hill(c, s, p, K[7], K[8], uSn.x * mix(1., .45, uGd), q, .0, .62, .86);
  mn = texture(uN, vec2(r.x * .8 - uT * .0028 + .3, y * 4. + .1)).r;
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
  float d = uYh - p.y, hi = uLq.x > .5 ? uLq.w : 1.; // 站得高，水面上一样大小的波光合到地上就更大
  float r1 = texture(uN, vec2(X / 26., Z / 9. - uT * .030)).r - .5;
  vec2 q = vec2(p.x + r1 * .022 * clamp(26. / Z, .1, 1.),
                uYh + d * .97 + r1 * .030 * clamp(26. / Z, .1, 1.) + .0015);
  vec3 c = mix(back(q), K[11], .52);
  float al, l = waves(X, Z, al);
  vec3 lc = mix(K[12], pen(p), uGd);
  c = mix(c, lc, l * al * mix(.50, .62, uGd) * mix(.7, 1., calm));
  float lx = uMo.w > uSu.w ? uMo.x : uSu.x,
        li = max(uMo.w * (.35 + .65 * (.5 - .5 * cos(uMo.z * 6.2832))) * uNight, uSu.w * .8);
  float g = exp(-pow((p.x - lx) / (uLq.x > .5 ? .030 + .17 * d / uYh : .018 + .12 * d / uYh), 2.));
  float sp = smoothstep(.54, .66, texture(uN, vec2(X / (9. * hi), Z / (1.7 * hi) + uT * .06)).g);
  c = mix(c, uMo.w > uSu.w ? mix(K[14], cO, uGd) : cO,
          li * g * sp * mix(.55, .80, uGd) * smoothstep(.0, .015, d));
  if (uLq.x > .5)
    for (int i = 0; i < 8 && uFw[i].z > 0.; i++) { // 花火落在湖里，给水纹打碎
      vec2 e = vec2(p.x - uFw[i].x, d - uFw[i].y) / uFw[i].z;
      float s2 = smoothstep(.50, .64, texture(uN, vec2(X / (8. * hi), Z / (1.5 * hi) + uT * .05 + float(i))).g);
      c += uFc[i] * uNight * exp(-e.x * e.x * 1.3 - e.y * e.y * .30) * (.10 + .75 * s2) * uFw[i].w;
    }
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
  bool lk = uLq.x > .5;
  // 田埂、雪垄：几道长长的线
  float lZ = log(Z),
        H = lZ * 2.55 + (lk ? s3(vec2(X / 1050., lZ * .034)) : sn(vec2(X / 1050., lZ * .034))).r * 2.7 +
            (lk ? s3(vec2(X / 380., lZ * .052 + .4)) : sn(vec2(X / 380., lZ * .052 + .4))).g * .62;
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
  float ly = 0., lw = 1.; // 离湖岸多远，一个像素管多远
  if (lk) ly = shoal(p.x, d), lw = max(fwidth(ly), 1e-4), riv = smoothstep(-lw, lw, ly);
  float wt = (lk ? 0. : 1.) * uWet * step(h1(L * 31 + 7), .62) * smoothstep(.02, .06 + w, f) * smoothstep(.02, .06 + w, 1. - f) *
             (1. - smoothstep(.3, .7, b.b));
  float shore = mix(5200., 58., smoothstep(.10, .60, b.r)) + 34. * (sn(vec2(X / 1500., .3)).r - .5) +
                7. * (sn(vec2(X / 420., .6)).g - .5),
        sw = 2. + Z * Z * .0008;
  float sea = smoothstep(-sw, sw, Z - shore) * step(.10, b.r);
  float wa = max(max(riv, wt), sea);
  vec3 lc = pen(p);
  c = mix(c, lc, max(ln * mix(.50, .64, uGd), da * mix(.26, .60, uGd)) * (1. - wa));
  if (lk) // 岸上的雪映着月，近水的一边暗下去
    c = mix(c, mix(K[8], K[14], .45), uSn.x * .5 * (.62 + .38 * smoothstep(.36, .62, br + (dr - .5) * .6)) *
                                          mix(.45, 1., smoothstep(.0, .06, -ly)) * (1. - wa));
  if (wa > .004) {
    vec3 q = water(p, X, Z, mix(.4, 1., sea));
    c = mix(c, q, wa);
    float e0 = lk ? abs(ly) / lw / mix(.7, 1.4, smoothstep(.32, .68, sn(vec2(p.x * .8, .37)).g)) : abs(riv - .5) / max(fwidth(riv), 2e-3); // 岸线是一笔，有粗有细
    c = mix(c, lc, smoothstep(1.9, .5, e0) * (lk ? 1. : step(.02, riv)) * .82 * (1. - sea));
    if (lk) // 岸线外头淡淡的一道水痕，断断续续
      c = mix(c, lc, smoothstep(1.3, .3, abs(ly - .030 - .016 * (sn(vec2(X / 60., .2)).r - .5)) / lw) * .40 *
                         smoothstep(.40, .62, sn(vec2(X / 46., Z / 90.)).g));
    if (b.r > .10) {
      float zp = fwidth(Z) + .02, vis = smoothstep(900., 200., shore);
      float k = abs(Z - shore - 1.4 * sin(uT * .5 + X * .05)) / zp;
      c = mix(c, lc, smoothstep(1.5, .4, k) * .78 * vis);
      float k2 = abs(Z - shore - 6. - 2.0 * sin(uT * .42 + X * .04 + 1.)) / zp;
      c = mix(c, lc, smoothstep(1.2, .3, k2) * .40 * vis * smoothstep(.36, .6, dr));
    }
  }
  float D = mix(560., 900., 1. - uNight) * mix(1., 2.2, sea);
  if (lk) D *= uLq.w;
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
  LAKE +
  `
in vec2 t, uv0, P0;
in float wy;
flat in vec4 vR, vC, vK;
flat in vec3 vZ;
out vec4 o;
uniform sampler2D uSg, uSl;
uniform sampler2DArray uAt;
uniform vec2 uRz;
uniform vec3 uFg;
uniform vec3 aS[6], aL[6];
uniform float uCam, uWin;
vec2 GX, GY; // 同样先求好导数，图的边上才不会露线
vec4 S(vec2 q) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return pair(uAt, vR.xy + q * vR.zw, 0., GX, GY);
}
// 伞：一把真的圆锥，二十八根竹骨。p从伞顶量起（米），m一个像素几米；a：伞柄往哪儿指（往屏幕外的那一份自己算）、张多开、转到哪儿；sn积了几成雪
float gap(float x) { return min(length(vec2(dFdx(fract(x)), dFdy(fract(x)))), length(vec2(dFdx(fract(x + .5)), dFdy(fract(x + .5))))); }
vec4 brolly(vec2 p, float m, vec4 a, float sn) {
  const float L = .722, N = 28.;
  float si = length(a.xy), ka = sqrt(max(1. - si * si, .0025)), c = cos(a.z), s = sin(a.z);
  vec2 d = a.xy / max(si, 1e-3), q = vec2(dot(p, vec2(d.y, -d.x)), dot(p, d)); // q.y顺着伞柄，q.x横着
  float b = q.y * c * si, A = s * s * ka * ka - c * c * si * si, Q = q.x * q.x * ka * ka + q.y * q.y, D = b * b + A * Q;
  float n = texture(uN, p * 3.1 + a.w * .1).g - .5, w = .0072 * (1. + n * .5);
  // 收拢以后从旁边看，是一个尖：两边各一条边线
  float g = A < 0. ? sqrt(-A) / s : 0., e = A < 0. ? (-q.y - g * abs(q.x)) / sqrt(1. + g * g) : 1.;
  float r = Q / max(sqrt(max(D, 0.)) - b, 1e-5) / L, f = atan((q.y + r * L * c * si) / ka, q.x);
  float x = f * N / 6.2831853 + a.w, u = abs(fract(x + .5) - .5), o = 1. - .030 * sin(fract(x) * 3.14159);
  float gr = max(length(vec2(dFdx(r), dFdy(r))), 1e-4), gx = max(gap(x), 1e-4);
  float cv = smoothstep(-.5, .5, (o - r) / gr) * smoothstep(-.5, .5, e / m);
  if (D < 0. && A < 0.) cv = 0.;
  vec2 px = vec2(w, w * .55) / m; // 边、骨各几个像素粗
  float rim = smoothstep(px.x + .5, px.x - .5, (o - r) / gr) + (A < 0. ? smoothstep(px.x + .5, px.x - .5, e / m) : 0.);
  float rib = smoothstep(px.y + .5, px.y - .5, u / gx) * smoothstep(.55, .22, gx) * smoothstep(.09, .12, r) * .9;
  float ring = (smoothstep(px.y * .8 + .5, px.y * .8 - .5, abs(r - .30) / gr) + smoothstep(px.y * .8 + .5, px.y * .8 - .5, abs(r - .80) / gr)) * .8;
  float yy = r * (sin(f) * d.y - cos(f) * d.x), open = smoothstep(.2, 1.1, a.z);
  vec4 z = vec4(clamp(rim + max(rib, ring * open), 0., 1.), clamp(.625 + .335 * yy - .30 * cos(f) * (1. - open), 0., 1.), 1., 1.);
  // 雪积在朝上的那一面，边是软软的一道弯
  float h = (sin(f) - mix(1.3, .36, sn)) * r - .035 * sin(q.x * 13. + 1.) - .02 * sin(q.x * 31.), gh = max(length(vec2(dFdx(h), dFdy(h))), 1e-4);
  float sw = smoothstep(-.6, .6, h / gh) * smoothstep(-.6, .6, (.93 - r) / gr) * step(.001, sn);
  z = mix(z, vec4(smoothstep(px.y * 1.5 + .5, px.y * 1.5 - .5, h / gh) * .75, 1., 0., 1.), sw);
  z *= cv;
  // 伞顶：一圈箍，一截头
  vec2 k = vec2(q.x, (q.y - .004) / mix(1., .70, open));
  float t = length(k) / mix(.021, .050, open), y = clamp(q.y / (.088 * max(si, .3)), 0., 1.), v = abs(q.x) - mix(.012, .006, y);
  vec4 top = vec4(smoothstep(.78, .86, t), .22, 0., 1.) * smoothstep(1. + m / .1, 1. - m / .1, t);
  z = mix(z, vec4(1., .1, 0., 1.), smoothstep(.5, -.5, v / m) * step(0., q.y) * step(q.y, .088 * max(si, .3)));
  return top + z * (1. - top.a);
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
    if (vK.w > .5) { // 岸上的灯落在湖里，拉成长长一道，给水纹打碎
      vec2 fp = gl_FragCoord.xy / uRz;
      float d = max(uYh - fp.y * uA, 1e-4), Z = uHc * uF / d, X = uCam + (.5 - fp.x) * uXR * Z / uF, q = uLq.w;
      float r = texture(uN, vec2(X / (10. * q), Z / (1.9 * q) + uT * .06)).g,
            x = (uv0.x - .5) * 2. + (texture(uN, vec2(X / (31. * q), Z / (6. * q) - uT * .03)).r - .5) * 1.1,
            y = 1. - uv0.y;
      float a = exp(-x * x * 4.5) * smoothstep(1., .35, y) * smoothstep(-.02, .06, y) *
                (.22 + 1.05 * smoothstep(.44, .60, r)) * smoothstep(-.002, .010, lake(fp.x * uXR, d));
      o = vec4(vC.rgb * a * vC.a * vK.y, 0.);
      return;
    }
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
  else if (k > .5 && k < 1.5)
    s = brolly(vec2(t.x - .5, .5 - t.y) * 1.6, 1.6 * fwidth(uv0.y), vR, vC.r);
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
    float w = uLq.x > .5   ? smoothstep(-.004, .008, lake(fp.x * uXR, d)) * 1.35
              : vK.z > 8.5 ? 1.
                           : river(uCam + (.5 - fp.x) * uXR * Zg / uF, Zg);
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
uniform vec4 uGo; // 等着的人往右走出去几米，还在不在；跟着他的那只在他原来站的地方右边几米，影子半边多宽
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
    if (uGo.x * uCov > .1) { // 走过去的脚印
      for (int i = 0; i < 14; i++) {
        float s = .22 + float(i) * .60;
        vec2 q = vec2((X - uSp.x + s) / .115, (Z - uSp.y - ((i & 1) == 0 ? .10 : -.10) + .10) / .080);
        float r = length(q), on = smoothstep(s + .05, s + .30, uGo.x);
        c = mix(c, lc, smoothstep(1.0, .80, r) * smoothstep(.55, .80, r) * .75 * on);
        c = mix(c, g0, smoothstep(1., .4, r) * .45 * on);
      }
    }
    float sh = exp(-pow((X - uSp.x + uGo.x + .16) / .42, 2.) - pow((Z - uSp.y + .12) / .26, 2.)) * uGo.y;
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
uniform vec4 uSh, uShY; // 哪几处在下雨，雨脚落到多高；uShY没给就是负的，一直落到底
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
  float rn = 0., sh = 1., gy = -1.;
  if (uSh.x > -8.) {
    vec4 q = (vec4(v.x + (v.y - uYh) * .22) - uSh) / .085, h = exp(-q * q);
    sh = clamp(dot(h, vec4(1.)), 0., 1.);
    if (uShY.x > 0.) gy = dot(h, uShY) / max(dot(h, vec4(1.)), 1e-3), sh = smoothstep(.14, .86, sh); // 湖上的一阵雨只在那处村子头上，不零星飘出去
  }
  if (uRain * sh > .01) {
    for (int i = 0; i < 3; i++) {
      float s = (i == 0 ? .13 : i == 1 ? .080 : .050) * (gy > 0. ? .6 : 1.); // 湖上的雨离得远，丝也细密些
      vec2 dir = normalize(vec2(uStr * (i == 0   ? 1.
                                        : i == 1 ? .62
                                                 : .36) +
                                    .004 + (uSh.x > -8. ? .017 : 0.),
                                -.075));
      vec2 q = vec2(dot(v, vec2(-dir.y, dir.x)), dot(v, dir));
      q.y -= uOy[i] * 9. + uOx[i] * .2;
      vec2 p = q / vec2(s * .17, s * 4.6);
      if (gy > 0.) p.y += h1(int(floor(p.x)) * 7 + i); // 一列列错开，不齐刷刷地断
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
  if (gy > 0.) rn *= smoothstep(gy - .004, gy + .03, v.y);
  rn = min(rn, 1.);
  float A = clamp(a + rn * .80, 0., 1.);
  if (A < .004 && uSh.x < -8.) discard;
  vec3 rc = mix(mix(K[18], K[12], .4), cS, mix(.0, .55, uGd));
  o = vec4(mix(c, rc, rn / max(a + rn, 1e-3)) * A, A);
  if (uSh.x > -8.) {
    float dk = sh * smoothstep(uYh + .055, uA * .98, v.y + .020 * (sn(vec2(v.x * 1.9, .3)).r - .5) * 4.) * .60;
    if (gy > 0.) { // 湖上那一片雨云离得远，看得见边：散的，白天淡些
      float tp = smoothstep(uYh + .06, uA * .98, v.y),
            nb = sn(vec2(v.x * .9, v.y * 2.4)).g * .62 + sn(vec2(v.x * 2.7 + .4, v.y * 5.2)).r * .38;
      dk = sh * tp * smoothstep(.30, .66, nb + .24 * tp) * mix(.36, .60, uNight);
    }
    o += vec4(mix(cT, K[13], .55) * dk, dk) * (1. - A);
  }
}
`;

// ── 霞：从画边横进来的几道云，字写在云上 ──
export const FS_XIA =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform vec4 uB[24]; // 左端 右端 高低 半厚
uniform vec4 uC[24]; // 浓淡 是不是一缕
uniform vec4 uE; // 云根在画的哪一边(0左 1右)，云头伸到哪里，云脚从哪里开始散，散多长
uniform int uNb;
uniform float uPx; // 一个像素多大
uniform float uSo; // 1：画实一点，免得电线杆、山尖从字底下透出来
float cap(vec2 p, vec4 b) {
  p.x -= clamp(p.x, min(b.x + b.w, b.y - b.w), b.y - b.w);
  p.y -= b.z;
  return length(p) - b.w;
}
float wisp(vec2 p, vec4 b) { // 一缕：两头尖
  vec2 r = vec2((b.y - b.x) * .5, b.w);
  p = vec2(p.x - (b.x + b.y) * .5, p.y - b.z);
  float a = length(p / r), q = length(p / (r * r));
  return a * (a - 1.) / max(q, 1e-4);
}
float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float rule(float d, float w) {
  return smoothstep(uPx * (w + .75), uPx * max(w - .55, .0), abs(d));
}
void main() {
  o = vec4(0.);
  float bend = (texture(uN, vec2(v.x * .22, .3)).r - .5) * .012; // 横着看有一点起伏，不抖
  vec2 w = v + vec2(0., bend);
  float d = 1e3, A = 0., e = 1e3;
  for (int i = 0; i < uNb; i++) {
    if (uC[i].x < .004) continue;
    float q = uC[i].y > .5 ? wisp(w, uB[i]) : cap(w, uB[i]);
    if (uC[i].y > .5) e = min(e, q);
    else d = smin(d, q, .013);
    A = max(A, uC[i].x);
  }
  float D = min(d, e);
  if (D > .045) discard;
  float n = texture(uN, v * vec2(1.6, 5.2) + .11).g, m = texture(uN, v * vec2(.7, 1.9) + .53).r;
  float along = clamp(mix((v.x) / max(uE.y, .01), (uXR - v.x) / max(uXR - uE.y, .01), uE.x), 0., 1.); // 0云根 1云头
  float foot = smoothstep(uE.z - uE.w, uE.z, w.y + (m - .5) * .016); // 云脚渐渐散开
  float in_ = smoothstep(uPx * .7, -uPx * .7, d), ie = smoothstep(uPx * .7, -uPx * .7, e);
  // 底色：夜里是更静的一片天，金笺上是更亮的箔，白天就是留白
  vec3 lit = mix(mix(vec3(1.), cC, .35), mix(cC, vec3(1.), .16), uLeaf);
  vec3 c = mix(lit, mix(cT, cM, .42 + .30 * (1. - along)), uGd);
  c *= 1. + (n - .5) * mix(.022, .09, uGd);
  float body = in_ * mix(mix(mix(.86, .80, uLeaf), .86, uGd), .965, uSo) * mix(.10, 1., foot);
  // 由边往里晕一层
  float rim = exp(min(d, 0.) / mix(.010, .0065, uGd));
  c = mix(c, mix(K[17], K[18], .7), rim * .20 * uGd * (.3 + .7 * along));
  c = mix(c, mix(cM, cH, .5) * .97, rim * .34 * (1. - uGd));
  float a = max(body, ie * mix(.70, .34, uGd));
  // 勾线：外面一道实，里面再跟两道虚的，像水纹
  float br = smoothstep(.24, .62, n), l0 = rule(d + uPx * .6, .55) * (.45 + .55 * br),
        l1 = rule(d + uPx * 7.5, .32) * .46 * br, l2 = rule(d + uPx * 14., .22) * .26 * smoothstep(.40, .70, m);
  float ln = max(l0, max(l1, l2)) * mix(.16, 1., foot) * mix(.35, 1., smoothstep(.0, .75, along));
  ln = max(ln, rule(e + uPx * .4, .40) * .7 * br);
  // 金屑：顺着边洒，散到云外面去
  float near = exp(-abs(d) / .0085), gl = 0.;
  if (uGd > .01) gl = dust(v, (.16 + 1.25 * near * (.25 + .75 * along) + .9 * (1. - foot) * in_)) * uGd * smoothstep(.026, .0, D);
  vec3 gc = mix(K[18], cS, .10);
  o = vec4(c * a, a);
  o = mix(o, vec4(gc, 1.), min(gl, 1.) * .78);
  o.rgb += vec3(1., .90, .66) * max(gl - 1., 0.) * .8;
  o = mix(o, vec4(pen(v), 1.), ln * mix(.62, .94, uGd));
  o *= A;
}
`;
// 云上的字：夜里是泥金，从一把金屑里聚起来；白天是墨，从一团湿里收干。散的时候反过来
export const VS_ROW = `#version 300 es
layout(location = 0) in vec2 q;
uniform float uA, uXR;
uniform vec4 uR, uM; // 画上的位置；图上的位置
out vec2 v, t;
void main() {
  v = uR.xy + q * uR.zw;
  t = vec2(uM.x + q.x * uM.z, uM.y + (1. - q.y) * uM.w);
  gl_Position = vec4(v.x / uXR * 2. - 1., v.y / uA * 2. - 1., 0., 1.);
}
`;
export const FS_ROW =
  HEAD +
  `
in vec2 v, t;
out vec4 o;
uniform sampler2D uTx; // R笔画 G先后 B早就写好的
uniform vec4 uR, uM, uG; // uG：写了几秒 散了多少 浓淡 字多大
uniform vec2 uEm; // 笔尖上那一点：亮多少，第几秒
float ink(vec2 q) { // 出了这一行就没有字
  return texture(uTx, q).r * step(uM.y + .0008, q.y) * step(q.y, uM.y + uM.w - .0008) * step(0., q.x);
}
void main() {
  if (uEm.x > 0.) {
    vec2 d = (v - uR.xy - uR.zw * .5) / (uR.w * .5);
    float r = length(d), be = .82 + .18 * sin(uEm.y * 5.);
    float co = smoothstep(.17, .10, r), ha = exp(-r * r * 9.) * (1. - smoothstep(.7, 1., r));
    vec3 c = mix(cR, vec3(1., .90, .62), uGd);
    float a = max(co, ha * mix(.16, .42, uGd) * be) * uEm.x;
    o = vec4(c * a, a * mix(1., .55, uGd));
    return;
  }
  vec3 s = texture(uTx, t).rgb;
  float p = max(step(.5, s.b), clamp((uG.x - s.g * 3.) / .52, 0., 1.));
  float q = clamp(uG.y * 1.45 - (v.x - uR.x) / uR.z * .45, 0., 1.);
  float a;
  if (p > .999 && q < .001) a = ink(t);
  else {
    vec2 k = uM.zw / uR.zw * vec2(1., -1.);
    float e = (1. - p) * (1. - p), z = q * q;
    if (uGd > .5) {
      vec2 f = (texture(uN, v * 7.3).rg - .5) * 1.5 + (texture(uN, v * 21. + .3).gr - .5);
      vec2 dv = f * (e * .075 + z * .105) + vec2(-e * .012 - z * .055, z * .016 - e * .008);
      float g = h2(ivec2(gl_FragCoord.xy / 1.6)), kp = min(p * 1.12, 1.) * (1. - q);
      a = ink(t + dv * k) * smoothstep(g - .15, g + .15, kp * 1.3 - .15);
    } else {
      float R = (e * .016 + z * .020), ra = h2(ivec2(gl_FragCoord.xy)) * 6.28;
      a = 0.;
      for (int i = 0; i < 12; i++) {
        float an = ra + float(i) * 2.4, rr = sqrt((float(i) + .5) / 12.) * R;
        a += ink(t + (vec2(cos(an), sin(an)) * rr + vec2(-z * .02, 0.)) * k);
      }
      a = a / 12. * mix(1.5, 1., p) * smoothstep(0., .35, p) * (1. - q) * (1. - q);
      a = min(a, 1.);
    }
  }
  if (a < .004) discard;
  float n = texture(uN, v * vec2(1.3, 1.9)).g, g = h2(ivec2(gl_FragCoord.xy));
  vec2 d = v - uPt.xy;
  float w = dot(d, vec2(.894, .447)), sw = exp(-w * w / .0060) * uPt.z;
  vec3 hot = vec3(1., .95, .80) * (1. - p) * .5;
  vec3 au = mix(K[17], K[18], clamp(.74 + (n - .5) * .62 + sw * .5, 0., 1.)) * (.97 + .07 * g) + vec3(.28, .22, .11) * sw * .6 + hot;
  vec3 ik = mix(K[17], K[18], .06 + .26 * smoothstep(.40, .72, n));
  o = vec4(mix(ik, au, uGd), 1.) * a * uG.z;
}
`;

// ── 玻璃：水珠、倒影 ──
export const FS_POST =
  HEAD +
  `
in vec2 v;
out vec4 o;
uniform sampler2D uS, uD, uRf;
uniform float uDrop, uFade, uFlash, uRa, uGy;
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
