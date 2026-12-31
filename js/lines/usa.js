// 美国 · 加州微风号 · 丝网海报。平涂的色块一层压一层，太阳往外一圈圈晕开；夜里星星绕着北极星，拖出一圈圈的轨迹。
import { PRINT, FS_BG, FS_SPR, FS_WX_, FS_XIA, FS_ROW, FS_POST, inks, LITTER, over, dip, swag } from './print.js';
import { QUAY } from '../shaders.js';
import map from './usa.map.js';
const winter = {
  night: `T:0b1734 M:17345c H:3f6c90 P0:dfe2ea P1:8894b8 P2:384274 A0:c8432f A1:84283a A2:41183a B0:4f8584 B1:27566a B2:11304a D0:c9964c D1:8a5a48 D2:4a2c40 K0:0a1024 L:ffd27a O:f3e2b8 N0:46709a N1:274e78 X:f4e7c4 E0:8c5264 E1:553860 E2:27234a J0:9a5f6c J1:603c62 J2:28224a Q0:4a86a0 Q1:1c3c60 U0:c98a5a U1:84503f U2:0a1024 F:3f6890 Z0:b47c84 Z1:9fb4d0 Z2:cfd6e4 Z3:34588a`,
  blue: `T:26387a M:7a62a0 H:f8a682 P0:f3e4e4 P1:b09ab4 P2:584c86 A0:d2482f A1:932f3c A2:4c1f42 B0:6f9084 B1:3c6470 B2:1d3a58 D0:e0a044 D1:a46444 D2:5c3444 K0:150f2c L:ffd884 O:ffe9b4 N0:f2ac94 N1:b07894 X:fbe8c8 E0:ca745c E1:8e4e62 E2:42305e J0:da845f J1:985268 J2:463466 Q0:dc9c98 Q1:4a5290 U0:dc9a62 U1:985a44 U2:150f2c F:e29a8a Z0:f2b892 Z1:c4b4d0 Z2:f6e0e0 Z3:9a76a4`,
  gold: `T:2a7f98 M:f4ae60 H:fce3a4 P0:fef5e2 P1:ecb48c P2:84507a A0:d9432a A1:a02c2c A2:561a30 B0:a3ab6c B1:5a7f62 B2:234c54 D0:f2b13c D1:c4762c D2:7a3a2e K0:2a1430 L:ffe08a O:fff2c4 N0:fdeec2 N1:f4bd78 X:fff4dc E0:ee8e50 E1:cc5a40 E2:6c2e50 J0:f4965a J1:cf583a J2:64284a Q0:f7d08c Q1:3f8494 U0:efae6c U1:b8683c U2:2a1430 F:f8d496 Z0:fccb8c Z1:f6cfa8 Z2:fef0d2 Z3:e2a27c`,
  day: `T:2384a2 M:74bcc2 H:f6ead0 P0:fef8ea P1:d6bcac P2:6f5078 A0:d5402a A1:9c2a2a A2:551a2c B0:9db27c B1:4f7f66 B2:1e4c52 D0:f0b23e D1:c07a2c D2:7a3d2c K0:281430 L:ffe08a O:fff2c4 N0:fef8ea N1:e6d8c4 X:ffffff E0:ea8c54 E1:c9583c E2:703050 J0:ee9054 J1:c85236 J2:642a4a Q0:8ccfcc Q1:2f8496 U0:ecb070 U1:b46a40 U2:281430 F:f1dcc0 Z0:f8c890 Z1:e8d4c8 Z2:fef6e6 Z3:e4aa88`,
};
const warm = {
  night: `T:0b1734 M:17345c H:3a6486 P0:d8d4dc P1:7c7fa4 P2:34386a A0:c8432f A1:84283a A2:41183a B0:4f8584 B1:27566a B2:11304a D0:c9964c D1:8a5a48 D2:4a2c40 K0:0a1024 L:ffd27a O:f3e2b8 N0:3f6488 N1:23456c X:f4e7c4 E0:7a4a5e E1:4c3357 E2:241f42 J0:8f5a68 J1:5a3a5e J2:251f44 Q0:3f7890 Q1:1c3c60 U0:c98a5a U1:84503f U2:0a1024 F:35587c Z0:a8707a Z1:6f8fae Z2:c88f7a Z3:2f4f78`,
  blue: `T:26346e M:7f5a8e H:f59a6c P0:f3dcd2 P1:b48a94 P2:5a4576 A0:d2482f A1:932f3c A2:4c1f42 B0:6f9084 B1:3c6470 B2:1d3a58 D0:e0a044 D1:a46444 D2:5c3444 K0:150f2c L:ffd884 O:ffe9b4 N0:f0a184 N1:b06c86 X:fbe8c8 E0:c86f56 E1:8a4a5c E2:3f2c56 J0:d87e5c J1:964e60 J2:43305e Q0:d98f86 Q1:4a4a80 U0:dc9a62 U1:985a44 U2:150f2c F:dd8a78 Z0:f0b088 Z1:8fa0b4 Z2:f2c49a Z3:9a6a90`,
  gold: `T:27788c M:f2a24c H:fbdc8e P0:fdf1d6 P1:e8a878 P2:84485c A0:d9432a A1:a02c2c A2:561a30 B0:a3ab6c B1:5a7f62 B2:234c54 D0:f2b13c D1:c4762c D2:7a3a2e K0:2a1430 L:ffe08a O:fff2c4 N0:fdeab2 N1:f3b566 X:fff4dc E0:ee8a48 E1:cc5638 E2:6c2a44 J0:f4924c J1:cf5434 J2:642642 Q0:f7c878 Q1:3f8088 U0:efae6c U1:b8683c U2:2a1430 F:f7cc84 Z0:fcc682 Z1:8fb09a Z2:fbe0a8 Z3:e09a6a`,
  day: `T:1f7f96 M:63b4b2 H:f7e6b8 P0:fdf1d6 P1:dba67e P2:7a4050 A0:d5402a A1:9c2a2a A2:551a2c B0:9db27c B1:4f7f66 B2:1e4c52 D0:f0b23e D1:c07a2c D2:7a3d2c K0:281430 L:ffe08a O:fff2c4 N0:fdf4de N1:f0cf9a X:ffffff E0:ee9152 E1:cf5a38 E2:74304a J0:f2924e J1:cc5232 J2:662a44 Q0:7cc4b4 Q1:2c7f88 U0:ecb070 U1:b46a40 U2:281430 F:f3d3a0 Z0:fbc88a Z1:9cbca0 Z2:fce3b2 Z3:e8a87c`,
};
// 春天：下过雨，红土上开满野花，河边的杨树刚绿；夏天就是大太阳；秋天杨树一河的金黄
const spring = over(warm, {
  night: `T:0d1c3a M:1b3f62 H:4a7690 E0:856272 E1:553f66 E2:2a294c R0:e8c0b0 R1:b08ab8 R2:6c5a94 R3:241c44 S0:9cc0a0 S1:5f9288 S2:2f5c66 S3:132844 B0:6a9a90 B1:356874`,
  blue: `E0:d4886c E1:975866 E2:463460 R0:ffc070 R1:d78cb4 R2:8a64a4 R3:3a2450 S0:d0cc88 S1:92a478 S2:4f706a S3:223450 B0:8aa68c B1:4c7472`,
  gold: `T:2d8496 M:f0ae60 H:fce6a4 E0:f3a468 E1:d57450 E2:7c3e58 R0:ffd24e R1:f08a6a R2:a86aa8 R3:5a2c50 S0:e6df76 S1:b2bf58 S2:6a8c50 S3:34504a B0:b8bf78 B1:6c9068`,
  day: `T:3492aa M:80c8c4 H:faf0d2 E0:f2ae7c E1:d9774f E2:8a4260 R0:f8cf48 R1:f07c52 R2:9a78c4 R3:5e3478 S0:d9e784 S1:a5c95e S2:619453 S3:2d5a4c B0:b2ca8a B1:66986e B2:265852 N0:fffaec N1:f0dcb8 Q0:92d2be Q1:34898c F:f4dfb8`,
});
const summer = over(warm, {
  night: `R0:5c8c80 R1:38666a R2:1c4054 R3:0c1a30`,
  blue: `R0:93a070 R1:5f7e68 R2:33525c R3:1a2a40`,
  gold: `R0:cdc460 R1:8f9e50 R2:4c6e4c R3:233c3c`,
  day: `R0:adc470 R1:6f9b58 R2:3a6e52 R3:1c4042`,
});
const autumn = over(warm, {
  night: `T:09132e M:153055 H:35608a R0:e0b466 R1:a87c4c R2:6a4a4a R3:241c38 S0:c9744e S1:8c4a44 S2:4e2c40 S3:1c1430`,
  blue: `T:20306a M:7a5490 H:f69664 R0:ffcf6a R1:e09a48 R2:a05a48 R3:40243c S0:f07a4a S1:b84848 S2:6a2c48 S3:2c1634`,
  gold: `T:1f7086 M:f29c44 H:fbd884 R0:ffd552 R1:ee9f2c R2:b45e2a R3:562432 S0:f7793a S1:cc442c S2:80262e S3:3c142a B0:b3a868 B1:6c7c5c`,
  day: `T:146b8a M:52a6ac H:f7e4b2 R0:fbcb48 R1:e0982a R2:a35f26 R3:5c2a2a S0:f2823c S1:cc502c S2:8c302c S3:40182c B0:b3b278 B1:66805e`,
});
const palette = inks({ winter, spring, summer, autumn });
const sky = `
vec3 ramp(float h) { // 一刮刀拉出来的渐色：底、中、顶
  return h < .42 ? mix(kH, kM, smoothstep(0., .42, h)) : mix(kM, kT, smoothstep(.42, 1., h));
}
// 流线云：几条圆头横杠叠成一朵，底下齐，上头短
float bars(vec2 p, float sc, float seed, out float lo) {
  float w = 1.15 * sc, X = p.x / w, i = floor(X), a = 0.;
  lo = 0.;
  for (int s = -1; s <= 1; s++) {
    int k = int(i) + s;
    float r = h1(k * 77 + int(seed)), r2 = h1(k * 131 + int(seed) + 5), cx = (float(k) + .5 + (r - .5) * .5) * w;
    if (r2 > .60 + .3 * uCl) continue;
    int n = 3 + int(r * 3.);
    float hh = .0125 * sc, y0 = (h1(k * 19 + int(seed)) - .5) * .05;
    for (int j = 0; j < n; j++) {
      float rj = h1(k * 311 + j * 17 + int(seed)), L = (.20 + .16 * r2) * sc * (1. - float(j) / float(n) * .72) * (.75 + .5 * rj), ox = (rj - .5) * .16 * sc;
      vec2 q = vec2(p.x - cx - ox, p.y - y0 - float(j) * hh * 1.55);
      q.x = max(abs(q.x) - L + hh * .8, 0.);
      float d = length(q) - hh * .8, m = smoothstep(uPix.x, -uPix.x, d);
      a = max(a, m);
      if (j == 0) lo = max(lo, m);
    }
  }
  return a;
}
// 雨云：也是几条横杠叠的一朵，只是发黑，压得低
float heap(vec2 p, int seed, out float lo) {
  float a = 0., hh = .0155;
  lo = 0.;
  for (int j = 0; j < 6; j++) {
    float r = h1(j * 17 + seed), L = .155 * (1. - float(j) * .10) * (.80 + .40 * r);
    vec2 q = vec2(p.x - (r - .5) * .10, p.y - float(j) * hh * 1.55);
    q.x = max(abs(q.x) - L + hh * .8, 0.);
    float m = smoothstep(uPix.x, -uPix.x, length(q) - hh * .8);
    a = max(a, m);
    if (j == 0) lo = m;
  }
  return a;
}
// 星轨：绕着北极星，一段一段的弧
vec3 trails(vec3 c, vec2 p, float k) {
  vec2 o = vec2(uXR * .36, uYh + .33), d = p - o;
  float r = length(d), th = atan(d.y, d.x) / 6.2832 + .5 + uT * .00035;
  for (int s = 0; s < 2; s++) {
    float sp = s == 0 ? .0092 : .0161, i = floor(r / sp), f = (fract(r / sp) - .5) * sp, n = 3. + floor(r * 9.), q = th * n + h1(int(i) * 37 + s * 911), j = floor(q), u = fract(q);
    float h = h1(int(i) * 131 + int(mod(j, n)) * 7919 + s * 57), L = .16 + .5 * h1(int(i) * 17 + int(mod(j, n)) * 31 + s), on = step(h, s == 0 ? .46 : .40), wd = (s == 0 ? .00052 : .00095) * (.7 + .6 * fract(h * 57.));
    float a = smoothstep(wd + uPix.x * .7, wd - uPix.x * .5, abs(f)) * step(u, L) * smoothstep(0., .5, u / L) * on; // 头亮尾淡
    c = mix(c, mix(kZ1, kX, fract(h * 91.) > .45 ? 1. : .0), a * k * (.55 + .45 * fract(h * 13.)));
  }
  float s0 = length(d);
  c = mix(c, kX, smoothstep(.0022 + uPix.x, .0022, s0) * k);
  return c;
}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh), nt = smoothstep(.2, .9, uNight), day = smoothstep(8., 20., uEl);
  // 圈的中心：太阳；天黑了是月亮；太阳升到画外，圈就从画外来
  vec2 o = mix(uSu.xy, vec2(uXR * .30, uA + .20), max(day, step(uSu.w, .003) * (1. - nt)));
  float r = length(p - o), dr = mix(.066, .105, day), k = floor(r / dr), rq = (k + .35) * dr;
  float s = h * .66 + clamp(rq * .62 - .02, -.2, .55) * (1. - nt * .55) - .06;
  if (nt > .99) s = h * 1.02;
  vec3 c = ramp(clamp(s, 0., 1.));
  if (uSu.w > .004) { // 太阳近旁几圈，越近越亮
    float R = uSu.z * 1.18, q = (length(p - uSu.xy) - R) / (R * .62), i = floor(q);
    if (i >= 0. && i < 4.) c = mix(c, mix(cO, cH, .25 + .14 * i), (.80 - .19 * i) * uSu.w);
  }
  if (uMo.w > .004) {
    float q = (length(p - uMo.xy) - .033) / .024, i = floor(q);
    if (i >= 0. && i < 3.) c = mix(c, mix(kN0, cO, .16), (.34 - .10 * i) * uMo.w * nt);
  }
  if (uStar > .01 && hid < .99) c = trails(c, p, uStar * smoothstep(-.02, .22, h));
  c = orb(c, p, hid);
  float lo, a = bars(vec2(p.x + uScr.z * 2.2, p.y - uYh - mix(.135, .085, nt)), 1., 3., lo);
  c = mix(c, mix(kN0, kN1, lo), a * .97);
  a = bars(vec2(p.x + uScr.z * 3.1 + 1.9, p.y - uYh - .245), .66, 19., lo);
  c = mix(c, mix(kN0, kN1, lo), a * .97 * (1. - nt));
  if (uLq.x > .5 && uShY.x > 0.)
    for (int i = 0; i < 4; i++) {
      if (uSh[i] < -8.) break;
      a = heap(vec2(p.x - uSh[i] + .22 * (uA - uYh - .04), p.y - uA + .088), i * 91 + 7, lo);
      c = mix(c, mix(mix(mix(kT, kK0, .66), mix(kT, kK0, .40), lo), mix(kN1, kN0, .30 * lo), nt), a);
    }
  return c;
}
`;
const hill = `
float t3(float t) { return smoothstep(.22, .28, t) * .5 + smoothstep(.72, .78, t) * .5; }
vec3 st3(float t, float k) { // 亮面上一道道岩层
  vec3 a = mix(mix(kJ0, kJ1, .30 * step(k, .30)), kZ0, step(.74, k) * .85), b = mix(kJ1, kJ2, .22 * step(k, .30));
  return t < .5 ? mix(a, b, t * 2.) : mix(b, kJ2, t * 2. - 1.);
}
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  float dq = s.b * 3., d = floor(dq + .04), k = mix(.5, clamp((dq - d) / .9, 0., 1.), step(fwidth(s.b), .05));
  vec3 m = mix(st3(t3(s.g), k), kK0, smoothstep(.60, .78, s.r) * .85);
  m = mix(m, kZ2, uSn.x * smoothstep(.28, .40, s.r) * step(s.r, .60) * step(.50, sn(g / vec2(520., 90.)).r * .7 + sn(g / vec2(150., 40.)).g * .3 + .06)); // 雪停在坡上和台阶上
  m = mix(m, kZ3, d * .27); // 远一层就蒙一层烟紫
  m = mix(m, cF, floor(smoothstep(.34, -.02, q) * 4.) / 4. * .62);
  return mix(c, m, s.a);
}
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  vec3 m = mix(st3(t3(s.g), s.b), kK0, smoothstep(.35, .65, s.r));
  return mix(c, m, s.a);
}
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  float tr = smoothstep(.80, .92, s.b);
  vec3 m = m3(mix(kE0, kZ0, step(.42, s.b) * .5), kE1, kE2, t3(s.g), .5, .5);
  // 坡上的灌木：秋天有的黄了有的红了，春天有的在开花
  float pa = sn(vec2(hu * 13., q * 1.7)).g, pb = sn(vec2(hu * 31., q * 4.)).r, tu = step(.50, pa) * max(uSn.y, uSn.z);
  vec3 b0 = mix(kB0, mix(kR0, uSn.z > .5 ? kS0 : kR2, step(.56, pb)), tu), b2 = mix(kB2, mix(kR2, kR3, .4), tu * uSn.z);
  m = mix(m, mix(b0, b2, smoothstep(.35, .65, s.r)), tr);
  return mix(c, mix(m, cF, floor(smoothstep(.5, -.1, q) * 3.) / 3. * .35), s.a);
}
`;
const ground = `
float bed(float X) { return 205. + 70. * (sn(vec2(X / 1300., .37)).r - .5) * 2. + 26. * (sn(vec2(X / 380., .71)).g - .5) * 2.; } // 河心离铁路多远
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d / uLq.w, X = uCam + (XC - p.x) * Z / uF, lZ = log(Z), px = fwidth(Z), ly = 0., lw = 1.;
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  bool lk = uLq.x > .5;
  if (lk) b = vec4(0.), ly = shoal(p.x, d), lw = max(fwidth(ly), 1e-4);
  if (uBay.y > 0.) b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, abs(p.x - uBay.x) + (sn(vec2(p.x * 1.7 + uBay.z, Z / 900.)).r - .5) * .20 * uBay.y));
  float sea = smoothstep(.10, .60, b.r), c0 = bed(X), w = 26. + 20. * sn(vec2(X / 700., .13)).g, z0 = mix(c0 - w, 47. + 26. * (sn(vec2(X / 210., .6)).g - .5) + 9. * (sn(vec2(X / 60., .3)).r - .5), sea), z1 = mix(c0 + w * 1.4, 4000., sea);
  // 红土地：几道大弧，一层压一层，像剪出来的
  float H = lZ * 2.1 + sn(vec2(X / 620., lZ * .05)).r * 2.6 + sn(vec2(X / 190., lZ * .10 + .4)).g * .55, f = fract(H), wf = fwidth(H);
  int L = int(floor(H));
  float r = h1(L * 13 + 5);
  vec3 a = mix(kE0, kZ0, step(.60, r) * .55), c = mix(a, kE1, smoothstep(.34 + wf, .34 - wf, f) * .8);
  c = mix(c, kE2, smoothstep(.10 + wf, .10 - wf, f) * step(.35, r) * .85);
  c = mix(c, mix(kE0, kE1, .4), smoothstep(.06, .22, wf));
  // 一丛丛草：近处一粒粒，远处连成一抹
  float gz = lZ * 17., Zr = exp((floor(gz) + .5) / 17.), gx = X / (Zr * .046 + .3); vec2 gq = vec2(gx + h1(int(floor(gz)) * 31) * 7., gz); ivec2 gi = ivec2(floor(gq)); vec2 gf = fract(gq) - .5;
  float gr = h2(gi), dn = smoothstep(.38, .66, sn(vec2(X / 90., lZ * .9)).g), on = step(gr, .52 * dn) * step(Z, 92.), gs = .20 + .22 * fract(gr * 57.);
  float e = length(vec2(gf.x, gf.y * 1.25)) - gs, sh = length(vec2(gf.x + .16, (gf.y - .16) * 2.4)) - gs * 1.15; // 影子朝右下
  c = mix(c, kE2, on * smoothstep(.06, -.06, sh) * .8);
  vec3 tuft = mix(kB0, kB1, step(.02, gf.y * -1. + gf.x * -.6));
  if (uSn.z > .5 && fract(gr * 173.) < .42) tuft = mix(kR0, kR1, step(.02, gf.y * -1. + gf.x * -.6)); // 秋天兔黄花开了
  c = mix(c, tuft, on * smoothstep(.06, -.06, e));
  if (uSn.y > .5) { // 野花：雨后开成一片一片的，一片一种颜色。远处是平涂的色块，近处散成一朵朵
    float k = sn(vec2(X / 360., lZ * .60 + .2)).r * .70 + sn(vec2(X / 92., lZ * 1.7)).g * .30, kd = sn(vec2(X / 700. + .5, lZ * .40 + .6)).g, wk = .005 + wf * .05, near = smoothstep(120., 60., Z);
    vec3 fc = kd < .47 ? kR1 : kd < .56 ? kR0 : kR2;
    float in_ = smoothstep(.54 - wk, .54 + wk, k), hem = smoothstep(.44, .56, k);
    c = mix(c, mix(fc, a, .18 + .42 * near), in_ * (1. - .45 * near));
    for (int q = 0; q < 2; q++) {
      float s = q == 0 ? 13. : 21., g = lZ * s + float(q) * .4, Zf = exp((floor(g) + .5 - float(q) * .4) / s), fx = (uCam + (XC - p.x) * Zf / uF) / (Zf * .235 / s) + h1(int(floor(g)) * 57 + q) * 9.;
      ivec2 fi = ivec2(int(floor(fx)), int(floor(g)) + q * 400);
      float fr = h2(fi), sz = mix(.16, .36, fract(fr * 31.));
      vec2 fq = vec2(fract(fx), fract(g)) - .5 - (1. - 2. * sz) * vec2(h2(fi + 3) - .5, h2(fi + 7) - .5);
      float on = step(fr, .62 * hem) * near, e = uPix.x * s / uF * 2.6;
      c = mix(c, kE2, on * smoothstep(e, -e, length(fq + vec2(-.05, .10)) - sz) * .30);
      c = mix(c, fract(fr * 71.) < .16 ? kP0 : fract(fr * 53.) < .16 ? kR0 : fc, on * smoothstep(e, -e, length(fq) - sz));
    }
  }
  c = mix(c, kZ2, uSn.x * smoothstep(.0, .02 + wf * .2, sn(vec2(X / 190., lZ * 1.15)).r * .74 + sn(vec2(X / 60., lZ * 2.6)).g * .26 + (f - .5) * .16 - .47)); // 雪压在背风处
  // 河：平平的一条，倒影是竖着的几块颜色
  float inR = step(z0, Z) * step(Z, z1), bank = smoothstep(z0 - 9. - px, z0 - 9. + px, Z) * (1. - smoothstep(z1 + 14. - px, z1 + 14. + px, Z)), cane = smoothstep(z1 + 6. - px, z1 + 6. + px, Z) * (1. - smoothstep(z1 + 24. - px, z1 + 24. + px, Z)) * step(sea, .5);
  if (lk) inR = step(0., ly), bank = smoothstep(-.045 - lw, -.045 + lw, ly), cane = smoothstep(-.105 - lw, -.105 + lw, ly) * (1. - bank) * step(d, .06);
  c = mix(c, mix(kZ2, kZ0, .5), bank * (1. - inR));
  c = mix(c, mix(kB1, kB0, step(.5, fract(X / 9. + sn(vec2(X / 40., .2)).r * 3.))), cane);
  if (inR > .5) {
    float row = floor(lZ * 44.), Zw = exp((row + .5) / 44.), sf = (h1(int(row) * 13 + 7) - .5) * .010 + .002 * sin(uT * .5 + row * 1.7);
    vec3 q = mix(back(vec2(p.x + sf, uYh + d * 1.0)), kQ1, .26);
    float fr = abs(fract(lZ * 44.) - .5) * 2., m = sn(vec2(X / (16. + Zw * .30) + uT * .010, row * .37)).g;
    q = mix(q, kQ1, step(.46, fr) * .92);
    q = mix(q, kQ0, step(fr, .46) * step(.56, m));
    float lx = uMo.w * uNight > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w), qx = abs(p.x - lx) / (.028 + .12 * d / uYh);
    q = mix(q, cO, li * (lk ? path(p.x, qx, int(row)) : step(qx, .35 + .65 * h1(int(row) * 31))) * step(fr, .66));
    c = drift(q, p, Z, .50);
    if (lk) c = glint(c, p, d);
  }
  return c;
}
`;
// 站台：木板铺的，太阳把影子拉得很长；远处一道木栏。夜里灯下是一圈圈的光，和天上的一样
const STA =
  PRINT +
  QUAY +
  LITTER +
  `
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp, uGo; // uGo：旅人往右走出去几米、还在不在；狗在右边几米、影子半边多宽
uniform float uCov;
#define HF 1.72
#define ZB 19.5
float ed(float d, float w) { return smoothstep(w, -w, d); }
void main() {
  float ye = uYh - uF * HF / ZB, dy = uYh - v.y;
  vec3 c;
  float a = 1.;
  if (v.y > ye) {
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float h = (v.y - ye) * ZB / uF, px = ZB / uF * fwidth(v.y) * .7, s = (X - uSt.x) / 2.7, f = fract(s) - .5;
    int i = int(floor(s));
    if (h > 1.36) discard;
    float r1 = h1(i * 7 + 1) - .5, r2 = h1(i * 13 + 5) - .5, x = .5 - abs(f);
    float P = ed(x * 2.7 - .11, px) * ed(h - 1.18, px), q = min(h - .86 - r1 * .10 * f * 2., 9.), u = h - .44 - r2 * .10 * f * 2., r = max(ed(abs(q) - .065, px), ed(abs(u) - .065, px));
    a = max(P, r);
    if (a < .01) discard;
    c = mix(kD2, kD1, max(ed(-.02 - q, px) * ed(abs(q) - .065, px), ed(-.02 - u, px) * ed(abs(u) - .065, px)));
    c = mix(c, mix(kD1, kD2, step(0., f)), P);
    float sn = uCov * max(ed(abs(h - .93 - r1 * .10 * f * 2.) - .04, px), ed(abs(h - 1.20) - .05, px) * ed(x * 2.7 - .13, px));
    c = mix(c, kP0, sn);
    a = max(a, sn);
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF, Xe = X * max(1., 8.62 / Z); // 台沿底下是立着的一面，尽头也得是直的
    if (Xe < uSt.x || Xe > uSt.y) discard;
    float w = X - uSt.x, u = w / .46, j = floor(u), px = fwidth(u);
    c = mix(kU0, mix(kU0, kU1, .30), step(.5, h1(int(j) * 17 + int(floor((Z + h1(int(j)) * 6.) / 6.)) * 5)));
    c = mix(c, kU1, ed(abs(fract(u) - .5) * -1. + .5 - .035, px * .7) * smoothstep(.55, .15, px));
    c = mix(c, kU1, ed(abs(fract((Z + h1(int(j)) * 6.) / 6.) - .5) * -6. + 3. - .04, fwidth(Z) * .8) * smoothstep(.5, .1, px) * .8);
    c = mix(c, mix(kP0, kE0, .22), uCov * step(.34, sn(vec2(w * .045, Z * .10)).r + .12));
    // 影子：从栏杆、灯柱、人脚下一直拖到右边
    float day = 1. - uNight, k = (Z - 8.7) * .9, sh = 0.;
    float fx = abs(fract((w + Z * .62) / 2.7) - .5) * 2.7;
    sh = max(sh, step(1.24, fx) * step(15.6, Z));
    sh = max(sh, step(abs(Z - 17.0), .16) + step(abs(Z - 18.3), .13));
    float lx = X - uSt.z + .62, lz = 11.2 - Z;
    sh = max(sh, step(abs(lz - .10 * abs(lx)), .055 + .03 * step(6.5, -lx)) * step(lx, 0.) * step(-9., lx));
    sh *= .5 + .5 * day;
    vec2 m = vec2(X - uSp.x, Z - uSp.y);
    float mx = m.x + uGo.x;
    sh = max(sh, (step(length(vec2((mx + 1.35) / 1.25, (m.y + .02) / .17)), 1.) + step(length(vec2((mx + .2) / .5, m.y / .12)), 1.)) * uSp.w * uGo.y);
    if (uGo.w > 0.) sh = max(sh, step(length(vec2((m.x + uGo.z + .42) / (uGo.w * 1.7), (m.y - .01) / .10)), 1.) * uSp.w);
    c = litter(c, X, Z);
    c = mix(c, mix(kU1, kU2, .22), clamp(sh, 0., 1.) * mix(.55, .78, day));
    // 边：一道白线，外面是黑的
    c = mix(c, mix(kP0, kD0, .15), ed(abs(Z - 8.98) - .16, fwidth(Z)));
    c = mix(c, kU2, step(Z, 8.62));
    float q = length(vec2((X - uSt.z) / 2.7, (Z - 11.2) / 2.5)), g = floor(q * 2.6);
    c = mix(c, mix(c, cL, .78 - .17 * g), step(g, 3.5) * uSt.w * uNight);
    a = quay(dy, 8.62, Xe - uSt.x);
  }
  o = vec4(c * a, a);
}
`;
// 隧道：每盏灯是一个小太阳，光一圈一圈退进岩层的颜色里
const FXU =
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
float ed(float d, float w) { return smoothstep(w, -w, d); }
void main() {
  float Z = 3.3, X = (XC - v.x) * Z / uF, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float w = X + (uTun.w - uTun.x) * .28, y = (v.y - uYh) * Z / uF, px = Z / uF * fwidth(v.y), lx = (fract(w / 6.4) - .5) * 6.4, bl = uSpd * 1.2, h = y - 1.0;
  float d = length(vec2(max(abs(lx) - bl, 0.) / (1. + uSpd * .6), h)) + .035 * sin(w * 1.1 + y * 2.3) + .03 * sin(y * 3.4 - w * .6), r = d / .35, i = floor(r), f = fract(r);
  vec3 b = kK0 * .8, C[7];
  C[0] = mix(cL, vec3(1.), .25), C[1] = cL, C[2] = kD0, C[3] = mix(kD1, kA0, .35), C[4] = kA1, C[5] = kA2, C[6] = mix(kA2, kK0, .6);
  int k = int(i);
  vec3 c = k < 7 ? C[k] : b, c2 = k < 6 ? C[k + 1] : b;
  c = mix(c, c2, smoothstep(1. - px * 3., 1., f));
  // 岩层：一道道斜斜的带子，只在灯照得到的地方看得见
  float s = y * 1.5 + sn(vec2(w * .010, .2)).r * 1.6, st = step(.62, fract(s));
  c = mix(c, c2, st * step(1.5, i) * .55);
  float ri = abs(fract(w / 5.) - .5) * 5.;
  c = mix(c, mix(c2, b, .5), ed(ri * -1. + 2.5 - .16, .02 + uSpd * .6) * step(1.5, i) * smoothstep(.5, .1, uSpd));
  c = mix(c, kK0, ed(abs(y + .52 + .03 * cos(w * .42)) - .020, px) + ed(abs(y + .64 + .03 * cos(w * .42 + .5)) - .020, px));
  c = mix(c, cF, clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.));
  o = vec4(c * in0, in0);
}
`;
// 站牌：国家公园门口那种，粗木板刻字描白，顶上雕着台地和半个太阳，两边石头垛
function sign(g, W, H, C, season) {
  const P = (d, f) => ((g.fillStyle = f), g.fill(new Path2D(d))),
    Q = (d, c, w) => ((g.strokeStyle = c), (g.lineWidth = w), g.stroke(new Path2D(d)));
  g.lineCap = 'round';
  // 半个太阳
  for (const [r, c] of [
    [150, C.gold],
    [112, C.red],
    [74, C.gold],
  ])
    (g.beginPath(), g.arc(W / 2, 158, r, Math.PI, 0), (g.fillStyle = c), g.fill());
  P(
    `M${W / 2 - 214} 158L${W / 2 - 196} 96H${W / 2 - 92}L${W / 2 - 70} 158ZM${W / 2 + 16} 158L${W / 2 + 34} 62H${W / 2 + 72}L${W / 2 + 88} 128L${W / 2 + 108} 128L${W / 2 + 124} 158Z`,
    C.ink,
  );
  // 木板
  P(
    `M92 148H${W - 92}Q${W - 78} 148 ${W - 78} 162V452Q${W - 78} 466 ${W - 92} 466H92Q78 466 78 452V162Q78 148 92 148Z`,
    C.base,
  );
  Q(`M118 178H${W - 118}V436H118Z`, C.five, 5);
  // 石垛
  let s = 5;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const x0 of [0, W - 112])
    for (let y = 118, k = 0; y < H; k++) {
      const h = 46 + R() * 26,
        m = 34 + R() * 46;
      for (const [a, b] of [
        [0, m],
        [m, 112],
      ])
        P(
          `M${x0 + a + 5} ${y + 9}Q${x0 + a + 4} ${y + 3} ${x0 + a + 14} ${y + 3}H${x0 + b - 12}Q${x0 + b - 3} ${y + 3} ${x0 + b - 3} ${y + 14}V${y + h - 8}H${x0 + a + 5}Z`,
          [C.red, C.two, C.two, C.red, C.gold][Math.floor(R() * 4.3)],
        );
      (Q(`M${x0 + 3} ${y + h - 2}H${x0 + 109}`, C.ink, 7), Q(`M${x0 + m} ${y + 4}V${y + h}`, C.ink, 6));
      y += h;
    }
  for (const x0 of [-6, W - 118]) P(`M${x0} 98H${x0 + 124}V122H${x0}Z`, C.ink);
  if (season === 'winter') {
    // 石垛和木板顶上压着雪
    for (const x0 of [-10, W - 122])
      P(
        `M${x0} 100Q${x0 + 4} 72 ${x0 + 40} 74Q${x0 + 78} 62 ${x0 + 112} 76Q${x0 + 134} 82 ${x0 + 132} 100Q${x0 + 104} 108 ${x0 + 88} 100Q${x0 + 60} 110 ${x0 + 36} 101Z`,
        C.five,
      );
    P(
      `M124 150Q150 130 210 138Q300 126 ${W / 2 - 120} 138L${W / 2 - 128} 152Q300 160 124 150ZM${W / 2 + 132} 152Q${W - 250} 128 ${W - 130} 142L${W - 124} 152Q${W - 240} 162 ${W / 2 + 132} 152Z`,
      C.five,
    );
  } else if (season !== 'summer') {
    // 春天垛脚下开着野花，秋天靠着几只南瓜，板上落着杨树叶
    for (const x0 of [0, W - 112])
      if (season === 'spring')
        swag(
          g,
          (t) => [x0 - 26 + t * 164, H - 14 - Math.sin(t * 3.14) * 26],
          34,
          [C.two, C.five, C.two],
          C.gold,
          1.15,
          7 + x0,
        );
      else
        for (const [x, y, r] of [
          [x0 + 24, H - 34, 38],
          [x0 + 92, H - 28, 31],
        ]) {
          for (const [d, w, c] of [
            [-0.62, 0.52, C.red],
            [0.62, 0.52, C.red],
            [-0.3, 0.5, C.gold],
            [0.34, 0.5, C.two],
            [0, 0.46, C.gold],
          ])
            (g.beginPath(), g.ellipse(x + d * r, y, w * r, r * 0.78, 0, 0, 7), (g.fillStyle = c), g.fill());
          Q(`M${x} ${y - r * 0.7}q2-12 11-15`, C.ink, 7);
        }
    if (season === 'autumn')
      swag(
        g,
        (t) => [96 + t * (W - 192), 150 - Math.abs(Math.sin(t * 9)) * 5],
        26,
        [C.gold, C.gold, C.red],
        C.gold,
        0.9,
        3,
      );
  }
  return { y: [262, 348, 380, 410], x: 146, fs: 124, ink: C.five };
}
export default {
  id: 'usa',
  name: '美国',
  wait: [0.93, 0.27, 0.13], // 道口那盏“候”灯是红的，白天也亮
  route: '加州微风号',
  art: '丝网海报',
  base: 'art/usa/',
  view: { hz: 0.3, span: [2.1, 1.86, 1.06] },
  map,
  palette,
  sign,
  dry: new Set([5, 14]),
  medium: () => {
    // 丝网是平的：只有一点点墨的厚薄
    const n = 256,
      d = new Uint8Array(n * n * 4);
    let s = 9;
    for (let i = 0; i < n * n; i++)
      ((s = (Math.imul(s, 1103515245) + 12345) >>> 0),
        (d[i * 4] = 128),
        (d[i * 4 + 1] = 116 + (s >>> 24) * 0.09),
        (d[i * 4 + 2] = 128),
        (d[i * 4 + 3] = 255));
    return { w: n, h: n, d };
  },
  // 河边的三叶杨：春天嫩绿，夏天深绿，秋天金黄，偶尔一棵是橘的
  tone: (n, r, S) => {
    const q = S.season;
    if (/^cot/.test(n)) return q === 'winter' ? 0 : q === 'spring' || (q === 'autumn' && r > 0.8) ? 8 : 7;
    if (/^sag/.test(n)) return (q === 'spring' && r < 0.5) || (q === 'autumn' && r < 0.42) ? 7 : 0; // 蒿子丛里夹着开花的
    return 0;
  },
  petal: (S) => dip(S, S.season === 'summer' ? 'P0' : 'R0'),
  houses: ['ga', 'gb', 'gc'],
  meet: { z: 118, y: 0.6 },
  trees: ['jun1', 'jun2', 'jun3', 'cot1', 'cot2'],
  beak: [0.13, -0.14], // 名签挂在机肚子底下
  lake: {
    houses: ['ga', 'gb', 'gc'],
    house: 1.35,
    firs: ['jun1', 'jun2', 'jun3'],
    woods: (S) => (S.winter ? ['cob1', 'cob2', 'jun2'] : ['cot1', 'cot2', 'cot3']),
    trees: (S, r, q) => [S.winter ? 'cob' + (1 + Math.floor(q * 2)) : 'cot' + (1 + Math.floor(q * 3))],
    rock: (S) => [
      ['jun1', 1.9, -0.45],
      [S.winter ? 'cob1' : 'cot1', 1.15, 0.05],
      ['jun3', 1.7, 0.5],
      ['jun2', 1.4, 0],
    ],
    sight: { n: 'torii', sc: 1.7, y: -0.8 },
    sail: { n: 'sail', sc: 1.8 },
  },
  // 国庆的烟花，比别处大
  bloom(S) {
    if (S.night < 0.35) return false;
    for (let i = 0; i < 4; i++)
      S.fw.push({
        t0: S.t + i * 0.7 + Math.random() * 0.2,
        px: 0.2 + i * 0.19 + Math.random() * 0.08,
        y: 0.2 + Math.random() * 0.06,
        s: 1e3 * Math.random(),
        n: 86,
        r: 0.13 + Math.random() * 0.05,
        wd: 2.1,
        c: [
          [1, 0.8, 0.46],
          [1, 0.36, 0.26],
          [0.98, 0.94, 0.86],
          [0.5, 0.76, 0.96],
        ][i],
      });
    return true;
  },
  shaders: {
    FS_BG: FS_BG({ sky, hill, ground, sun: 1.15, far: [0.262, 2.1], near: [0.1, 1.86], fuji: [0.384, 1.06] }),
    FS_SPR: FS_SPR(
      'float c = 205. + 140. * (sn(vec2(X / 1300., .37)).r - .5) + 52. * (sn(vec2(X / 380., .71)).g - .5), w = 26. + 20. * sn(vec2(X / 700., .13)).g; return step(c - w, Z) * step(Z, c + w * 1.4);',
      undefined,
      '',
      '',
      { sign: ['mix(kD2, kA2, .4)', 'kD1', 'mix(kE1, kE2, .30)', 'kD0', 'kP0'], dot: 0.62 },
    ),
    FS_STA: STA,
    FS_FX: FXU,
    FS_WX: FS_WX_('kP0', 0.8, undefined, true),
    FS_XIA,
    FS_ROW,
    FS_POST: FS_POST('', 'vec3(.40, .13, .20)'), // 太阳到了暗处，是暗红，不是灰
  },
  world({ L, a, R, rr, put, B, CH, season, sn }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      jun = (x, z, p) => put('jun' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.7, 1.1), ...p }),
      cot = (x, z, p) =>
        season === 'winter'
          ? put('cob' + (1 + Math.floor(R() * 2)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.05), ...p })
          : put('cot' + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.8, 1.1), ...p });
    // 两岸的三叶杨顺着河长，一丛一丛的；河在哪儿，和着色器里算的一样
    const bed = (x) => 205 + 140 * (sn(x / 1300, 0.37)[0] - 0.5) + 52 * (sn(x / 380, 0.71)[1] - 0.5),
      wide = (x) => 26 + 20 * sn(x / 700, 0.13)[1],
      grove = (n, gap, at) => {
        for (let i = 0, x = a + R() * (CH - 60); i < n; i++, x += rr(gap * 0.5, gap)) cot(x, at(x) + rr(-4, 4));
      };
    if (L === 1) {
      grove(3 + Math.floor(R() * 4), 15, (x) => bed(x) + wide(x) * 1.4 + rr(16, 34));
      if (R() < 0.6) cot(a + R() * CH, rr(262, 320));
    } else if (L === 2) {
      if (R() < 0.8) grove(1 + Math.floor(R() * 4), 13, (x) => bed(x) - wide(x) - rr(10, 20));
      const n = R() < 0.55 ? 3 : 1;
      for (let i = 0; i < n; i++) jun(a + R() * CH, rr(120, 165));
      if (B.t > 0.25 && R() < 0.7) {
        const x = a + rr(60, 220);
        put(pk(['ga', 'gb', 'ga', 'gc']), x, rr(128, 150), { hs: 1, sd: R() });
        put('gf', x + rr(14, 20) * (R() < 0.5 ? -1 : 1), rr(126, 146));
        if (R() < 0.7) cot(x + rr(-26, 26), rr(150, 165));
      }
    } else if (L === 3) {
      if (B.t > 0.3 && R() < 0.5) put(pk(['gd', 'ge']), a + rr(40, 200), rr(78, 100), { hs: 1, sd: 0.1 });
      else for (let i = 0; i < 2; i++) if (R() < 0.7) jun(a + R() * CH, rr(66, 108));
    } else if (L === 4) {
      for (let i = 0; i < 9; i++) {
        const x = a + R() * CH,
          z = rr(24, 58);
        for (let j = 0; j < 3; j++)
          if (R() < 0.75)
            put(R() < 0.8 ? 'sag' + (1 + Math.floor(R() * 3)) : 'gr1', x + rr(-7, 7), z + rr(-4, 4), {
              fl: R() < 0.5,
              sc: rr(0.8, 1.5),
            });
      }
      if (R() < 0.3) jun(a + R() * CH, rr(40, 60), { sc: rr(0.6, 0.9) });
    }
  },
};
