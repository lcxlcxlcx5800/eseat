// 挪威 · 奥福滕线 · 木刻。墨是平的，亮处都是一刀刀刻掉的；夜里极光也是刻出来的，竖着，会动。
import {
  PRINT,
  FS_BG,
  FS_SPR,
  FS_STA,
  FS_WX_,
  FS_XIA,
  FS_ROW,
  FS_POST,
  inks,
  over,
  dip,
  gouge,
  stamp,
  swag,
} from './print.js';
import map from './norway.map.js';
const winter = {
  night: `T:07141f M:0a2130 H:123b4b P0:d3e4e2 P1:6f9dab P2:234f62 A0:c2402f A1:7f2a2c A2:3a1a28 B0:2f6f6a B1:15474b B2:0a2531 D0:e0a63c D1:a4692c D2:553529 K0:050d16 L:ffd469 O:f1ead0 N0:2a6273 N1:174252 X:e9efe0 E0:9fc3c8 E1:44788a E2:153f51 J0:bcd6d8 J1:4f8292 J2:143b4c Q0:3d7d8a Q1:0a2433 U0:d9b98a U1:9a6a45 U2:07141f F:123b4b Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  blue: `T:1b2c55 M:5a6496 H:ec9a86 P0:efe2e2 P1:9f9fc0 P2:474f86 A0:cf4a36 A1:8c3038 A2:43203a B0:4a7a80 B1:264a62 B2:142a45 D0:e8b04c D1:b0703a D2:5e3a3c K0:0e1730 L:ffd87a O:fff0cc N0:d99a9c N1:7f6d9c X:f6ead8 E0:cfc4d6 E1:7c7fae E2:36447a J0:f0d5d2 J1:8f86b4 J2:3b4578 Q0:b98fa6 Q1:2b3f70 U0:e8c79a U1:b07a58 U2:131c38 F:d9928c Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  gold: `T:2d6b86 M:f0b98a H:fbe3ad P0:fdf0d4 P1:e3a488 P2:6a5c86 A0:d2452f A1:97302f A2:4c2438 B0:6f8f6a B1:33605f B2:1b3a4c D0:eab84c D1:bb7a38 D2:6a4238 K0:16203a L:ffe08a O:e2502f N0:f6d9ae N1:e08f70 X:fff4dc E0:f7ddc0 E1:c99a9c E2:5f5f8c J0:ffd9a4 J1:d9826a J2:55497a Q0:f0b483 Q1:2f6076 U0:eecb98 U1:bf8558 U2:1a2238 F:f3c795 Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  day: `T:5c9fb0 M:b3d3cf H:f5ebcf P0:fbf6e6 P1:9cc2cb P2:39718a A0:cc3f2c A1:8f2b2b A2:45202e B0:5f927a B1:2a6362 B2:143c4a D0:ebb545 D1:b47733 D2:5e3d30 K0:10243a L:ffe08a O:f7e2a0 N0:fbf6e6 N1:9cc9cc X:ffffff E0:f8f2e0 E1:a9cbd0 E2:4c869a J0:f4efde J1:86b1bd J2:2e647c Q0:8fbfc2 Q1:2b6478 U0:e6c795 U1:b07d50 U2:10243a F:dfe6d6 Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
};
const summer = {
  night: `T:0d2136 M:1d4358 H:5f8f92 P0:d3e4e2 P1:6f9dab P2:234f62 A0:c2402f A1:7f2a2c A2:3a1a28 B0:3f8068 B1:1b524c B2:0b2a31 D0:e0a63c D1:a4692c D2:553529 K0:06121c L:ffd469 O:f1ead0 N0:3d7a86 N1:20505e X:e9efe0 E0:4f8f78 E1:23645c E2:0f3a40 J0:9cc2c0 J1:4c8088 J2:17414e Q0:5f9a9c Q1:133848 U0:d9b98a U1:9a6a45 U2:07141f F:3f7078 Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  blue: `T:24406c M:7f7ea2 H:f4ab84 P0:efe2e2 P1:9f9fc0 P2:474f86 A0:cf4a36 A1:8c3038 A2:43203a B0:7a9a70 B1:35645e B2:183a48 D0:e8b04c D1:b0703a D2:5e3a3c K0:0e1b30 L:ffd87a O:fff0cc N0:e3a89c N1:8a769c X:f6ead8 E0:93a582 E1:4d7a72 E2:234c5a J0:e6ccc0 J1:8c8cac J2:3d4c74 Q0:c69aa0 Q1:33507a U0:e8c79a U1:b07a58 U2:131c38 F:dda28f Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  gold: `T:2d6b86 M:f3bf8c H:fce6b0 P0:fdf0d4 P1:e3a488 P2:6a5c86 A0:d2452f A1:97302f A2:4c2438 B0:a3b45c B1:4a7f5c B2:1f4a50 D0:eab84c D1:bb7a38 D2:6a4238 K0:16243a L:ffe08a O:e2502f N0:f8deb4 N1:e59a74 X:fff4dc E0:d3c06a E1:7f9c5c E2:356660 J0:f3cf9c J1:b9907a J2:54597a Q0:f3bd88 Q1:35687a U0:eecb98 U1:bf8558 U2:1a2238 F:efc998 Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
  day: `T:4f9bb4 M:a9d2d2 H:f3ecd2 P0:fbf6e6 P1:9cc2cb P2:39718a A0:cc3f2c A1:8f2b2b A2:45202e B0:94b85a B1:3f8458 B2:18504a D0:ebb545 D1:b47733 D2:5e3d30 K0:10283a L:ffe08a O:f7e2a0 N0:fbf6e6 N1:9cc9cc X:ffffff E0:b9cb6c E1:6fa45e E2:2f7560 J0:dfe6d8 J1:84abac J2:33687a Q0:8fc3c6 Q1:2b6a80 U0:e6c795 U1:b07d50 U2:10283a F:d6e2d2 Z0:a4ffc4 Z1:3fd296 Z2:1f8f8c Z3:7b5fc4`,
};
// 春天：雪化到半山，桦树刚冒芽，稠李开白花；秋天：桦树黄了，矮灌木红成一片，一直红到水边
const spring = over(summer, {
  night: `T:0b1c31 M:183c52 H:4d7f8a E0:7fa9a2 E1:3a7478 E2:15444f S0:a9cfa0 S1:5f9f86 S2:2a665f S3:0d2b34 R0:e6ece4 R1:a3bcc4 R2:4f7d8c R3:14303c`,
  blue: `E0:c3bd98 E1:7c958a E2:335a6a S0:dcd890 S1:97ae7c S2:4a7870 S3:1b3a4c R0:fbeae2 R1:cdb8c8 R2:7f7ba4 R3:24305a`,
  gold: `E0:e8d690 E1:a5ba78 E2:45796e S0:f0e884 S1:bcc85e S2:6a9a5c S3:28524e R0:fff2da R1:ecc8b4 R2:a5889c R3:3c3a5a`,
  day: `T:5aa6bb M:b6d9d6 H:f6efd8 E0:d6e29a E1:93c07e E2:3f8478 B0:9cc272 B1:478c62 B2:1c5650 S0:e2ee8a S1:a9d166 S2:5a9e62 S3:22584e R0:fffdf4 R1:dfe6e4 R2:93b4bc R3:2c5a68`,
});
const autumn = over(summer, {
  night: `T:08182a M:0f2c3e H:1d4c5a E0:8a5f58 E1:573442 E2:241a2e B0:2f6a62 B1:15434a B2:0a2430 J0:bcd6d8 J1:548692 J2:163d4d F:1f4654 R0:d8a860 R1:9c6a46 R2:55393e R3:1a1524 S0:b85a48 S1:7a3438 S2:42202e S3:160e1c Q0:4a8590 Q1:0c2a38`,
  blue: `E0:d07c56 E1:92434c E2:42264a B0:8f8a66 B1:44585a B2:1a3248 R0:ffcc6a R1:dd9444 R2:8a4e48 R3:32203c S0:ec6a48 S1:b03c40 S2:642840 S3:26162e`,
  gold: `E0:ee9a48 E1:bf4c38 E2:5a2742 B0:b3a450 B1:58684a B2:1f3f46 R0:ffd85c R1:f2a030 R2:b05a30 R3:4a2434 S0:f87440 S1:cc3a30 S2:80243a S3:34142a`,
  day: `T:3d8aa8 M:a2cdd2 H:f7ecd0 E0:de8e46 E1:b84b36 E2:5a2638 B0:a3a054 B1:4a6a4c B2:1a4246 J0:eef0e2 J1:86adb8 J2:2f647a R0:ffd650 R1:f0a62c R2:b8662a R3:55282c S0:f2763a S1:cb3f2e S2:852634 S3:3a141e F:e8e2cc`,
});
const palette = inks({ winter, spring, summer, autumn });
const sky = `
uniform float uAu; // 极光有多旺
float woodg(vec2 q) { return texture(uMd, q / 512.).b; } // 木板自己的纹理
// 极光：几重幔子，每一重是一道道竖着刻的光。底边齐，往上散；底下绿，往上青，梢上紫
vec3 aurora(vec3 c, vec2 p) {
  for (int k = 0; k < 3; k++) {
    float fk = float(k), T = uT * (.050 + .012 * fk) + fk * 17.3, X = p.x + uScr.z * (.7 + .3 * fk) + fk * 2.7;
    float fold = .042 * sin(X * 3.3 + T * 1.6 + fk * 2.1) + .022 * sin(X * 7.9 - T * 2.2 + fk) + .010 * sin(X * 17. + T * 3.1);
    float b = uYh + .105 + .055 * fk + fold + .07 * (sn(vec2(X * .30 + T * .10, fk * .3 + .1)).r - .5);
    float env = smoothstep(.30, .74, sn(vec2(X * .34 - T * .16, fk * .37 + .55)).g + .16) * (.55 + .45 * sin(X * 11. + T * 2.7 + fk * 3.)) + .10;
    float lean = .55 + .25 * sin(X * .8 + T), sp = .0056 + .0010 * fk, h = p.y - b;
    float s = (X - h * lean * .35 + fold * .35) / sp, i = floor(s), f = abs(fract(s) - .5) * 2.;
    float r = h1(int(i) + k * 997), r2 = h1(int(i) * 7 + k * 131), len = (.085 + .10 * r2 + .05 * fk) * (.6 + .8 * env) * mix(.8, 1.35, clamp(uAu - .6, 0., 1.));
    float q = (h + (r - .5) * .016) / len;
    if (q < 0. || q > 1.) continue;
    float w = clamp(env * uAu * 1.5, 0., 1.) * smoothstep(0., .05, q) * pow(1. - q, .85), e = fwidth(s) * 1.4;
    float a = smoothstep(w + e, w - e, f + .04) * step(.02, w);
    vec3 g = q < .16 ? cZ0 : q < .46 ? cZ1 : q < .72 ? cZ2 : cZ3;
    c = mix(c, g, a * .96);
  }
  return c;
}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh), n = gn(FC * .9 + vec2(floor(uScr.z * 900.), 0.)), wv = (sn(vec2(p.x * .30 + uScr.z * 1.5, .21)).r - .5) * .26;
  vec3 c = mix(cH, cM, ink(smoothstep(.02, .46, h + wv), n));
  c = mix(c, cT, ink(smoothstep(.34, .98, h + wv * .7), gn(FC * .9 + vec2(floor(uScr.z * 700.), 211.))));
  // 太阳往外放的光，一道道
  if (uSu.w > .004) {
    vec2 d = p - uSu.xy;
    float r = length(d), a = atan(d.y, d.x) * 15.9155, i = floor(a), f = abs(fract(a) - .5) * 2., q = r / (.20 + .30 * h1(int(i) + 60)), w = smoothstep(.0, .10, q) * (1. - q) * .62;
    c = mix(c, mix(cO, cH, .62), smoothstep(w + .1, w - .1, f) * step(q, 1.) * step(uSu.z * 1.25, r) * uSu.w);
  }
  c = mix(c, mix(c, cN1, .55), smoothstep(.80, 1., woodg(FC * vec2(.8, 1.))) * .34); // 木纹
  if (uStar > .01) c = mix(c, kX, stars(vec2(p.x + uScr.z * .8, p.y), smoothstep(.02, .4, h) * uStar) * (1. - hid));
  if (uAu * uStar > .01 && hid < .99) c = aurora(c, p);
  c = orb(c, p, hid);
  // 横着刻的几条云
  float cl = sn(vec2(p.x * .55 + uScr.z * 2.2, h * 2.6 + .3)).r * .7 + sn(vec2(p.x * 1.3 + uScr.z * 3., h * 6.)).g * .3, k = smoothstep(.60 - .10 * uCl, .84, cl) * smoothstep(.06, .24, h) * smoothstep(.95, .6, h) * (1. - .8 * uStar);
  c = mix(c, kN0, ink(k * .95, gn(FC * vec2(.8, .9) + vec2(floor(uScr.z * 1500.), 77.))) * step(.01, k));
  return c;
}
`;
const hill = `
vec3 rock(vec4 s) { // 色版比线版偏开一点点，像套印没对准
  return mix(m3(kJ0, kJ1, kJ2, s.g, .5, .5), kK0, smoothstep(.30, .70, s.r));
}
vec3 mist(vec3 m, float k, vec2 g) { return mix(m, cF, ink(k, gn(g * vec2(.9, 1.)))); }
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, mist(mix(rock(s), cH, s.b * .30), smoothstep(.20, .0, q) * .8, g), s.a); }
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, mist(rock(s), smoothstep(.12, .0, q) * .7, g), s.a); }
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  vec3 m = m3(kE0, kE1, kE2, s.g, .5, .5);
  float pa = sn(vec2(hu * 2., .37)).r * .66 + sn(vec2(hu * 5., q * .6)).g * .34;
  // 春天山腰以上还是雪，化得一道一道；秋天一片红里露出几块桦树的黄
  m = mix(m, m3(kP0, kP1, kP2, s.g, .5, .5), uSn.y * step(gn(g * vec2(.9, 1.) + 57.), smoothstep(.16, .52, q + (pa - .5) * .8)));
  m = mix(m, m3(kR0, kR1, kR2, s.g, .5, .5), uSn.z * step(gn(g * vec2(.9, 1.) + 57.), smoothstep(.50, .62, pa)));
  m = mix(m, mix(kK0, kE2, .3), smoothstep(.30, .70, s.r));
  return mix(c, mist(m, smoothstep(.30, -.05, q) * .7, g), s.a);
}
`;
const ground = `
vec3 water(vec2 p, float X, float Z) {
  float d = uYh - p.y, L = log(Z) * 17., row = floor(L), Zw = exp((row + .5) / 17.), r = (h1(int(row) * 13 + 7) - .5) * .016 * clamp(60. / Z, .25, 1.) + .0025 * sin(uT * .5 + row * 1.7); // 倒影一条一条错开
  vec3 c = mix(back(vec2(p.x + r, uYh + d * .97)), kQ1, .34);
  float w = fwidth(L), f = abs(fract(L) - .5) * 2., m = sn(vec2(X / (14. + Zw * .42) + uT * .010, row * .37)).g, m2 = sn(vec2(X / (40. + Zw * 1.3), row * .13 + .5)).r;
  float t = smoothstep(.40, .74, m) * (.35 + .9 * smoothstep(.35, .7, m2));
  c = mix(c, kQ1, step(f, .5 + .5 * smoothstep(.42, .30, m)) * step(.62, 1. - m) * .8);
  c = mix(c, kQ0, smoothstep(t + .12, t - .12, f + .15) * smoothstep(1.1, .4, w) * .9);
  float lx = uMo.w * uNight > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w), sp = .02 + .16 * d / uYh, q = abs(p.x - lx) / sp;
  c = mix(c, cO, li * (uLq.x > .5 ? path(p.x, q, int(row)) : step(q, .4 + .6 * h1(int(row) * 31))) * step(f, .62 * (1. - .4 * q)) * step(.001, d));
  return c;
}
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d / uLq.w, X = uCam + (XC - p.x) * Z / uF, lZ = log(Z);
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  bool lk = uLq.x > .5;
  if (lk) b = vec4(0.);
  if (uBay.y > 0.) b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, abs(p.x - uBay.x) + (sn(vec2(p.x * 1.7 + uBay.z, Z / 900.)).r - .5) * .20 * uBay.y));
  // 岸：平时在一两百米外，弯进来又弯出去；开到海边就退到眼前
  float bend = sn(vec2(X / 760., .23)).r, shore = mix(mix(190., 62., smoothstep(.34, .64, bend)), 44., smoothstep(.10, .60, b.r)) + 16. * (sn(vec2(X / 300., .6)).g - .5);
  float sea = step(shore, Z + (sn(vec2(X / 26., .1)).g - .5) * Z * .05), ly = 0., lw = 1.;
  if (lk) ly = shoal(p.x, d), lw = max(fwidth(ly), 1e-4), sea = step(0., ly);
  if (sea > .5) {
    vec3 w = drift(water(p, X, Z), p, Z, .58);
    if (lk) w = glint(w, p, d);
    float e = lk ? ly / lw : (Z - shore) / (fwidth(Z) + .02);
    return mix(w, kE0, step(e, 2.2) * .9);
  }
  float H = lZ * 1.9 + sn(vec2(X / 880., lZ * .040)).r * 2.3 + sn(vec2(X / 280., lZ * .09 + .4)).g * .7, f = fract(H), w = fwidth(H);
  int L = int(floor(H));
  float Zb = exp((float(L) + .5) / 1.9), pt = sn(vec2(X / (60. + Zb * 1.1), float(L) * .37 + .1)).g, t = smoothstep(.72, .0, f) * smoothstep(.26, .62, pt) + .26 * smoothstep(.40, .0, f);
  t = mix(t, .20, smoothstep(.10, .42, w));
  // 雪地的影子也是横着刻的：离得近刀痕粗，离得远细
  vec2 q = vec2(X / Z * 620., (lZ + (H - lZ * 1.9) * .35) * 330.);
  vec3 c = m3(kE0, kE1, kE2, clamp(t * .96, 0., 1.), gn(q), gn(q + vec2(97., 211.)));
  if (uSn.y > .5) { // 背阴的地方还有雪，边是齐的
    float k = t + (sn(vec2(X / 230., lZ * .9 + .2)).r - .5) * .9 + (sn(vec2(X / 50., lZ * 2.2)).g - .5) * .2, th = mix(.46, .78, uTurn), e = w * .1 + .006;
    c = mix(c, kE2, smoothstep(th - .05 - e, th - .05 + e, k) * smoothstep(.3, .1, w));
    c = mix(c, m3(kP0, kP1, kP2, clamp((t - .34) * 1.05, 0., 1.), gn(q), gn(q + vec2(97., 211.))), smoothstep(th - e, th + e, k));
  }
  if (uSn.z > .5) { // 红的是越橘和矮桦，黄的是草
    float k = sn(vec2(X / 170., lZ * 1.1 + .6)).r * .7 + sn(vec2(X / 38., lZ * 2.6)).g * .3;
    c = mix(c, m3(kR0, kR1, kR2, clamp(t * .96, 0., 1.), gn(q), gn(q + vec2(97., 211.))), step(gn(q * vec2(.8, 1.) + 31.), smoothstep(.55, .66, k)));
  }
  float ed = lk ? -ly / .05 : (shore - Z) / (Z * .05 + 1.);
  c = mix(c, kE2, step(ed, 1.) * step(gn(q * vec2(1.3, 1.)), .55 * (1. - ed)));
  return c;
}
`;
// 隧道的石壁上刻满了画：驯鹿、麋鹿头的船、踩着雪板的人、熊和它的脚印。照阿尔塔和纳尔维克那些岩画的样子刻的
function rock(g) {
  const S = (d, w) => ((g.lineWidth = w), g.stroke(new Path2D(d))),
    F = (d) => g.fill(new Path2D(d)),
    at = (x, y, k, f, fx = 1) => (g.save(), g.translate(x, y), g.scale(k * fx, k), f(), g.restore());
  const deer = (horn) => {
    F('M-30-6C-20-14 10-15 30-10C38-8 40 0 36 8L34 12C10 16-10 16-26 12C-34 8-36 0-30-6Z');
    F('M-28-8L-44-28L-60-20L-62-14L-48-12L-34 8Z');
    S('M-26 8L-30 38M-16 10L-14 38M24 10L22 38M32 8L38 38M36-6L44 0', 6);
    if (horn)
      S(
        'M-46-28C-44-46-30-54-14-58M-40-44L-50-56M-28-52L-32-66M-14-58L-12-70M-48-28C-56-42-58-54-54-66M-56-48L-66-54',
        4.6,
      );
    else S('M-44-28L-40-38M-48-28L-50-38', 4.6);
  };
  const boat = (n) => {
    (S('M-78-6C-60 22 50 24 74-2', 8),
      S('M-78-6L-84-30', 8),
      F('M-90-28L-104-22L-106-16L-88-14L-76-24L-80-32Z'),
      S('M-86-32L-82-42M-92-30L-94-40', 4),
      S('M74-2L82-18', 7));
    for (let i = 0; i < n; i++)
      (S(`M${-54 + i * (112 / n)} 8V-20`, 5), g.beginPath(), g.arc(-54 + i * (112 / n), -26, 5, 0, 7), g.fill());
    S('M20-12L36-34', 4);
  };
  const ski = () => (
    S('M0-24V14M0 14L-14 38M0 14L16 38M0-14L-22-20M0-14L20-2', 6),
    g.beginPath(),
    g.arc(0, -34, 8, 0, 7),
    g.fill(),
    S('M-46 42C-30 38 20 40 44 34', 5),
    S('M-26-44C-38-30-38-10-24 6M-26-44L-24 6', 4)
  );
  const bear = () => (
    F(
      'M-40-4C-34-22 20-26 38-10C46-2 44 12 40 16L34 34H24L22 16H-12L-16 34H-26L-28 14C-44 14-58 8-60 0C-58-6-50-8-40-4Z',
    ),
    S('M-46-6L-44-14', 5)
  );
  const fish = () => (F('M-40 0C-26-20 10-20 30-3L46-16V16L30 3C10 20-26 20-40 0Z'), S('M-10-14V14M4-14V14', 0.1));
  (at(96, 112, 1.25, () => deer(1)),
    at(246, 84, 0.86, () => deer(0)),
    at(350, 118, 1.05, () => deer(1), -1),
    at(470, 96, 0.8, () => deer(1)));
  (at(150, 240, 1.15, () => boat(7)), at(380, 232, 0.86, () => boat(5), -1));
  (at(486, 214, 0.95, ski), at(276, 214, 0.8, ski, -1));
  (at(80, 366, 1.1, () => deer(1), -1),
    at(206, 350, 0.9, bear),
    at(330, 356, 1.2, () => deer(1)),
    at(452, 336, 0.95, () => deer(0), -1));
  (at(140, 452, 0.86, fish),
    at(410, 446, 1.05, () => boat(6)),
    at(256, 446, 0.72, ski),
    at(24, 462, 0.7, fish, -1),
    at(506, 464, 0.62, () => deer(1)));
  for (let i = 0; i < 7; i++)
    (g.beginPath(), g.ellipse(262 + i * 15, 392 + (i & 1) * 8 - i * 3, 4, 5, 0, 0, 7), g.fill()); // 熊的脚印
  at(
    30,
    214,
    1,
    () => (
      S('M0-20A20 20 0 1 0 .1-20', 5),
      S('M0-34V-26M0 34V26M-34 0H-26M34 0H26M-24-24L-18-18M24 24L18 18M24-24L18-18M-24 24L-18 18', 4)
    ),
  );
}
const FXN =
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
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * Z / uF, px = Z / uF * fwidth(v.y);
  // 石头：顺着一个方向凿的，大块的明暗
  vec2 r = vec2(w * .9 + .3 * sin(y * 1.7), y * 1.1 - w * .22);
  float bl = sn(r * .055).r * .8 + sn(r * .16 + .3).g * .4, n = gn(vec2(w * 420. + y * 90., y * 420.)), n2 = gn(vec2(w * 420. + y * 90. + 97., y * 420. + 211.));
  vec3 c = m3(mix(kK0, kJ2, .62), mix(kK0, kJ2, .34), kK0 * .9, clamp(1.35 - bl * 1.5, 0., 1.), n, n2);
  vec2 q = vec2(w, y - .39) / 2.85;
  float a = texture(uMd, vec2(q.x, .48 - q.y)).a, d = a - .5 + (sn(vec2(w, y) * 1.3).r - .5) * .22, wd = fwidth(a) * .8 + .02;
  float on = smoothstep(-wd, wd, d) * step(abs(q.y), .5), rim = smoothstep(-.34, -.20, d) * (1. - on) * step(abs(q.y), .5);
  float lx = (fract(w0 / 24.) - .5) * 24., bb = .16 + uSpd * 1.15, al = max(abs(lx) - bb, 0.), h = y - 1.12, L = .30 + exp(-al * .30) / (1. + uSpd * .45), up = .55 * exp(-h * h * 1.0) + .5 * exp(-h * h * .16), g = clamp(L * up * 1.25, 0., 1.);
  c = mix(c, mix(c, kP1, .30), rim * step(.35, n));
  c = mix(c, mix(kA1, kA0, .35 + .5 * g), on * (.90 - .5 * step(n, .10)));
  c = mix(c * .60, c * mix(vec3(1.), cL * 1.2, .35) * 1.06, ink(g, gn(vec2(w0 * 160., y * 420.))));
  c = mix(c, cL, smoothstep(.040, .024, abs(h)) * smoothstep(bb + .55, bb * .45, abs(lx)));
  c = mix(c, cF, ink(clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.), n));
  o = vec4(c * in0, in0);
}
`;
// 站牌：木板教堂的门楣。两头昂着龙头，边上刻一圈编织纹
function sign(g, W, H, C, season) {
  const P = (d, f, w) => {
    const p = new Path2D(d);
    if (f) ((g.fillStyle = f), g.fill(p));
    if (w) ((g.strokeStyle = C.ink), (g.lineWidth = w), g.stroke(p));
  };
  for (const x of [150, W - 150]) {
    P(`M${x - 19} 430H${x + 19}V${H}H${x - 19}Z`, C.red, 5);
    g.fillStyle = C.five;
    for (let y = 520; y < H - 40; y += 120)
      (g.fillRect(x - 24, y, 48, 24), P(`M${x - 14} ${y + 12}l9-8l9 8l-9 8zM${x - 4} ${y + 12}l9-8l9 8l-9 8z`, C.ink));
  }
  P(`M44 104H${W - 44}V456H44Z`, C.red, 7);
  // 编织纹：两股绳子上下穿
  for (const y of [124, 436])
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let x = 60; x <= W - 60; x += 4) g.lineTo(x, y + Math.sin(x / 17 + k * Math.PI) * 9);
      ((g.strokeStyle = C.five), (g.lineWidth = 6), g.stroke());
    }
  P(`M76 148H${W - 76}V412H76Z`, C.base, 5);
  for (const [x, d] of [
    [60, -1],
    [W - 60, 1],
  ]) {
    P(
      `M${x - 30 * d} 104C${x - 40 * d} 60 ${x + 4 * d} 66 ${x + 6 * d} 34C${x + 6 * d} 14 ${x + 26 * d} 6 ${x + 40 * d} 14L${x + 58 * d} 24L${x + 38 * d} 32C${x + 50 * d} 38 ${x + 40 * d} 46 ${x + 30 * d} 44C${x + 34 * d} 70 ${x + 8 * d} 84 ${x + 14 * d} 104Z`,
      C.gold,
      5,
    );
    (g.beginPath(), g.arc(x + 26 * d, 22, 4, 0, 7), (g.fillStyle = C.ink), g.fill());
  }
  (P(`M110 104Q${W / 2} 40 ${W - 110} 104Z`, C.gold, 5),
    P(`M${W / 2 - 66} 104Q${W / 2} 62 ${W / 2 + 66} 104Z`, C.red, 4));
  if (season === 'winter')
    P(
      `M104 100Q${W / 2} 26 ${W - 104} 100Q${W - 180} 92 ${W / 2 + 130} 66Q${W / 2} 52 ${W / 2 - 140} 68Q180 90 104 100Z`,
      C.five,
    );
  // 春天挂桦枝和白花，秋天挂一串花楸果
  if (season === 'spring' || season === 'autumn')
    swag(
      g,
      (t) => [84 + t * (W - 168), 112 + Math.sin(t * Math.PI * 3) ** 2 * 26],
      64,
      season === 'spring' ? [C.two, C.two, C.two] : [C.gold, C.two, C.gold],
      season === 'spring' ? C.five : C.red,
    );
  return {
    y: [236, 326, 358, 389],
    x: 106,
    fs: 134,
    dot: (g, x, y) =>
      P(`M${x} ${y - 19}l6 9l11-3l-3 11l9 6l-9 6l3 11l-11-3l-6 9l-6-9l-11 3l3-11l-9-6l9-6l-3-11l11 3z`, C.red),
  };
}
export default {
  id: 'norway',
  name: '挪威',
  wait: [1.0, 0.74, 0.3], // 白天那盏“候”灯也点着
  route: '奥福滕线',
  art: '木刻',
  base: 'art/norway/',
  view: { hz: 0.3, span: [1.9, 1.7, 1.06] },
  map,
  palette,
  sign,
  dry: new Set([20, 22]),
  medium: () => {
    const m = gouge(512, 48),
      a = stamp(512, 2, rock);
    for (let i = 0; i < a.length; i++) m.d[i * 4 + 3] = Math.round(a[i] * 255);
    return m;
  },
  // 桦树：春天的新芽和白花，夏天的绿叶，秋天黄的多，红的少。带.25的记号，枝条上会长出叶子
  tone: (n, r, S) => {
    const q = S.season;
    if (q === 'winter' || !/^bir/.test(n)) return 0;
    return (q === 'summer' || (q === 'spring' ? r < 0.34 : r < 0.76) ? 7 : 8) + 0.25;
  },
  petal: (S) => dip(S, S.season === 'summer' ? 'P0' : 'R0'),
  houses: ['gc', 'gd'],
  trees: ['ced1', 'ced2', 'ced3', 'bir1', 'bir2', 'bir3'],
  beak: [-0.505, 0.045],
  meet: { z: 45, y: 0.2, n: 4 }, // 对面的车从岸边过
  // 完成一件事：夜里极光猛地亮起来，白天惊起一群天鹅
  bloom(S) {
    if (S.night < 0.35) return false;
    S.burstAt = S.t;
    return true;
  },
  hold: () => [], // 横卷上的提交就是极光，不再另放花火
  lake: {
    houses: ['gc', 'gd', 'ga', 'gb', 'ge'],
    piles: ['ga', 'gb', 'ge'], // 临水的，立在桩上
    house: 1.4,
    firs: ['ced1', 'ced2', 'ced3'],
    woods: ['ced1', 'ced2', 'ced3', 'bir1', 'bir3'],
    trees: (S, r, q) => ['bir' + (1 + Math.floor(q * 3))],
    isle: [
      { n: 'light', sc: 1.4 },
      { n: 'isle2', sc: 1 },
    ],
    sight: { n: 'torii', sc: 1.9, y: -0.6 },
    sail: { n: 'sail', sc: 1.9 },
    glow: () => [],
  },
  uniforms: (f, S) =>
    f(
      'uAu',
      (S.aurora ?? 0.78) * (0.86 + 0.14 * Math.sin(S.t * 0.13)) +
        (S.burstAt === undefined ? 0 : 0.95 * Math.exp(-Math.pow((S.t - S.burstAt - 1.6) / 1.9, 2))),
    ),
  shaders: {
    FS_BG: FS_BG({
      sky: sky.replace(/\bcZ/g, 'kZ').replace(/\bcN1/g, 'kN1'),
      hill,
      ground,
      far: [0.262, 1.9],
      near: [0.1, 1.7],
      fuji: [0.384, 1.06],
    }),
    FS_SPR: FS_SPR(
      'return step(mix(190., 62., smoothstep(.34, .64, sn(vec2(X / 760., .23)).r)) + 16. * (sn(vec2(X / 300., .6)).g - .5), Z);',
      undefined,
      '',
      '',
      { sign: ['kU0', 'kB1', 'kA1', 'kD0', 'kP0'], dot: 0.4, sprout: 1 },
    ),
    FS_STA,
    FS_FX: FXN,
    FS_WX: FS_WX_('mix(kP0, kP1, .4)'),
    FS_XIA,
    FS_ROW,
    FS_POST: FS_POST(),
  },
  world({ L, a, R, rr, put, B, CH, sn, bio }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      st = (p, q, x) => ((x = Math.max(0, Math.min(1, (x - p) / (q - p)))), x * x * (3 - 2 * x)),
      shore = (x) => {
        const b = st(0.34, 0.64, sn(x / 760, 0.23)[0]),
          f = 190 + (62 - 190) * b;
        return f + (44 - f) * st(0.1, 0.6, bio(x).s * 0.575) + 16 * (sn(x / 300, 0.6)[1] - 0.5);
      },
      hut = (x, d, p) =>
        put(pk(['ga', 'gb', 'ge', 'ga', 'gb']), x, shore(x) + d, { hs: 1, sd: R(), sc: rr(0.85, 1), ...p }), // 临水的，立在桩上
      house = (x, z, p) => put(pk(['gc', 'gd', 'gd', 'gc']), x, z, { hs: 1, sd: R(), sc: rr(0.8, 1), ...p }),
      tree = (x, z, p) =>
        put((R() < 0.55 ? 'ced' : 'bir') + (1 + Math.floor(R() * 3)), x, z, { fl: R() < 0.5, sc: rr(0.65, 1), ...p });
    if (L === 1) {
      const x = a + R() * CH,
        z = shore(x);
      if (R() < 0.55) put(pk(['boat', 'sail', 'boat']), x, z + rr(40, 110), { fl: R() < 0.5 }); // 峡湾里的船
      if (R() < 0.3) put(pk(['isle1', 'isle2', 'light']), x + rr(60, 120), z + rr(110, 190), { fl: R() < 0.5 });
    } else if (L === 2) {
      const n = B.t > 0.3 ? 4 : R() < 0.7 ? 2 : 0,
        c0 = a + rr(20, 100); // 一排红木屋沿着岸
      for (let i = 0; i < n; i++) hut(c0 + i * rr(11, 17), rr(-3, 3));
      if (n && R() < 0.5) put('rack', c0 - rr(18, 30), shore(c0) - rr(9, 20), { fl: R() < 0.5 });
      if (n > 2 && R() < 0.4) put('gf', c0 + rr(70, 100), shore(c0 + 85) - rr(20, 40), { hs: 1, sd: 0.1 });
      if (n && R() < 0.6) put('boat', c0 + rr(-10, 60), shore(c0 + 25) + rr(9, 16), { fl: R() < 0.5 });
    } else if (L === 3) {
      const x = a + rr(20, 200),
        z = shore(x);
      if (B.t > 0.1 && z > 100) for (let i = 0; i < 2; i++) house(x + i * rr(16, 24), z - rr(14, 34));
      if (B.t <= 0.3)
        for (let i = 0; i < 5; i++) {
          const q = a + R() * CH;
          tree(q, Math.min(shore(q) - 6, rr(66, 120)));
        }
    } else if (L === 4) {
      if (R() < 0.5)
        for (let i = 0; i < 2; i++) {
          const q = a + R() * CH;
          tree(q, Math.min(shore(q) - 5, rr(40, 60)), { sc: rr(0.45, 0.75) });
        }
    }
  },
};
