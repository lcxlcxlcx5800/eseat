// 葡萄牙 · 杜罗河线 · 蓝瓷砖。整幅画烧在一墙瓷砖上：白釉底，钴蓝勾染，太阳和灯是黄的；砖和砖差一点点，釉面会反光。
import { PRINT, CAPS, FS_BG, FS_SPR, FS_WX_, FS_ROW_, FS_POST, inks, LITTER, over, dip } from './print.js';
import { QUAY } from '../shaders.js';
import map from './portugal.map.js';
// 四季是四种釉：冬天只有钴蓝和白，春天添锰紫（杏花），夏天添铜绿，秋天添锑黄和铁红（十七世纪的彩砖就是这几色）
const winter = {
  night: `T:081a4c M:0d2768 H:1a448e P0:5c8cd2 P1:27539f P2:0f2f70 A0:4475bc A1:1e4690 A2:0c2660 B0:3f76bc B1:1b4690 B2:0a245c D0:ffd766 D1:c98f2c D2:6e5a50 K0:c4dcf8 L:ffd45a O:fdf6dc N0:2a58a6 N1:173c84 X:ffffff E0:2f61ae E1:173f88 E2:0b2862 J0:4a7cc6 J1:234f9c J2:0e2d6c Q0:3b6cb8 Q1:0e2c6c Q2:081c4e U0:6f9cda U1:2a55a0 U2:eaf3ff F:1c4a96 Z0:f6c546 Z1:c4742c Z2:6a4a94 Z3:4c8a7c`,
  blue: `T:4a3c92 M:8c78c0 H:f3cdb4 P0:f3ebf0 P1:a898d2 P2:5a4ca2 A0:d9c8e4 A1:8a74bc A2:463a90 B0:b4a6da B1:6a5ab0 B2:332a80 D0:fbd268 D1:e2952e D2:8a4f52 K0:2a1d6a L:ffcf4a O:fff0c4 N0:f8e6e2 N1:c4aed6 X:ffffff E0:e2d6ea E1:9a88c8 E2:4c3f98 J0:efe3ec J1:a392d0 J2:5345a0 Q0:d8b8d2 Q1:6a5cb0 Q2:3a3088 U0:f5ebe6 U1:b4a2d2 U2:2a1d6a F:e6c6cc Z0:ffce4c Z1:e88436 Z2:7d3f8a Z3:5a8a8a`,
  gold: `T:9cc0e0 M:f2e2a4 H:fbd678 P0:fef6da P1:a9bfde P2:3f6cb2 A0:e2e2d6 A1:84a2cc A2:2f58a2 B0:c2cede B1:577fbe B2:20458e D0:fbd35c D1:eca42c D2:b46a24 K0:163679 L:ffd45a O:f08a24 N0:fff8e2 N1:d6d8d6 X:f6c53c E0:f2ecd0 E1:8aaad2 E2:2c5aa6 J0:fcf2d2 J1:98b4d6 J2:3364b0 Q0:f0e2ac Q1:7ea2d0 Q2:2f5ca8 U0:fbf2d8 U1:b4c4da U2:163679 F:f8e6b0 Z0:f6c53c Z1:e67e26 Z2:8a4a80 Z3:6a9a62`,
  day: `T:9cc2ea M:dfebf4 H:fafaf4 P0:fcfcf7 P1:a0bfe4 P2:2f66b6 A0:cfe0f1 A1:6c98d2 A2:2656a6 B0:b2ceeb B1:467ac0 B2:194390 D0:fbdf7c D1:eab637 D2:b67a22 K0:0b2a70 L:f2c23a O:f6c93c N0:ffffff N1:a9c6e8 X:f2c23a E0:e8f0f6 E1:7fa8da E2:2459a8 J0:f7f9f5 J1:8fb2de J2:2a5eb0 Q0:cfe0f2 Q1:5488d0 Q2:1c4c9e U0:f8f8f0 U1:a6c2e4 U2:10317a F:f0f4f5 Z0:f2c23a Z1:e08a2a Z2:7d4f8a Z3:5f9a6a`,
};
const spring = over(winter, {
  night: `R0:a996d8 R1:7058ac R2:3e3284 R3:eedcf8 S0:86bcb0 S1:44828c S2:1c4c70 S3:dcf2e6`,
  blue: `R0:f4d0e2 R1:cc90c6 R2:7e4c9a R3:3c1c6c S0:d2dcb4 S1:92b494 S2:4c7886 S3:28306e`,
  gold: `R0:fbdcdc R1:dc9cc0 R2:924e90 R3:3e2468 S0:e6e698 S1:a6bf74 S2:548a68 S3:204264`,
  day: `R0:f3dcf0 R1:cf9fd2 R2:87569a R3:4a2a68 S0:dfebb4 S1:a8c87e S2:5f9f70 S3:265e60 Z0:f2c23a`,
});
const summer = over(winter, {
  night: `R0:78b6a2 R1:34807e R2:144e66 R3:d2f2e4 S0:5fa08e S1:2a6e72 S2:10425c S3:c8ecdc`,
  blue: `R0:ccdab8 R1:88ac94 R2:46727e R3:26306c S0:b4cca4 S1:6c988c S2:36607a S3:222c68`,
  gold: `R0:e2e4a0 R1:9cb672 R2:4c8064 R3:1c4060 S0:c8d488 S1:7ea268 S2:3a6e60 S3:18385c`,
  day: `R0:d2e6ba R1:88b982 R2:418a64 R3:1a4c54 S0:b8d8a4 S1:6aa674 S2:2f7660 S3:16444e`,
});
const autumn = over(winter, {
  night: `R0:e6b45c R1:ae763e R2:624852 R3:fdebc0 S0:c68058 S1:8a4a4e S2:4a3260 S3:f8d8c0`,
  blue: `R0:fdd47c R1:ea9a4c R2:ac525a R3:4c1c5a S0:f4a878 S1:c86058 S2:7a3464 S3:3a165c`,
  gold: `R0:fdd65c R1:f09a2c R2:b8522c R3:5c2636 S0:f8a254 S1:d45c34 S2:8e2e38 S3:42163c`,
  day: `R0:fce07c R1:f0ac3c R2:c8662a R3:6c3628 S0:f0b084 S1:d27048 S2:903c3c S3:4c2444`,
});
const palette = inks({ winter, spring, summer, autumn });
// 釉下的钴蓝是水兑的：一块里有浓有淡，边上积一道深的
const WASH = `
vec3 glz(vec3 c, vec2 q) {
  vec4 a = texture(uMd, q / 512.), b = texture(uMd, q / 512. * .31 + .4);
  float w = (a.g - .5) * .55 + (b.g - .5) * .9;
  return mix(c, w > 0. ? kP0 : kP2, clamp(abs(w) * .30, 0., .22));
}
// 当季那一种釉：一块地一块地地染，颜色跟着明暗走，不管勾线，和手绘的一样偶尔偏出去一点
vec3 dye(vec3 c, float t, float k, vec2 q) {
  if (uDong > .5) return c;
  float a = sn(q).r * .68 + sn(q * vec2(3., 2.6) + .37).g * .32, b = sn(q * 1.7 + .61).r, e = .012;
  vec3 r = m3(kR0, kR1, kR2, t, .5, .5), s = m3(kS0, kS1, kS2, t, .5, .5);
  return mix(c, mix(r, s, smoothstep(.55, .57, b - .06 * uSn.y)), smoothstep(.47 - e, .47 + e, a) * k);
}
float t3(float t, float n) { float e = .10; return smoothstep(.25 - e, .25 + e, t + (n - .5) * .10) * .5 + smoothstep(.75 - e, .75 + e, t + (n - .5) * .10) * .5; }
`;
const sky = `
${WASH}
float hat(vec2 p, float a, float sp, float w) { // 排线
  float u = dot(p, vec2(-sin(a), cos(a))) / sp + (sn(p * 1.3).g - .5) * 1.2, e = fwidth(u) * .8;
  return smoothstep(w + e, w - e, abs(fract(u) - .5) * 2.);
}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh), n = sn(vec2(p.x * .40 + uScr.z * 1.6, h * .8 + .2)).r - .5, t = h * 1.02 + n * .46;
  vec3 c = mix(mix(kH, kM, smoothstep(.04, .40, t)), kT, smoothstep(.42, .96, t));
  c = glz(c, FC + vec2(floor(uScr.z * 800.), 0.));
  // 云：白釉留出来的，底下排几道线
  float q = sn(vec2(p.x * .72 + uScr.z * 2.4, h * .95 + .3)).r * .62 + sn(vec2(p.x * 2.1 + uScr.z * 3.2, h * 2.5)).g * .38, ra = pall(p), th = .56 - .11 * uCl - .24 * ra, st = ra + (q - .52) * 1.7 - .42, m = smoothstep(th, th + .012, q) * smoothstep(.03, .16, h);
  float lo = sn(vec2(p.x * .72 + uScr.z * 2.4, (h - .10) * .95 + .3)).r * .62 + sn(vec2(p.x * 2.1 + uScr.z * 3.2, (h - .10) * 2.5)).g * .38, sh = clamp((q - lo) * 9., 0., 1.);
  c = mix(c, mix(mix(kN0, kN1, .75 * (1. - smoothstep(.0, .55, clamp((lo - th) * 14., 0., 1.)))), mix(mix(kN1, kK0, .46), mix(kN0, kT, .62), smoothstep(.2, .8, uNight)), smoothstep(.0, .015, st) * step(.02, ra)), m); // 雨云是深的一块，也描一道边
  if (ra > .02) c = mix(c, kK0, smoothstep(.022, .006, abs(st)) * m * mix(.7, .45, uNight));
  c = mix(c, kK0, (smoothstep(.010, .003, abs(q - th)) * .75 + m * hat(p, .12, .0075, .16) * (1. - smoothstep(.0, .5, clamp((lo - th) * 14., 0., 1.))) * .55) * smoothstep(.03, .16, h) * mix(.8, .55, uNight));
  if (uStar > .01) { // 星：八瓣小花，砖上常见的那种
    vec2 g = vec2(p.x + uScr.z * .8, p.y) / .082;
    ivec2 i = ivec2(floor(g));
    float r = h2(i + 57);
    if (r < .42) {
      vec2 f = (fract(g) - .25 - .5 * vec2(h2(i + 91), h2(i + 13))) * .082;
      float R = .0024 + .0038 * fract(r * 31.) * fract(r * 31.), a = atan(f.y, f.x) + r * 9., d = length(f), e = R * (.34 + .66 * pow(abs(cos(a * 2.)), 3.)), tw = .75 + .25 * sin(uT * .8 + r * 60.);
      c = mix(c, fract(r * 57.) < .25 ? kZ0 : kX, smoothstep(e + uPix.x * .6, e - uPix.x * .6, d) * uStar * tw * (1. - hid) * (1. - m) * smoothstep(.02, .14, h));
    }
  }
  if (uSu.w > .004) { // 太阳：一圈直的弯的光芒，描蓝边
    vec2 q2 = p - uSu.xy;
    float R = uSu.z * .92, r = length(q2) / R, a = atan(q2.y, q2.x) / 6.2832 * 16., i = floor(a), f = (fract(a) - .5), wv = mod(i, 2.) < .5 ? .10 * sin((r - 1.) * 9.) : 0., w = mix(.36, .02, clamp((r - 1.12) / (mod(i, 2.) < .5 ? .72 : .92), 0., 1.)), e = fwidth(a) * .8;
    float ray = smoothstep(w + e, w - e, abs(f - wv)) * step(1.12, r) * step(r, mod(i, 2.) < .5 ? 1.84 : 2.04), k = uSu.w * (1. - hid), px = uPix.x / R;
    float edge = smoothstep(w + .07 + e, w + .07 - e, abs(f - wv)) * step(1.12, r) * step(r, mod(i, 2.) < .5 ? 1.84 : 2.04);
    if (r < 2.1 && abs(fract(a) - .5) < .5) c = mix(c, kK0, edge * k * .85), c = mix(c, kZ0, ray * k);
    c = mix(c, kK0, smoothstep(1.06 + px, 1.06 - px, r) * k * .85);
    c = mix(c, mix(kO, kZ1, .35 * smoothstep(.2, .9, (q2.x - q2.y) / R * .7 + .3)), smoothstep(1.0 + px, 1.0 - px, r) * k);
  }
  if (uMo.w > .004 && uNight > .02) {
    vec2 q2 = (p - uMo.xy) / .033;
    float r = length(q2), e = uPix.x / .033, k = uMo.w * smoothstep(0., .5, uNight) * (1. - hid), ph = uMo.z, lim = cos(ph * 6.2832) * sqrt(max(0., 1. - q2.y * q2.y)), lit = ph < .5 ? smoothstep(-e, e, q2.x - lim) : smoothstep(-e, e, -q2.x - lim);
    for (int j = 0; j < 4; j++) { float R = 1.28 + .30 * float(j); c = mix(c, kK0, smoothstep(.028 + e, .028 - e * .2, abs(r - R)) * k * (.7 - .15 * float(j)) * step(.18, fract(atan(q2.y, q2.x) * (3. + float(j)) + float(j) * .7))); }
    c = mix(c, mix(mix(kM, kT, .3), kO, lit), smoothstep(1. + e, 1. - e, r) * k);
    c = mix(c, kK0, smoothstep(.03 + e, .03, abs(r - 1.)) * k);
  }
  return c;
}
`;
const hill = `
vec3 tile3(vec4 s, vec3 a, vec3 b, vec3 c, vec2 g) { return glz(m3(a, b, c, t3(s.g, texture(uMd, g / 512.).r), .5, .5), g); }
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  float d = clamp((s.b - .30) * 2., 0., 1.);
  vec3 m = dye(tile3(s, kJ0, kJ1, kJ2, g), t3(s.g, .5), .72, vec2(hu * 6., q * .55));
  m = mix(m, mix(kH, kM, .4), d * .30);
  m = mix(m, mix(kK0, kJ1, d * .45), s.r);
  return mix(c, mix(m, kF, smoothstep(.30 + .16 * uDong, .0, q) * mix(.45, .74, uDong)), s.a);
}
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  vec3 m = mix(tile3(s, kP0, kP1, kP2, g), kK0, s.r);
  m = mix(m, kD0, smoothstep(.62, .72, s.b) * (1. - smoothstep(.86, .92, s.b)) * (1. - s.r) * .0);
  m = mix(m, cL, smoothstep(.90, .95, s.b) * smoothstep(.2, .8, uNight));
  return mix(c, m, s.a);
}
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, mix(dye(tile3(s, kE0, kE1, kE2, g), t3(s.g, .5), .84, vec2(hu * 7., q * .35 + .4)), kK0, s.r), s.a); }
`;
const ground = `
float bank(float X) { return 74. + 46. * (sn(vec2(X / 900., .29)).r - .5) * 2. + 10. * (sn(vec2(X / 240., .63)).g - .5) * 2.; }
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d / uLq.w, X = uCam + (XC - p.x) * Z / uF, lZ = log(Z), ly = 0., lw = 1.;
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  bool lk = uLq.x > .5;
  if (lk) b = vec4(0.), ly = shoal(p.x, d), lw = max(fwidth(ly), 1e-4);
  float sea = smoothstep(.10, .60, max(b.r, uBay.y > 0. ? .575 * smoothstep(uBay.y, uBay.y * .50, abs(p.x - uBay.x)) : 0.)), z0 = mix(bank(X), 46., sea), z1 = mix(z0 + 150. + 60. * sn(vec2(X / 700., .13)).g, 5000., sea), px = fwidth(Z);
  vec2 g = FC + vec2(floor(uCam * 7.), 0.);
  if (lk ? ly > 0. : Z > z0 && Z < z1) { // 河：倒影里一排排弯弯的水纹
    float row = floor(lZ * 19.), Zw = exp((row + .5) / 19.), f = fract(lZ * 19.), sf = (h1(int(row) * 13 + 7) - .5) * .008 + .0018 * sin(uT * .5 + row * 1.7), e = fwidth(lZ * 19.);
    vec3 c = mix(back(vec2(p.x + sf, uYh + d * .98)), kQ1, .40);
    float u = X / (Zw * .085) + h1(int(row) * 31) * 7. + uT * .03, w = .5 + .26 * sin(u * 6.2832), r = h2(ivec2(int(floor(u)), int(row)));
    c = mix(c, kK0, smoothstep(.10 + e, .10 - e * .3, abs(f - w)) * step(r, .46) * smoothstep(.7, .25, e) * .8);
    c = mix(c, kQ0, smoothstep(.12 + e, .12 - e * .3, abs(f - w + .24)) * step(r, .34) * smoothstep(.7, .25, e) * .9);
    float lx = uMo.w * uNight > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w);
    c = mix(c, uNight > .5 ? kO : kZ0, li * path(p.x, abs(p.x - lx) / (.018 + .13 * d / uYh), int(row)) * step(abs(f - .5), .30));
    float bk = lk ? ly / .018 : min(Z - z0, z1 - Z) / (Z * .02 + .6);
    if (lk) c = glint(c, p, d);
    c = mix(c, kK0, smoothstep(1.2, .6, bk) * .8);
    return drift(glz(c, g), p, Z, .50);
  }
  // 岸：一级一级的石坎，坎上是葡萄行
  float H = lZ * 3.1 + sn(vec2(X / 620., lZ * .05)).r * 1.6, f = fract(H), w = fwidth(H);
  int L = int(floor(H));
  float Zr = exp((float(L) + .5) / 3.1), r = h1(L * 13 + 5), n = texture(uMd, FC / 512.).r;
  vec3 c = m3(kE0, kE1, kE2, t3(smoothstep(.9, .2, f) * .62 + .10 * r, n), .5, .5);
  c = glz(c, g);
  // 石坎：一道白边，底下砌石头
  float st = step(.80, f) * (lk ? smoothstep(.035, .075, d) : 1.);
  vec2 q = vec2(X / (Zr * .055), (f - .80) / .20 * 2.);
  q.x += .5 * floor(q.y);
  vec2 qf = abs(fract(q) - .5);
  c = mix(c, mix(kP0, kP1, step(.6, h2(ivec2(floor(q)) + L * 31)) * .8), st * smoothstep(.30, .12, w));
  c = mix(c, kK0, st * max(step(.42, qf.x), step(.40, qf.y)) * .6 * smoothstep(.16, .06, w));
  c = mix(c, kK0, smoothstep(.03 + w, .03, abs(f - .80)) * smoothstep(.4, .15, w) * .9);
  // 葡萄：一丛一丛
  float u = X / (Zr * .040) + r * 7., v = (f - .46) / .26, b2 = h2(ivec2(int(floor(u)), L));
  vec2 bf = vec2(fract(u) - .5, v * .5);
  float bd = length(bf * vec2(1., 1.3)) - .36 - .10 * sin(atan(bf.y, bf.x) * 7. + b2 * 9.), be = fwidth(u) * .9;
  float on = step(.12, b2) * smoothstep(.34, .12, w);
  // 一垄一种颜色：春天垄间的草是嫩绿的，杏树底下落一层紫；秋天有黄有红；冬天只剩剪过的老桩
  c = mix(c, mix(kR0, kS0, step(.5, r)), (1. - uDong) * (1. - st) * smoothstep(.42, .60, sn(vec2(X / 160., float(L) * .37)).g) * mix(.62, .30, uSn.y));
  bd += uDong * .17;
  c = mix(c, kK0, smoothstep(be + .05, -.02, bd) * on * .9);
  float sd = step(.0, bf.x * .8 - bf.y + .05);
  c = mix(c, uDong > .5 ? kB1 : mix(mix(kR0, kR1, sd), mix(kS0, kS1, sd), step(uSn.y > .5 ? .30 : .62, h1(L * 91 + int(floor(u * .12))))), smoothstep(-.02, -.10, bd) * on);
  c = mix(c, mix(kE1, kE0, .4), smoothstep(.20, .42, w));
  if (lk) { // 对岸远，石坎和葡萄都看不清了，只剩一块块染过的地
    vec3 q = dye(m3(kE0, kE1, kE2, .22 + .5 * step(.52, fract(lZ * 4. + sn(vec2(X / 420., .4)).r * 2.)), .5, .5), .30, .9, vec2(X / 520., lZ * .9));
    c = mix(c, glz(q, g), smoothstep(.062, .040, d));
    c = mix(c, kP0, step(abs(ly + .012) / lw, 1.1) * .8);
  }
  return c;
}
`;
// 一墙的砖：砖缝、釉边、每块深浅，反光跟着鼠标
const TILES = `
  {
    float ts = 74. * uPix.y * uPix.x;
    vec2 tq = vec2(v.x - uXR * .5, v.y - uA) / ts + vec2(.5, 0.), tf = fract(tq);
    ivec2 ti = ivec2(floor(tq));
    float a = h2(ti + 900), b = h2(ti + 1700), g = h2(ti + 2500), px = uPix.x / ts;
    vec2 off = (vec2(a, b) - .5) * .0013, ct = tf - .5;
    float ro = (g - .5) * .008;
    vec2 q = v + (off + vec2(-ct.y, ct.x) * ro * ts) * (1. - uIn);
    c = textureLod(uS, vec2(q.x / uXR, q.y / uA), 0.).rgb;
    c = mix(c, c * mix(vec3(.93, .96, 1.0), vec3(1.03, 1.01, .97), a), .9) * (.965 + .07 * b);
    vec2 e = min(tf, 1. - tf);
    float ed = min(e.x, e.y), cr = smoothstep(.0, .16, ed);
    // 釉面鼓起来一点：靠边的地方往外斜
    vec2 nn = (vec2(a, g) - .5) * .30 + vec2(tf.x < .5 ? -1. : 1., tf.y < .5 ? -1. : 1.) * vec2(smoothstep(.075, .0, e.x), smoothstep(.075, .0, e.y)) * .9;
    vec2 L = mix(vec2(-.42, .50), (uPt.xy - v) * 1.6, clamp(uPt.z, 0., 1.) * .8);
    float sp = exp(-dot(nn - L * .40, nn - L * .40) * 46.), fl = exp(-dot(nn - L * .9, nn - L * .9) * 6.);
    c += (sp * .17 + fl * .03) * mix(kP0, kO, .3) * mix(1., .5, uNight);
    c *= 1. - .14 * clamp(dot(nn, vec2(.6, -.8)), 0., 1.);
    float gap = smoothstep(.0065 + px, .0065 - px * .2, ed);
    c = mix(c, mix(kP1, kK0, .34) * mix(.95, .55, uNight), gap * .56 * (1. - uIn));
    vec4 cz = texture(uMd, v / uPix.x / 512. * .8);
    c = mix(c, mix(kP2, kK0, .3), step(.985, cz.b) * .16); // 细细的开片
  }
`;
const glaze = (n = 512) => {
  // g水渍 b开片（裂纹）
  let s = 77;
  const R = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0), s / 4294967296),
    lat = (c) => {
      const g = Float32Array.from({ length: c * c }, R),
        q = (t) => t * t * (3 - 2 * t);
      return (x, y) => {
        const u = (x / n) * c,
          v = (y / n) * c,
          i = Math.floor(u),
          j = Math.floor(v),
          a = q(u - i),
          b = q(v - j),
          G = (p, r) => g[((j + r) % c) * c + ((i + p) % c)];
        return (G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b;
      };
    },
    A = [6, 13, 29, 61, 128].map(lat),
    wx = lat(11),
    wy = lat(11),
    C = 11,
    P = Array.from({ length: C * C }, () => [R(), R()]),
    d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = (y * n + x) * 4,
        m = A[0](x, y) * 0.34 + A[1](x, y) * 0.28 + A[2](x, y) * 0.2 + A[3](x, y) * 0.18,
        X = (x / n) * C + (wx(x, y) - 0.5) * 0.6,
        Y = (y / n) * C + (wy(x, y) - 0.5) * 0.6;
      let a = 9,
        b = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const cx = Math.floor(X) + i,
            cy = Math.floor(Y) + j,
            q = P[(((cy % C) + C) % C) * C + (((cx % C) + C) % C)],
            e = Math.hypot(cx + q[0] - X, cy + q[1] - Y);
          e < a ? ((b = a), (a = e)) : e < b && (b = e);
        }
      d[p] = 128 + (A[3](x, y) - 0.5) * 200;
      d[p + 1] = Math.max(0, Math.min(255, 128 + (m - 0.5) * 420));
      d[p + 2] = b - a < 0.022 ? 255 : A[4](x, y) * 200;
      d[p + 3] = 255;
    }
  return { w: n, h: n, d };
};
// 花砖：四块拼一朵，中间一朵八瓣花，四角各四分之一朵。q是一朵里的位置，-.5到.5
const TILE = `
float ed(float d, float w) { return smoothstep(w, -w, d); }
vec3 azul(vec2 q, float w, vec3 bg, vec3 bl, vec3 lt, vec3 yl) {
  float r = length(q), a = atan(q.y, q.x);
  vec2 k = abs(q), c = k - .5;
  float rc = length(c), ac = atan(c.y, c.x), dg = abs(k.x - k.y) * .7071, al = (k.x + k.y) * .7071;
  vec3 o = bg;
  o = mix(o, lt, ed(abs(r - .405) - .030, w));
  o = mix(o, bl, max(ed(abs(r - .375) - .008, w), ed(abs(r - .435) - .008, w)));
  float lf = dg - .072 * sin(clamp((al - .20) / .28, 0., 1.) * 3.1416);
  o = mix(o, bl, ed(lf, w) * step(.20, al) * step(al, .48));
  o = mix(o, bg, ed(dg - .008, w) * step(.24, al) * step(al, .44));
  float p8 = .29 * (.50 + .50 * pow(abs(cos(a * 2.)), .55));
  o = mix(o, bl, ed(r - p8, w));
  float p4 = .235 * (.42 + .58 * pow(abs(cos(a * 2.)), .8));
  o = mix(o, lt, ed(r - p4, w));
  float py = .175 * (.40 + .60 * pow(abs(sin(a * 2.)), .8));
  o = mix(o, yl, ed(r - py, w));
  o = mix(o, bl, ed(abs(r - .062) - .010, w));
  o = mix(o, bg, ed(r - .052, w));
  o = mix(o, bl, ed(r - .020, w));
  float cq = .21 * (.62 + .38 * pow(abs(cos(ac * 2.)), .6));
  o = mix(o, bl, ed(rc - cq, w));
  o = mix(o, bg, ed(rc - .115, w));
  o = mix(o, yl, ed(rc - .082, w));
  return mix(o, bl, ed(rc - .030, w));
}
`;
// 站台：葡式石子路，白石蓝石拼出一道道波浪；远处一排贴花砖的矮墙
const STA =
  PRINT +
  QUAY +
  `
${LITTER}
${WASH}
${TILE}
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp, uGo; // uGo：姑娘往右走出去几米、还在不在；公鸡在右边几米
uniform float uCov;
#define HF 1.72
#define ZB 19.5
void main() {
  float ye = uYh - uF * HF / ZB, dy = uYh - v.y;
  vec3 c;
  float a = 1.;
  if (v.y > ye) {
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float h = (v.y - ye) * ZB / uF, px = ZB / uF * fwidth(v.y) * .8, w = X - uSt.x;
    if (h > 1.14) discard;
    c = kP0;
    float u = w / .74, y = (h - .16) / .74;
    if (y > 0. && y < 1.) c = azul(vec2(fract(u) - .5, y - .5), px / .74, kP0, mix(kB1, kB2, .4), mix(kA0, kA1, .55), mix(kD0, kR1, .85 * (1. - uDong)));
    c = mix(c, mix(kB1, kB2, .3), max(ed(abs(h - .14) - .020, px), ed(abs(h - .925) - .020, px)));
    c = mix(c, kD0, ed(abs(h - .075) - .040, px));
    if (h > .97) c = mix(kP0, kP1, .25 * step(h, 1.02));
    c = mix(c, kK0, max(ed(abs(h - .97) - .008, px), ed(abs(h - 1.13) - .010, px)) * .9);
    c = glz(c, gl_FragCoord.xy);
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF, Xe = X * max(1., 8.30 / Z); // 台沿底下是立着的一面，尽头也得是直的
    if (Xe < uSt.x || Xe > uSt.y) discard;
    float w = X - uSt.x, s = Z * .56 + .44 * sin(w * 1.28), f = abs(fract(s) - .5) * 2., pw = fwidth(s) * 1.2, k = smoothstep(.9, .3, pw);
    float bd = smoothstep(.47 + pw, .47 - pw, f + .10 * sin(w * 1.28 * 2.) * .0);
    vec3 wh = kU0, bu = mix(kB1, kB2, .35);
    // 一块块小方石
    vec2 cb = vec2(w * 9., Z * 7.), cf = fract(cb + vec2(.5 * mod(floor(cb.y), 2.), 0.)) - .5;
    float r = h2(ivec2(floor(cb))), cw = max(fwidth(cb.x), fwidth(cb.y)), jt = smoothstep(.40 - cw, .47, max(abs(cf.x), abs(cf.y))) * smoothstep(.6, .15, cw);
    c = mix(mix(wh, bu, .5 * .47), mix(wh, bu, bd), k);
    c = mix(c, mix(kP1, kP0, r), .16 * (1. - bd)), c *= 1. - .10 * (r - .5) * bd;
    c = mix(c, mix(kU1, bu, .3), jt * .42);
    c = mix(c, mix(c, kU1, .5), smoothstep(12., 8.7, Z) * .45);
    c = litter(glz(c, gl_FragCoord.xy), X, Z);
    float e = Z - 8.75, pz = fwidth(Z);
    if (Z < 8.75) c = Z > 8.30 ? mix(kD0, kD1, step(.5, fract(w / 1.2)) * .35) : mix(kB2, kK0, .4);
    c = mix(c, kK0, ed(abs(e) - .02, pz) + ed(abs(Z - 8.30) - .02, pz));
    // 姑娘和公鸡的影子连成一片，走开了就各是各的
    float gk = smoothstep(0., .9, uGo.x);
    float sh = step(length(vec2((X - uSp.x + mix(.55, uGo.z + .04, gk)) / mix(1.05, .50, gk), (Z - uSp.y + .06) / mix(.20, .15, gk))), 1.) * uSp.w;
    sh = max(sh, step(length(vec2((X - uSp.x + uGo.x + .05) / .50, (Z - uSp.y + .06) / .17)), 1.) * uSp.w * uGo.y);
    c = mix(c, mix(kP2, kB2, .3), sh * .62);
    vec2 q = vec2((X - uSt.z) / 2.6, (Z - 11.2) / 2.7);
    float L = clamp(1.12 - length(q), 0., 1.) * uSt.w * uNight;
    c = mix(c, mix(c, kZ0, .62), L);
    a = quay(dy, 8.30, Xe - uSt.x);
  }
  o = vec4(c * a, a);
}
`;
// 隧道的壁：从头到尾贴满花砖
const FXP =
  PRINT +
  `
${TILE}
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
void main() {
  float Z = 3.3, m = Z / uF, X = (XC - v.x) * m, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * m, px = m * fwidth(v.y) * .8;
  vec3 bl = mix(kB1, kB2, .45), wh = mix(kP0, vec3(1.), .1), c;
  float S = .62, yy = y + .34;
  vec2 q = vec2(w, yy) / S, id = floor(q);
  c = azul(fract(q) - .5, px / S, wh, bl, mix(kA0, kA1, .6), kZ0);
  // 一块块砖的深浅和缝
  vec2 t = vec2(w, yy) / (S * .5);
  float r = h2(ivec2(floor(t)));
  vec2 g = .5 - abs(fract(t) - .5);
  c *= .94 + .10 * r;
  c = mix(c, mix(kP1, kP2, .5), ed(min(g.x, g.y) - .010, px / S * 2.) * .7);
  // 腰线：一道黄，一道绳纹
  float b = y + .42;
  if (b < 0.) {
    c = b > -.10 ? mix(wh, bl, step(.0, sin(w * 46.) - sin((b + .05) * 60.) * .0) * ed(abs(b + .05) - .030, px)) : mix(bl, kK0, .25);
    c = mix(c, kZ0, max(ed(abs(b + .012) - .010, px), ed(abs(b + .092) - .010, px)));
  }
  float lx = (fract(w0 / 24.) - .5) * 24., bb = .16 + uSpd * 1.15, al = max(abs(lx) - bb, 0.), h = y - 1.12, L = .12 + .95 * exp(-al * .30) / (1. + uSpd * .45), up = .55 * exp(-h * h * 1.0) + .5 * exp(-h * h * .16), gl = clamp(L * up * 1.2, 0., 1.);
  c *= mix(vec3(.16, .22, .42), mix(vec3(1.), cL * 1.2, .34) * 1.04, gl);
  c = mix(c, mix(cL, vec3(1.), .4), smoothstep(.040, .024, abs(h)) * smoothstep(bb + .55, bb * .45, abs(lx)));
  c = mix(c, cF, clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.));
  o = vec4(c * in0, in0);
}
`;
// 云：白釉，边上钴蓝晕开，一深一浅两道线
const XIAP =
  PRINT +
  CAPS +
  `
in vec2 v;
out vec4 o;
void main() {
  float e, A, d = body(v, .014, e, A), px = uPx, e2, A2;
  o = vec4(0.);
  if (min(d, e) > .03) discard;
  float lb = abs(sin(v.x * 26. + sin(v.y * 34.) * .6));
  d -= .0060 * sqrt(lb) - .0030;
  float foot = smoothstep(uE.z - uE.w, uE.z, v.y), in_ = smoothstep(px * .8, -px * .8, d), so = mix(foot, 1., uSo), lo = body(v + vec2(.003, -.0085), .014, e2, A2);
  vec3 c = mix(mix(kP0, kP2, .42 * uNight), vec3(1.), .25 * (1. - uNight));
  c = mix(c, mix(kP1, kP2, .25), pow(smoothstep(-.0120, -.0004, d), 1.4) * .92);
  float ht = abs(fract((v.x * .95 + v.y * .5) / .0052) - .5) * 2.;
  c = mix(c, kP2, smoothstep(.30, .16, ht) * smoothstep(-.006, .001, lo) * smoothstep(-.0105, -.0040, d) * .6);
  c = mix(c, kP2, smoothstep(px, 0., abs(d + .0062) - px * .3) * .5 * smoothstep(.2, .6, lb));
  c = mix(c, kK0, smoothstep(px, 0., abs(d + px) - px * 1.5) * .95);
  float ie = smoothstep(px * .7, -px * .7, e), a = in_ * so;
  c = mix(mix(mix(kP0, kP1, .3), kK0, smoothstep(px, 0., abs(e) - px * .3) * .8), c, in_);
  a = max(a, ie * .95);
  o = vec4(c * a, a) * A;
}
`;
// 站牌：一块烧好的瓷砖画，巴洛克的卷边，顶上一只金贝壳
function sign(g, W, H, C) {
  const P = (d, f, w, c = C.ink) => {
    const p = new Path2D(d);
    if (f) ((g.fillStyle = f), g.fill(p));
    if (w) ((g.strokeStyle = c), (g.lineWidth = w), g.stroke(p));
  };
  for (const x of [156, W - 156]) {
    P(`M${x - 18} 440H${x + 18}V${H}H${x - 18}Z`, C.base, 5);
    for (let y = 430; y < H; y += 74) P(`M${x - 18} ${y + 30}L${x + 18} ${y}V${y + 34}L${x - 18} ${y + 64}Z`, C.two);
    P(`M${x - 26} 500h52v18h-52zM${x - 26} 690h52v18h-52z`, C.gold, 4);
  }
  const out = `M40 116C40 84 74 92 96 88C190 70 300 92 ${W / 2 - 120} 58C${W / 2 - 80} 44 ${W / 2 - 70} 14 ${W / 2} 10C${W / 2 + 70} 14 ${W / 2 + 80} 44 ${W / 2 + 120} 58C${W - 300} 92 ${W - 190} 70 ${W - 96} 88C${W - 74} 92 ${W - 40} 84 ${W - 40} 116V430C${W - 40} 462 ${W - 74} 452 ${W - 96} 456C${W - 190} 472 ${W - 300} 448 ${W / 2} 468C300 448 190 472 96 456C74 452 40 462 40 430Z`;
  P(out, C.two, 7);
  (g.save(), g.translate(W / 2, 262), g.scale(0.945, 0.885), g.translate(-W / 2, -262), P(out, C.base, 5), g.restore());
  // 里圈一道卷草
  const curl = (x, y, a, d) => {
    (g.save(), g.translate(x, y), g.scale(d, a));
    (P('M0 0C26 -4 46 10 44 30C42 46 22 50 14 38C10 30 18 22 26 26', null, 6, C.two),
      P('M0 0C-4 26 10 46 30 44C46 42 50 22 38 14C30 10 22 18 26 26', null, 6, C.two),
      P('M4 4C16 8 22 14 26 24C14 22 8 16 4 4Z', C.gold, 3));
    g.restore();
  };
  (curl(82, 126, 1, 1), curl(W - 82, 126, 1, -1), curl(82, 420, -1, 1), curl(W - 82, 420, -1, -1));
  // 贝壳
  for (let i = -3; i <= 3; i++)
    P(
      `M${W / 2} 108L${W / 2 + i * 22 - 11} ${40 + Math.abs(i) * 11}Q${W / 2 + i * 22} ${22 + Math.abs(i) * 11} ${W / 2 + i * 22 + 11} ${40 + Math.abs(i) * 11}Z`,
      C.gold,
      4,
    );
  (g.beginPath(),
    g.arc(W / 2, 106, 13, 0, 7),
    (g.fillStyle = C.gold),
    g.fill(),
    (g.strokeStyle = C.ink),
    (g.lineWidth = 4),
    g.stroke());
  return {
    y: [222, 312, 344, 376],
    x: 128,
    fs: 128,
    dot: (g, x, y) => {
      for (let k = 0; k < 4; k++)
        ((g.fillStyle = C.two),
          g.beginPath(),
          g.ellipse(
            x + Math.cos(k * 1.571 + 0.785) * 12,
            y + Math.sin(k * 1.571 + 0.785) * 12,
            10,
            5,
            k * 1.571 + 0.785,
            0,
            7,
          ),
          g.fill());
      ((g.fillStyle = C.gold), g.beginPath(), g.arc(x, y, 6, 0, 7), g.fill());
    },
  };
}
export default {
  id: 'portugal',
  name: '葡萄牙',
  wait: [1.0, 0.76, 0.12], // 白天那盏“候”灯也点着，瓷砖上的黄
  route: '杜罗河线',
  art: '蓝瓷砖',
  base: 'art/portugal/',
  view: { hz: 0.3, span: [1.9, 1.7, 1.1] },
  map,
  palette,
  sign,
  dry: new Set(),
  medium: () => glaze(),
  tone: (n, r, S) => {
    const q = S.season;
    if (q === 'winter') return 0;
    if (/^oli/.test(n)) return r < 0.66 ? 7 : 8;
    if (/^(cyp|lar|vin)/.test(n)) return q === 'summer' ? 7 : q === 'autumn' && /^vin/.test(n) ? (r < 0.6 ? 7 : 8) : 8;
    return 0;
  },
  petal: (S) => dip(S, S.season === 'winter' ? 'P0' : 'R0'),
  houses: ['ga', 'gb', 'gc'],
  trees: ['oli1', 'oli2', 'cyp1', 'cyp2'],
  beak: [-0.345, 0.015],
  lake: {
    houses: ['ga', 'gb', 'gc'],
    house: 1.2,
    firs: ['cyp1', 'cyp2'],
    woods: ['oli1', 'oli2', 'cyp1', 'cyp2'],
    trees: (S, r, q) => [['oli1', 'oli2', 'lar1'][Math.floor(q * 3)]],
    isle: [{ n: 'isle1', sc: 1.5 }],
    sight: { n: 'torii', sc: 1.4, y: -1 },
    sail: { n: 'sail', sc: 1.6 },
    glow: (f) => [{ px: f.px, y: 0.19, r: 0.07, al: 0.8, c: [1, 0.76, 0.36] }],
  },
  meet: { z: 40, y: 0.3, n: 4 },
  // 圣若昂节：一盏盏纸灯升到天上去；白天惊起一群燕子
  bloom(S) {
    if (S.night < 0.35) return false;
    for (let i = 0; i < 34; i++)
      S.fw.push({
        t0: S.t + i * 0.14 + Math.random() * 0.2,
        px: 0.08 + Math.random() * 0.84,
        y: -0.02 + Math.random() * 0.05,
        s: 1e3 * Math.random(),
        up: 0.034 + Math.random() * 0.022,
        w: 1.1 + Math.random() * 1.1,
        life: 12,
        bal: 'bal' + (1 + (i % 3)),
        c: [1, 0.76, 0.36],
      });
    return true;
  },
  // 横卷上的提交：一小片纸灯停在半空
  hold: (px, s) =>
    [...Array(9)].map((_, i) => {
      const h = (n) => (((Math.sin((i * 7 + n) * 127.1 + s) * 43758.5453) % 1) + 1) % 1;
      return {
        t0: 0,
        hold: 1.6 + h(1) * 6.2,
        px: px + (h(2) - 0.5) * 0.12,
        y: h(3) * 0.03,
        s: s + i,
        up: 0.046,
        w: 1.3 + h(4),
        life: 12,
        bal: 'bal' + (1 + (i % 3)),
        c: [1, 0.76, 0.36],
      };
    }),
  shaders: {
    FS_BG: FS_BG({ sky, hill, ground, far: [0.2557, 1.9], near: [0.092, 1.7], fuji: [0.3516, 1.1] }),
    FS_SPR: FS_SPR(
      'float z = 74. + 92. * (sn(vec2(X / 900., .29)).r - .5) + 20. * (sn(vec2(X / 240., .63)).g - .5); return step(z, Z) * step(Z, z + 200.);',
      undefined,
      'c = glz(c, fq);',
      WASH,
      { sign: ['kP0', 'mix(kB1, kB2, .3)', 'kB1', 'kD0', 'kA0'], dot: 0.1 },
    ),
    FS_STA: STA,
    FS_FX: FXP,
    FS_WX: FS_WX_('mix(kP0, kP1, .35)', 0.8, undefined, true),
    FS_XIA: XIAP,
    FS_ROW: FS_ROW_('h2(ivec2(gl_FragCoord.xy) / 2)', 'kP0'),
    FS_POST: FS_POST(TILES),
  },
  world({ L, a, R, rr, put, B, CH, sn }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      bank = (x) => 74 + 92 * (sn(x / 900, 0.29)[0] - 0.5) + 20 * (sn(x / 240, 0.63)[1] - 0.5),
      far = (x) => bank(x) + 150 + 60 * sn(x / 700, 0.13)[1],
      tree = (x, z, p) => put(pk(['oli1', 'oli2', 'cyp1', 'oli1']), x, z, { fl: R() < 0.5, sc: rr(0.75, 1.1), ...p });
    if (L === 1) {
      // 对岸：庄园、小教堂、一排柏树
      const n = B.t > 0.2 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const x = a + rr(20, 220);
        put(pk(['ga', 'gb', 'gc', 'gb']), x, far(x) + rr(8, 60), { hs: 1, sd: R(), fl: R() < 0.5, sc: rr(1, 1.3) });
      }
      if (R() < 0.3) {
        const x = a + rr(20, 220);
        put(pk(['gf', 'mill']), x, far(x) + rr(10, 40), { hs: 1, sd: 0.2, sc: 1.3 });
      }
      for (let i = 0; i < 6; i++) {
        const x = a + R() * CH;
        tree(x, far(x) + rr(6, 70), { sc: rr(1, 1.4) });
      }
    } else if (L === 2) {
      if (R() < 0.62) {
        const x = a + rr(30, 210);
        put('sail', x, bank(x) + rr(26, 80), { fl: R() < 0.5, sc: rr(0.9, 1.1) });
      } // 运酒的船
      if (R() < 0.5) {
        const x = a + rr(30, 210),
          z = bank(x) - rr(8, 18);
        if (z > 58) (put(pk(['gb', 'ga', 'gf']), x, z, { hs: 1, sd: R() }), tree(x + rr(12, 18), z + 3));
      }
    } else if (L === 3) {
      for (let i = 0; i < 2; i++) {
        const x = a + R() * CH;
        put(pk(['lar1', 'oli1', 'cyp2', 'lar1']), x, Math.min(bank(x) - 5, rr(46, 70)), {
          fl: R() < 0.5,
          sc: rr(0.8, 1.05),
        });
      }
    } else if (L === 4) {
      const x = a + rr(0, 90),
        z = rr(23, 30),
        n = 6 + Math.floor(R() * 8);
      for (let i = 0; i < n; i++) put('vin' + (1 + (i & 1)), x + i * 5.2, z, { sc: 1 }); // 窗下的葡萄架
    }
  },
};
