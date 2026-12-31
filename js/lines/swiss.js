// 瑞士 · 冰川快车 · 石版旅行海报。大块平涂，过渡是石头上的砂目；日出的时候，雪山是橙的，山谷还是青的。
import { PRINT, FS_BG, FS_SPR, FS_STA, FS_WX, FS_XIA, FS_ROW, FS_POST, inks, over, dip, grain } from './print.js';
import map from './swiss.map.js';
const winter = {
  night: `T:08133a M:12295f H:2f5f9f P0:d3e2f2 P1:7fa3d4 P2:335a9d A0:80586a A1:4a3560 A2:231f4a B0:3b7290 B1:1b4270 B2:0f2857 D0:d9493f D1:96304a D2:4d1f45 K0:0b1638 L:ffcf57 O:f7efcf N0:4a74b4 N1:2a4f90 X:f3efdc E0:a9c3e4 E1:5b83bf E2:284e92 Q0:1b3f80 Q1:12295f Q2:0b1638 U0:f3e6c4 U1:c9b58d U2:10204c F:2f5f9f`,
  blue: `T:262e6c M:75609f H:f0a48c P0:eed8e2 P1:a08fcb P2:5a58a6 A0:a3606a A1:6a3a62 A2:33265a B0:55808c B1:2c4a76 B2:1b2b5c D0:e2513f D1:a83450 D2:5a2250 K0:191c4c L:ffd166 O:fff0cf N0:e9a7a6 N1:8f74ad X:fbeedd E0:d5c2dd E1:8d80bf E2:4c4c98 Q0:6a5fa6 Q1:3c3f86 Q2:191c4c U0:f6e2c6 U1:d3a98f U2:23235a F:e39a92`,
  gold: `T:2f7f8d M:a9c1a4 H:fbe0a6 P0:fde6c0 P1:c3a3bd P2:6c6aa4 A0:c56b3a A1:8b4130 A2:452b45 B0:6c8f58 B1:2c5f5e B2:1c3a54 D0:e4492b D1:b32d2b D2:6b2036 K0:22284f L:ffd56b O:fff4d0 N0:ffd79c N1:ec8f6c X:fff6df J0:ffac55 J1:e0675a J2:6f4b86 E0:f5dcc4 E1:b3a0c6 E2:6a6fae Q0:5f97a2 Q1:2f6b80 Q2:22284f U0:fbe7bd U1:dcae78 U2:2a2a50 F:f6cf9d`,
  day: `T:1d82a6 M:78c6cd H:f7edd3 P0:fdf8e8 P1:a9c8e2 P2:5688be A0:b8693a A1:8a4327 A2:4e2a2c B0:5f9a5c B1:1f6b5c B2:143f4a D0:e2452c D1:b52a26 D2:6f1f2e K0:16274a L:ffd977 O:fffdf0 N0:fffaea N1:b9dbe0 X:ffffff E0:fbf5e4 E1:b7d3e6 E2:6b9ccb Q0:4fb0bd Q1:2b7f9c Q2:16274a U0:fbf0d2 U1:e0c79a U2:16274a F:e4ead9`,
};
const summer = {
  night: `T:08133a M:12295f H:2f5f9f P0:d3e2f2 P1:7fa3d4 P2:335a9d A0:80586a A1:4a3560 A2:231f4a B0:3f7f86 B1:1c4f6c B2:0f2c54 D0:d9493f D1:96304a D2:4d1f45 K0:0b1638 L:ffcf57 O:f7efcf N0:4a74b4 N1:2a4f90 X:f3efdc E0:4a8a94 E1:266079 E2:143a62 Q0:1b3f80 Q1:12295f Q2:0b1638 U0:f3e6c4 U1:c9b58d U2:10204c F:2f5f9f`,
  blue: `T:262e6c M:75609f H:f0a48c P0:eed8e2 P1:a08fcb P2:5a58a6 A0:a3606a A1:6a3a62 A2:33265a B0:7a9c80 B1:3a6478 B2:1f3560 D0:e2513f D1:a83450 D2:5a2250 K0:191c4c L:ffd166 O:fff0cf N0:e9a7a6 N1:8f74ad X:fbeedd E0:b0ab98 E1:66828c E2:374f78 Q0:6a5fa6 Q1:3c3f86 Q2:191c4c U0:f6e2c6 U1:d3a98f U2:23235a F:e39a92`,
  gold: `T:2f7f8d M:a9c1a4 H:fbe0a6 P0:fde6c0 P1:c3a3bd P2:6c6aa4 A0:c56b3a A1:8b4130 A2:452b45 B0:a3ac55 B1:4a7a58 B2:23485a D0:e4492b D1:b32d2b D2:6b2036 K0:22284f L:ffd56b O:fff4d0 N0:ffd79c N1:ec8f6c X:fff6df J0:ffac55 J1:e0675a J2:6f4b86 E0:dcc56a E1:8ba65e E2:3f7466 Q0:5f97a2 Q1:2f6b80 Q2:22284f U0:fbe7bd U1:dcae78 U2:2a2a50 F:f6cf9d`,
  day: `T:1d82a6 M:78c6cd H:f7edd3 P0:fdf8e8 P1:a9c8e2 P2:5688be A0:b8693a A1:8a4327 A2:4e2a2c B0:93b856 B1:3f8453 B2:1b5049 D0:e2452c D1:b52a26 D2:6f1f2e K0:16274a L:ffd977 O:fffdf0 N0:fffaea N1:b9dbe0 X:ffffff E0:b9cf6a E1:78ad58 E2:35805a Q0:4fb0bd Q1:2b7f9c Q2:16274a U0:fbf0d2 U1:e0c79a U2:16274a F:e4ead9`,
};
// 春天：谷里刚返青，坡上还压着雪，苹果花开了；秋天：落叶松一片金黄，草也黄了，天更蓝
const spring = over(summer, {
  night: `E0:6f9fa6 E1:357488 E2:1a4668 B0:4d8f8c B1:235d74 B2:123358 R0:efe9f2 R1:b9b4d6 R2:7079b2 R3:3a4a86 S0:86b3a0 S1:4a8a8c S2:22566e S3:12305a`,
  blue: `E0:c9bf9c E1:7f9a90 E2:425f82 B0:93ab84 B1:46727c B2:233e66 R0:fdeae6 R1:eab8c4 R2:a87ba6 R3:5c4a80 S0:c9c68c S1:8fa47c S2:4f7478 S3:2a4468`,
  gold: `E0:e6d987 E1:a3bf72 E2:568a72 B0:bcc06a B1:5d8f62 B2:2a5560 R0:fff0dc R1:fbc9ae R2:d28a90 R3:8a5570 S0:e8dc78 S1:b9bf5c S2:6f9458 S3:35644f`,
  day: `T:2c90b2 M:8dd2d2 H:fbf0dc E0:d3e38c E1:9acb6e E2:4f9f7a B0:aed277 B1:52a068 B2:23635f R0:fffaf4 R1:f9ced4 R2:dc8fa8 R3:a05f80 S0:dcea84 S1:a9cf5e S2:63a254 S3:2f7354 F:eaf0dd`,
});
const autumn = over(summer, {
  night: `E0:7f938c E1:49677a E2:1f3a5a B0:3d7480 B1:1b4466 B2:0e2650 R0:e6c07a R1:b0805a R2:6a4c62 R3:2c2850 S0:c07e5c S1:8a4a54 S2:4d2f52 S3:231f46`,
  blue: `E0:cdb07c E1:8f8874 E2:4a5470 B0:6d8a80 B1:335a72 B2:1b305a R0:ffcf70 R1:e39a4c R2:a4605a R3:4f3558 S0:ee8a5a S1:bf5450 S2:7a3350 S3:3a2350`,
  gold: `T:276f86 M:a4bda4 E0:eec65c E1:b7964a E2:5c5c50 B0:7f9a58 B1:3a6a58 B2:1f4252 R0:ffd860 R1:f6a02c R2:c25e2a R3:6c3030 S0:f98a40 S1:dc4c2c S2:98292c S3:4c1c30`,
  day: `T:14709a M:68b9c8 H:fbecca E0:dcdb7a E1:a9b056 E2:56704a B0:6f9d5c B1:2b6a54 B2:154246 R0:ffd84e R1:f3a622 R2:c9691f R3:7c3b22 S0:f7903c S1:dd5528 S2:9c3026 S3:5a1f28 F:f1e6c8`,
});
const palette = inks({ winter, spring, summer, autumn });
const sky = `
// 积云：一堆圆叠起来，底是平的。x 盖住多少，y 背光多少
vec2 cum(vec2 p) {
  vec2 r = vec2(0., 1e3);
  for (int j = 0; j < 2; j++) {
    float s = j == 0 ? .58 : .92, X = p.x + uScr.z * (j == 0 ? 1.3 : 2.4) + float(j) * 5.37, ci = floor(X / s);
    for (int k = -1; k <= 1; k++) {
      int id = int(ci) + k;
      float a = h1(id * 31 + j * 977);
      if (a > .34 + .34 * uCl) continue;
      float w = s * mix(.20, .34, h1(id * 17 + 5 + j)), y0 = uYh + (j == 0 ? .165 : .235) + .07 * (h1(id * 13 + j * 3) - .5);
      vec2 q = vec2(X - (float(id) + .35 + .3 * h1(id * 7 + 2)) * s, p.y - y0);
      if (abs(q.x) > w * 1.15 || q.y < -.012 || q.y > w * .8) continue;
      float d = 1e3, l = 1e3;
      for (int i = 0; i < 7; i++) {
        float u = (float(i) - 3.) / 3., h = h1(id * 91 + i * 7 + j), R = w * (.33 - .17 * u * u) * (.74 + .5 * h);
        vec2 o = vec2(u * w * .74, R * .42);
        d = min(d, length(q - o) - R);
        l = min(l, length(q - o - vec2(-.16, .20) * R) - R * .86);
      }
      d = max(d, -q.y - .001);
      float c = smoothstep(uPix.x * .8, -uPix.x * .8, d);
      if (c > r.x) r = vec2(c, l / (w * .10) + .9 * smoothstep(.10, -.02, q.y / w));
    }
  }
  return r;
}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh), n = gn(FC), n2 = gn(FC + vec2(171., 43.)), wv = (sn(vec2(p.x * .30 + uScr.z * 1.5, .21)).r - .5) * .22;
  vec3 c = mix(cH, cM, ink(smoothstep(.04, .60, h + wv), n));
  c = mix(c, cT, ink(smoothstep(.40, 1.12, h + wv * .6), n2));
  if (uStar > .01) c = mix(c, kX, stars(vec2(p.x + uScr.z * .8, p.y), smoothstep(.04, .5, h) * uStar) * (1. - hid));
  c = orb(c, p, hid);
  if (hid < .99) {
    vec2 q = cum(p);
    c = mix(c, mix(kN0, kN1, ink(clamp(q.y, 0., 1.), n)), q.x);
  }
  return c;
}
`;
const hill = `
vec3 rock(vec4 s, vec2 g) {
  float n = gn(g), n2 = gn(g + vec2(97., 211.));
  return mix(m3(kJ0, kJ1, kJ2, s.g, n, n2), mix(kK0, kJ2, .16), s.r);
}
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  vec3 m = mix(rock(s, g), cH, s.b * .34);
  m = mix(m, cF, ink(smoothstep(.36, .0, q) * .94, gn(g + vec2(31., 7.))));
  return mix(c, m, s.a);
}
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  vec3 m = rock(s, g);
  m = mix(m, cF, ink(smoothstep(.26, .0, q) * .94, gn(g + vec2(31., 7.))));
  return mix(c, m, s.a);
}
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  float n = gn(g + 5.), n2 = gn(g + vec2(57., 111.));
  // 坡上的林子：秋天落叶松一片片地黄；春天山坡上半截还压着雪
  float pa = sn(vec2(hu * 2., .43)).r * .7 + sn(vec2(hu * 5., q * .5)).g * .3;
  vec3 wood = mix(kB1, mix(kR1, kR2, smoothstep(.4, .7, s.g)), uSn.z * smoothstep(.36, .42, pa));
  wood = mix(wood, kS2, uSn.y * smoothstep(.52, .58, pa) * .8);
  vec3 m = m3(kE0, kE1, kE2, s.g, n, n2);
  m = mix(m, m3(kP0, kP1, kP2, s.g, n, n2), uSn.y * ink(smoothstep(.30, .62, q + (pa - .5) * .7), gn(g + vec2(141., 9.))));
  m = mix(m, wood, s.b);
  m = mix(m, mix(kK0, mix(kB2, mix(kB2, kR3, .7), uSn.z * smoothstep(.36, .42, pa)), .55), s.r);
  m = mix(m, cF, ink(smoothstep(.55, -.05, q) * .80 + .10, n2));
  return mix(c, m, s.a);
}
`;
const ground = `
vec3 water(vec2 p, float X, float Z) {
  float d = uYh - p.y, r = sn(vec2(X / 90., Z / 11. - uT * .015)).r - .5;
  vec3 c = back(vec2(p.x + r * .016 * clamp(40. / Z, .2, 1.), uYh + d * .96));
  c = mix(c, kQ1, .42);
  // 一道道平的水光
  float L = log(Z) * 15. + sn(vec2(X / 190., Z / 90. + uT * .006)).r * 5., w = fwidth(L), m = sn(vec2(X / (20. + Z * .5), floor(L) * .37)).g;
  c = mix(c, kQ0, step(.60, m) * smoothstep(.5, .3, abs(fract(L) - .5)) * smoothstep(.9, .3, w) * .85);
  float lx = uMo.w > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w);
  c = mix(c, mix(cO, kQ0, .12), step(.52, m + .30 * exp(-pow((p.x - lx) / (.02 + .10 * d / uYh), 2.)) - .22) * step(abs(p.x - lx), .03 + .15 * d / uYh) * step(abs(fract(L) - .5), .26) * li);
  return c;
}
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d / uLq.w, X = uCam + (XC - p.x) * Z / uF, lZ = log(Z), n = gn(FC + vec2(11., 77.)), n2 = gn(FC + vec2(301., 19.)); // 站得再高，砂目和花还是一样大
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  bool lk = uLq.x > .5;
  if (lk) b = vec4(0.);
  if (uBay.y > 0.) {
    float q = abs(p.x - uBay.x) + (sn(vec2(p.x * 1.7 + uBay.z, Z / 900.)).r - .5) * .20 * uBay.y;
    b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, q));
  }
  // 雪坡：一道隆起压着一道，坎上亮，坎下是影
  float wn = step(.5, uSn.x), H = lZ * 1.75 + sn(vec2(X / 980., lZ * .040)).r * 2.6 + sn(vec2(X / 300., lZ * .09 + .4)).g * .75, f = fract(H);
  int L = int(floor(H));
  float Zb = exp((float(L) + .5) / 1.75), pt = sn(vec2(X / (70. + Zb * 1.2), float(L) * .37 + .1)).g, t = smoothstep(.62, .0, f) * smoothstep(.30, .66, pt) + .22 * smoothstep(.35, .0, f), w = fwidth(H);
  t = mix(t, .20, smoothstep(.10, .42, w)); // 太远分不清一道一道，就匀匀地扫一层
  vec3 c = m3(kE0, kE1, kE2, clamp(t * .92, 0., 1.), n, n2);
  // 雪上的滑雪道，草地上的花
  float tr = h1(L * 71 + 9), g0 = .46 + .10 * sin(X * .011 + tr * 40.);
  if (wn > .5) {
    float k = step(tr, .55) * smoothstep(300., 90., Z);
    c = mix(c, kE1, k * (smoothstep(w * 1.1, w * .3, abs(f - g0)) + smoothstep(w * 1.1, w * .3, abs(f - g0 - .030))) * .9);
  } else {
    c = mix(c, kE1, step(.5, h1(L * 53)) * .55 * (1. - t));
    float lz = lZ * 26., cx = X / (Z * .024) + h1(int(floor(lz)) * 31) * 7.;
    vec2 e = vec2(fract(cx), fract(lz)) - .5;
    ivec2 ic = ivec2(floor(cx), floor(lz));
    float r = h2(ic), den = smoothstep(.46, .72, sn(vec2(X / 60., Z / 26.)).r) * smoothstep(150., 40., Z);
    // 夏天红白黄的野花；春天雪边上先开番红花，白的紫的；秋天只剩草尖上的一点金
    vec3 fl = uSn.y > .5 ? (r < den * .20 ? kP0 : r < den * .36 ? mix(kP2, kR2, .55) : cL) : uSn.z > .5 ? (r < den * .2 ? kR0 : kR1) : r < den * .16 ? kP0 : r < den * .25 ? cL : kD0;
    c = mix(c, fl, step(r, den * mix(.31, .46, uSn.y)) * step(length(e * vec2(1., .8) - .3 * vec2(h2(ic + 5) - .5, h2(ic + 9) - .5)), .17));
    if (uSn.y > .5) { // 背阴的坎下还压着雪，边上一圈化开的湿土
      float k = t + (sn(vec2(X / 240., lZ * .9 + .2)).r - .5) * .9 + (sn(vec2(X / 52., lZ * 2.2)).g - .5) * .22, th = mix(.50, .80, uTurn), e0 = w * .10 + .006;
      c = mix(c, mix(kE2, kE1, .35), smoothstep(th - .045 - e0, th - .045 + e0, k) * smoothstep(.3, .1, w));
      c = mix(c, m3(kP0, kP1, kP2, clamp((t - .40) * .95, 0., 1.), n, n2), smoothstep(th - e0, th + e0, k));
    }
  }
  float riv = river(X, Z) * (1. - smoothstep(.05, .25, b.r)),
        shore = mix(5200., 58., smoothstep(.10, .60, b.r)) + 34. * (sn(vec2(X / 1500., .3)).r - .5) + 7. * (sn(vec2(X / 420., .6)).g - .5), sw = .6 + Z * Z * .0004,
        sea = smoothstep(-sw, sw, Z - shore) * step(.10, b.r), wa = max(step(.5, riv), sea);
  float ly = 0., lw = 1.;
  if (lk) ly = shoal(p.x, d), lw = max(fwidth(ly), 1e-4), wa = smoothstep(-lw, lw, ly), riv = 1.;
  if (wa > .004) {
    vec3 q = drift(water(p, X, Z), p, Z, .58);
    c = mix(c, lk ? glint(q, p, d) : q, wa);
    float e0 = lk ? ly / lw : (riv - .5) / max(fwidth(riv), 2e-3);
    c = mix(c, kE0, step(abs(e0 - 1.6), 1.3) * step(.02, riv) * (1. - sea));
    if (b.r > .10) {
      float zp = fwidth(Z) + .02;
      c = mix(c, kP0, step(abs(Z - shore - 1.2 * sin(uT * .5 + X * .05)) / zp, 1.6) * smoothstep(900., 200., shore));
    }
  }
  c = mix(c, cF, ink((1. - exp(-max(Z - 70., 0.) / 620.)) * .98, n2));
  return c;
}
`;
// 隧道：山肚子里长满水晶。远处一丛丛慢慢地过，窗边的灯一盏盏扫过去，扫到哪儿亮到哪儿
const FXS =
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
void grow(vec2 q, int id, float px, float n, float n2, inout vec3 c, inout float hit) {
  float r0 = h1(id * 71 + 3);
  bool pink = h1(id * 13 + 9) < .30;
  int m = 5 + int(r0 * 4.);
  for (int i = 0; i < m; i++) {
    int j = (i & 1) == 0 ? i / 2 : m - 1 - i / 2; // 先画边上的，中间的压在前面
    float r = h1(id * 131 + j * 17), r2 = h1(id * 37 + j * 91), a = ((float(j) + .5) / float(m) - .5) * 2.5 + (r - .5) * .34, l = mix(.34, 1.0, r2) * (1. - .32 * abs(a)), w = mix(.050, .115, r);
    vec2 d = vec2(sin(a), cos(a));
    float u = dot(q, d), x = dot(q, vec2(d.y, -d.x)), tip = clamp((u - l + w * 1.9) / (w * 1.9), 0., 1.), hw = w * (1. - tip), e = abs(x) - hw;
    if (u < -.05 || u > l || e > px) continue;
    float on = smoothstep(px, -px, e), k = x / max(hw, 1e-3), t = k < -.30 ? .06 : k < .42 ? .50 : .96;
    if (tip > .0) t = k < .05 ? .0 : .72;
    t = clamp(t + .30 * smoothstep(.45, .0, u / l), 0., 1.);
    vec3 b = m3(kP0, kP1, kP2, t, n, n2);
    if (pink) b = mix(b, m3(mix(kD0, kP0, .62), mix(kD0, kP1, .45), mix(kD1, kP2, .5), t, n, n2), .9);
    c = mix(c, b, on);
    hit = max(hit, on);
  }
}
void main() {
  float Z = 3.3, X = (XC - v.x) * Z / uF, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * Z / uF, px = Z / uF * fwidth(v.y) * .8, n = gn(gl_FragCoord.xy + vec2(floor(s * 9.), 0.)), n2 = gn(gl_FragCoord.xy + vec2(floor(s * 9.) + 133., 71.));
  // 岩壁：一块块斜切的面
  vec2 q = vec2(w * .55 + y * .20, y * .80 - w * .16) * 1.5;
  ivec2 i = ivec2(floor(q));
  vec2 f = fract(q);
  float t = f.x + f.y > 1. + .3 * (h2(i) - .5) ? .35 + .6 * h2(i + 7) : .1 + .6 * h2(i + 31);
  vec3 c = m3(mix(kK0, kP2, .55), mix(kK0, kP2, .26), kK0, t, n, n2), b = c;
  float hit = 0.;
  for (int k = -1; k <= 1; k++) {
    int a = int(floor(w / 1.05)) + k, d = int(floor(w / 1.3 + .5)) + k;
    float r = h1(a * 17 + 5), r2 = h1(d * 29 + 11);
    if (r2 > .18) grow(vec2(w - (float(d) + .5 * h1(d * 7)) * 1.3, 1.66 - y - .30 * h1(d * 3 + 1)) / (.50 + .62 * r2), d * 2 + 1001, px * 1.2, n, n2, c, hit);
    if (r > .10) grow(vec2(w - (float(a) + .5 + .5 * (h1(a * 5) - .5)) * 1.05, y + .92 - .34 * h1(a * 3)) / (.55 + .80 * r), a * 2, px * 1.2, n, n2, c, hit);
  }
  float lx = (fract(w0 / 24.) - .5) * 24., bl = .16 + uSpd * 1.15, al = max(abs(lx) - bl, 0.), h = y - 1.05, L = .30 + exp(-al * .30) / (1. + uSpd * .45), up = .55 * exp(-h * h * 1.0) + .5 * exp(-h * h * .16);
  float g = clamp(L * up * 1.25, 0., 1.);
  c = mix(mix(kK0, c, .16 + .24 * hit), mix(c, c * mix(vec3(1.), cL * 1.15, .30), 1. - hit * .6), ink(g, n2));
  c = mix(c, cL, smoothstep(.040, .024, abs(h)) * smoothstep(bl + .55, bl * .45, abs(lx)));
  c = mix(c, cF, ink(clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.), n));
  o = vec4(c * in0, in0);
}
`;
// 站牌：木屋的山墙。檐板上挖着心形，冬天压一层雪，夏天挂一排天竺葵
function sign(g, W, H, C, season) {
  const P = (d, f, w) => {
    const p = new Path2D(d);
    ((g.fillStyle = f), g.fill(p));
    if (w) ((g.strokeStyle = C.ink), (g.lineWidth = w), g.stroke(p));
  };
  for (const x of [150, W - 150])
    (P(`M${x - 17} 200H${x + 17}V${H}H${x - 17}Z`, C.two), P(`M${x + 3} 200H${x + 17}V${H}H${x + 3}Z`, C.ink));
  (P(`M70 140H${W - 70}V456H70Z`, C.two), P(`M92 162H${W - 92}V434H92Z`, C.base));
  // 山墙和檐板
  (P(`M${W / 2} 8L${W - 4} 150L${W - 22} 176L${W / 2} 44L22 176L4 150Z`, C.two),
    P(`M${W / 2} 44L${W - 160} 140H160Z`, C.two));
  g.fillStyle = C.base;
  for (let i = 0; i < 13; i++) {
    const u = i / 6 - 1,
      x = W / 2 + u * (W / 2 - 34),
      y = 40 + Math.abs(u) * 122;
    (g.beginPath(), g.arc(x, y + 12, 5.5, 0, 7), g.fill());
  }
  const heart = (x, y, r, c) =>
    P(
      `M${x} ${y + r}C${x - r * 1.7} ${y - r * 0.1} ${x - r} ${y - r * 1.2} ${x} ${y - r * 0.36}C${x + r} ${y - r * 1.2} ${x + r * 1.7} ${y - r * 0.1} ${x} ${y + r}Z`,
      c,
    );
  (heart(W / 2, 100, 24, C.base), heart(W / 2 - 74, 116, 14, C.base), heart(W / 2 + 74, 116, 14, C.base));
  if (season === 'winter')
    (P(
      `M${W / 2} -6L${W} 142Q${W + 2} 158 ${W - 16} 152L${W / 2 + 150} 62Q${W / 2 + 60} 34 ${W / 2} 26Q${W / 2 - 80} 40 ${W / 2 - 170} 66L16 152Q-2 158 0 142Z`,
      C.five,
    ),
      P(
        `M66 132H${W - 66}V144Q${W - 200} 156 ${W / 2 + 90} 146Q${W / 2} 158 ${W / 2 - 130} 147Q200 158 66 144Z`,
        C.five,
      ));
  else {
    P(`M96 446H${W - 96}L${W - 108} 492H108Z`, C.two);
    let s = 9;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // 花箱里的花：春天白的黄的，夏天是天竺葵，秋天换成金红的菊
    const F = { spring: [C.five, C.gold, C.five, C.two], autumn: [C.gold, C.gold, C.red, C.two] }[season] || [
      C.red,
      C.red,
      C.red,
      C.gold,
    ];
    for (let i = 0; i < 90; i++)
      ((g.fillStyle = F[i % 4]),
        g.beginPath(),
        g.arc(104 + R() * (W - 208), 446 + (R() - 0.6) * 26, 7 + R() * 7, 0, 7),
        g.fill());
  }
  return { y: [244, 336, 370, 402], x: 122, fs: 136, dot: (g, x, y) => heart(x, y - 2, 13, C.red) };
}
export default {
  id: 'swiss',
  name: '瑞士',
  route: '冰川快车',
  art: '石版海报',
  base: 'art/swiss/',
  view: { hz: 0.318, span: [1.9, 1.7, 1.12] },
  map,
  palette,
  sign,
  dry: new Set([20, 22]),
  medium: () => grain(512, 7),
  // 春天阔叶树开花、松树发新芽；秋天落叶松黄了，阔叶树有红有黄
  tone: (n, r, S) => {
    const q = S.season;
    if (q !== 'spring' && q !== 'autumn') return 0;
    if (/^leaf/.test(n)) return q === 'spring' ? (r < 0.8 ? 7 : 8) : r < 0.5 ? 7 : 8;
    if (/^ced/.test(n)) return q === 'spring' ? (r < 0.3 ? 8 : 0) : r < 0.55 ? 7 : 0;
    if (/^grove/.test(n) && q === 'autumn') return r < 0.5 ? 7 : 0;
    return 0;
  },
  petal: (S) => dip(S, S.season === 'summer' ? 'P0' : 'R0'), // 春天飘花瓣，秋天飘黄叶
  houses: ['ga', 'gb', 'gc', 'gd', 'ge'],
  trees: ['ced1', 'ced2', 'ced3', 'ced4', 'ced5'],
  beak: [0, -0.47], // 名签吊在篮子底下
  // 走了好几轮的横卷，湖边有什么
  lake: {
    houses: ['ga', 'gb', 'gc', 'gd', 'ge'],
    house: 1.2,
    firs: ['ced1', 'ced2', 'ced3', 'ced4', 'ced5'],
    knoll: 6, // 山包和脚下的草坡一个颜色，冬天才是雪
    woods: ['grove1', 'grove2', 'grove3'],
    trees: (S, r, q) => [(S.winter ? 'bare' : 'leaf') + (1 + Math.floor(q * 3))],
    isle: [{ n: 'isle1', sc: 1.5 }],
    sight: { n: 'torii', sc: 1.7, y: -1 },
    sail: { n: 'sail', sc: 1.8 },
  },
  shaders: {
    FS_BG: FS_BG({ sky, hill, ground, far: [0.27, 1.9], near: [0.112, 1.7], fuji: [0.4, 1.12] }),
    FS_SPR: FS_SPR(undefined, undefined, '', '', { sign: ['kU0', 'kA1', 'kD0', 'kB1', 'kP0'], dot: 0.34 }),
    FS_STA,
    FS_FX: FXS,
    FS_WX,
    FS_XIA,
    FS_ROW,
    FS_POST: FS_POST(),
  },
  // 八月一号的烟花
  bloom(S) {
    if (S.night < 0.35) return false;
    for (let i = 0; i < 3; i++)
      S.fw.push({
        t0: S.t + i * 0.8 + Math.random() * 0.2,
        px: 0.24 + i * 0.22 + Math.random() * 0.1,
        y: 0.19 + Math.random() * 0.06,
        s: 1e3 * Math.random(),
        n: 86,
        r: 0.11 + Math.random() * 0.04,
        wd: 1.7,
        c: [
          [1, 0.42, 0.32],
          [1, 0.95, 0.86],
          [1, 0.8, 0.42],
        ][i],
      });
    return true;
  },
  // 沿途：远处是林子，山坡上零星几户，村子中间有座教堂，近处几棵云杉、一道木栅栏
  world({ L, a, R, rr, put, B, W, CH, season }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      house = (x, z, p) =>
        put(pk(['ga', 'gb', 'gc', 'gd', 'ge', 'gd']), x, z, { hs: 1, sd: R(), sc: rr(0.74, 0.92), ...p }),
      spr = (x, z, p) => put('ced' + (1 + Math.floor(R() * 5)), x, z, { fl: 0, sc: rr(0.62, 1), ...p }),
      leaf = (x, z, p) =>
        put((W ? 'bare' : 'leaf') + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.15), ...p }),
      grove = (x, z, p) => put('grove' + (1 + Math.floor(R() * 3)), x, z, { fl: 0, sc: rr(0.8, 1.2), ...p });
    if (L === 0) {
      for (let i = 0; i < 3; i++)
        if (R() < 0.5 + B.f * 0.5) grove(a + ((i + R()) * CH) / 3, rr(560, 880), { sc: rr(1.0, 1.6) });
      if (R() < 0.7) house(a + R() * CH, rr(420, 640));
    } else if (L === 1) {
      const n = B.f > 0.4 ? 4 : R() < 0.55 ? 1 : 0;
      for (let i = 0; i < n; i++) grove(a + ((i + R()) * CH) / Math.max(1, n), rr(290, 400));
      for (let i = 0; i < (B.t > 0.3 ? 4 : 1); i++) if (R() < 0.8) house(a + R() * CH, rr(230, 330));
    } else if (L === 2) {
      if (B.t > 0.3) {
        const n = 2 + Math.floor(R() * 2),
          c0 = a + rr(30, 90);
        for (let i = 0; i < n; i++) {
          const z = rr(140, 205);
          house(c0 + i * rr(26, 38), z);
          if (R() < 0.5) spr(c0 + i * 34 + rr(12, 18), z + 9);
        }
        if (R() < 0.5) put('gf', c0 + rr(60, 110), rr(205, 230), { hs: 1, sd: 0.1, sc: 1.05 });
      } else if (B.f > 0.4) for (let i = 0; i < 3; i++) grove(a + (i + R()) * 80, rr(170, 220), { sc: rr(0.7, 0.95) });
      else if (R() < 0.8) {
        const c0 = a + R() * CH,
          z = rr(140, 210),
          n = 1 + Math.floor(R() * 5);
        for (let i = 0; i < n; i++) spr(c0 + rr(-10, 10) * (1 + i * 0.3), z + rr(-8, 8));
        if (R() < 0.5) house(c0 + rr(16, 26), z - 5);
      }
    } else if (L === 3) {
      if (B.t > 0.3) {
        const n = 1 + Math.floor(R() * 2),
          c0 = a + rr(30, 150);
        for (let i = 0; i < n; i++) {
          const z = rr(94, 126);
          house(c0 + i * rr(34, 48), z);
          if (R() < 0.6) leaf(c0 + i * 40 + rr(13, 18), z - 4);
        }
      } else if (B.f > 0.4) {
        const c0 = a + R() * CH;
        for (let i = 0; i < 4; i++) spr(c0 + i * rr(6, 12), rr(100, 125));
      } else if (R() < 0.7) (R() < 0.45 ? leaf : spr)(a + R() * CH, rr(84, 122));
    } else if (L === 4) {
      if (B.f > 0.45) for (let i = 0; i < 2; i++) spr(a + R() * CH, rr(56, 76));
      else if (R() < 0.4) spr(a + R() * CH, rr(54, 74), { sc: rr(0.5, 0.8) });
      else if (R() < 0.3) leaf(a + R() * CH, rr(54, 74));
    } else if (L === 5) {
      if (R() < (B.f > 0.45 ? 0.5 : 0.12)) spr(a + R() * CH, rr(32, 44), { sc: rr(0.55, 0.75) });
    }
    // 春天屋前屋后的苹果树，秋天坡上的落叶松，成片才好看
    if ((season === 'spring' || season === 'autumn') && L > 1 && L < 5) {
      const n = Math.floor(R() * [3.8, 3.4, 1.7][L - 2]),
        c0 = a + R() * CH,
        z = [rr(145, 200), rr(88, 120), rr(58, 74)][L - 2];
      for (let i = 0; i < n; i++) {
        const x = c0 + i * rr(8, 14) * (L === 2 ? 1.5 : 1),
          q = z + rr(-6, 6);
        if (season === 'autumn' && R() < 0.68) spr(x, q, { ac: 7, sc: rr(0.6, 0.95) });
        else leaf(x, q);
      }
    }
  },
};
