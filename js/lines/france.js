// 法国 · 普罗旺斯 · 厚油彩。这条线永远是夏天：天在慢慢地转，薰衣草一垄一垄扫过去，每一笔都有厚薄。
import { LAKE } from '../shaders.js';
import { PALL, FS_WX_, FS_ROW_, FS_POST, inks, stamp, over, dip } from './print.js';
import { OIL, FS_SPR, FS_STA, FS_FX, FS_XIA } from './oil.js';
import map from './france.map.js';
const summer = {
  night: `T:0e1a5c M:1d3f96 H:3f78b0 P0:cfd6e4 P1:7f8cc0 P2:323c82 A0:b8503c A1:7c3044 A2:38204c B0:5c8c80 B1:2c5c74 B2:10284c D0:d8b04c D1:9a7448 D2:4c3c54 K0:0a103a L:ffd860 O:fff0a8 N0:3f6cab N1:2b4a8a X:fff4b0 E0:8088d4 E1:4c4cae E2:221f6c J0:8fa0d0 J1:4f62ac J2:24307a Q0:8c86b0 Q1:5a5490 Q2:2a2a66 U0:c8a878 U1:7c6470 U2:0a103a F:3c64a8 Z0:ffe25a Z1:58a8c8 Z2:d08cb0 Z3:162068`,
  blue: `T:26338a M:6a6cc0 H:f4a084 P0:f0dccc P1:b896b4 P2:5a4c92 A0:d05c48 A1:963a48 A2:4c2858 B0:8fa070 B1:4a7468 B2:1c3c60 D0:e8bc58 D1:bc8044 D2:6c4858 K0:141a44 L:ffdc7c O:fff2b4 N0:f6b49c N1:9a80bc X:fff2b0 E0:a48cd4 E1:6450b0 E2:30287c J0:e6b4b4 J1:8c80c0 J2:424c9a Q0:d8a890 Q1:9a6a7c Q2:50406e U0:e2b896 U1:a0727c U2:141a44 F:cf9fae Z0:ffe47c Z1:6aa8c8 Z2:f09a94 Z3:262c80`,
  gold: `T:3d78b4 M:f2b45c H:ffe08a P0:fff0c4 P1:f0b070 P2:8a5a94 A0:e8683c A1:b03c34 A2:642a50 B0:d4c25a B1:7f9650 B2:28505c D0:ffd24a D1:ec9a2c D2:a05c34 K0:241f4c L:ffe08a O:fff6b8 N0:ffe9b0 N1:f0a088 X:fff4dc E0:d8a0d0 E1:8a58b4 E2:4a2f82 J0:ffdca0 J1:cc84a8 J2:54489c Q0:f8c886 Q1:d8885a Q2:86506e U0:f4cd94 U1:c88a5e U2:241f4c F:f4cf9c Z0:fff07a Z1:78bcb4 Z2:f88c78 Z3:39408c`,
  day: `T:2b6cb8 M:6db4d8 H:e9e6bf P0:fbf0d4 P1:e2bf92 P2:8a78ae A0:e0714a A1:b4483a A2:6e3050 B0:c3c56c B1:6f9a5c B2:1f5560 D0:f7d45a D1:e0a032 D2:9a6a34 K0:1d2a52 L:ffe08a O:fff3b0 N0:fff8e6 N1:c9cbe6 X:ffffff E0:b9a3e0 E1:7d5fc0 E2:43358c J0:f6e6cc J1:a9a6d4 J2:4a5aa8 Q0:f0cfa0 Q1:cf9468 Q2:86627e U0:f0d9b0 U1:c49a72 U2:2a2f5a F:cfdce6 Z0:fff07a Z1:5fc4c4 Z2:f4a6a0 Z3:2f3f8f`,
};
// 春天：杏花、桃花开满枝，麦田青青，罂粟红成一片（1888年春天，梵高在阿尔勒画的就是这些）；
// 秋天：葡萄园红了，白杨黄了，日头低低的；冬天：地里一层薄霜，枝条是紫的
const spring = over(summer, {
  night: `T:101f62 M:22489e H:4c86b8 E0:7f9cc0 E1:4a6ba0 E2:223c78 B0:6ca08e B1:33687c B2:123256 R0:e6def4 R1:aea6da R2:6460ac R3:2a2a6c S0:8ab8a0 S1:46848a S2:1d446e S3:122a5a`,
  blue: `E0:b0b0b4 E1:74809e E2:3c4c80 B0:a2b27c B1:567f70 B2:204264 R0:fff0ea R1:f2b8c0 R2:a878ac R3:4a3a78 S0:d6d27e S1:93a86c S2:466c70 S3:223c60`,
  gold: `T:4688c0 M:f3c070 H:ffe79c E0:c6c08c E1:8f9a86 E2:52608c B0:dcd06a B1:8ea65a B2:306060 R0:fff2dc R1:fcc0ae R2:cc7a9c R3:6c4480 S0:ece46c S1:b0bf58 S2:5c8c5c S3:2c5c60`,
  day: `T:3d86cc M:86c6e4 H:f4efcc E0:b4cc9c E1:83a88a E2:4b6890 B0:cad672 B1:7bab60 B2:256260 R0:fff6f4 R1:f9c3cf R2:cc7fa8 R3:6e4a8e S0:dfeb7e S1:a3cf5c S2:529a60 S3:2a6a62`,
});
const autumn = over(summer, {
  night: `T:0d164e M:223a86 H:4a6a9c E0:8486b0 E1:4e5088 E2:262654 B0:7c8a74 B1:445a68 B2:152848 R0:e2b05a R1:9e6e50 R2:4c3a5e R3:221c44 S0:b85c54 S1:7c3454 S2:3c2054 S3:1c1440 J0:8c98c4 J1:5058a0`,
  blue: `T:2a3680 M:7c68b0 H:f79c74 E0:b09cb4 E1:746a9c E2:3c346e B0:a89c68 B1:5c6c64 B2:223a54 R0:ffcf62 R1:e0963e R2:8c5650 R3:3c2c50 S0:ec6648 S1:b03c4c S2:5c2658 S3:281a4a`,
  gold: `T:3f76a4 M:f4ac50 H:ffd97c E0:ccac9c E1:94809c E2:544a78 B0:cfb255 B1:85804e B2:2f4a58 R0:ffd946 R1:f5a424 R2:b45e34 R3:4c2a48 S0:f8643a S1:c8343a S2:702048 S3:2c1a40`,
  day: `T:2d74b2 M:78bed0 H:f8e4aa E0:c4b8a8 E1:948ca4 E2:595080 B0:c0b45c B1:7e8850 B2:285058 D0:f0ca5c D1:cc9638 D2:865f3a R0:ffdc4c R1:f0a72c R2:b8682e R3:563048 S0:f0603a S1:bf3640 S2:6e244c S3:2e1c40 N0:fff4da N1:d8c8dc F:e2d8d0`,
});
const winter = over(summer, {
  night: `T:131f56 M:2c4c94 H:6a8cc0 E0:98a0d0 E1:5f68aa E2:2e3274 B0:7f9cae B1:44648a B2:182e58 D0:c8ae6c D1:887070 D2:443e60 R0:8f8cba R1:5a5892 R2:30306a R3:181a48 S0:dbe2f4 S1:98a6d8 S2:5564ac S3:222c6a Q0:8488ac Q1:565a88 Q2:2c2e60 F:5e7cb8`,
  blue: `T:35488e M:8c84c4 H:f6b4a0 E0:bcb0d4 E1:7a74b0 E2:42407c B0:9aa694 B1:5c7886 B2:283e68 D0:d8b478 D1:a07c70 D2:5c486c R0:b8a0b8 R1:7c6c98 R2:463e70 R3:241f4c S0:fcecea S1:c6bcdc S2:7c7ab4 S3:36386e Q0:c8a8b0 Q1:8c7898 Q2:4c4474 N0:f8c8bc N1:a898c8 F:d8b0bc`,
  gold: `T:6494c0 M:f2c488 H:ffeab4 E0:dcc4c8 E1:a490b4 E2:5c5488 B0:b8b484 B1:7c8c7c B2:3a5470 D0:ecc878 D1:c49660 D2:7c5c60 R0:d8b8b0 R1:a08498 R2:5c4a74 R3:322a54 S0:fff8ea S1:f0ccc0 S2:a894bc S3:504a7c Q0:e6c0a4 Q1:b08c94 Q2:685878 O:fff8d8 F:f2d8bc`,
  day: `T:6a9ccc M:b0d2e4 H:f8eed4 E0:ccc4d8 E1:968eb4 E2:5a5690 B0:a4b48c B1:6a8a80 B2:30566c D0:e2c274 D1:b8905c D2:74585c R0:ccb4be R1:947c9a R2:584a74 R3:322c54 S0:fffaf4 S1:d8d8ea S2:989cc8 S3:50548c Q0:dcc2b0 Q1:a88c90 Q2:665a7c N0:fdf6ec N1:cfcee4 O:fff8dc Z0:fbf0b0 F:dfe2ea`,
});
const palette = inks({ winter, spring, summer, autumn });
const BG =
  OIL +
  LAKE +
  `
uniform vec4 uFw[8]; // 湖里映着的花火：xy在哪儿 z多大 w多亮
uniform vec3 uFc[8];
in vec2 v;
out vec4 o;
uniform float uCam, uCl, uStar, uWet, uEl, uLf, uMt;
uniform vec3 uScr, uBay;
uniform vec4 uMo, uSu, uFu;
uniform vec2 uBx;
uniform sampler2D uBio;
uniform sampler2DArray uFarT, uHillT, uFujiT;
uniform vec3 uSy; // 三张各自的画占了几成高
vec2 PX, PY;
${PALL}
vec4 tx(sampler2DArray t, float y, float u, float q, float su, float sq) {
  if (q <= .002 || q >= .998) return vec4(0.);
  vec4 s = pair(t, vec2(u, (1. - q) * y), 0., PX * vec2(su, sq * y), PY * vec2(su, sq * y));
  s.rgb /= max(s.a, 1e-3);
  return s;
}
// 最近的一颗星：xy是离它多远，z多大
vec3 near(vec2 c) {
  vec2 q = vec2(c.x + uScr.z * .8, c.y) / .155;
  ivec2 i = ivec2(floor(q));
  vec3 b = vec3(9., 9., 0.);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      ivec2 k = i + ivec2(x, y);
      float r = h2(k + 57);
      if (r > .50) continue;
      vec2 d = (q - vec2(k) - .2 - .6 * vec2(h2(k + 91), h2(k + 13))) * .155;
      if (dot(d, d) < dot(b.xy, b.xy)) b = vec3(d, .0062 + .0075 * fract(r * 31.));
    }
  return b;
}
vec2 along(vec2 c) { // 天上的笔往哪边走：大体横着，慢慢打旋；日月身边绕着圈
  float n = sn(c * vec2(.34, .56) + vec2(uScr.z * 1.6 + uT * .0009, .13 - uT * .0006)).g, a = (n - .5) * 6.6 + .10;
  vec2 d = vec2(cos(a), sin(a) * .72), l = uMo.w * uNight > uSu.w ? uMo.xy : uSu.xy, q = c - l;
  float w = exp(-dot(q, q) / .050) * max(uMo.w * uNight, uSu.w);
  d = mix(d, vec2(-q.y, q.x) / max(length(q), 1e-3), clamp(w * 1.3, 0., 1.));
  return normalize(d + 1e-4);
}
vec3 air(vec2 c, float r) { // 天在这一点该蘸什么颜色
  float h = (c.y - uYh) / (uA - uYh), n = sn(vec2(c.x * .44 + uScr.z * 1.8, h * .5 + .31)).r - .5, t = h * 1.04 + n * .42 + (r - .5) * .22;
  vec3 k = t < .42 ? mix(kH, kM, smoothstep(.02, .42, t)) : mix(kM, kT, smoothstep(.42, .98, t));
  k = mix(k, fract(r * 13.) > .5 ? kZ1 : kZ2, step(.86, r) * (.28 - .12 * uNight));
  k = mix(k, kZ3, step(r, .10) * .26 * smoothstep(.2, .8, h));
  float cl = sn(vec2(c.x * .40 + uScr.z * 2.2, h * 1.15 + .3)).r * .62 + sn(vec2(c.x * 1.05 + uScr.z * 3., h * 2.7)).g * .38, m = smoothstep(.555 - .12 * uCl, .64, cl + (r - .5) * .04) * smoothstep(.02, .16, h);
  float lo = sn(vec2((c.x - .02) * .40 + uScr.z * 2.2, (h - .085) * 1.15 + .3)).r * .62 + sn(vec2((c.x - .02) * 1.05 + uScr.z * 3., (h - .085) * 2.7)).g * .38;
  k = mix(k, mix(kN0, kN1, clamp((lo - cl) * 7. + .30 + (r - .5) * .35, 0., 1.)), m * mix(.94, .55, uNight));
  float ra = pall(c); // 雨云：这几笔蘸的是深的
  if (ra > 0.) k = mix(k, mix(mix(kZ3, kK0, .30), mix(kZ3, kN1, .42), step(.60, r) * (.4 + r * .6)), smoothstep(.22, .50, ra + (r - .5) * .36) * .94);
  vec2 l = uMo.w * uNight > uSu.w ? uMo.xy : uSu.xy; // 日月把周围照亮
  float g = exp(-length(c - l) * 6.5) * max(uMo.w * uNight * .75, uSu.w);
  return mix(k, mix(kO, kZ0, .35), g * .62);
}
St dabs(vec2 p, float s, float fat, int seed, float keep) { // 一层笔触。s格子多大；笔会慢慢往前走、淡掉、再起一笔
  vec2 q = p / s + float(seed) * .37;
  ivec2 b = ivec2(floor(q));
  St best = St(vec2(0.), vec2(1., 0.), vec2(1.), 0., 0., -1.);
  float top = -1.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      ivec2 k = b + ivec2(x, y);
      float r = h2(k + seed * 977), r2 = h2(k + seed * 977 + 401);
      if (r2 > keep) continue;
      r2 /= keep;
      float ph = fract(uT * .030 + r * 7.), life = smoothstep(0., .16, ph) * smoothstep(1., .84, ph), pr = fract(r * 37. + r2);
      if (pr < top) continue;
      vec2 c = (vec2(k) + .5 + .5 * vec2(r - .5, r2 - .5) - float(seed) * .37) * s, d = along(c);
      c += d * s * (ph - .5) * .5;
      St t = St(c, d, s * vec2(1.02 * (.8 + .22 * r), fat * (.75 + .5 * r2) * (.35 + .65 * life)), (r - .5) * .9, fract(r * 91. + floor(uT * .030 + r * 7.) * .618), 1.);
      if (sat(t, p) > 0.) top = pr, best = t;
    }
  return best;
}
vec3 sky(vec2 p, out vec2 g) {
  St s = dabs(p, .027, .235, 3, .66);
  if (s.on < 0.) s = dabs(p, .038, .25, 2, .90);
  if (s.on < 0.) s = dabs(p, .056, .30, 1, 1.);
  g = vec2(0.);
  vec3 c = s.on < 0. ? air(p, .5) : air(s.c, s.id);
  if (s.on > 0.) g = slope_(s, p);
  float id, i;
  vec2 gg;
  if (uSu.w > .004) { // 日头：外面一圈圈黄的白的
    vec2 q = p - uSu.xy;
    float R = uSu.z * 1.05;
    i = ring(q, R, R * .235, 9., .02, id, gg);
    if (i >= 0. && id < 1.05 - i * .105) c = mix(c, mix(mix(kO, kZ0, step(.5, fract(i * .5)) * .85), kH, i * .05), uSu.w * (1. - i * .06)), g = mix(g, gg, uSu.w);
    if (length(q) < R) {
      i = ring(q, 0., R * .25, 4., .03, id, gg);
      c = mix(c, mix(kO, kZ0, i < 0. ? .3 : id * .75), uSu.w), g = mix(g, gg, uSu.w);
    }
  }
  if (uMo.w > .004 && uNight > .02) {
    vec2 q = p - uMo.xy, m = q / .033;
    float d = length(m), w = uMo.w * uNight, ph = uMo.z, lim = cos(ph * 6.2832) * sqrt(max(0., 1. - m.y * m.y)), lit = ph < .5 ? step(lim, m.x) : step(m.x, -lim);
    i = ring(q, .034, .0092, 9., .015, id, gg);
    if (i >= 0. && id < 1.02 - i * .10) c = mix(c, mix(mix(kZ1, kM, .35), mix(kO, kZ0, id * .6), step(.55, fract(i * .5 + .1 + id * .28)) * (1. - i * .085)), w * (.95 - i * .075)), g = mix(g, gg, w);
    if (d < 1.) {
      i = ring(q, 0., .0083, 4., .02, id, gg);
      c = mix(c, mix(mix(kM, kZ1, .35), mix(kO, kZ0, i < 0. ? .3 : id * .75), lit), w), g = mix(g, gg, w);
    }
  }
  if (uStar > .01) { // 星：中间厚厚一点，外面两三圈短笔
    vec3 t = near(p);
    float r = length(t.xy), R = t.z;
    if (r < R * 4.2) {
      i = ring(t.xy, R * .62, R * .56, 5., .03, id, gg);
      if (i >= 0. && id < 1.06 - i * .17) c = mix(c, i < .5 ? kZ0 : mix(mix(kZ1, kN0, .5), kZ0, step(.72, id) * .8), uStar * (1. - i * .13)), g = mix(g, gg, uStar);
      if (r < R * .74) {
        St k = St(vec2(0.), vec2(.8, .6), vec2(R * 1.1, R * .8), .2, .4, 1.);
        if (sat(k, t.xy) > 0.) c = mix(c, kX, uStar), g = slope_(k, t.xy);
      }
    }
  }
  return c;
}
vec3 mount(vec4 s, float hz, float q, vec3 a, vec3 b, vec3 c) {
  float m = smoothstep(.47, .53, s.b), r = fract(s.b * 2.), t = clamp(s.g + (r - .5) * .20, 0., 1.);
  vec3 k = mix(mx(a, b, c, t), mx(kB0, kB1, kB2, t), m);
  k = mix(k, mix(kQ0, kZ2, .5), step(.74, r) * .34 * (1. - m) * (1. - t));
  k = mix(k, t > .5 ? kZ3 : kZ0, step(r, .14) * .22);
  k = mix(k, uSn.z > .5 ? kR1 : uSn.y > .5 ? kR0 : kE1, step(.86, r) * mix(.22, .55, max(uSn.y, uSn.z)) * m);
  k = mix(k, kS0, uDong * step(fract(r * 7.7), .34) * m * .7);
  return mix(k, cF, hz * smoothstep(.75, -.1, q));
}
vec4 pull(sampler2DArray t, float y, float u, float q, float su, float sq, out vec2 g) { // 取一层山，顺便算坡度
  vec4 s = tx(t, y, u, q, su, sq);
  g = vec2(0.);
  if (s.a > .003) g = vec2(tx(t, y, u + PX.x * su, q, su, sq).r - s.r, tx(t, y, u, q + PY.y * sq, su, sq).r - s.r) * .9;
  return s;
}
vec3 back(vec2 p, out vec2 g) {
  vec2 r = vec2((p.x - XC) / uMt + XC, (p.y - uYh) / uMt), gg;
  float y = r.y, fj = uFu.y;
  vec3 c = sky(p, g);
  float q = (y + .004) / .230;
  vec4 s = pull(uFarT, uSy.x, uScr.x * 1.0026 - r.x / 1.9, q, 1. / (1.9 * uMt), 1. / (.230 * uMt), gg);
  gg.x = -gg.x;
  if (s.a > .003) {
    vec3 k = mount(s, .50, q, kJ0, kJ1, kJ2);
    c = mix(c, mix(k, mix(k, mix(cH, cM, .4), .8), fj), s.a), g = mix(g, gg * (1. - .7 * fj), s.a);
  }
  if (fj > .003) {
    float w = 1.06 * uFu.z, u = (p.x - uFu.x) / (w * uMt) + .5, qq = (y + .004) / (w * .3516);
    if (u > 0. && u < 1.) {
      vec4 f = pull(uFujiT, uSy.z, u, qq, 1. / (w * uMt), 1. / (w * .3516 * uMt), gg);
      if (f.a > .003) c = mix(c, mount(f, .26, qq, kJ0, kJ1, kJ2), f.a * fj), g = mix(g, gg, f.a * fj);
    }
  }
  q = (y + .008) / .110;
  s = pull(uHillT, uSy.y, uScr.y * 1.0259 - r.x / 1.7, q, 1. / (1.7 * uMt), 1. / (.110 * uMt), gg);
  gg.x = -gg.x;
  if (s.a > .003) c = mix(c, mount(s, .26, q, kQ0, kQ1, kQ2), s.a), g = mix(g, gg, s.a);
  return c;
}
// 田：一块块。返回颜色；a是笔往哪边走
int kind(float X, out float e) { // 这一块种什么；e离地头多远（米）
  float u = X / 118., i = floor(u), a = i + .5 * (h1(int(i) * 31 + 5) - .5), b = i + 1. + .5 * (h1(int(i) * 31 + 36) - .5);
  if (u < a) b = a, i -= 1., a = i + .5 * (h1(int(i) * 31 + 5) - .5);
  else if (u > b) a = b, i += 1., b = i + 1. + .5 * (h1(int(i) * 31 + 36) - .5);
  e = min(u - a, b - u) * 118.;
  float r = h1(int(i) * 77 + 3);
  return r < .46 ? 0 : r < .68 ? 1 : r < .84 ? 2 : 3;
}
float lean(float X, float Z, vec2 c, float r) {
  vec2 d = c - vec2(XC, uYh);
  float e, vp = atan(d.y, d.x);
  if (Z < 40.) return 1.57 + (r - .5) * 1.1;
  if (Z > 150.) return (r - .5) * .5;
  int k = kind(X, e);
  if (e < 2.4) return vp;
  return k == 1 ? 1.45 + (r - .5) * .5 : k == 2 ? r * 6.28 : vp + (r - .5) * .22;
}
vec3 rime(vec3 c, float X, float Z, float r, float k) { // 冬天：地面上一层霜，一笔有一笔没有
  float n = sn(vec2(X / 120., Z / 70. + .4)).r - .5;
  return mix(c, mx(kS0, kS1, kS2, .12 + fract(r * 5.7) * .5), uDong * step(fract(r * 23.1), k + n * .9) * .92);
}
vec3 crop(float X, float Z, float r) {
  float e, n = sn(vec2(X / 90., Z / 60.)).r - .5, r2 = fract(r * 17.3);
  bool sp = uSn.y > .5, au = uSn.z > .5, wi = uDong > .5;
  if (Z < 40.) { // 路边的野草和罂粟
    float t = .30 + n * .8 + (r - .5) * .7 + smoothstep(34., 24., Z) * .25;
    vec3 c = sp ? mx(kS0, kS1, kS2, t) : mx(kB0, kB1, kB2, t);
    if (!sp) c = mix(c, wi ? kD1 : kD0, step(au ? .56 : .78, r2) * .55);
    if (au) c = mix(c, r > .5 ? kR1 : kS1, step(r2, .20));
    float pop = smoothstep(.44, .62, sn(vec2(X / 46., .37)).g);
    c = mix(c, r > .5 ? kA0 : mix(kA0, kZ2, .4), step(r2, (sp ? .34 : .20) * pop * (1. - uDong) * (1. - uSn.z)));
    if (sp) c = mix(c, r > .6 ? kP0 : kZ0, step(.90, r2)); // 春天多了雏菊
    return rime(c, X, Z, r, .40);
  }
  if (Z > 150.) { // 远处的小块田
    float w = Z < 260. ? 70. : 120., i = floor(X / w + h1(Z < 260. ? 7 : 9)), j = h1(int(i) * 53 + (Z < 260. ? 1 : 2));
    vec3 a = sp ? mx(kS0, kS1, kS2, .1 + r * .5) : au ? mx(kR0, kR1, kR2, .2 + r * .5) : mx(kD0, kD1, kD2, .15 + r * .4), b = au ? mx(kS0, kS1, kS2, .2 + r * .5) : sp && r2 < .5 ? mx(kR0, kR1, kR2, r * .6) : mx(kE0, kE1, kE2, .25 + r * .4);
    vec3 c = j < .3 ? a : j < .55 ? b : j < .8 ? mx(kB0, kB1, kB2, .2 + r * .5) : mx(kQ0, kQ1, kQ2, r * .5);
    return rime(mix(c, kB2, step(fract(X / w + h1(Z < 260. ? 7 : 9)), .06) * .7), X, Z, r, .52);
  }
  int k = kind(X, e);
  if (e < 2.4) return rime(mx(kQ0, kQ1, kQ2, r * .55), X, Z, r, .45); // 田埂
  if (au) k = k == 0 ? 3 : k == 3 ? 0 : k; // 秋天最好看的是葡萄园，让它占大片
  if (k == 0) { // 薰衣草：一垄一垄，左边亮右边暗，垄间露土。花只开在夏天，别的时候是一丛丛灰绿
    float u = fract(X / 2.6), m = smoothstep(.04, .16, u) * smoothstep(.96, .84, u), t = smoothstep(.15, .9, u) * .92 + (r - .5) * .26 + n * .25;
    vec3 c = mx(kE0, kE1, kE2, t);
    c = mix(c, sp ? kS0 : kZ2, step(.88, r2) * .4 * (1. - t));
    vec3 soil = mix(mx(kQ0, kQ1, kQ2, .5 + r * .4), sp ? kS1 : kB1, step(.42, r2) * .8 * (1. - uDong * .7));
    c = mix(rime(soil, X, Z, r, .62), c, m);
    return wi ? mix(c, kS0, step(.45, r2) * m * smoothstep(.55, .15, t) * .85) : c;
  }
  if (k == 1) { // 麦子：风一过就是一道浪。春天是青的，里头开着罂粟；秋天剩一茬麦茬，翻过的地露出紫土；冬天刚出苗
    float t = .34 + (sn(vec2(X / 34. - uT * .05, Z / 46.)).g - .5) * 1.5 + (r - .5) * .4;
    if (sp) {
      float pop = smoothstep(.46, .60, sn(vec2(X / 64. + .2, Z / 90.)).g);
      vec3 c = mix(mx(kS0, kS1, kS2, t), kZ0, step(.88, r2) * .4);
      return mix(c, r > .45 ? kA0 : mix(kA0, kZ2, .45), step(r2, .36 * pop));
    }
    if (au || wi) {
      float u = fract(X / 3.1 + .5), f = smoothstep(.0, .5, u) * smoothstep(1., .5, u);
      vec3 c = au ? mix(mx(kD0, kD1, kD2, .2 + r * .6), mx(kQ0, kQ1, kQ2, .5 + r * .5), step(.62, f + (r - .5) * .3)) : mix(mx(kQ0, kQ1, kQ2, .35 + r * .5), mx(kB0, kB1, kB2, r * .7), step(.55, f + (r - .5) * .3));
      return rime(c, X, Z, r, .46);
    }
    return mix(mx(kD0, kD1, kD2, t), kZ0, step(.85, r2) * .4);
  }
  if (k == 2) { // 向日葵。春天是野花地，秋天收了，剩下枯的花盘；冬天翻成一条条的沟，沟里积着霜
    if (sp) {
      float w = smoothstep(.38, .62, sn(vec2(X / 52., Z / 40. + .3)).g); // 花也是一片一片开的
      vec3 fl = r2 < .30 ? kR1 : r2 < .55 ? mix(kP0, kR0, .5) : r2 < .82 ? kD0 : kA0;
      return mix(mx(kS0, kS1, kS2, .15 + r * .7), fl, step(fract(r * 41.7), .08 + .50 * w));
    }
    if (au) return r2 < .30 ? mix(kQ1, kQ2, r) : r2 < .50 ? mix(kD1, kD2, r) : mx(kR0, kR1, kR2, .3 + r * .6);
    if (wi) return mix(mx(kQ0, kQ1, kQ2, .35 + r * .6), mx(kS0, kS1, kS2, r * .5), step(.46, fract(X / 2.2) + (r - .5) * .4));
    return r2 < .46 ? mix(kD0, kD1, r * .7) : r2 < .54 ? kD2 : mx(kB0, kB1, kB2, .35 + r * .6);
  }
  float u = fract(X / 3.6), m = smoothstep(.10, .24, u) * smoothstep(.80, .66, u), v = smoothstep(.2, .7, u) * .8 + (r - .5) * .4; // 葡萄
  vec3 soil = mx(kQ0, kQ1, kQ2, r * .5 + .2 * uDong);
  if (sp) return mix(soil, mx(kS0, kS1, kS2, v), m * step(.34, r2)); // 刚发芽，一簇一簇的
  if (au) { // 红葡萄园：整片整片地红，夹着黄的
    float w = smoothstep(.46, .56, sn(vec2(X / 210., Z / 120. + .7)).r + (r2 - .5) * .16);
    return mix(mix(soil, mix(kS1, kQ1, .4), step(.6, r2) * .5), mix(mx(kS0, kS1, kS2, v), mx(kR0, kR1, kR2, v), w), m);
  }
  if (wi) return mix(rime(soil, X, Z, r, .66), mix(kR2, kR3, r), smoothstep(.36, .44, u) * smoothstep(.64, .56, u) * step(.28, r2));
  return mix(mx(kQ0, kQ1, kQ2, r * .5), mx(kB0, kB1, kB2, v), m);
}
vec3 water(vec2 c, float Z, float r) {
  float h;
  vec2 q = vec2(c.x + (r - .5) * .012, uYh + (uYh - c.y) * .9);
  vec3 k = mix(mix(kZ1, kT, .30 + r * .5), air(q, r), .30);
  k = mix(k, kZ3, step(r, .2) * .5);
  // 水上漂着的花瓣、黄叶，一溜一溜的；冬天是一层薄冰的白
  float few = uLq.x > .5 ? .45 : 1., fl = sn(vec2(c.x * 1.9 + uCam / 420., Z / 90. + .3)).r + sn(vec2(c.x * 7. + uCam / 110., Z / 26.)).g * .3, r3 = fract(r * 19.7);
  if (uSn.y + uSn.z > .5) k = mix(k, uSn.y > .5 ? mix(kR0, kR1, r3) : r3 < .5 ? kR1 : r3 < .8 ? kR0 : kS1, step(fract(r * 43.3), .62 * few * smoothstep(.60, .78, fl)) * smoothstep(200., 90., Z));
  k = mix(k, mix(kS0, kS1, r3), uDong * step(fract(r * 43.3), .5 * few * smoothstep(.60, .80, fl)) * .8);
  float lx = uMo.w * uNight > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w);
  k = mix(k, r > .4 ? kO : kZ0, li * step(abs(c.x - lx), (.02 + .25 * (uYh - c.y)) * (.3 + r)) * step(.35, fract(r * 9.)));
  if (uLq.x > .5)
    for (int i = 0; i < 8 && uFw[i].z > 0.; i++) { // 花火映下来，也是一笔一笔的
      vec2 e = vec2(c.x - uFw[i].x, uYh - c.y - uFw[i].y) / uFw[i].z;
      k = mix(k, uFc[i], uNight * step(.36 + .95 * fract(r * 57.3), exp(-e.x * e.x * 1.5 - e.y * e.y * .40)) * .55 * uFw[i].w);
    }
  return k;
}
#define RK 58.
#define RE .58
vec3 land(float X, float Z, float r, float y) { // 岸上：近水的一边露着土，再过去是田
  if (y < -.5) return crop(X, Z, r);
  return mix(crop(X * 1.5, Z * 1.5, r), mx(kQ0, kQ1, kQ2, r * .8), step(-.035 - .03 * fract(r * 7.7), y));
}
vec3 ground(vec2 p, out vec2 g) {
  float d = max(uYh - p.y, 1e-4), rw = pow(d, RE) * RK, top = -1e3, HF = uHc * uF / uLq.w; // 站得再高，一笔还是一样大
  int r0 = int(floor(rw));
  bool lk = uLq.x > .5;
  float Z0 = HF / d, X0 = uCam + (XC - p.x) * Z0 / uF, Zb = 0., Xb = 0.;
  vec4 b = lk ? vec4(0.) : texture(uBio, vec2((X0 - uBx.x) * uBx.y, .5));
  if (uBay.y > 0.) b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, abs(p.x - uBay.x)));
  float shore = b.r > .02 ? 40. + 900. * smoothstep(.55, .12, b.r) + 14. * (sn(vec2(X0 / 90., .6)).g - .5) : 1e6;
  St s = St(p, vec2(1., 0.), vec2(1.), 0., .5, -1.);
  for (int j = -1; j <= 2; j++) {
    int rr = r0 + j;
    if (rr < 1) continue;
    float a = pow(float(rr) / RK, 1. / RE), e = pow(float(rr + 1) / RK, 1. / RE), hr = e - a, dc = (a + e) * .5, Zr = HF / dc, cw = hr * 1.7 * Zr / uF, X = uCam + (XC - p.x) * Zr / uF;
    int k0 = int(floor(X / cw));
    for (int i = -1; i <= 1; i++) {
      int k = k0 + i;
      float r = h2(ivec2(k, rr * 7)), pr = float(j) + r * .9;
      if (pr < top) continue;
      float r2 = h2(ivec2(k + 401, rr * 7)), dj = dc + (r2 - .5) * hr * .7, Xc = (float(k) + .5 + (r - .5) * .7) * cw, Zc = HF / dj;
      vec2 cs = vec2(XC - (Xc - uCam) * uF / Zr, uYh - dj);
      float an = (lk ? lake(cs.x, dj) > 0. : Zc > shore) ? (r - .5) * .3 : lk ? lean(Xc * 1.5, Zc * 1.5, cs, r) : lean(Xc, Zc, cs, r);
      St t = St(cs, vec2(cos(an), sin(an)), hr * vec2(1.55 * (.8 + .4 * r2), .62 * (.8 + .4 * r)), (r2 - .5) * .6, fract(r * 91. + r2), 1.);
      if (sat(t, p) > 0.) top = pr, s = t, Zb = Zc, Xb = Xc;
    }
  }
  vec3 c;
  g = vec2(0.);
  float y0 = lk ? lake(p.x, d) : -1., yb = lk ? lake(s.c.x, uYh - s.c.y) : -1.; // 这一点、这一笔离湖岸多远；整笔要么在水里，要么在岸上
  if (s.on < 0.) c = (lk ? y0 > 0. : Z0 > shore) ? water(p, Z0, .5) : land(X0, Z0, .5, y0);
  else c = (lk ? yb > 0. : Zb > shore) ? water(s.c, Zb, s.id) : land(Xb, Zb, s.id, yb), g = slope_(s, p);
  return mix(c, cF, clamp((Z0 - 60.) / 700., 0., 1.) * .55);
}
void main() {
  PX = dFdx(v);
  PY = dFdy(v);
  vec2 g;
  vec3 c = v.y < uYh ? ground(v, g) : back(v, g);
  o = vec4(varnish(c, g, v, 1.5), 1.);
}
`;
// 科斯凯洞穴的壁画：马、野牛、海雀、岩羊，还有手印。g黑的 b红的 a手
const at = (g, x, y, k, f, fx = 1) => (g.save(), g.translate(x, y), g.scale(k * fx, k), f(), g.restore()),
  S = (g, d, w) => ((g.lineWidth = w), g.stroke(new Path2D(d))),
  F = (g, d) => g.fill(new Path2D(d));
const horse = (g) => {
  S(
    g,
    'M-62-14C-54-24-46-34-40-46C-34-58-26-60-20-52C-8-38 14-30 40-34C58-36 68-24 70-6C70 6 64 14 60 22M-62-14C-68-12-70-6-64-2C-56 0-48-6-42-10C-36 0-34 12-28 20C-10 30 30 28 48 18',
    5.5,
  );
  S(
    g,
    'M-26 20C-24 32-26 44-28 56M-14 26C-12 38-14 48-14 58M46 20C50 32 48 44 46 58M60 20C64 34 62 46 62 58M70-8C80-2 84 14 82 32',
    5,
  );
  F(g, 'M-42-48C-34-60-24-60-18-50C-10-40 4-32 16-30C2-24-14-28-22-36C-28-42-36-44-42-48Z');
  (g.beginPath(), g.arc(-46, -30, 2.6, 0, 7), g.fill());
};
const bison = (g) => {
  F(
    g,
    'M-60 10C-66-4-62-20-50-26C-40-50-10-56 6-40C24-30 50-30 62-14C68-4 66 8 60 16L58 44H48L46 20C26 26 0 26-18 20L-22 44H-32L-34 18C-44 22-54 20-60 10Z',
  );
  S(g, 'M-54-24C-64-30-66-42-58-50M62-12C72-8 76 6 72 18', 5);
};
const auk = (g) => {
  F(
    g,
    'M-10-46C-2-54 10-52 14-42C16-34 12-28 14-18C22 0 22 24 12 40L4 46H-8L-12 40C-20 20-16-2-6-20C-8-28-12-32-10-38L-28-40Z',
  );
  S(g, 'M14-12C26 0 28 16 22 30M-14-6C-24 4-26 18-22 28', 6);
};
const ibex = (g) => (
  S(
    g,
    'M-44-16C-38-8-28-4-18-6C4-10 30-10 44-2C50 6 46 14 42 18C20 20-10 22-24 16C-32 10-38 0-44-8ZM-24 16L-26 46M-12 20L-12 48M32 20L34 48M42 16L46 46',
    5,
  ),
  S(g, 'M-40-16C-34-44-8-52 14-42M-36-14C-28-34-10-40 6-34', 4.6)
);
const hand = (g, a = 0) => {
  (g.save(), g.rotate(a));
  F(g, 'M-20 30C-24 10-22-2-18-8L18-10C22 2 20 18 14 30Z');
  for (const [x, l, r] of [
    [-16, 26, -0.18],
    [-5, 34, -0.05],
    [6, 32, 0.07],
    [16, 24, 0.2],
  ])
    (g.save(),
      g.translate(x, -8),
      g.rotate(r),
      g.beginPath(),
      g.ellipse(0, -l * 0.5, 5.4, l * 0.62, 0, 0, 7),
      g.fill(),
      g.restore());
  (g.save(),
    g.translate(-20, 12),
    g.rotate(-0.95),
    g.beginPath(),
    g.ellipse(0, -13, 5.6, 15, 0, 0, 7),
    g.fill(),
    g.restore(),
    g.restore());
};
const cave = () => {
  const n = 512,
    d = new Uint8Array(n * n * 4),
    B = stamp(n, 1, (g) => {
      (at(g, 110, 128, 1.15, () => horse(g)),
        at(g, 300, 104, 0.86, () => horse(g), -1),
        at(g, 226, 262, 1.2, () => bison(g)),
        at(g, 452, 286, 1.05, () => horse(g)));
      for (const [x, y, k] of [
        [404, 150, 0.92],
        [450, 142, 1],
        [492, 156, 0.86],
      ])
        at(g, x, y, k, () => auk(g));
      (at(g, 76, 400, 0.95, () => ibex(g)),
        at(g, 330, 420, 1.1, () => horse(g), -1),
        at(g, 486, 432, 0.8, () => auk(g)));
    }),
    R = stamp(n, 1, (g) => {
      (at(g, 60, 268, 0.95, () => ibex(g), -1),
        at(g, 344, 250, 0.72, () => bison(g), -1),
        at(g, 200, 418, 0.9, () => auk(g)));
      for (let i = 0; i < 26; i++)
        (g.beginPath(),
          g.arc(130 + (i % 13) * 13, 340 + Math.floor(i / 13) * 14 + Math.sin(i) * 3, 3.6, 0, 7),
          g.fill());
    }),
    H = stamp(n, 7, (g) => {
      (at(g, 30, 66, 1.1, () => hand(g, 0.1)),
        at(g, 214, 60, 1, () => hand(g, -0.2), -1),
        at(g, 364, 340, 1.1, () => hand(g, 0.15)),
        at(g, 150, 214, 0.95, () => hand(g, 0.3), -1),
        at(g, 266, 366, 1.05, () => hand(g, -0.1)),
        at(g, 420, 420, 1.1, () => hand(g, 0.2), -1),
        at(g, 26, 466, 1, () => hand(g, -0.3)));
    });
  let s = 5;
  for (let i = 0; i < n * n; i++) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    ((d[i * 4] = s >>> 24), (d[i * 4 + 1] = B[i] * 255), (d[i * 4 + 2] = R[i] * 255), (d[i * 4 + 3] = H[i] * 255));
  }
  return { w: n, h: n, d };
};
// 站牌：支在画架上的一块画布，金框子
function sign(g, W, H, C) {
  const P = (d, f, w) => {
      const p = new Path2D(d);
      if (f) ((g.fillStyle = f), g.fill(p));
      if (w) ((g.strokeStyle = C.ink), (g.lineWidth = w), g.stroke(p));
    },
    leg = (x0, y0, x1, y1, w, c) => (
      (g.strokeStyle = c),
      (g.lineWidth = w),
      (g.lineCap = 'butt'),
      g.beginPath(),
      g.moveTo(x0, y0),
      g.lineTo(x1, y1),
      g.stroke()
    );
  leg(W / 2, 0, W / 2, 470, 26, C.two);
  (leg(W / 2 - 60, 20, 130, H, 26, C.two),
    leg(W / 2 + 60, 20, W - 130, H, 26, C.two),
    leg(W / 2 + 20, 440, W / 2 + 40, H - 60, 20, C.ink));
  (P(`M36 52H${W - 36}V446H36Z`, C.gold),
    P(`M36 52H${W - 36}L${W - 76} 92H76Z`, C.gold),
    P(`M36 446L76 406H${W - 76}L${W - 36} 446Z`, C.two),
    P(`M${W - 36} 52V446L${W - 76} 406V92Z`, C.two));
  (P(`M64 80H${W - 64}V418H64Z`, C.gold), P(`M76 92H${W - 76}V406H76Z`, C.base));
  g.strokeStyle = C.two;
  g.lineWidth = 4;
  for (const [x, y] of [
    [56, 72],
    [W - 56, 72],
    [56, 426],
    [W - 56, 426],
  ])
    for (let k = 0; k < 3; k++) (g.beginPath(), g.arc(x, y, 6 + k * 7, 0.3 * k, 5 + 0.3 * k), g.stroke());
  (P(`M20 440H${W - 20}V470H20Z`, C.two), P(`M20 440H${W - 20}V449H20Z`, C.gold));
  P(`M${W / 2 - 26} 26H${W / 2 + 26}V60H${W / 2 - 26}Z`, C.two);
  // 沿画布底下抹几笔颜色
  const D = [C.red, C.gold, C.two, C.five, C.red, C.gold];
  D.forEach(
    (c, i) => ((g.fillStyle = c), g.beginPath(), g.ellipse(W - 250 + i * 32, 458, 15, 7, -0.15, 0, 7), g.fill()),
  );
  return {
    y: [206, 298, 334, 370],
    x: 112,
    fs: 134,
    dot: (g, x, y) => {
      for (let k = 0; k < 9; k++)
        ((g.fillStyle = C.gold),
          g.beginPath(),
          g.ellipse(x + Math.cos(k * 0.698) * 13, y + Math.sin(k * 0.698) * 13, 8, 4, k * 0.698, 0, 7),
          g.fill());
      ((g.fillStyle = C.red), g.beginPath(), g.arc(x, y, 7, 0, 7), g.fill());
    },
  };
}
export default {
  id: 'france',
  name: '法国',
  wait: [1.0, 0.66, 0.16], // 白天那盏“候”灯也点着，琥珀色
  route: '普罗旺斯',
  art: '厚油彩',
  base: 'art/france/',
  view: { hz: 0.3, span: [1.9, 1.7, 1.06] },
  map,
  palette,
  sign,
  medium: cave,
  dry: new Set(),
  // 橄榄四季都是银绿的，里头夹着杏树：春天开花，秋天黄，冬天只剩紫灰的枝条。柏树不变，夹着的几棵白杨秋天金黄。
  // 带.25的记号，冬天落一层霜
  tone: (n, r, S) => {
    const q = S.season,
      f = q === 'winter' && /^(oli|cyp|pin|g[abcf]|mill|stack)/.test(n) ? 0.25 : 0;
    if (/^oli/.test(n) && r < 0.62 && q !== 'summer') return (q === 'spring' && r > 0.5 ? 8 : 7) + f;
    if (/^cyp/.test(n) && r < 0.4 && q !== 'summer') return (q === 'spring' ? 8 : 7) + f;
    return f;
  },
  petal: (S) => dip(S, S.season === 'spring' ? 'R1' : S.season === 'autumn' ? 'R0' : 'P0'),
  houses: ['ga', 'gb', 'gc'],
  // 七月十四的烟花：一朵朵用粗笔点出来
  bloom(S) {
    if (S.night < 0.35) return false;
    for (let i = 0; i < 4; i++)
      S.fw.push({
        t0: S.t + i * 0.7 + Math.random() * 0.2,
        px: 0.22 + i * 0.18 + Math.random() * 0.08,
        y: 0.18 + Math.random() * 0.07,
        s: 1e3 * Math.random(),
        n: 86,
        r: 0.12 + Math.random() * 0.05,
        wd: 2.6,
        c: [
          [1, 0.86, 0.4],
          [1, 0.5, 0.42],
          [0.7, 0.86, 1],
          [0.9, 0.66, 1],
        ][i],
      });
    return true;
  },
  trees: ['cyp1', 'cyp2', 'cyp3', 'oli1', 'oli2', 'oli3'],
  beak: [-0.505, 0.03],
  lake: {
    houses: ['ga', 'gb', 'gc'],
    house: 1.15,
    firs: ['cyp1', 'cyp2', 'cyp3'],
    woods: ['oli1', 'oli2', 'oli3', 'cyp1', 'cyp2', 'pin1'],
    trees: (S, r, q) => ['oli' + (1 + Math.floor(q * 3))],
    isle: [
      { n: 'isle1', sc: 1.4 },
      { n: 'isle2', sc: 1 },
    ],
    sight: { n: 'torii', sc: 1.9, y: -0.9 },
    sail: { n: 'sail', sc: 1.9 },
  },
  shaders: {
    FS_BG: BG,
    FS_SPR: FS_SPR('return 0.;', ['kU0', 'mix(kD2, kA1, .3)', 'kA0', 'kD0', 'kE1']),
    FS_STA,
    FS_FX,
    FS_XIA,
    FS_WX: FS_WX_('mix(kP0, kZ1, .3)', 0.8, undefined, true),
    FS_ROW: FS_ROW_('h2(ivec2(gl_FragCoord.xy) / 2)'),
    FS_POST: FS_POST(),
  },
  world({ L, a, R, rr, put, B, CH, season }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      cyp = (x, z, p) => put('cyp' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.15), ...p }),
      oli = (x, z, p) => put('oli' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.15), ...p });
    if (L === 1) {
      if (B.t > 0.2 && R() < 0.4) put('gf', a + rr(40, 200), rr(300, 330), { hs: 1, sd: 0.2, sc: rr(1.1, 1.4) });
      else if (R() < 0.6) for (let i = 0; i < 4; i++) cyp(a + rr(20, 220), rr(230, 320));
      if (R() < 0.4) put('pin' + (1 + Math.floor(R() * 2)), a + R() * CH, rr(220, 300), { sc: rr(1, 1.3) });
    } else if (L === 2) {
      // 田边一户人家，门前一排柏树挡风
      if (R() < 0.62) {
        const x = a + rr(50, 170),
          z = rr(138, 172);
        put(pk(['ga', 'gb', 'gc']), x, z, { hs: 1, sd: R() });
        const n = 2 + Math.floor(R() * 4),
          s = R() < 0.5 ? -1 : 1;
        for (let i = 0; i < n; i++) cyp(x + s * (15 + i * rr(4, 6)), z + rr(-4, 8));
        if (R() < 0.6) oli(x - s * rr(14, 22), z - rr(2, 10));
      } else if (R() < 0.35) put('mill', a + rr(40, 200), rr(150, 180), { hs: 1, sd: 0.1 });
      else for (let i = 0; i < 5; i++) oli(a + rr(20, 220), rr(150, 190));
    } else if (L === 3) {
      if (R() < 0.35 && (season === 'summer' || season === 'autumn'))
        for (let i = 0; i < 3; i++) put('stack', a + rr(20, 60) + i * rr(14, 22), rr(96, 128), { sc: rr(0.8, 1) });
      else if (R() < 0.5) for (let i = 0; i < 2; i++) oli(a + R() * CH, rr(70, 110));
      if (R() < 0.3) {
        const x = a + R() * CH;
        for (let i = 0; i < 3; i++) cyp(x + i * 5, rr(84, 96));
      }
    } else if (L === 4) {
      if (R() < 0.5 && season === 'summer')
        for (let i = 0; i < 4; i++)
          put('sun' + (1 + (i & 1)), a + rr(20, 60) + i * rr(2, 3.2), rr(24, 28), { fl: R() < 0.5, sc: rr(0.9, 1.15) });
    }
    // 春天一片开花的果园，秋天一行黄了的白杨
    if ((season === 'spring' || season === 'autumn') && L > 1 && L < 5) {
      const n = Math.floor(R() * [4.6, 4, 2.4][L - 2]),
        x = a + R() * CH,
        z = [rr(140, 190), rr(80, 116), rr(54, 74)][L - 2];
      for (let i = 0; i < n; i++)
        if (season === 'autumn' && L < 4) cyp(x + i * rr(4, 7), z + rr(-3, 3), { ac: 7 });
        else oli(x + i * rr(8, 13), z + rr(-5, 5), { ac: season === 'spring' && R() < 0.3 ? 8 : 7 });
    }
  },
};
