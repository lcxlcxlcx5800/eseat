// 中国 · 河西走廊到敦煌 · 莫高窟的壁画。泥墙上一层矿物色，铁线描勾出来；白天是土黄的壁，黄昏是土红的地，夜里是青金石的天。
// 青绿山、飞天、驮经的白象、九色鹿都照窟里的样子重画；画得薄的地方透着泥，年头久了，颜色一片片翘起来掉了
import { PRINT, CAPS, FS_BG, FS_SPR, FS_WX, FS_ROW, FS_POST, inks } from './print.js';
import map from './china.map.js';
// 每种颜料一头薄一头厚：B石绿 E石青 J橄榄 Z土红 P铅白 D金 A赭；T M H是墙 S是颜料底下的白粉 X是星上的线
const palette = inks({
  autumn: {
    night: `T:0b1b30 M:122b45 H:1f4560 S:4f6a78 P0:e6dcc4 P1:c9bfa8 P2:7d8890 K0:07101c L:ffcf6a O:f4e6bc X:d9bd7c N0:d8d2c0 N1:14304a
      B0:5f9a8c B1:2f7a72 B2:1a5c58 E0:6f93b4 E1:35669c E2:1f4a86 J0:7c8468 J1:565f48 J2:39432f Z0:c08468 Z1:a04a34 Z2:7e3022 D0:f0d690 D1:d0a652 D2:a87a34 A0:b88a68 A1:7e4c38 A2:3e2826
      Q0:8fb4bc Q1:1f4e70 Q2:123450 U0:b98f68 U1:7c5448 U2:0a1622 F:1f4560 Z3:0c0d14`,
    blue: `T:23405a M:4c6470 H:b48f74 S:c9b696 P0:efe4cb P1:dccdb0 P2:8f8078 K0:1c1418 L:ffd67c O:f6d9a0 X:f0d8a0 N0:efe4cb N1:76596a
      B0:9dbba0 B1:4f8f7c B2:25705f E0:9fb4c4 E1:4a74a0 E2:2b5288 J0:a8a27c J1:767750 J2:4e5236 Z0:d8956e Z1:b0502f Z2:8c3420 D0:f0d690 D1:d8aa54 D2:b07e34 A0:d8a074 A1:9a5c4a A2:4a2a26
      Q0:e0d4bc Q1:5f9490 Q2:2b5a72 U0:d8a074 U1:9a5c4a U2:241824 F:a58870 Z3:171014`,
    gold: `T:8c3c26 M:b0553a H:cf7c50 S:e6cfa6 P0:f8ecd4 P1:efddbc P2:c49a74 K0:2a120c L:ffdf8a O:f3dba4 X:f8e4b0 N0:f8ecd4 N1:b4583a
      B0:b4cba4 B1:5fa488 B2:2b806a E0:b9c6cc E1:5c84ac E2:315a90 J0:c0b688 J1:8a8456 J2:5e5c36 Z0:e8a47a Z1:a03c22 Z2:74220f D0:f6dfa0 D1:e2b45c D2:be8634 A0:e8b088 A1:8a3a22 A2:4e1c10
      Q0:f4e4c4 Q1:7fb09a Q2:2f7480 U0:e4ae78 U1:aa6844 U2:3a1c14 F:c87850 Z3:200c08`,
    day: `T:bfa26e M:cdb382 H:dcc697 S:efe0bf P0:f8f0dd P1:efe3c8 P2:c0a27a K0:2c1c14 L:ffd67c O:c04a2c X:fff4dc N0:f8f0dd N1:ccb07c
      B0:bcd0a8 B1:62a487 B2:2c8a6e E0:bccad2 E1:5a80a8 E2:2e5286 J0:c8bc90 J1:8f8b5c J2:66683f Z0:e3ae88 Z1:bc5a38 Z2:a04024 D0:f2dfa8 D1:dcb260 D2:c08a38 A0:e6bd8c A1:a8643e A2:54301e
      Q0:f6ecd2 Q1:a3c6ae Q2:4a8f8c U0:e6bd8c U1:b57e54 U2:3a2218 F:d4bc8c Z3:1c1210`,
  },
});
const WALL = `
vec3 pig(int i, float t) {
  return i == 0 ? mix(kB0, kB2, t) : i == 1 ? mix(kE0, kE2, t) : i == 2 ? mix(kJ0, kJ2, t) : i == 3 ? mix(kZ0, kZ2, t) : i == 4 ? mix(kP0, kP1, t) : i == 5 ? mix(kA2, kZ3, t) : i == 6 ? mix(kD0, kD2, t) : mix(kD0, kL, t);
}
// 颜料翘起来掉了的地方：一小簇一小簇的，露出底下的白粉
float chip(vec2 q, float k) {
  float s = texture(uMd, q / 512.).b, z = texture(uMd, q / 512. * .23 + .17).g;
  return smoothstep(0., .035, s - mix(1.02, .80, smoothstep(.42, .78, z) * k));
}
vec3 worn(vec3 c, vec2 q, float k) {
  float z = texture(uMd, q / 512. * .5 + .4).g - .5;
  return mix(c * (1. + z * .22), mix(kS, kM, .15), chip(q, k) * .82);
}
`;
const sky = `
${WALL}
// 光着的泥墙：一块深一块浅，有水渍，有刷痕
vec3 bare(vec2 p) {
  float h = (p.y - uYh) / (uA - uYh);
  vec2 q = FC + vec2(floor(uScr.z * 900.), 0.);
  float a = texture(uMd, q / 512. * .19).g - .5, b = texture(uMd, q / 512. * vec2(.55, .47) + .3).g - .5, s = texture(uMd, q / 512. * vec2(.9, .06) + .7).g - .5;
  vec3 c = h < .42 ? mix(kH, kM, smoothstep(-.02, .42, h)) : mix(kM, kT, smoothstep(.42, 1.05, h));
  c *= 1. + a * .34 + b * .16 + s * .07;
  return mix(c, mix(kS, kM, .55), chip(q * .8 + 90., .62) * .5);
}
// 天上散下来的花：五六瓣，慢慢转着往下落
vec4 petal(vec2 p, float k) {
  vec4 o = vec4(0.);
  for (int l = 0; l < 2; l++) {
    float s = l == 0 ? .135 : .092;
    vec2 q = vec2(p.x + uScr.z * (l == 0 ? 1.1 : .9) + float(l) * .37, p.y + uT * (l == 0 ? .0042 : .0030)) / s;
    ivec2 i = ivec2(floor(q));
    float r = h2(i + l * 77 + 11);
    if (r > k) continue;
    float a0 = r * 60. + uT * .16 * (r < k * .5 ? 1. : -1.);
    vec2 f = (fract(q) - .5 - .26 * (vec2(h2(i + 91), h2(i + 13)) - .5) * 2.) * s;
    f.x += .006 * sin(uT * .35 + r * 50.);
    float R = (l == 0 ? .0088 : .0066) * (.8 + .5 * h2(i + 7)), d = length(f) / R, w = uPix.x / R;
    if (d > 1.6) continue;
    float n = fract(r * 71.) < .5 ? 5. : 6., a = atan(f.y * 1.15, f.x) + a0, e = .60 + .40 * sqrt(abs(cos(a * n * .5)));
    float in_ = smoothstep(e + w, e - w * .4, d), ln = max(smoothstep(.13 + w, .02, abs(d - e)), smoothstep(.10 + w, 0., abs(sin(a * n * .5)) * d) * step(.3, d) * step(d, e) * .6);
    vec3 c = fract(r * 23.) < .40 ? kP0 : fract(r * 23.) < .62 ? kE2 : fract(r * 23.) < .84 ? kZ2 : kB2;
    c = mix(mix(c, kP0, .35 * smoothstep(.2, 1., d)), kD1, smoothstep(.30 + w, .30 - w, d));
    c = mix(c, kK0, ln * .8);
    o = mix(o, vec4(c, 1.), max(in_, ln * .8 * step(d, 1.2)));
  }
  return o;
}
// 星官：一小片天里一组星，圆点连着线。照藏经洞里那卷星图，红、白、黑三家分着画
vec3 charts(vec3 c, vec2 p, float k) {
  vec2 q = vec2(p.x + uScr.z * .8, p.y - uYh) / .235;
  q.x += .5 * mod(floor(q.y), 2.);
  ivec2 i = ivec2(floor(q));
  vec2 f = (q - vec2(i)) * .235;
  float r = h2(i + 40), px = uPix.x;
  if (r > .80) return c;
  int n = 3 + int(floor(fract(r * 57.) * 4.99));
  vec2 a = vec2(.05 + .06 * h2(i + 91), .05 + .12 * h2(i + 13)), l0 = a;
  float an = fract(r * 91.) * 2.4 - 1.2, L = 1e3, D = 1e3, id = 0.;
  for (int j = 0; j < n; j++) {
    float rj = h1(i.x * 71 + i.y * 1931 + j * 17);
    vec2 d = f - a;
    float e = length(d);
    if (e < D) D = e, id = float(j);
    if (j > 0) {
      vec2 u = a - l0, w = f - l0;
      L = min(L, length(w - u * clamp(dot(w, u) / dot(u, u), 0., 1.)));
    }
    l0 = a;
    an += (rj - .5) * 2.5;
    a += vec2(cos(an), sin(an) * .8) * (.026 + .026 * fract(rj * 13.));
    a = clamp(a, vec2(.014), vec2(.221));
  }
  float R = .0030 + .0012 * h1(i.x * 3 + int(id) * 7), tw = .8 + .2 * sin(uT * .7 + id * 2. + r * 40.);
  c = mix(c, kX, smoothstep(.00085 + px, .00085 - px * .3, L) * step(R * 1.25, D) * k * .62);
  vec3 h = fract(r * 23.) < .34 ? kZ1 : fract(r * 23.) < .72 ? kP0 : mix(kT, kK0, .5);
  c = mix(c, h, smoothstep(R + px * .5, R - px * .5, D) * k * tw);
  return mix(c, kX, smoothstep(.0008 + px * .8, .0008, abs(D - R)) * k * tw);
}
// 日里有三足乌，月里有桂树和玉兔。画在料子那张的A里：左边日，右边月
float seal(vec2 q, float w) { return abs(q.x) < 1. && abs(q.y) < 1. ? textureLod(uMd, vec2((q.x * .5 + .5 + w) * .25, (.5 - q.y * .5) * .25), 0.).a : 0.; }
vec3 disc(vec3 c, vec2 q, float R, vec3 in_, vec3 rim, vec3 mark, float w, float k) {
  float r = length(q) / R, e = uPix.x / R;
  if (r > 1.5) return c;
  c = mix(c, rim, smoothstep(1.24 + e, 1.24 - e, r) * k);
  c = mix(c, kK0, max(smoothstep(.030 + e, .010, abs(r - 1.24)), smoothstep(.030 + e, .010, abs(r - 1.03))) * k * .85);
  c = mix(c, in_ * (1. + .10 * smoothstep(.3, 1., r)), smoothstep(1.02 + e, 1.02 - e, r) * k);
  return mix(c, mark, seal(q / R / .96, w) * k * .92);
}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh);
  vec3 c = bare(p);
  if (uStar > .01 && hid < .99) c = charts(c, p, uStar * smoothstep(.05, .2, h));
  if (hid < .99) {
    vec4 f = petal(p, .34 * smoothstep(.02, .25, h));
    c = mix(c, f.rgb, f.a * .94);
  }
  if (uSu.w > .004) c = disc(c, p - uSu.xy, uSu.z * 1.05, kO, kD0, mix(kZ3, kK0, .5), 0., uSu.w * (1. - hid));
  if (uMo.w > .004 && uNight > .02) {
    vec2 m = (p - uMo.xy) / .029;
    float ph = uMo.z, lim = cos(ph * 6.2832) * sqrt(max(0., 1. - m.y * m.y)), lit = ph < .5 ? step(lim, m.x) : step(m.x, -lim);
    c = disc(c, p - uMo.xy, .029, mix(mix(kM, kE1, .55), kO, lit), mix(kD1, kM, .2), mix(kP0, kE2, lit), 1., uMo.w * smoothstep(.0, .5, uNight) * (1. - hid));
  }
  return c;
}
`;
const hill = `
vec3 paint(sampler2D s, vec4 a, vec2 uv, vec2 p, float haze) {
  ivec2 z = textureSize(s, 0);
  int i = int(texelFetch(s, ivec2(fract(uv.x) * float(z.x), (1. - uv.y) * float(z.y)), 0).b * 255.) / 32;
  vec2 g = uv * vec2(z) * 1.6;
  vec3 b = bare(p), c;
  if (i < 3) c = mix(mix(b, pig(i, 0.), smoothstep(.0, .30, a.g) * .72), pig(i, 1.), smoothstep(.10, 1., a.g)); // 山是一层薄薄的色，山脚透着泥
  else c = pig(i, a.g);
  if (i == 7) c = mix(kZ3, kL, smoothstep(.15, .9, uNight) * step(.25, h2(ivec2(floor(uv * vec2(z) / vec2(46., 60.)))))); // 洞窟里的灯
  c = worn(c, g, 1.);
  c = mix(c, kK0, a.r * .90);
  return mix(c, b, haze);
}
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, paint(uFarT, s, UV, p, .10 + .22 * smoothstep(.30, .0, q)), s.a * smoothstep(.0, .06, q)); }
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, paint(uFujiT, s, UV, p, .10 * smoothstep(.12, .0, q)), s.a); }
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, paint(uHillT, s, UV, p, .0), s.a * smoothstep(.02, .24, q)); }
`;
const ground = `
// 水：淡淡一层青绿，墨线一道道勾出波纹，近岸的地方晕深
vec3 waves(vec2 p, float X, float Z, float in_, vec3 b) {
  float d = uYh - p.y, L = pow(d, .58) * 74., j = floor(L), dr = pow((j + .5) / 74., 1. / .58), Zr = uHc * uF / dr, px = fwidth(L);
  float u = X / (Zr * .055) + h1(int(j) * 7) * 40., w = .5 + .30 * sin(u * 2.1 + sin(u * .7) + uT * .25) , y = fract(L);
  float ln = smoothstep(.10 + px, .02, abs(y - w)) * smoothstep(.30, .62, sn(vec2(u * .23, j * 1.7)).r + .12);
  vec3 c = mix(mix(b, kQ1, .86), kQ2, clamp(.75 * exp(-in_ * 5.) + .24 * (sn(vec2(X / (Zr * .6), j * .05)).g - .3), 0., 1.));
  c = mix(c, kK0, ln * .52);
  float cap = smoothstep(.16 + px, .05, abs(y - w + .16)) * step(.80, h1(int(floor(u / 3.)) * 31 + int(j) * 7));
  c = mix(c, kP0, cap * .85);
  float lx = uMo.w * uNight > uSu.w ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w);
  return mix(c, mix(kO, kD0, .4), li * smoothstep(.030 + .20 * d, .012, abs(p.x - lx)) * step(.42, abs(y - w)) * .75);
}
vec3 soil(vec2 p) {
  vec2 q = FC + vec2(floor(uCam * 9.), 0.);
  float a = texture(uMd, q / 512. * .21 + .5).g - .5, b = texture(uMd, q / 512. * .6).g - .5;
  vec3 c = mix(kH, kN1, smoothstep(.0, .20, uYh - p.y)) * (1. + a * .30 + b * .15);
  return mix(c, mix(kS, kM, .55), chip(q * .8 + 30., .6) * .5);
}
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d, X = uCam + (XC - p.x) * Z / uF, lZ = log(Z);
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  if (uBay.y > 0.) b.r = max(b.r, .575 * smoothstep(uBay.y, uBay.y * .50, abs(p.x - uBay.x)));
  float shore = b.r > .02 ? 46. + 900. * smoothstep(.55, .12, b.r) + 18. * (sn(vec2(X / 120., .6)).g - .5) : 1e6;
  vec2 g = FC + vec2(floor(uCam * 9.), 0.);
  vec3 s = soil(p);
  if (Z > shore) {
    float e = (Z - shore) / (Z * .03 + 1.);
    vec3 w = waves(p, X, Z, log(Z / shore), s);
    w = worn(w, g, .7);
    return mix(w, kK0, smoothstep(1.1, .5, e) * .9);
  }
  // 地：一道道缓坡，坡沿勾一笔，底下晕一层石绿，化开了接下一道
  float H = lZ * 2.3 + sn(vec2(X / 460., lZ * .05)).r * 4.4 + .10 * sin(X / 37. + lZ * 3.), f = fract(H), w = fwidth(H);
  int L = int(floor(H));
  float r = h1(L * 13 + 5), t = 1. - f, nz = sn(vec2(X / (90. + 6. * float(L & 3)), float(L) * .37)).g;
  float D = exp(-t * mix(3.2, 6.5, r)) * smoothstep(.16, .55, nz + .10) * (1. - smoothstep(.07, .22, w));
  int i = r < .62 ? 0 : r < .80 ? 2 : r < .92 ? 1 : 3;
  vec3 c = mix(mix(s, pig(i, 0.), smoothstep(0., .3, D) * .7), pig(i, 1.), smoothstep(.08, 1., D) * .92);
  c = worn(c, g, .8);
  float press = smoothstep(.22, .5, sn(vec2(X / 23., float(L) * .61)).r + .05);
  return mix(c, kK0, smoothstep(.012 + w * 1.3, .004 + w * .3, 1. - f) * smoothstep(.11, .035, w) * press * .88);
}
`;
// 墙：g一块深一块浅 b哪儿先掉（名次） a日和月里的画
const plaster = (n = 512) => {
  let s = 31;
  const R = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0), s / 4294967296),
    lat = (c) => {
      const g = Float32Array.from({ length: c * c }, R),
        q = (t) => t * t * (3 - 2 * t);
      return (x, y) => {
        const u = ((x / n) * c) % c,
          v = ((y / n) * c) % c,
          i = Math.floor(u),
          j = Math.floor(v),
          a = q(u - i),
          b = q(v - j),
          G = (p, r) => g[((j + r) % c) * c + ((i + p) % c)];
        return (G(0, 0) * (1 - a) + G(1, 0) * a) * (1 - b) + (G(0, 1) * (1 - a) + G(1, 1) * a) * b;
      };
    },
    A = [4, 9, 19, 37, 80, 170].map(lat),
    h = new Float32Array(n * n),
    m = new Float32Array(n * n),
    d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = y * n + x;
      h[p] = A[2](x, y) * 0.45 + A[3](x, y) * 0.5 + A[4](x, y) * 0.5 + A[5](x, y) * 0.35;
      m[p] = A[0](x, y) * 0.45 + A[1](x, y) * 0.35 + A[2](x, y) * 0.2 + A[4](x, y) * 0.12;
    }
  const ix = new Uint32Array(n * n).map((_, i) => i).sort((a, b) => h[a] - h[b]);
  ix.forEach((p, i) => (d[p * 4 + 2] = Math.round((i / (n * n)) * 255)));
  const art = marks(n / 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = y * n + x;
      d[p * 4] = 128 + (R() - 0.5) * 120;
      d[p * 4 + 1] = Math.max(0, Math.min(255, 128 + (m[p] - 0.56) * 420));
      d[p * 4 + 3] = y < n / 4 && x < n / 2 ? art[(y * (n / 2) + x) * 4 + 3] : 0;
    }
  return { w: n, h: n, d };
};
// 日中的三足乌、月中的桂树玉兔，都是一百来笔的小画
function marks(t) {
  // 不用OffscreenCanvas：macOS 27的WebKit里，它的像素时常读不回来
  const c = Object.assign(document.createElement('canvas'), { width: t * 2, height: t }),
    x = c.getContext('2d', { willReadFrequently: true }),
    on = (i, f) => (x.save(), x.translate(t * (i + 0.5), t / 2), x.scale(t / 200, t / 200), f(), x.restore()),
    fill = (d) => x.fill(new Path2D(d)),
    line = (d, w) => ((x.lineWidth = w), x.stroke(new Path2D(d)));
  x.lineCap = x.lineJoin = 'round';
  on(0, () => {
    fill(
      'M-52-6C-40-22-22-26-6-22C2-40 14-52 28-50C36-49 40-43 40-37L56-32L40-28C38-14 30-4 26 6C22 22 6 34-12 32C-30 30-44 18-52-6Z',
    );
    fill('M-14-16C-30-44-52-58-78-60C-66-52-62-46-60-40C-70-42-78-40-84-36C-70-30-60-20-48-4Z');
    fill('M-46 2C-60 12-74 16-90 14C-80 22-68 24-58 22C-62 30-70 36-78 40C-58 42-38 32-28 20Z');
    line(
      'M-10 30L-14 58M-14 58L-26 64M-14 58L-4 66M4 30L6 60M6 60L-4 68M6 60L18 66M16 24L26 54M26 54L18 62M26 54L38 58',
      6,
    );
  });
  on(1, () => {
    line('M30 78C26 40 34 10 24-20C20-34 26-46 34-56M27 10C12 0 4-14 2-30M28 24C44 16 52 4 56-10', 7);
    for (const [a, b, r] of [
      [34, -62, 17],
      [12, -48, 15],
      [56, -44, 15],
      [-2, -30, 14],
      [60, -18, 14],
      [22, -30, 13],
      [44, -26, 12],
    ])
      (x.beginPath(), x.ellipse(a, b, r, r * 0.8, 0, 0, 7), x.fill());
    fill(
      'M-62 44C-60 26-44 16-28 20C-22 8-26-8-20-22C-14-24-12-10-14 2C-8-6-4-16 2-18C6-10-2 4-6 12C4 16 8 26 2 34C-4 40-14 40-18 44C-10 54-8 66-10 74L-24 74C-28 66-34 62-42 66C-46 70-44 74-44 76L-62 76C-68 66-66 52-62 44Z',
    );
    line('M14 40L14 76M4 76L26 76M14 28L14 40', 6);
  });
  return x.getImageData(0, 0, t * 2, t).data;
}
const LOOK = `
  int pi = int(texelFetch(uAt, ivec2((vR.xy + t * vR.zw) * vec2(textureSize(uAt, 0))), 0).b * 255.) / 32;
  vec3 c = pig(pi, m.g);
  if (pi == 7) c = mix(m.g > .91 ? mix(kP0, kD0, .35) : kZ3, vC.rgb, clamp(vC.a, 0., 1.)); // 灯笼白天是素绢，窗洞白天是黑的
  c = worn(c, fq * .62 + vec2(vK.y * 37., 0.), pi == 5 ? .5 : 1.);
  c = mix(c, kK0, m.r * .92);
`;

// 站台：地上铺莲花砖，外沿一溜花砖边，远处一道红栏杆
const STA =
  PRINT +
  `
${WALL}
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp;
uniform float uCov;
#define HF 1.72
#define ZB 19.5
float ed(float d, float w) { return smoothstep(w, -w, d); }
void main() {
  float ye = uYh - uF * HF / ZB, dy = uYh - v.y;
  vec3 c = kZ2;
  float a = 1.;
  vec2 g = gl_FragCoord.xy;
  if (v.y > ye) {
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float h = (v.y - ye) * ZB / uF, px = ZB / uF * fwidth(v.y) * .7, s = (X - uSt.x) / 1.7, f = abs(fract(s) - .5) * 1.7;
    int i = int(floor(s));
    float post = max(f - .85 + .13, 0.) , P = ed(.85 - .075 - f, px) * ed(h - 1.12, px), kn = ed(length(vec2(.85 - f, h - 1.19)) - .085, px);
    float r = max(ed(abs(h - .98) - .055, px), max(ed(abs(h - .60) - .035, px), ed(abs(h - .10) - .05, px)));
    float in_ = ed(f - .75, px) * ed(abs(h - .36) - .20, px);
    vec2 q = vec2((fract(s) - .5) * 1.7, h - .36);
    float w = abs(abs(q.x) - .375), x = min(abs(abs(q.x - sign(q.x) * .375) * .53 - abs(q.y)), min(abs(abs(q.x) - .02), 1.));
    vec3 pn = mix((i & 1) == 0 ? kP0 : (i & 2) == 0 ? mix(kB0, kB2, .5) : mix(kE0, kE2, .5), kZ2, ed(x - .016, px));
    c = mix(c, pn, in_ * (1. - max(P, r)));
    c = mix(c, kD1, kn * (1. - P));
    a = max(max(P, r), max(in_, kn));
    float ln = max(max(ed(abs(abs(h - .98) - .055) - .010, px), ed(abs(abs(h - .60) - .035) - .008, px)) * step(h, 1.06), ed(abs(.85 - .075 - f) - .010, px) * step(h, 1.13));
    c = mix(c, kK0, max(ln, ed(abs(length(vec2(.85 - f, h - 1.19)) - .085) - .012, px) * step(1.10, h)) * .8);
    if (a < .01) discard;
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float w = X - uSt.x;
    // 莲花砖：当中莲蓬，八瓣莲，一圈联珠，四角各四分之一朵
    vec2 q0 = vec2(w, Z - 8.75) / .94, q = fract(q0) - .5;
    ivec2 i = ivec2(floor(q0));
    float fw = max(length(dFdx(q0)), length(dFdy(q0))) * .8, r = length(q) * 2., an = atan(q.y, q.x), k = smoothstep(.42, .10, fw), pt = .70 * (.76 + .24 * sqrt(abs(cos(an * 4.))));
    float wr = h2(i) - .5, n = texture(uMd, g / 512. * .3).g - .5;
    c = mix(kU0, kU1, clamp(.26 + wr * .22 + n * .5 + smoothstep(14., 8.7, Z) * .22, 0., 1.));
    vec3 lo = mix(kU1, kU2, .30), hi = mix(kU0, kP0, .30);
    float pe = ed(r - pt, fw * 2.), sp = ed(abs(sin(an * 4.)) * r * .25 - .012, fw * 1.2) * step(.24, r);
    c = mix(c, hi, pe * .42 * k);
    c = mix(c, lo, max(max(ed(abs(r - pt) - .022, fw * 1.6), sp * pe), ed(abs(r - .22) - .022, fw * 1.6)) * .72 * k);
    c = mix(c, hi, ed(length(vec2((fract(an / 6.2832 * 22.) - .5) * .27 * r, r - .84)) - .050, fw * 1.4) * .55 * k);
    vec2 co = abs(q) - .5;
    float cr = length(co) * 2., ca = atan(co.y, co.x);
    c = mix(c, lo, ed(abs(cr - .30 * (.8 + .2 * abs(cos(ca * 4.)))) - .020, fw * 1.6) * .6 * k);
    c = mix(c, mix(kU1, kU2, .55), ed(.5 - max(abs(q.x), abs(q.y)) - .012, fw * .9) * mix(.35, .85, k));
    c = worn(c, g * .8, .5);
    // 外沿：一格石绿一格石青，白边
    if (Z < 8.75) {
      float e = (8.75 - Z) / .62, u = w / .46;
      int j = int(floor(u));
      vec2 b = vec2(abs(fract(u) - .5), e - .5);
      vec3 t = (j & 3) == 0 ? mix(kB0, kB2, .8) : (j & 3) == 1 ? mix(kZ0, kZ2, .85) : (j & 3) == 2 ? mix(kE0, kE2, .8) : mix(kJ0, kJ2, .8);
      float in_ = step(b.x, .40) * step(abs(b.y), .28);
      c = mix(kP1, t, in_);
      c = mix(c, kP0, step(b.x * .46 / .16 + abs(b.y) / .20, 1.));
      c = mix(c, kK0, max(step(.94, e) * 1., max(ed(abs(b.x - .40) - .025, fwidth(u)) * step(abs(b.y), .30), ed(abs(abs(b.y) - .28) - .03, fwidth(e)) * step(b.x, .42)) * .7));
      if (e > 1.) c = mix(kK0, kU2, .3);
    }
    float sh = exp(-pow((X - uSp.x - .5) / .95, 2.) - pow((Z - uSp.y + .10) / .20, 2.));
    c = mix(c, kU2, sh * .55 * uSp.w);
    vec2 l = vec2((X - uSt.z) / 2.6, (Z - 11.2) / 2.8);
    float L = exp(-dot(l, l) * .8) * uSt.w * uNight;
    c = mix(c, scr(c, cL * .55), L * .85);
  }
  o = vec4(c * a, a);
}
`;
// 隧道是一条画满千佛的甬道：一格一尊，四种颜色斜着轮，灯掠过去才看见
const FXC =
  PRINT +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
float ed(float d, float w) { return smoothstep(w, -w, d); }
vec3 hue(int i) { i = i & 3; return i == 0 ? mix(kB0, kB2, .75) : i == 1 ? kP1 : i == 2 ? mix(kE0, kE2, .75) : mix(kZ0, kZ2, .8); }
void main() {
  float Z = 3.3, X = (XC - v.x) * Z / uF, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * Z / uF + .62, px = Z / uF * fwidth(v.y) * .8; // 墙离得远，慢慢地过；灯就在窗边，一晃而过
  vec2 S = vec2(.36, .46), g = vec2(w, y) / S;
  ivec2 i = ivec2(floor(g));
  vec2 q = (fract(g) - vec2(.5, 0.)) * S;
  float ay = fract(g.y);
  // 一尊：背光、头、身、莲座、头上一顶小伞盖
  vec3 c = mix(kA1, kZ2, .5);
  int t = i.x + i.y * 2;
  float hd = length(q - vec2(0., .272)), bd = length((q - vec2(0., .150)) * vec2(.82, 1.));
  c = mix(c, hue(t + 1), ed(bd - .128, px));
  c = mix(c, kK0, ed(abs(bd - .128) - .003, px) * .7);
  c = mix(c, hue(t + 2), ed(hd - .078, px));
  c = mix(c, kP0, ed(abs(hd - .078) - .005, px));
  float ro = max(abs(q.x) - mix(.118, .048, smoothstep(.055, .225, q.y)), max(.055 - q.y, q.y - .228));
  c = mix(c, hue(t), ed(ro, px));
  c = mix(c, kK0, ed(abs(ro) - .0028, px) * .75);
  c = mix(c, kP0, ed(max(abs(q.x) - .020 * smoothstep(.12, .22, q.y) - .004, max(.150 - q.y, q.y - .228)), px) * .8);
  c = mix(c, kP0, ed(length((q - vec2(0., .268)) * vec2(1.12, 1.)) - .040, px));
  c = mix(c, kK0, max(ed(length((q - vec2(0., .300)) * vec2(1., 1.15)) - .036, px) * step(.290, q.y), ed(length(q - vec2(0., .338)) - .013, px)));
  float st = length((q - vec2(0., .040)) * vec2(.36, 1.)) - .034;
  c = mix(c, mix(kP0, kP1, .5 + .5 * sin(q.x * 160.)), ed(st, px));
  c = mix(c, hue(t + 3), ed(max(abs(q.x) - .062, abs(q.y - .392) - .014), px));
  c = mix(c, kP0, ed(min(abs(q.y - .455), abs(abs(q.x) - .18)) - .0035, px) * .8);
  c = mix(c, mix(kS, kM, .3), smoothstep(.80, .86, texture(uMd, vec2(w, y) * .9).b) * .35);
  float lx = (fract(w0 / 24.) - .5) * 24., bl = .16 + uSpd * 1.15, al = max(abs(lx) - bl, 0.), h = y - 1.52;
  float L = .20 + exp(-al * .30) / (1. + uSpd * .45), up = .5 * exp(-h * h * 1.1) + .5 * exp(-h * h * .18);
  c *= mix(vec3(.10, .11, .15), vec3(1.10, .94, .74), clamp(L * up * 1.15, 0., 1.));
  c = mix(c, cL, ed(length(vec2(max(abs(lx) - uSpd * .8, 0.), h) * vec2(1., 1.4)) - .055, px * 2.));
  c += cL * .30 * exp(-(al * al * 3. + h * h * 5.));
  c = mix(c, cF, clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.));
  o = vec4(c * in0, in0);
}
`;
// 祥云：铅白的底，沿着边晕一圈石青石绿，墨线勾一道，里头再跟一道细的
const XIA =
  PRINT +
  CAPS +
  `
in vec2 v;
out vec4 o;
void main() {
  float e, A, d = body(v, .012, e, A), px = uPx;
  o = vec4(0.);
  if (min(d, e) > .03) discard;
  float lb = abs(sin(v.x * 31. + sin(v.y * 40.) * .5));
  d -= .0052 * sqrt(lb) - .0026; // 边上一朵朵鼓出来
  float foot = smoothstep(uE.z - uE.w, uE.z, v.y), in_ = smoothstep(px * .8, -px * .8, d), so = mix(foot, 1., uSo);
  vec3 rim = mix(kB1, kE1, smoothstep(.35, .65, .5 + .5 * sin(v.x * 7. + v.y * 30.)));
  float n = texture(uMd, gl_FragCoord.xy / 512.).b;
  vec3 c = mix(mix(kP0, kP1, .25), rim, pow(smoothstep(-.0125, -.0004, d), 1.6) * .82);
  c = mix(c, rim * .72, smoothstep(px * 1.0, 0., abs(d + .0072) - px * .35) * .55 * smoothstep(.25, .6, lb));
  c = mix(c, kK0, smoothstep(px * 1.1, 0., abs(d) - px * .55) * .85);
  c = mix(c, kP0, 0.);
  float ie = smoothstep(px * .7, -px * .7, e), a = in_ * mix(so, 1., .0);
  vec3 t = mix(kP0, rim, smoothstep(-.004, .0, e));
  c = mix(mix(t, kK0, smoothstep(px, 0., abs(e) - px * .3) * .7), c, in_);
  a = max(a, ie * .95);
  a *= 1. - .5 * smoothstep(.955, .975, n) * (1. - so * .5);
  o = vec4(c * a, a) * A;
}
`;
// 站牌：石绿瓦的檐，红柱，一圈半团花的边
function sign(g, W, H, C) {
  const P = (d, f, w) => {
    const p = new Path2D(d);
    if (f) ((g.fillStyle = f), g.fill(p));
    if (w) ((g.strokeStyle = C.ink), (g.lineWidth = w), g.stroke(p));
  };
  for (const x of [170, W - 170]) {
    P(`M${x - 17} 440H${x + 17}V${H}H${x - 17}Z`, C.red, 5);
    for (const y of [520, 690]) P(`M${x - 21} ${y}h42v16h-42z`, C.gold, 4);
    for (const [a, c] of [
      [-26, C.two],
      [26, C.two],
      [0, C.five],
    ])
      P(
        `M${x + a - 20} ${H - 74}Q${x + a - 16} ${H - 24} ${x + a} ${H - 4}Q${x + a + 16} ${H - 24} ${x + a + 20} ${H - 74}Q${x + a} ${H - 92} ${x + a - 20} ${H - 74}Z`,
        c,
        4,
      );
  }
  P(`M46 86H${W - 46}V452H46Z`, C.red, 6);
  const n = 22,
    s = (W - 92 - 8) / n;
  for (let i = 0; i < n; i++)
    for (const [y, d] of [
      [104, 1],
      [434, -1],
    ]) {
      const x = 50 + (i + 0.5) * s,
        c = [C.two, C.five][i & 1],
        r = s * 0.44;
      for (let k = 0; k < 5; k++) {
        const a = (Math.PI * (k + 0.5)) / 5,
          X = x + Math.cos(a) * r * 0.72,
          Y = y + d * (Math.sin(a) * r * 0.72 - 13);
        (g.beginPath(),
          g.arc(X, Y, r * 0.34, 0, 7),
          (g.fillStyle = c),
          g.fill(),
          (g.strokeStyle = C.ink),
          (g.lineWidth = 1.6),
          g.stroke());
      }
      (g.beginPath(), g.arc(x, y - d * 12, r * 0.4, 0, 7), (g.fillStyle = C.gold), g.fill(), g.stroke());
    }
  P(`M74 132H${W - 74}V408H74Z`, C.base, 5);
  // 檐：两头翘起来
  P(`M6 62Q70 92 190 90H${W - 190}Q${W - 70} 92 ${W - 6} 62Q${W - 80} 60 ${W - 168} 26H168Q80 60 6 62Z`, C.two, 6);
  g.lineWidth = 2.4;
  for (let i = 1; i < 34; i++) {
    const u = i / 17 - 1,
      x0 = W / 2 + u * (W / 2 - 172),
      x1 = W / 2 + u * (W / 2 - 34);
    (g.beginPath(),
      g.moveTo(x0, 28),
      g.quadraticCurveTo(x0 + (x1 - x0) * 0.4, 58, x1, 88 - 22 * Math.abs(u) ** 7),
      g.stroke());
  }
  P(`M150 28H${W - 150}V10H150Z`, C.five, 5);
  for (const [x, d] of [
    [150, 1],
    [W - 150, -1],
  ])
    P(
      `M${x + 16 * d} 28C${x - 20 * d} 30 ${x - 40 * d} 12 ${x - 30 * d} -2C${x - 12 * d} -2 ${x - 16 * d} 10 ${x + 4 * d} 8Z`,
      C.five,
      5,
    );
  return {
    y: [228, 318, 350, 380],
    x: 104,
    fs: 132,
    dot: (g, x, y) => {
      for (let k = 0; k < 6; k++)
        ((g.fillStyle = C.red),
          g.beginPath(),
          g.ellipse(x + Math.cos(k * 1.047) * 11, y + Math.sin(k * 1.047) * 11, 8, 6, k * 1.047, 0, 7),
          g.fill());
      ((g.fillStyle = C.gold), g.beginPath(), g.arc(x, y, 7, 0, 7), g.fill());
    },
  };
}
export default {
  id: 'china',
  name: '中国',
  route: '河西走廊',
  art: '壁画',
  base: 'art/china/',
  view: { hz: 0.3 },
  map,
  palette,
  sign,
  dry: new Set(),
  medium: () => plaster(),
  season: () => 'autumn',
  houses: ['dian', 'ting', 'lou'],
  trees: ['shu1', 'shu2', 'shu3'],
  beak: [-0.462, -0.095], // 飞天的手
  shaders: {
    FS_BG: FS_BG({ sky, hill, ground, far: [0.262, 1.886], near: [0.1, 1.536], fuji: [0.3633, 1.02] })
      .replace('vec2 PX, PY;', 'vec2 PX, PY, UV;')
      .replace(
        '  if (q <= .002 || q >= .998) return vec4(0.);',
        '  UV = vec2(u, q);\n  if (q <= .002 || q >= .998) return vec4(0.);',
      ),
    FS_SPR: FS_SPR('return 0.;', LOOK, '', WALL, {
      sign: ['mix(kP0, kP1, .5)', 'mix(kB0, kB2, .85)', 'kZ2', 'kD1', 'mix(kE0, kE2, .85)'],
      dot: 0.12,
    }),
    FS_STA: STA,
    FS_FX: FXC,
    FS_WX,
    FS_XIA: XIA,
    FS_ROW,
    FS_POST: FS_POST(),
  },
  // 会话完成、提交：天雨花
  bloom(S) {
    for (let i = 0; i < 3; i++)
      S.fw.push({
        t0: S.t + i * 0.7,
        px: 0.2 + i * 0.26 + Math.random() * 0.12,
        y: 0.21 + Math.random() * 0.05,
        s: 1e3 * Math.random(),
        n: 26,
        r: 0.2,
        w: 0.95,
        life: 8.5,
        sp: ['hua1', 'hua2', 'hua3', 'hua4', 'hua1'],
      });
    return true;
  },
  // 河：近处一片荷，水上露台，羊皮筏子和唐船，江心一座塔
  coast({ a, R, put }) {
    const rr = (p, q) => p + (q - p) * R();
    for (let i = 0; i < 5; i++)
      put('isle' + (1 + (i & 1)), a + 330 + i * 420 + rr(0, 200), rr(300, 560), { fl: R() < 0.5, sc: rr(0.9, 1.5) });
    put('torii', a + 430, 132, { sc: 1.2, y: 0.4 });
    for (let i = 0; i < 8; i++)
      put(i % 3 === 0 ? 'boat' : 'sail', a + 250 + i * 270 + rr(0, 160), i % 3 === 0 ? rr(78, 120) : rr(110, 240), {
        fl: R() < 0.5,
        bob: R() * 6,
        sc: i % 3 === 0 ? 1.9 : 1.35,
      });
    for (let i = 0; i < 40; i++)
      put('lian' + (1 + (i & 1)), a + 150 + i * 52 + rr(0, 44), rr(54, 92), { fl: R() < 0.5, sc: rr(2, 3) });
    put('light', a + 1050, 380, { sc: 1.5, y: 0 });
  },
  world({ L, a, R, rr, put, B, CH, bio }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      shu = (x, z, p) => put(pk(['shu1', 'shu2', 'shu3', 'shu1']), x, z, { fl: R() < 0.5, sc: rr(0.85, 1.2), ...p });
    if (L === 0) {
      if (R() < 0.3)
        put(pk(['fei1', 'fei2', 'fei3']), a + R() * CH, 872, {
          y: rr(195, 262),
          nf: 1,
          sc: rr(0.24, 0.31),
          fl: R() < 0.35,
        });
      if (R() < 0.5)
        put('yun' + (1 + Math.floor(R() * 3)), a + R() * CH, 874, { y: rr(150, 330), nf: 1, sc: rr(0.2, 0.32) });
    } else if (L === 1) {
      const r = R();
      if (r < 0.22) put('cheng', a + rr(40, 200), rr(250, 300), { hs: 1, sd: 0.2, sc: 1.9 });
      else if (r < 0.42) put('feng', a + rr(40, 200), rr(240, 330), { hs: 1, sd: 0.1, sc: rr(2, 2.6) });
      else if (r < 0.55) put('ta', a + rr(40, 200), rr(240, 320), { hs: 1, sd: 0.1, sc: rr(1.9, 2.4) });
      for (let i = 0; i < 4; i++) if (R() < 0.7) shu(a + R() * CH, rr(230, 330), { sc: rr(1.6, 2.2) });
    } else if (L === 2) {
      if (B.t > 0.2 && R() < 0.8) {
        const x = a + rr(50, 180),
          z = rr(128, 160);
        put(pk(['dian', 'dian', 'lou']), x, z, { hs: 1, sd: R() * 0.5, sc: 1.5 });
        if (R() < 0.6) put('ting', x + (R() < 0.5 ? -26 : 26), z - 6, { hs: 1, sd: R() * 0.5, sc: 1.35 });
        for (let i = 0; i < 4; i++) shu(x + rr(-34, 34), z + rr(4, 16), { sc: rr(1.3, 1.8) });
        put('fan', x + rr(-14, -10), z - 14, { sc: 1.5 });
      } else if (R() < 0.35) put(pk(['ta', 'ting', 'feng']), a + R() * CH, rr(140, 190), { hs: 1, sd: 0.2, sc: 1.6 });
      if (B.f > 0.1) for (let i = 0; i < 5; i++) shu(a + R() * CH, rr(125, 190), { sc: rr(1.4, 2) });
      else for (let i = 0; i < 2; i++) shu(a + R() * CH, rr(125, 190), { sc: rr(1.3, 1.8) });
    } else if (L === 3) {
      const x = a + rr(30, 90),
        z = rr(64, 78),
        r = R();
      if (r < 0.2) {
        // 驮经的一队：牵象的走在前头，白象，再是骑马的
        const k = 2.5;
        (put('ren2', x + 11.5, z, { sc: k }),
          put('xiang', x, z, { sc: k }),
          put('ren1', x - 10, z, { sc: k }),
          put('ma1', x - 19, z + 1, { sc: k * 0.92 }),
          put('ma2', x - 30, z, { sc: k * 0.92 }));
      } else if (r < 0.46) {
        // 驼队：举幡的打头，三五匹一串
        const k = 2.5,
          n = 3 + Math.floor(R() * 2);
        put('hu3', x + 10, z, { sc: k });
        for (let i = 0; i < n; i++)
          (put('tuo' + (1 + (i % 3)), x - i * 8.4, z + (i % 2) * 0.6, { sc: k }),
            i % 2 && put('hu' + (1 + (i & 1)), x - i * 8.4 + 4.6, z - 0.5, { sc: k }));
      } else if (r < 0.6) put('lu', a + R() * CH, rr(60, 78), { sc: 2.6, fl: R() < 0.5 });
      for (let i = 0; i < 2; i++) shu(a + R() * CH, rr(84, 112), { sc: rr(1.1, 1.5) });
    } else if (L === 4) {
      for (let i = 0; i < 7; i++)
        put(R() < 0.6 ? 'cao1' : 'cao2', a + R() * CH, rr(24, 56), { fl: R() < 0.5, sc: rr(0.9, 1.7) });
      if (R() < 0.12) put('lu', a + R() * CH, rr(40, 52), { sc: 1.9, fl: R() < 0.5 });
    } else if (L === 5) {
      for (let i = 0; i < 3; i++)
        if (R() < 0.5) put(R() < 0.6 ? 'cao1' : 'cao2', a + R() * CH, rr(19, 27), { fl: R() < 0.5, sc: rr(0.9, 1.3) });
    }
  },
};
