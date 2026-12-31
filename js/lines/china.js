// 中国 · 合福高铁，合肥到福州 · 新安画派的山水。车过徽州、黄山、武夷山，这一带的画家画自己家门口的山：
// 几笔干墨勾出来，天和水都空着，云从山腰里穿过去。石青石绿只在山头点一点，全画最暖的颜色是夜里的鱼灯
import { PRINT, CAPS, KEYS, FS_BG, FS_SPR, FS_WX_, FS_ROW_, FS_POST, inks, grain, LITTER, dip } from './print.js';
import { QUAY } from '../shaders.js';
import map from './china.map.js';
// T天顶 M天 H天边 F云气 N0题字的云 N1天上那层淡墨；Z0山石的底 K0墨 A1赭 B1石绿 E1石青 D1朱砂 Z3灯里透出来的朱砂
// Q0水 Q1近处的水；J0地 J1田 J2草；U青石板，U2也是云上的字；Z1叶子 Z2没点亮的灯纸；O日月 L灯火 X金屑
const TIME = {
  night: `T:0d1d29 M:1b3847 H:466c7b F:6d8f9c N0:c4d2d1 N1:0a151e X:d9b878 S:c9d6d4 K0:0a141b L:ffbf66 O:f6efd8
    Z0:8faab1 A0:9a927c A1:6f6a58 A2:3c3c36 B0:6ba39b B1:2b716d B2:17423f E0:6d9cbb E1:1f5a8c E2:123a5e D0:d8543a D1:a63a28 D2:6a2319
    P0:b9c8c8 P1:96abaf P2:47626c Q0:5f808d Q1:274755 Q2:142c39 J0:4f6d79 J1:4f6d74 J2:1d333b U0:7f949a U1:465d67 U2:0c161d Z2:ffd08a Z3:ef5a32`,
  blue: `T:43536b M:8d8d9f H:e2bfa8 F:d6cbc0 N0:efe7da N1:4d5a74 X:ecd6a6 S:e2ddd2 K0:141d24 L:ffc977 O:f3e6c9
    Z0:c3c8c2 A0:c9ac86 A1:a28566 A2:5c4c3e B0:86b3a4 B1:3f7f77 B2:20504c E0:82adc4 E1:2a6898 E2:17456c D0:dc5f40 D1:b03c28 D2:74261a
    P0:dddcd2 P1:c0c5c1 P2:6c7c81 Q0:c4c4bb Q1:8a9da1 Q2:4a6672 J0:b3b4a8 J1:a5a08a J2:505f60 U0:b7bbb6 U1:76868d U2:162026 Z2:ffe0aa Z3:e8532f`,
  gold: `T:b8959a M:e5b996 H:f8dfb6 F:faead0 N0:fcf3e2 N1:a28380 X:f4e0ae S:f6e4cc K0:261e22 L:ffd28a O:d64c2c
    Z0:f5e4c8 A0:e6bd86 A1:c98f56 A2:7a5238 B0:9cbfa4 B1:558d7c B2:2c5a50 E0:93b2c6 E1:356c98 E2:1f4a70 D0:e06444 D1:b8381f D2:7c2415
    P0:f8ecd6 P1:eedabc P2:a08c7e Q0:fae9cb Q1:dcbb9c Q2:948f92 J0:f4e2c2 J1:e8c997 J2:94796a U0:e2cfb6 U1:ab9486 U2:2a2023 Z2:fae6ba Z3:e2512d`,
  day: `T:e4dfd2 M:eee9dc H:f5f0e4 F:f9f5ec N0:fbf8f0 N1:c3c8c2 X:e9dcb4 S:efe7da K0:20272b L:ffd592 O:d5583a
    Z0:f3eee0 A0:e0bd8c A1:c69c6c A2:705a48 B0:a9cbb4 B1:5f9f8a B2:2e6658 E0:9dc0d2 E1:3b78a6 E2:215078 D0:df6648 D1:b83b28 D2:7f2a1c
    P0:f5f1e5 P1:e7e1d1 P2:9b9c95 Q0:f4f0e4 Q1:c2d0cb Q2:86a5a8 J0:f0e9da J1:e6d9bc J2:8f9080 U0:dbd8ce U1:aaaca7 U2:252c30 Z2:f4e3ba Z3:e0522f`,
};
// 四季各调一副颜色：春天杏花、新柳、油菜花；夏天青山深绿，水里开着荷；秋天满山乌桕和银杏，稻子黄了；
// 冬天下雪，画雪景的老办法是借地为雪：天和水用淡墨烘暗，山和屋顶空着不画，空的地方就是雪
// R花（春杏、夏荷、秋银杏、冬梅）S叶（新柳、荷叶、红叶）
const YEAR = {
  winter: [
    `S:d5e2e6 T:0c1822 M:1a303d H:47636f F:7d969f Z0:c9d7da Z1:4a6a70 J0:adc0c7 J1:9cb1b9 J2:3a525d B0:9dbcbc B1:55828a B2:25505a E0:a3bfcd E1:4f7c98 E2:1f435e P0:d3dfe1 P1:b1c1c7 Q0:4a6572 Q1:1c3643 Q2:102430 U0:b0c2c9 U1:6a828e R0:f0b8ae R1:c8402c R2:7a2620 R3:2a1518`,
    `S:eceef0 T:3b4a5e M:7a8492 H:c9bab4 F:cfccc8 Z0:e2e2de Z1:6f8a8c J0:d6d8d8 J1:c6cacc J2:5e6e76 B0:b0c6c4 B1:6a908f B2:35605f E0:aac2ce E1:577f9a E2:2a4c68 P0:ececea P1:cdd2d2 Q0:a3adb2 Q1:6c7f8a Q2:3c5461 U0:ccd2d4 U1:84939b R0:f6c8bc R1:d24a34 R2:84302a R3:3a1c20`,
    `S:fdf4e8 T:94908f M:c8b3a4 H:eed6ba F:efe3d2 Z0:fbf3e4 Z1:8fa196 J0:f6ecdc J1:e9dfd0 J2:948a80 B0:c4d2c4 B1:85a69a B2:476c64 E0:bccdd4 E1:7497ac E2:3c5c74 P0:fcf4e6 P1:ebdfd0 Q0:d6c6b6 Q1:b09e98 Q2:7d767c U0:ece0d0 U1:b3a49a R0:f8ccba R1:dc4c30 R2:8c3228 R3:42201e`,
    `S:fdfdfc T:adb6b7 M:c3cac8 H:d9dcd7 F:eceeea N1:8f9c9f Z0:fdfcf8 Z1:8ea69c J0:fcfbf7 J1:eff1ee J2:8b979b B0:c8d8d1 B1:8fada5 B2:4a6b66 E0:c0d2dc E1:7c9db3 E2:3f6079 P0:fdfcf8 P1:eceeea Q0:cbd2d2 Q1:9fadb1 Q2:72858b U0:eff1ef U1:bbc3c3 R0:f8c8bc R1:d8432c R2:8a2c22 R3:3c2020`,
  ],
  spring: [
    `Z1:4d8076 J0:52727a J1:8f9440 B0:7ab59c B1:357c72 R0:d6bcc2 R1:a07a86 R2:654c5c R3:20202a S0:7ea888 S1:447a6c S2:22504c S3:12262a`,
    `Z1:8fae7c J1:d8bc4a B0:93bf9c B1:4c8c78 R0:f8dcd4 R1:e6aeb0 R2:b4727e R3:50303a S0:c8cc92 S1:8cae78 S2:56836a S3:24403c`,
    `Z1:a8bd6c J1:f4c83c J0:eee2b4 B0:a8cba0 B1:62987a R0:fde6d8 R1:f4b4aa R2:cc7678 R3:5e3438 S0:dcd888 S1:a4b864 S2:648c58 S3:2c4638`,
    `T:e5e5d8 M:efeddf H:f8f5e6 F:fcfaf0 Z0:f4f3e4 Z1:8dc27e J0:e4eac6 J1:f7d43a J2:789a70 B0:b2dcac B1:6cb386 B2:327058 R0:fce8e5 R1:f2b6bc R2:d47888 R3:5e3840 S0:d2e59a S1:9fca70 S2:619c62 S3:2c5044`,
  ],
  summer: [
    `Z1:22564e J0:3f6260 J1:2f6a5a B0:58a08c B1:1f665c B2:103c3a E0:5f90b0 E1:1a5080 R0:e0bcc4 R1:a8707e R2:68424e R3:1c1a22 S0:6c9c88 S1:2f6c60 S2:174842 S3:0c2426`,
    `Z1:44796a J1:6f9a72 J0:a6b698 B0:76aa94 B1:347668 B2:184a44 E1:235f8c R0:f8dcd8 R1:e6a0a8 R2:b85e70 R3:4c2834 S0:a4bc9c S1:5c8c76 S2:2f6054 S3:18362f`,
    `Z1:5e8c60 J1:9cb468 J0:e2dcae B0:8cb896 B1:478870 B2:245648 E1:2e6592 R0:fde2d6 R1:f4a6a2 R2:d2626c R3:5c2a30 S0:c2cc90 S1:7ca06c S2:41705a S3:22423a`,
    `T:e0e2d6 M:eaebdf H:f5f4e8 F:f9f9ef Z1:3c8068 J0:d8e6c4 J1:92c288 J2:4c8264 B0:92c6a4 B1:42937a B2:1c5a4e E0:8cb8cc E1:2f7099 E2:1b4a70 R0:fde6e6 R1:f3a6b4 R2:d9667e R3:5c2e3c S0:acd2ae S1:62a386 S2:2e6e5e S3:18443c`,
  ],
  autumn: [
    `Z1:8c5240 J0:5c6b68 J1:968046 B0:8ba28e B1:4e6e62 R0:d8b46c R1:9e7440 R2:5c4632 R3:1e1a1c S0:c47050 S1:8e4032 S2:52282a S3:1a1216`,
    `Z1:c06a48 J0:c0ae94 J1:d0a458 B0:adb48c B1:6e8066 R0:fbdc88 R1:e0a648 R2:986434 R3:402824 S0:ec8c64 S1:c04a34 S2:742a28 S3:301618`,
    `Z1:d86a38 J0:f4e0b4 J1:ecb648 B0:bcbe8c B1:809064 B2:485a48 R0:fde08a R1:eeae3a R2:ac6a2a R3:462a1c S0:f89462 S1:d64c2c S2:862c22 S3:381614`,
    `T:e9e0cc M:f0e7d4 H:f8f0de F:fbf4e6 Z0:f5eedc Z1:d25c34 J0:f1e3c0 J1:eec358 J2:9a8850 B0:cdc99c B1:91a078 B2:52644c A0:e8b878 A1:cf8a4c R0:f9dc80 R1:e8b03e R2:b2742c R3:4a3020 S0:f29064 S1:d44c2e S2:8c2c22 S3:3a1a16`,
  ],
};
const palette = inks(
  Object.fromEntries(
    Object.entries(YEAR).map(([s, v]) => [
      s,
      Object.fromEntries(Object.keys(TIME).map((t, i) => [t, `${TIME[t]} ${v[i]}`])),
    ]),
  ),
);
// 江的走法：着色器里画水，下面摆船、摆柳树，用的是同一条
const JIANG = ['74.', 92, 26, 12, 22],
  jiang = (sn, x) => [
    74 + (sn(x / 1280, 0.41)[0] - 0.5) * 92 + (sn(x / 320, 0.23)[1] - 0.5) * 26,
    12 + 22 * sn(x / 640, 0.77)[1],
  ];
// 绢：经纬线极细；颜料是磨碎的石头，铺开来一粒一粒
const SILK = `
float weave(vec2 f) { return texture(uMd, f / 512.).b - .5; }
vec3 stone(float u) { return u < .5 ? mix(kA1, kB1, u * 2.) : mix(kB1, kE1, u * 2. - 1.); }
float fog(vec2 q) { return sn(q).r * .56 + sn(q * 2. + vec2(.37, .11)).g * .29 + sn(q * 4. + vec2(.71, .53)).b * .15; }
// 江：一直跟着铁路走，时远时近，时宽时窄。x离得多远 y半边多宽
vec2 jiang(float X) { return vec2(${JIANG[0]} + (sn(vec2(X / 1280., .41)).r - .5) * ${JIANG[1]}. + (sn(vec2(X / 320., .23)).g - .5) * ${JIANG[2]}., ${JIANG[3]}. + ${JIANG[4]}. * sn(vec2(X / 640., .77)).g); }
// 这一处是地还是水：江之外，还有长长几道沙洲
float land(float X, float Z, float t, float f, float s) {
  float l = log(Z);
  // 横竖都带一点斜，岸才弯得自然，不会齐齐地断在一条直线上
  float n = sn(vec2(X / 1280. + l * .05, l * .19 + .10)).r * .58 + sn(vec2(X / 320. + l * .23, l * .42 + .55 + X / 2560.)).g * .30 + sn(vec2(X / 160. - l * .37, l * .85 + X / 1280.)).b * .12;
  n += -.525 + .15 * max(t, f * .8) - .10 * smoothstep(260., 900., Z);
  vec2 j = jiang(X);
  float r = (Z - j.x) / j.y;
  n = max(n, mix(-1., .04, smoothstep(2.3, 1.8, r) * step(0., r))); // 对岸总有一道堤，人和树才站得住
  n = mix(n, -.15, smoothstep(1.22, .96, abs(r)));
  return n - 1.4 * s;
}
`;
const sky = `
${SILK}
vec3 sky(vec2 p, float hid) {
  float h = (p.y - uYh) / (uA - uYh);
  vec3 c = h < .40 ? mix(cH, cM, smoothstep(-.02, .40, h)) : mix(cM, cT, smoothstep(.40, 1.06, h));
  // 天上只扫一两道淡墨，慢慢地挪
  float w = fog(vec2(p.x * .42 + uScr.z * 3., p.y * 1.25 + .2));
  c = mix(c, kN1, smoothstep(.52, .84, w) * smoothstep(.16, .60, h) * .26);
  if (uMo.w > .004 && uNight > .02) {
    // 月亮是空出来的一块白，天色染到它边上为止；外头一圈晕
    float d = length(p - uMo.xy), R = .034, e = uPix.x * 1.4, k = uMo.w * smoothstep(0., .5, uNight) * (1. - hid);
    c = mix(c, kN1, exp(-pow((d - .074) / .046, 2.)) * .30 * k);
    c = mix(c, mix(cH, kF, .6), exp(-pow((d - .112) / .012, 2.)) * .30 * k);
    c = mix(c, mix(cM, kF, .75), exp(-pow(max(d - R, 0.) / .020, 1.2)) * .55 * k);
    vec2 m = (p - uMo.xy) / R;
    float ph = uMo.z, lim = cos(ph * 6.2832) * sqrt(max(0., 1. - m.y * m.y)), lit = ph < .5 ? smoothstep(-.05, .05, m.x - lim) : smoothstep(-.05, .05, -m.x - lim);
    vec3 o = mix(mix(cM, kF, .42), vec3(.965, .937, .850) * (1. - .10 * smoothstep(.35, .75, sn(m * .035 + .3).r)), lit);
    c = mix(c, o, smoothstep(R + e, R - e, d) * k);
  }
  if (uSu.w > .004) {
    // 日头像一方圆印，朱砂按上去的，边上吃得不匀
    float d = length(p - uSu.xy) / (uSu.z * .92), n = texture(uMd, FC / 512. * .7).a - .5;
    c = mix(c, mix(kO, cH, .5), exp(-max(d - 1., 0.) * 2.6) * .30 * uSu.w * (1. - hid));
    c = mix(c, kO, smoothstep(1.02 + n * .05, .97 + n * .05, d) * uSu.w * (1. - hid) * (.92 + n * .22));
  }
  if (uStar > .01 && hid < .99) { // 洒金：夜里纸上星星点点几片金屑
    float a = 0.;
    for (int k = 0; k < 2; k++) {
      float s = k == 0 ? .030 : .052;
      vec2 q = (p + vec2(uScr.z * .8, 0.)) / s;
      ivec2 i = ivec2(floor(q));
      float r = h2(i + k * 71);
      if (r > .20) continue;
      vec2 f = (fract(q) - .2 - .6 * vec2(h2(i + 91), h2(i + 13))) * s;
      float an = r * 90., R = (k == 0 ? .0009 : .0015) * (.6 + .8 * h2(i + 7));
      f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
      a = max(a, smoothstep(R + uPix.x * .7, R - uPix.x * .3, max(abs(f.x), abs(f.y) * 1.5)) * (.45 + .45 * sin(uT * (.4 + r * 4.) + r * 60.)));
    }
    c = mix(c, kX, a * uStar * smoothstep(.12, .4, h) * (1. - hid) * .85);
  }
  return c;
}
`;
const hill = `
vec3 rock(vec4 s, float ink) {
  float n = texture(uMd, FC / 512.).a - .5;
  vec3 c = mix(kZ0, stone(s.b), clamp(s.g * (.96 + n * .34), 0., 1.) * (1. - .52 * uDong)); // 雪压住了山头的颜色
  return mix(c, kK0, s.r * ink * (1. - .22 * uDong));
}
// 坡上的点子：春天一丛丛的花，秋天红的黄的树，都是笔尖点上去的
vec3 dabs(vec3 c, float h, vec4 s) {
  if (uSn.y + uSn.z < .5 || s.a < .5) return c;
  for (int k = 0; k < 3; k++) {
    float cw = k == 0 ? 210. : k == 1 ? 173. : 139., cy = k == 0 ? .0081 : k == 1 ? .0094 : .0118; // 一圈正好整数格，接头才看不出来
    vec2 g = vec2(hu * cw, h / cy + float(k) * .5);
    ivec2 i = ivec2(floor(g));
    i.x = i.x % int(cw);
    float r = h2(i + k * 733), pa = sn(vec2(hu * 6., h * 3.1 + .2)).r * .66 + sn(vec2(hu * 19., h * 11.)).g * .34, on = smoothstep(.45, .60, pa) * smoothstep(.002, .016, h);
    if (r > on * .74) continue;
    vec2 e = (fract(g) - .5 - .44 * (vec2(h2(i + 5), h2(i + 9)) - .5)) * vec2(1.886 / cw, cy);
    float an = r * 40., R = (.0011 + .0011 * fract(r * 57.)) * (1. + .22 * float(k)), n = sn(vec2(hu * 60., h * 40.)).g;
    e = mat2(cos(an), -sin(an), sin(an), cos(an)) * e * vec2(1., 1.45);
    float d = length(e) - R * (.8 + .5 * n), w = uPix.x * 1.1, f = fract(r * 371.);
    vec3 l = uSn.y > .5 ? (f < .62 ? kR1 : f < .84 ? kR0 : kS1) : f < .56 ? kS1 : f < .76 ? kS0 : kR1;
    c = mix(c, l, smoothstep(w, -w, d) * (.62 + .30 * fract(r * 91.)));
  }
  return c;
}
// 云气：贴着山脚漫上来，慢慢地走。i 0远山前 1主峰前 2近丘前
vec3 veil(vec3 c, vec2 p, int i) {
  float h = (p.y - uYh) / uMt;
  if (h > .34) return c;
  float n = fog(vec2(i == 0 ? p.x * .5302 - uScr.x + uT * .0009 : i == 1 ? p.x * 1.0604 - uScr.x * 2. + uT * .0013 : p.x * .5302 - uScr.y + uT * .0016, h * 2.1 - uT * .0006 + float(i) * .27)) - .5;
  float top = (i == 0 ? .042 : i == 1 ? .040 : .016) + uRainy * .06, k = smoothstep(top + .055, top - .050, h + n * (i == 2 ? .09 : .23)) * (i == 0 ? .74 : i == 1 ? .86 : .90);
  return mix(c, cF, k);
}
vec3 peak(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, rock(s, .94), s.a * (1. - .12 * smoothstep(.5, .0, q))); }
vec3 land(vec3 c, vec4 s, vec2 p, float q, vec2 g) { return mix(c, rock(s, 1.), s.a); }
vec3 slope(vec3 c, vec4 s, vec2 p, float q, vec2 g) {
  // 梯田里也种着东西：春天油菜，秋天稻子
  vec3 m = rock(s, .96);
  m = mix(m, kJ1, smoothstep(.40, .60, s.b) * smoothstep(.72, .60, s.b) * s.g * mix(.0, .72, max(uSn.y, uSn.z)));
  return mix(c, dabs(m, (p.y - uYh) / uMt, s), s.a);
}
`;
// 夏天的荷：叶子是一笔横扫，墨色里带绿，边上淡、心里深；花苞从叶子中间挑出来
const ground = `
vec3 lotus(vec3 c, vec2 p, float l, float n) {
  float d = uYh - p.y, near = smoothstep(-.02, -.06, n);
  if (near < .02) return c;
  for (int k = 1; k >= -2; k--) { // 远的先画，近的压在前面；花茎高，近两行的都要看
    float R = 11., jr = floor(l * R) + float(k), lj = (jr + .5) / R, Zj = exp(lj), dj = uHc * uF / uLq.w / Zj, y = d / dj - 1.;
    if (y < -.172 || y > .078) continue;
    float s = Zj * .052, x0 = h1(int(jr) * 31) * 7., q = (uCam + (XC - p.x) * Zj / uF) / s + x0;
    ivec2 i = ivec2(int(floor(q)), int(jr));
    float r = h2(i), Xc = (floor(q) + .5 - x0) * s; // 这儿长不长，问的是这一棵的正中，一片叶子才不会给切掉一截
    if (r > .92 * smoothstep(.50, .62, sn(vec2(Xc / 300. + .2, lj * .55)).r * .7 + sn(vec2(Xc / 90., lj * 1.6)).g * .3)) continue;
    vec2 e = vec2(fract(q) - .5 - (h2(i + 7) - .5) * .20, y * 6.8 + (h2(i + 3) - .5) * .28);
    float rx = .25 + .14 * fract(r * 31.), ry = rx * mix(.62, .95, fract(r * 17.)), a = atan(e.y / ry, e.x / rx), t = length(e / vec2(rx, ry)) + .05 * sin(a * 5. + r * 40.), wq = uPix.x / uF * 19.2, w = wq / rx * 1.2;
    float on = smoothstep(1. + w, 1. - w, t), v = smoothstep(.16, .02, abs(sin(a * 4.5 + r * 9.))) * smoothstep(.15, .4, t);
    vec3 g = mix(kS2, kS0, smoothstep(.0, 1.05, t) * .75 + .22 * sn(vec2(q * .3, jr * .7)).r);
    g = mix(g, kK0, v * .20);
    c = mix(c, g, on * near * (.70 + .25 * fract(r * 77.)));
    if (fract(r * 211.) < .34) { // 花
      vec2 f = (e - vec2((fract(r * 91.) - .5) * .3, -.62)) / vec2(.115, .21);
      float u = length(f * vec2(1., 1. + .30 * max(f.y, -1.4))), k2 = wq / .115;
      c = mix(c, kK0, smoothstep(.014 + k2 * .05, .0, abs(e.x - (fract(r * 91.) - .5) * .3)) * step(-.52, e.y) * step(e.y, -.05) * .55 * near);
      c = mix(c, mix(kR0, kR1, smoothstep(.35, -.9, f.y) + .35 * step(.6, abs(f.x))), smoothstep(1. + k2, 1. - k2, u) * .95 * near);
    }
  }
  return c;
}
vec3 ground(vec2 p) {
  float d = max(uYh - p.y, 1e-4), Z = uHc * uF / d / uLq.w, X = uCam + (XC - p.x) * Z / uF, l = log(Z);
  vec4 b = texture(uBio, vec2((X - uBx.x) * uBx.y, .5));
  if (uBay.y > 0.) b.r = max(b.r, .8 * smoothstep(uBay.y, uBay.y * .5, abs(p.x - uBay.x)));
  float n = land(X, Z, b.g, b.b, b.r);
  if (uLq.x > .5) n = -shoal(p.x, d);
  float w = max(fwidth(n), 1e-4), in_ = smoothstep(-w * .7, w * .7, n);
  float far = smoothstep(.052, .004, d);
  // 水：空着。山和天淡淡地映进去，被风揉开；几笔水纹
  vec3 c = mix(kQ0, kQ1, smoothstep(.0, .30, d) * .55 + .30 * smoothstep(.42, .75, fog(vec2(X / 1280. + .2, l * .31))));
  if (in_ < .99) {
    float rp = (sn(vec2(X / 160. , l * 1.9 - uT * .010)).r - .5) * (.004 + d * .085) + (sn(vec2(X / 40., l * 6. + uT * .016)).g - .5) * d * .05;
    vec3 r = back(vec2(p.x + rp, uYh + d * 1.02 + rp * .4));
    c = mix(c, mix(r, kQ1, .10), (.72 - 1.35 * d) * (1. - .55 * smoothstep(.50, .66, sn(vec2(X / 320., l * 3.1 - uT * .004)).b)));
    float L = pow(d, .60) * 58., j = floor(L), px = fwidth(L), dr = pow((j + .5) / 58., 1. / .60), Zr = uHc * uF / dr, u = X / (Zr * .10) + h1(int(j) * 7) * 40.;
    float y = fract(L) - .5 - .22 * sin(u * 1.7 + sin(u * .6) + uT * .22), pr = smoothstep(.60, .74, sn(vec2(u * .115, j * .37)).r) * step(h1(int(j) * 13), .62);
    c = mix(c, kK0, smoothstep(.050 + px, .010, abs(y)) * pr * .46 * (1. - far) * smoothstep(1.4, .5, px));
    bool yue = uMo.w * uNight > uSu.w;
    float lx = yue ? uMo.x : uSu.x, li = max(uMo.w * uNight, uSu.w * .9);
    c = mix(c, mix(yue ? vec3(.965, .937, .850) : kO, cF, .25), li * smoothstep(.016 + .16 * d, .004, abs(p.x - lx + rp * 2.)) * step(.34, abs(y)) * (.75 - d));
    c = mix(c, kQ2, smoothstep(-.050, .0, n) * .34);
    if (uSn.w >= 1. && uSn.w < 2. && Z < 150.) c = lotus(c, p, l, n);
    c = drift(c, p, Z, .24);
    if (uLq.x > .5) c = glint(c, p, d);
  }
  if (in_ > .01) {
    // 地也多半空着：岸边勾一笔，坡脚染一层淡赭淡绿，田埂隔很远才有一道
    float H = l * 1.7 + sn(vec2(X / 640., l * .06)).r * 3.2 + .10 * sin(X / 37. + l * 2.), f = fract(H), wh = fwidth(H);
    int i = int(floor(H));
    float r = h1(i * 13 + 5), nz = sn(vec2(X / 640. + l * .23, float(i) * .37 + X / 2560.)).g * .62 + sn(vec2(X / 160. + l * .9, float(i) * .71)).g * .38, t = 1. - f;
    vec3 e = mix(kJ0, kJ1, smoothstep(.43, .62, nz + (r - .5) * .34) * uField);
    e = mix(e, mix(kB1, kA1, step(.4, r)), exp(-t * 4.2) * .26 * smoothstep(.30, .6, nz + .1));
    e = mix(e, kJ2, exp(-max(n, 0.) * 40.) * .46);
    e = mix(e, kK0, smoothstep(.010 + wh * 1.2, .002 + wh * .25, 1. - f) * smoothstep(.13, .04, wh) * smoothstep(.44, .64, sn(vec2(X / 40., float(i) * .61)).r) * .55);
    c = mix(c, e, in_);
    c = mix(c, kK0, smoothstep(w * 1.5, w * .2, abs(n)) * (.22 + .60 * smoothstep(.35, .65, sn(vec2(X / 40., l * 2.)).g)) * (1. - far) * mix(.8, .26, smoothstep(58., 130., Z)));
  }
  if (d < .29) { // 草：一丛一丛立着，几笔就够
    float g = 0.;
    for (int k = 0; k < 3; k++) {
      float R = 15., jr = floor(l * R) - float(k), Zj = exp((jr + .5) / R), dj = uHc * uF / uLq.w / Zj, hp = (dj - d) * Zj / uF;
      if (hp < 0.) continue;
      float s = Zj * .019, Xj = uCam + (XC - p.x) * Zj / uF, q = Xj / s + h1(int(jr) * 31) * 7., fx = fract(q) - .5;
      ivec2 ij = ivec2(int(floor(q)), int(jr));
      float r = h2(ij), nj = n + .05, pt = sn(vec2(Xj / 80., jr * .23)).r;
      if (nj < .03 || r > smoothstep(.56, .70, pt) * .46 * smoothstep(.30, .52, sn(vec2(Xj / 40., jr * .41)).b)) continue;
      float h = (.12 + .50 * pow(fract(r * 57.), 2.)) * (.55 + .02 * Zj), v = hp / h;
      if (v > 1.) continue;
      float x0 = (fract(r * 91.) - .5) * .3, wd = (.055 + uPix.x * Zj / uF / s * .55) * (1. - v * .85);
      for (int m = 0; m < 3; m++) g = max(g, smoothstep(wd, wd * .35, abs(fx - x0 - (float(m) - 1.) * (.05 + .22 * v * v) - .05 * v)) * (.55 + .45 * fract(r * 23. + float(m) * .37)));
    }
    c = mix(c, mix(kK0, kJ2, .30), g * (1. - far) * .80);
  }
  float m = fog(vec2(p.x * .5302 - uScr.y + uT * .0016, .54 - d * 3.)) - .5;
  return mix(c, cF, max(far * .96, smoothstep(.085, .0, d + m * .10) * .72));
}
`;
// 小画的颜色：纸白的底，先亮灯，再罩颜料、叶子、朱砂，最后是墨
const LOOK = `
  vec3 c = mix(kP0, kP1, .25);
  float gl = clamp(vC.a, 0., 1.);
  vec3 lm = mix(kZ2, vC.rgb * (.90 + .12 * n3), gl);
  c = mix(c, lm, z3.g);
  c = mix(c, stone(m.b), m.g * .9);
  vec3 lf = vK.z > 6.5 && vK.z < 7.5 ? mix(kR0, mix(kR1, kR2, .3 * n2), .25 + .75 * n) : vK.z > 7.5 && vK.z < 8.5 ? mix(kS1, kS0, n * .6) : mix(kZ1, kK0, .10 * n);
  c = mix(c, lf, sn * mix(.80, .92, step(6.5, vK.z)));
  c = mix(c, mix(kD1, kZ3, max(z3.g * .8, .25) * gl), z3.r);
  if (uDong > .5 && k < 6.5 && vK.w < .99) { // 屋顶、树冠朝天的一面全是雪，只留几道瓦垄；枝头顶上也压着一条
    vec2 mi = .62 * uF / (uPix.x * z) * vec2(length(vec2(dFdx(t.x), dFdy(t.x))), length(vec2(dFdx(t.y), dFdy(t.y)))); // 半米多见方抹匀了还是黑的，才是一面屋顶；瓦当、枝条没那么宽
    vec4 bg = textureGrad(uAt, vec3(vR.xy + t * vR.zw, 0.), vec2(vR.z * mi.x, 0.), vec2(0., vR.w * mi.y));
    float roof = smoothstep(.38, .60, bg.r) * (1. - z3.g);
    c = mix(c, kK0, m.r * .94);
    c = mix(c, mix(kP0, kP1, smoothstep(.62, .9, m.r) * .8), roof * .86 * smoothstep(1.02, .80, m.r));
  } else c = mix(c, kK0, m.r * .94);
  c = mix(c, kP0, clamp(cap / max(A, .01), 0., 1.));
`;
// 站台：青石板铺地，外沿一排美人靠
const STA =
  PRINT +
  QUAY +
  LITTER +
  `
${SILK}
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp, uGo; // uGo.x：骑着牛往右走出去几米
uniform float uCov;
#define HF 1.72
#define ZB 19.5
float ed(float d, float w) { return smoothstep(w, -w, d); }
void main() {
  float ye = uYh - uF * HF / ZB, dy = uYh - v.y;
  vec2 g = gl_FragCoord.xy;
  vec3 c;
  float a = 1.;
  if (v.y > ye) {
    float X = (XC - v.x) * ZB / uF;
    if (X < uSt.x || X > uSt.y) discard;
    float h = (v.y - ye) * ZB / uF, px = ZB / uF * fwidth(v.y) * .75, w = X - uSt.x, dry = .55 + .45 * smoothstep(.30, .62, sn(vec2(w / 9., h * .4)).r);
    if (h > 1.35) discard;
    float at = (w + 1.14) / 2.4; // 头一根望柱正好立在站台边上
    float bow = .16 * smoothstep(.45, 1.0, h) * smoothstep(1.3, .7, h) , s = w + bow; // 靠栏往外弯
    float sl = ed(abs(fract(s / .20) - .5) * .20 - .020, px) * step(.42, h) * step(h, 1.06);
    float ps = ed(abs(fract(at) - .5) * 2.4 - .058, px) * step(h, 1.20);
    float r = max(max(ed(abs(h - 1.08) - .042, px), ed(abs(h - .74) - .018, px)), max(ed(abs(h - .40) - .050, px), ed(abs(h - .06) - .055, px)));
    a = max(max(sl * .80, ps), r);
    if (a < .01) discard;
    c = mix(kK0, kU1, ps * .30 + (1. - dry) * .45);
    float kn = ed(length(vec2(abs(fract(at) - .5) * 2.4, h - 1.24)) - .075, px);
    a = max(a * mix(.80, 1., dry), kn);
    float sn_ = uDong * max(ed(abs(h - 1.155 - .012 * sin(w * 2.1)) - .042, px), ed(length(vec2(abs(fract(at) - .5) * 2.4, h - 1.33)) - .060, px)); // 栏杆上一道雪
    c = mix(c, kP0, sn_), a = max(a, sn_);
  } else {
    float Z = uF * HF / dy, X = (XC - v.x) * Z / uF, Xe = X * max(1., 8.18 / Z); // 台沿底下是立着的一面，尽头也得是直的
    if (Xe < uSt.x || Xe > uSt.y) discard;
    float w = X - uSt.x, row = (Z - 8.6) / 1.45, j = floor(row), q = w / 3.1 + h1(int(j) * 5 + 2), i = floor(q);
    float fz = fwidth(row), fx = fwidth(q), tn = h2(ivec2(int(i), int(j)) + 7), m = sn(vec2(w / 80., Z / 40.)).r, k = smoothstep(.55, .12, fz);
    c = mix(kU0, kU1, clamp(.06 + .34 * (tn - .5) * k + .50 * smoothstep(.40, .72, m) + .26 * smoothstep(13., 8.4, Z), 0., 1.));
    c = mix(c, kB1, .13 * smoothstep(.52, .74, sn(vec2(w / 20., Z / 20.)).g)); // 缝里的苔
    float ln = max(smoothstep(fz * 1.3, .0, min(fract(row), 1. - fract(row)) - .004), smoothstep(fx * 1.3, 0., min(fract(q), 1. - fract(q)) - .002) * .8);
    c = mix(c, kK0, ln * .50 * k * smoothstep(.34, .60, sn(vec2(w / 10., Z / 10.)).r));
    c = mix(c, mix(kU0, kP0, .4), smoothstep(.36, .32, w)); // 边上那一溜条石
    c = mix(c, kK0, smoothstep(.030 + fwidth(w), .0, abs(w - .34)) * .5);
    // 冬天石板上盖着雪，扫过的地方露出几块；春天是花瓣，秋天是红叶
    float xue = uDong * smoothstep(.30, .50, sn(vec2(w / 60., Z / 26. + .2)).r + .10) ;
    c = mix(c, mix(kP0, kU1, .10 + .22 * smoothstep(13., 8.4, Z)), xue * (.94 - .30 * ln));
    c = litter(c, X, Z);
    if (Z < 8.62) { c = mix(mix(kU0, kP0, .5), kU1, .25 * step(.5, tn)); c = mix(c, kK0, smoothstep(.05, .0, abs(Z - 8.60)) * .8); }
    if (Z < 8.18) c = mix(kK0, kU1, .16);
    float sh = exp(-pow((X - uSp.x + uGo.x) / 1.10, 2.) - pow((Z - uSp.y + .10) / .22, 2.));
    c = mix(c, kK0, sh * .46 * uSp.w);
    vec2 l = vec2((X - uSt.z) / 2.6, (Z - 11.2) / 2.8);
    float L = exp(-dot(l, l) * .8) * uSt.w * uNight;
    c = mix(c, scr(c, cL * .50), L * .85);
    a = quay(dy, 8.18, Xe - uSt.x);
  }
  o = vec4(c * a, a);
}
`;
// 隧道：山肚子里是一方歙砚。青黑的石头，一层层眉子纹，灯掠过去，金星亮一下
const FXC =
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
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * Z / uF + .62, px = Z / uF * fwidth(v.y); // 墙离得远，慢慢地过；灯就在窗边，一晃而过
  // 一层层的罗纹，跟着石头弯；上头一道道眉子，深深浅浅
  float wv = .46 * sin(w * .21 + 1.3) + .24 * sin(w * .47 + y * .8) + .11 * sin(w * 1.27 - y * 1.9 + 2.) + .05 * sin(w * 2.9 + y * 3.1), g = y * 1.35 + wv, m = texture(uMd, vec2(w, y) * .035).g - .5;
  vec3 st = mix(kK0, mix(kE2, kB2, .12), .20 + m * .34);
  st = mix(st, mix(kK0, kP2, .55), smoothstep(.09 + px * 12., .01, abs(fract(g * 11.) - .5)) * (.13 + .2 * m));
  float rw = floor(g * 3.1), f = fract(g * 3.1) - .5, u = w * .95 + h1(int(rw) * 7 + 3) * 9., id = floor(u), fu = fract(u) * 2. - 1., r = h2(ivec2(int(id), int(rw)));
  if (r < .34) { // 眉子：两头尖，当中厚
    float th = (.10 + .16 * fract(r * 37.)) * (1. - fu * fu), e2 = abs(f - (fract(r * 91.) - .5) * .4);
    st = mix(st, fract(r * 71.) < .55 ? kK0 : mix(kK0, kP2, .62), smoothstep(th, th * .25, e2) * (.35 + .40 * fract(r * 53.)));
  }
  float gs = 0., gr = 0.;
  for (int k = 0; k < 2; k++) { // 金星
    vec2 q = vec2(w, y) * (k == 0 ? 5.5 : 12.);
    ivec2 i = ivec2(floor(q)) + k * 47;
    float r2 = h2(i + 31);
    if (r2 > .24) continue;
    vec2 c0 = fract(q) - .22 - .56 * vec2(h2(i + 5), h2(i + 9));
    float an = r2 * 80.;
    c0 = mat2(cos(an), -sin(an), sin(an), cos(an)) * c0;
    float d = length(c0 * vec2(1., 1.7)) + .012 * sin(atan(c0.y, c0.x) * 5. + r2 * 60.), R = .020 + .050 * h2(i + 3);
    gs = max(gs, ed(d - R, px * (k == 0 ? 5. : 11.)) * (.5 + .5 * h2(i + 17)));
  }
  float lx = (fract(w0 / 24.) - .5) * 24., bl = .16 + uSpd * 1.15, al = max(abs(lx) - bl, 0.), h = y - 1.52;
  float L = .20 + exp(-al * .30) / (1. + uSpd * .45), up = .55 * exp(-h * h * 1.0) + .5 * exp(-h * h * .16), li = clamp(L * up * 1.2, 0., 1.);
  vec3 c = st * mix(vec3(.62, .68, .78), vec3(2.7, 1.88, 1.30), li * li);
  c = mix(c, mix(kX, cL, .4), gs * (.10 + .90 * smoothstep(.16, .60, li)));
  float ld = length(vec2(max(abs(lx) - uSpd * .8, 0.), h) * vec2(1., 1.3)); // 灯：一小团暖光，边是化开的
  c += cL * vec3(1., .86, .62) * (.26 * exp(-ld * ld * 3.) + .34 * exp(-ld * ld * 26.));
  c = mix(c, mix(cL, vec3(1.), .55), smoothstep(.10, .035, ld) * .92);
  c = mix(c, cF, clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.));
  o = vec4(c * in0, in0);
}
`;
// 云：题字的地方就是留白，边上化开
const XIA =
  PRINT +
  CAPS +
  `
in vec2 v;
out vec4 o;
void main() {
  float e, A, d = body(v, .016, e, A);
  o = vec4(0.);
  d = min(d, e + .004);
  if (d > .06) discard;
  float n = sn(vec2(v.x * .55 + uT * .0011, v.y * 1.7)).r * .6 + sn(vec2(v.x * 1.5 - uT * .0016, v.y * 3.6 + .4)).g * .4 - .5;
  float foot = smoothstep(uE.z - uE.w, uE.z, v.y), a = smoothstep(.026, -.016, d + n * .040) * .95 * mix(foot, 1., uSo);
  o = vec4(mix(kN0, cF, .15 + .5 * smoothstep(-.010, .02, d)) * a, a) * A;
}
`;
// 墙里伸出来一枝：春天是红杏，夏天换成竹叶，秋天是红叶，冬天是梅，瓦上还压着雪
function bough(g, W, C, season, pen, R) {
  if (season === 'winter')
    for (const [a, b, y] of [
      [62, 210, 92],
      [W - 210, W - 62, 92],
      [190, W - 190, 50],
    ]) {
      const p = new Path2D(
        `M${a - 38} ${y - 7}Q${a - 18} ${y - 34} ${a + 28} ${y - 37}C${a + (b - a) * 0.4} ${y - 43} ${a + (b - a) * 0.7} ${y - 35} ${b - 28} ${y - 38}Q${b + 16} ${y - 34} ${b + 38} ${y - 7}Q${b + 4} ${y - 3} ${b - 26} ${y - 7}C${b - (b - a) * 0.3} ${y - 1} ${a + (b - a) * 0.3} ${y - 11} ${a + 24} ${y - 6}Q${a - 8} ${y - 2} ${a - 38} ${y - 7}Z`,
      );
      ((g.fillStyle = C.base), g.fill(p));
      ((g.strokeStyle = C.ink), (g.lineWidth = 2), (g.globalAlpha = 0.5), g.stroke(p), (g.globalAlpha = 1));
    }
  const X = (x) => W - x,
    twigs = [
      [X(150), 74, X(96), 22, X(26), 40, X(8), 96],
      [X(92), 38, X(120), 6, X(168), 10, X(206), 22],
      [X(48), 46, X(34), 90, X(52), 132, X(40), 176],
    ];
  twigs.forEach(([a, b, c, d, e, f, x, y], i) => pen(`M${a} ${b}C${c} ${d} ${e} ${f} ${x} ${y}`, 7 - i * 1.6));
  const spot = (t, [a, b, c, d, e, f, x, y]) => {
    const u = 1 - t;
    return [
      u * u * u * a + 3 * u * u * t * c + 3 * u * t * t * e + t * t * t * x,
      u * u * u * b + 3 * u * u * t * d + 3 * u * t * t * f + t * t * t * y,
    ];
  };
  for (let i = 0; i < 46; i++) {
    const [x0, y0] = spot(0.12 + 0.88 * R(), twigs[i % 3]),
      x = x0 + (R() - 0.5) * 30,
      y = y0 + (R() - 0.5) * 30,
      a = R() * 6.3,
      r = 8 + R() * 6;
    if (season === 'spring' || season === 'winter') {
      if (season === 'winter' && i % 2) continue;
      g.fillStyle = i % 4 === 3 ? C.five : C.gold;
      for (let k = 0; k < 5; k++)
        (g.beginPath(),
          g.arc(x + Math.cos(a + k * 1.257) * r * 0.62, y + Math.sin(a + k * 1.257) * r * 0.62, r * 0.55, 0, 7),
          g.fill());
      ((g.fillStyle = C.ink), g.beginPath(), g.arc(x, y, 2.2, 0, 7), g.fill());
    } else {
      // 竹叶往下垂，红叶朝哪儿的都有
      const bamboo = season === 'summer',
        l = bamboo ? r * 2.6 : r * 1.25,
        w = bamboo ? r * 0.36 : r * 0.72,
        q = bamboo ? 1.2 + (R() - 0.5) * 1.5 : a;
      (g.save(), g.translate(x, y), g.rotate(q));
      g.fillStyle = bamboo ? (i % 3 ? C.two : C.ink) : [C.red, C.red, C.gold][i % 3];
      (g.beginPath(),
        g.moveTo(-l * 0.5, 0),
        g.quadraticCurveTo(0, -w, l * 0.6, 0),
        g.quadraticCurveTo(0, w, -l * 0.5, 0),
        g.fill());
      g.restore();
    }
  }
}
// 站牌：一小段照壁。白墙，压着黛瓦，墙上有雨水淌过的旧痕
function sign(g, W, H, C, season) {
  let s = 17;
  const R = () => ((s = (s * 16807) % 2147483647), s / 2147483647),
    fill = (d, c, a = 1) => ((g.globalAlpha = a), (g.fillStyle = c), g.fill(new Path2D(d)), (g.globalAlpha = 1)),
    // 干笔：一道实的打底，上头一道断断续续的，边就不会太齐
    pen = (d, w) => {
      const p = new Path2D(d);
      g.strokeStyle = C.ink;
      for (const [k, a, dash] of [
        [0.62, 0.72, []],
        [1, 0.9, [70, 3, 26, 2, 118, 4, 44, 2]],
        [1.28, 0.55, [30, 40, 64, 90, 18, 52]],
      ])
        ((g.lineWidth = w * k), (g.globalAlpha = a), g.setLineDash(dash), (g.lineDashOffset = R() * 200), g.stroke(p));
      (g.setLineDash([]), (g.globalAlpha = 1));
    },
    // 雨痕：从檐下往墙上洇
    stain = (x0, x1, y0, h, n) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * R(),
          w = 9 + 20 * R(),
          l = h * (0.25 + 0.7 * R()),
          a = 0.04 + 0.1 * R();
        for (let k = -4; k <= 4; k++) {
          const e = l * (1 - 0.05 * k * k * R()),
            q = g.createLinearGradient(0, y0, 0, y0 + e);
          q.addColorStop(0, `rgba(255,46,0,${a * Math.exp(-k * k * 0.16)})`);
          q.addColorStop(1, 'rgba(255,46,0,0)');
          ((g.fillStyle = q), g.fillRect(x + (k - 0.5) * w * 0.2, y0, w * 0.2 + 0.6, e));
        }
      }
    };
  g.lineJoin = g.lineCap = 'round';
  for (const x of [156, W - 156]) {
    fill(`M${x - 19} 440H${x + 19}V${H}H${x - 19}Z`, C.base);
    fill(`M${x + 2} 440H${x + 19}V${H}H${x + 2}Z`, C.ink, 0.42);
    fill(`M${x - 19} 440H${x + 19}V${H}H${x - 19}Z`, C.ink, 0.34);
    pen(`M${x - 19} 446V${H}`, 5);
    pen(`M${x + 19} 446V${H}`, 7);
    fill(`M${x - 38} ${H - 66}Q${x} ${H - 78} ${x + 38} ${H - 66}L${x + 46} ${H}H${x - 46}Z`, C.base);
    fill(`M${x + 6} ${H - 72}Q${x + 24} ${H - 72} ${x + 38} ${H - 66}L${x + 46} ${H}H${x + 6}Z`, C.ink, 0.34);
    pen(`M${x - 46} ${H}L${x - 38} ${H - 66}Q${x} ${H - 78} ${x + 38} ${H - 66}L${x + 46} ${H}`, 5);
  }
  fill(`M62 92H${W - 62}V452H62Z`, C.base);
  fill(`M196 50H${W - 196}V120H196Z`, C.base);
  stain(70, W - 70, 112, 210, 16);
  stain(200, W - 200, 62, 180, 9);
  fill(`M62 420H${W - 62}V452H62Z`, C.ink, 0.12);
  pen(`M62 104V452H${W - 62}V104`, 6);
  pen(`M64 420H${W - 64}`, 3);
  pen('M196 66V112', 4);
  pen(`M${W - 196} 66V112`, 4);
  // 瓦：中间高，两头低一级，角都翘着
  const roof = (a, b, y) => {
    const d = `M${a - 36} ${y - 6}Q${a} ${y + 12} ${a + 40} ${y + 12}H${b - 40}Q${b} ${y + 12} ${b + 36} ${y - 6}Q${b + 16} ${y - 20} ${b - 26} ${y - 25}H${a + 26}Q${a - 16} ${y - 20} ${a - 36} ${y - 6}Z`;
    fill(d, C.ink, 0.93);
    pen(d, 3);
    g.strokeStyle = C.ink;
    for (let x = a + 8; x < b - 4; x += 20)
      ((g.lineWidth = 4 + 2 * R()),
        (g.globalAlpha = 0.8),
        g.beginPath(),
        g.moveTo(x, y + 14),
        g.lineTo(x + R() * 2, y + 21 + 4 * R()),
        g.stroke());
    g.globalAlpha = 1;
  };
  roof(62, 210, 92);
  roof(W - 210, W - 62, 92);
  roof(190, W - 190, 50);
  bough(g, W, C, season, pen, R);
  return {
    y: [232, 322, 354, 386],
    x: 108,
    fs: 132,
    dot: (g, x, y) => ((g.fillStyle = C.red), g.beginPath(), g.ellipse(x, y, 13, 11, 0.4, 0, 7), g.fill()),
  };
}
// 绢的纹理：r砂目 g大块的浓淡 b经纬 a颜料的颗粒
function silk(n = 512) {
  const t = grain(n, 7, 0.2),
    d = t.d;
  let s = 41;
  const R = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0), s / 4294967296),
    wx = Array.from({ length: n }, () => (R() - 0.5) * 60),
    wy = Array.from({ length: n }, () => (R() - 0.5) * 50);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        k = d[i + 2];
      d[i + 2] = Math.max(0, Math.min(255, 128 + wx[x] + wy[y] + (((x + (y >> 1)) & 1) === 0 ? 26 : -26)));
      d[i + 3] = k;
    }
  return t;
}
// 一尾跟一尾，走同一条弯；每尾慢一点快一点，左右错开
function school(put, f, q, X, Y, S) {
  const h = (n) => (((Math.sin(n * 127.1 + f.s) * 43758.5453) % 1) + 1) % 1,
    ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
    N = S.night,
    L = S.pal[20],
    g = f.g || 1, // 湖上那张画里，远处的一群小些，从b这么高游起
    K = (0.36 / (f.hold ? S.XR : 1)) * g,
    at = (u) => [f.px + K * Math.sin(u * 2.5 - 0.25) * (1 - 0.35 * u), (f.b ?? -0.05) + 0.44 * g * u ** 1.25];
  for (let i = 0; i < 30; i++) {
    const u = (q - 0.13 * i * (0.8 + 0.4 * h(i))) / 6.2;
    if (u < 0 || u > 1.05) continue;
    const [x0, y0] = at(u),
      [x1, y1] = at(u + 0.01),
      k = Math.sin(Math.min(1, i / 15) * 1.57) * (i < 22 ? 1 : (30 - i) / 8),
      r = (h(i + 50) - 0.5) * 0.11 * k * g,
      dx = (x1 - x0) * S.XR,
      dy = y1 - y0,
      l = Math.hypot(dx, dy) || 1,
      px = x0 - ((dy / l) * r) / S.XR + 0.004 * Math.sin(q * 2.2 + i),
      py = y0 + (dx / l) * r * 0.8 + 0.003 * Math.sin(q * 3 + i * 2),
      w = (2.5 + 1.5 * h(i + 9)) * (1 - 0.42 * u) * g ** 0.6,
      m = S.map['yu' + (1 + (i % 5))],
      a = ss(0, 0.07, u) * ss(1.05, 0.9, u),
      left = dx < 0,
      rot = Math.atan2(dy, Math.abs(dx)) * (left ? -1 : 1) * 0.9 + 0.13 * Math.sin(q * 7 + i * 1.7),
      H = (w * m[5]) / m[4];
    if (N > 0.1)
      put(X(px), 60.02, Y(py) - w * 0.7, w * 1.4, w * 1.4, null, 0, 3, 0, 1, 0.58, 0.24, 0.55 * N * a, 1, 0, 0, 0);
    put(
      X(px),
      60,
      Y(py) - H / 2,
      w,
      H,
      m,
      left ? 0 : 1,
      0,
      0.5,
      N > 0.1 ? L[0] : 1,
      N > 0.1 ? L[1] : 1,
      N > 0.1 ? L[2] : 1,
      N,
      a,
      rot,
      0,
      1,
    );
  }
}
// 灯、鱼灯落在湖里：一笔淡淡的暖色往下拖，给水纹揉开
const WAKE = `
      vec2 q = vec2(fp.x * uXR, log(d));
      x = (uv0.x - .5) * 2. + (texture(uN, vec2(q.x * 7., q.y * 6. - uT * .010)).r - .5) * .7;
      float a = exp(-x * x * 5.) * smoothstep(1., .1, y) * (.30 + .70 * smoothstep(.40, .62, texture(uN, vec2(q.x * 2.3, q.y * 17. + uT * .012)).g)) * .9;`,
  GLINT = `
vec3 glint(vec3 c, vec2 p, float d) {
  float l = log(d), w = (sn(vec2(p.x * 3.1, l * 6. - uT * .010)).r - .5) * 1.1, k = .22 + .60 * smoothstep(.42, .62, sn(vec2(p.x * 1.9, l * 17. + uT * .012)).g);
  for (int i = 0; i < 8 && uFw[i].z > 0.; i++) {
    vec2 e = vec2(p.x - uFw[i].x, d - uFw[i].y) / uFw[i].z;
    e.x += w;
    c = mix(c, uFc[i], uNight * exp(-e.x * e.x * 2.2 - e.y * e.y * .45) * k * uFw[i].w);
  }
  return c;
}
`;
export default {
  id: 'china',
  name: '中国',
  route: '合福高铁',
  art: '山水',
  base: 'art/china/',
  view: { hz: 0.3, span: [1.886, 1.886, 0.84] },
  map,
  palette,
  sign,
  dry: new Set(),
  medium: () => silk(),
  leaf: (s) => (s.season === 'winter' ? 0 : 1), // 树叶另记一层，冬天收起来
  lit: true, // 信使自己会亮
  // 落的是什么：冬天梅花，春天杏花，秋天红叶
  petal: (S) => dip(S, { winter: 'P0', spring: 'R1', autumn: 'S1' }[S.season] || 'P0'),
  // 杂树：春天一多半是杏花，其余抽新芽；秋天乌桕红、银杏黄。柳树春天最嫩
  tone: (n, r, S) => {
    const q = S.season;
    if (/^(shu|zhang)/.test(n))
      return q === 'spring' ? (/^zhang/.test(n) || r > 0.62 ? 8 : 7) : q === 'autumn' ? (r < 0.36 ? 7 : 8) : 0;
    if (/^liu/.test(n)) return q === 'spring' ? 8 : q === 'autumn' ? 7 : 0;
    return 0;
  },
  shore: true, // 岸线跟着村子和田走：倒影要知道那儿是不是真有水
  houses: ['wu1', 'wu2', 'wu3'],
  trees: ['shu1', 'shu2', 'shu3', 'song1'],
  beak: [-0.462, 0.012], // 鱼嘴
  lake: {
    houses: ['wu1', 'wu2', 'wu3'],
    house: 1.45,
    firs: ['shu1', 'shu3', 'song1'],
    woods: ['shu1', 'shu2', 'shu3', 'song1', 'song2', 'zhu1'],
    trees: (S, r, q) => [['song1', 'song2', 'zhang', 'liu'][Math.floor(q * 4)]],
    rock: [
      ['ting', 1.6, -0.5],
      ['song2', 1.5, 0.12],
      ['song1', 1.2, 0.56],
      ['song1', 1.1, 0],
    ],
    sight: { n: 'torii', sc: 1.15, y: -0.5 },
    sail: { n: 'sail', sc: 1.8 },
    whole: true,
    verse: true, // 横卷右上角题着两行诗
    room: 0.17, // 一群鱼灯占多宽，这是一半
    hold: (f) => ({ t0: 0, px: f.px - 0.075 * f.g, s: f.s % 1000, hold: 4.7, fn: school, g: f.g, b: f.b }),
    glow: (f) => [
      { px: f.px, y: f.b + 0.1 * f.g, r: 0.05 * f.g, al: 0.9, c: [1, 0.56, 0.22] },
      { px: f.px + 0.055 * f.g, y: f.b + 0.22 * f.g, r: 0.055 * f.g, al: 0.7, c: [1, 0.56, 0.22] },
    ],
  },
  // 夜里自己会亮的：灯在哪儿（离当中、离地几米）、多大一团、多亮；水里那一道是倒影
  glows: {
    dui1: [
      [0, 3.1, 5.4, 0.62],
      [-1.9, 3, 2.6, 0.3],
    ],
    dui2: [
      [-1.75, 1.6, 1.5, 0.7],
      [-0.4, 1.45, 1.5, 0.7],
      [0.8, 1.7, 1.5, 0.7],
    ],
    person: [[1.1, 2.35, 1.5, 0.75]],
    ting: [[0, 2.75, 3, 0.5]],
    torii: [
      [-12, 5.4, 9, 0.34],
      [-4, 5.4, 9, 0.34],
      [4, 5.4, 9, 0.34],
      [12, 5.4, 9, 0.34],
    ],
  },
  meet: { z: 188, y: 1.6, n: 6 },
  uniforms(f, S) {
    f('uRainy', S.rain);
    f('uField', { winter: 0.6, spring: 1, summer: 0.9, autumn: 0.95 }[S.season]);
  },
  shaders: {
    FS_BG: FS_BG({
      sky,
      hill,
      ground,
      veil: 1,
      glint: GLINT,
      far: [0.262, 1.886],
      near: [0.123, 1.886],
      fuji: [0.3906, 0.84],
    }).replace('uniform vec3 uScr, uBay;', 'uniform vec3 uScr, uBay;\nuniform float uRainy, uField;'),
    FS_SPR: FS_SPR('return step(land(X, Z, q, 0., 0.), 0.);', LOOK, '', SILK, {
      sign: ['kP0', 'mix(kZ1, kK0, .12)', 'mix(kD1, kS1, uSn.z)', 'kR1', 'kR0'],
      dot: 0,
      grit: 0,
      cap: 1,
      wake: WAKE,
    }),
    FS_STA: STA,
    FS_FX: FXC,
    FS_WX: FS_WX_('mix(kU1, kN0, uNight * .45)', 0.4, [
      'D * (.16 + .62 * smoothstep(.30, .74, sn(v * vec2(1.7, 3.1)).r * .62 + sn(v * vec2(3.9, 6.7)).g * .38)) * .8',
      'mix(kN1, kK0, .28)',
    ]),
    FS_XIA: XIA,
    FS_ROW: FS_ROW_('mix(gn(gl_FragCoord.xy + 141.), sn(v * vec2(5., 9.)).g, .5)'),
    FS_POST: FS_POST('c *= 1. + (texture(uMd, gl_FragCoord.xy / 512. / max(1., floor(uPix.y))).b - .5) * .045;'),
  },
  // 横卷上的提交：那一群就停在半空
  hold: (px, s) => ({ t0: 0, px, s, hold: 4.7, fn: school }),
  // 会话完成、提交：一群小鱼灯从江面上游起来，绕半个弯，往天上去
  bloom(S) {
    S.fw.push({ t0: S.t, px: 0.3 + Math.random() * 0.12, s: (1e3 * Math.random()) | 0, life: 11, fn: school });
    return true;
  },
  // 江上：几座石山，一座廊桥，渔舟和白帆，江心一座塔
  coast({ a, R, put }) {
    const rr = (p, q) => p + (q - p) * R();
    for (let i = 0; i < 5; i++)
      put('isle' + (1 + (i & 1)), a + 330 + i * 420 + rr(0, 200), rr(320, 560), { fl: R() < 0.5, sc: rr(0.9, 1.5) });
    put('torii', a + 430, 150, { sc: 1.1, y: -0.4 });
    for (let i = 0; i < 8; i++)
      put(i % 3 === 2 ? 'sail' : 'boat', a + 230 + i * 270 + rr(0, 160), i % 3 === 2 ? rr(150, 300) : rr(70, 130), {
        fl: R() < 0.5,
        bob: R() * 6,
        sc: i % 3 === 2 ? 1.5 : 1.7,
      });
    put('light', a + 1050, 380, { sc: 1.5, y: 0 });
  },
  world({ L, a, R, rr, put, B, CH, sn, season }) {
    const pk = (A) => A[Math.floor(R() * A.length)],
      cold = season === 'winter' || season === 'spring',
      shu = (x, z, p) => put(pk(['shu1', 'shu2', 'shu3']), x, z, { fl: R() < 0.5, sc: rr(0.85, 1.2), ...p }),
      any = (x, z, p) =>
        put(pk(['shu1', 'shu2', 'shu3', 'song1', 'song2', 'zhu1', cold ? 'mei1' : 'shu1']), x, z, {
          fl: R() < 0.5,
          sc: rr(0.85, 1.2),
          ...p,
        }),
      // 江那边、江这边、江心：离岸d米
      over = (x, d) => ((j) => j[0] + j[1] + d)(jiang(sn, x)),
      here = (x, d) => ((j) => j[0] - j[1] - d)(jiang(sn, x)),
      mid = (x, u) => ((j) => j[0] + j[1] * u)(jiang(sn, x));
    if (L === 0) {
      if (R() < 0.34)
        put(pk(['yan1', 'yan2']), a + R() * CH, 870, { y: rr(210, 300), nf: 1, sc: rr(0.8, 1.15), fl: R() < 0.3 });
    } else if (L === 1) {
      const r = R();
      if (B.t > 0.2 || r < 0.2)
        for (let i = 0; i < 3; i++)
          put(pk(['wu1', 'wu2', 'wu3']), a + rr(40, 200), rr(230, 320), {
            hs: 1,
            sd: R() * 0.4,
            sc: rr(1.2, 1.6),
            fl: R() < 0.5,
          });
      else if (r < 0.36) put('ta', a + rr(40, 200), rr(240, 320), { hs: 1, sd: 0.1, sc: rr(1.2, 1.6) });
      for (let i = 0; i < 4; i++) if (R() < 0.7) any(a + R() * CH, rr(230, 330), { sc: rr(1.2, 1.7) });
    } else if (L === 2) {
      if (B.t > 0.2) {
        const x = a + rr(60, 170),
          n = 5 + Math.floor(R() * 4);
        for (let i = 0; i < n; i++)
          put(
            pk(['wu1', 'wu2', 'wu3', 'wu1', 'wu3']),
            x + (i - (n - 1) / 2) * rr(9, 14) + rr(-3, 3),
            178 - 44 * Math.abs(Math.sin(i * 1.9 + x)) + rr(-5, 5),
            { hs: 1, sd: R() * 0.5, sc: rr(0.95, 1.4), fl: R() < 0.5 },
          );
        if (R() < 0.45)
          put('ci', x + (R() < 0.5 ? -1 : 1) * rr(44, 54), rr(140, 160), { hs: 1, sd: R() * 0.4, sc: 1.15 });
        if (R() < 0.6) put('zhang', x + rr(-46, 46), rr(122, 134), { sc: rr(1, 1.3), fl: R() < 0.5 });
        for (let i = 0; i < 4; i++) any(x + rr(-60, 60), rr(178, 200), { sc: rr(1.3, 1.8) });
        for (let i = 0; i < 4; i++) any(x + rr(-60, 60), rr(120, 134), { sc: rr(0.9, 1.2) });
      } else if (R() < 0.5) {
        // 三五户人家的小村，前头总有一棵大树
        const x = a + rr(40, 200),
          z = rr(140, 176),
          n = 2 + Math.floor(R() * 3);
        for (let i = 0; i < n; i++)
          put(pk(['wu1', 'wu2', 'wu3']), x + (i - (n - 1) / 2) * rr(10, 15), z + ((i * 2) % 3) * 8, {
            hs: 1,
            sd: R() * 0.5,
            sc: rr(0.95, 1.25),
            fl: R() < 0.5,
          });
        put(pk(['zhang', 'shu1', 'shu2', cold ? 'mei1' : 'shu3']), x + rr(-16, 16), z - 10, {
          sc: rr(1.05, 1.35),
          fl: R() < 0.5,
        });
        for (let i = 0; i < 3; i++) any(x + rr(-36, 36), z + rr(6, 26), { sc: rr(1.2, 1.7) });
      } else if (R() < 0.12) for (let i = 0; i < 4; i++) put('fang', a + 60 + i * 27, 150 + i * 17, { sc: 1 });
      else if (R() < 0.24) put(pk(['ting', 'ta']), a + R() * CH, rr(140, 190), { hs: 1, sd: 0.2, sc: 1.4 });
      for (let i = 0, n = B.f > 0.1 ? 6 : 3; i < n; i++) any(a + R() * CH, rr(125, 190), { sc: rr(1.1, 1.7) });
    } else if (L === 3) {
      const x = a + rr(40, 200),
        r = R();
      if (r < 0.32) {
        // 嬉鱼灯的队伍沿着对岸走，影子落在江里
        put('dui1', x, over(x, 5), { sc: 1.7, nf: 0.6 });
        put('dui2', x - 12, over(x - 12, 5.4), { sc: 1.7, nf: 0.6 });
        put('dui2', x + 12.5, over(x + 12.5, 5.2), { sc: 1.6, nf: 0.6 });
      } else if (r < 0.46) put('person', x, over(x, 5), { sc: 1.5, nf: 0.4, fl: R() < 0.5 });
      else if (r < 0.6)
        (put('ting', x, over(x, 5), { hs: 1, sd: 0.1, sc: 1.2 }), put('liu', x + 9, over(x + 9, 3), { sc: 1.25 }));
      else
        for (let i = 0; i < 2; i++)
          put('liu', x + i * 11, over(x + i * 11, 2.5 + i), { sc: rr(1, 1.3), fl: R() < 0.5 });
      for (let i = 0; i < 3; i++) {
        const q = a + R() * CH;
        any(q, over(q, rr(6, 22)), { sc: rr(0.95, 1.4) });
      }
      for (let i = 0; i < 2; i++)
        if (R() < 0.7) {
          const q = a + R() * CH;
          put(R() < 0.75 ? 'boat' : 'sail', q, mid(q, rr(-0.5, 0.4)), { sea: 1, bob: R() * 6, sc: 1.5, fl: R() < 0.5 });
        }
    } else if (L === 4) {
      for (let i = 0; i < 6; i++) {
        const q = a + R() * CH,
          z = here(q, rr(0.5, 5));
        if (z > 36) put(pk(['wei1', 'wei2', 'wei1', 'shi1', 'shi2']), q, z, { fl: R() < 0.5, sc: rr(1, 1.9) });
      }
      for (let i = 0; i < 2; i++) {
        const q = a + R() * CH,
          z = here(q, rr(4, 12));
        if (R() < 0.4 && z > 34) any(q, z, { sc: rr(0.75, 1) });
      }
    } else if (L === 5) {
      for (let i = 0; i < 3; i++)
        if (R() < 0.5) put(pk(['wei1', 'wei2', 'shi1']), a + R() * CH, rr(19, 27), { fl: R() < 0.5, sc: rr(0.8, 1.2) });
      if (R() < 0.2)
        put(pk([cold ? 'mei1' : 'liu', 'zhu2', cold ? 'mei2' : 'shu2']), a + R() * CH, rr(20, 30), {
          fl: R() < 0.5,
          sc: rr(0.6, 0.8),
        });
    }
  },
};
