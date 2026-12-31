// 油画：什么都是一笔一笔堆上去的。先找这一点落在哪一笔里，整笔只有一个颜色；再按颜料的厚薄打光。
import { LAKE, QUAY } from '../shaders.js';
import { PRINT, CAPS, DECODE } from './print.js';
export const OIL =
  PRINT +
  `
vec3 mx(vec3 a, vec3 b, vec3 c, float t) { return t < .5 ? mix(a, b, clamp(t, 0., 1.) * 2.) : mix(b, c, min(t, 1.) * 2. - 1.); }
float vn(float x, float id) { // 笔毛的起伏
  float i = floor(x), t = x - i;
  int k = int(id * 9973.);
  return mix(h1(int(i) * 131 + k), h1(int(i) * 131 + 131 + k), t * t * (3. - 2. * t));
}
// 一笔：l是笔里的坐标（顺着走 -1..1，横着 -1..1）。返回厚薄，不在笔里就是负的
float stroke(vec2 l, float id, float px) {
  if (abs(l.y) > 1. || abs(l.x) > 1.) return -1.;
  float br = vn(l.y * 3.2 + 50., id), b2 = vn(l.y * 7.5 + 90., id + .37);
  if (abs(l.x) > 1. - .36 * br - .12 * l.y * l.y) return -1.;
  float e = l.y * l.y;
  return .30 + .16 * id + .34 * (br * .6 + b2 * .4) + .28 * e * e * abs(l.y) + .12 * pow((l.x + 1.) * .5, 6.) - .10 * (l.x + 1.) * .5;
}
// 一笔的样子：中心、方向、半长半宽、弯多少、编号
struct St { vec2 c, d, s; float b, id, on; };
float sat(St q, vec2 p) {
  vec2 l = p - q.c;
  l = vec2(dot(l, q.d), dot(l, vec2(-q.d.y, q.d.x))) / q.s;
  l.y -= q.b * (l.x * l.x - .3);
  return stroke(l, q.id, 1.);
}
vec2 slope_(St q, vec2 p) { // 这一点的坡度：往右、往上各挪一个像素看厚薄差多少
  float h = sat(q, p), e = uPix.x;
  return vec2(max(sat(q, p + vec2(e, 0.)), .08) - h, max(sat(q, p + vec2(0., e)), .08) - h);
}
// 打光：亮从左上来，鼠标在哪儿就偏向哪儿
vec3 varnish(vec3 c, vec2 g, vec2 p, float k) {
  vec2 L = normalize(mix(vec2(-.74, .67), (uPt.xy - p) * 3., .55 * clamp(uPt.z, 0., 1.)) + vec2(1e-4));
  float d = -dot(clamp(g, -.4, .4), L) * k;
  c *= 1. + clamp(d, -.34, .40);
  return c + max(d - .14, 0.) * .26 * mix(vec3(1.), kO, .5);
}
// 圈：绕着日月和星星，一段段短笔围成的环。返回第几圈（-1没有），坡度写进g
float ring(vec2 q, float R, float w, float n, float sp, out float id, out vec2 g) {
  float r = length(q), i = floor((r - R) / w);
  g = vec2(0.);
  id = 0.;
  if (i < 0. || i >= n) return -1.;
  float rc = R + (i + .5) * w, m = max(4., floor(6.2832 * rc / (w * 3.4))), a = (atan(q.y, q.x) / 6.2832 + .5) * m + h1(int(i) * 7 + int(R * 9e4)) * 3. + uT * sp * (mod(i, 2.) < .5 ? 1. : -.7);
  float j = floor(a);
  id = h1(int(i) * 131 + int(mod(j, m)) * 17 + int(R * 9e4));
  float th = ((j + .5 - (a - (atan(q.y, q.x) / 6.2832 + .5) * m)) / m - .5) * 6.2832;
  vec2 cc = vec2(cos(th), sin(th)) * rc;
  St s = St(cc, vec2(-sin(th), cos(th)), vec2(w * 1.95, w * .64), -.55 * w * 1.95 / rc * (w * 1.95 / (w * .64)) * .9, id, 1.);
  if (sat(s, q) < 0.) return -1.;
  g = slope_(s, q);
  return i;
}
`;
export const FS_SPR = (wet = 'return 0.;', sign = ['kU0', 'kB1', 'kA1', 'kD0', 'kP0']) =>
  OIL +
  LAKE +
  `
in vec2 t, uv0, P0;
in float wy;
flat in vec4 vR, vC, vK;
flat in vec3 vZ;
out vec4 o;
uniform sampler2D uSg, uSl;
uniform sampler2DArray uAt; // 0厚薄 深浅 1哪一笔 盖住 2料子甲乙 3灯
uniform vec2 uRz;
uniform vec3 uFg;
uniform float uCam, uWin;
float wet(float X, float Z) { ${wet} }
vec2 GX, GY;
vec4 S(vec2 q, float l) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.);
  return pair(uAt, vR.xy + q * vR.zw, l, GX, GY);
}
void main() {
  GX = dFdx(t) * vR.zw;
  GY = dFdy(t) * vR.zw;
  float k = vK.x, z = vZ.x;
  vec2 pp = gl_FragCoord.xy / uRz * vec2(uXR, uA);
  if (k > 6.5) {
    vec4 s = texture(uSl, vR.xy + t * vR.zw);
    if (s.a < .004) discard;
    o = vec4(s.rgb / s.a * vC.rgb, 1.) * s.a * vK.y;
    return;
  }
  if (k > 2.5 && k < 3.5) { // 光：一圈圈短笔
    vec2 p = (uv0 - .5) * 2.;
    float r = length(p), a = atan(p.y, p.x);
    if (r > 1.) discard;
    float i = floor(r * 7.), n = 5. + i * 5., q = (a / 6.2832 + .5) * n + h1(int(i) * 7) * 3., j = floor(q), id = h1(int(i) * 131 + int(mod(j, n)) * 17), h = stroke(vec2(fract(q) * 2. - 1., fract(r * 7.) * 2. - 1.), id, 1.);
    float g = pow(1. - (i + .5) / 7.5, 1.7) * vC.a * vK.y * (.7 + .6 * id);
    g = h < 0. ? g * .35 : g;
    o = vec4(vC.rgb * g, g * max(vK.w, .6));
    return;
  }
  if (k > 1.5 && k < 2.5) {
    float x = uv0.x * 2. - 1., y = uv0.y - mix(.06, .94, x * x), w = fwidth(uv0.y);
    float a = smoothstep(w * 1.4, w * .2, abs(y)) * vK.y * (.55 + .45 * vn(uv0.x * 60., .3));
    if (a < .004) discard;
    o = vec4(kK0 * a, a);
    return;
  }
  if (k > 4.5 && k < 5.5 && vK.w > .5) { // 岸上的灯落在河里：一短横一短横往下摞
    vec2 fp = gl_FragCoord.xy / uRz;
    float d = max(uYh - fp.y * uA, 1e-4), L = pow(d, .58) * 74., r = h1(int(floor(L)) * 31 + int(vZ.x)), y = 1. - uv0.y, w = (.34 + .60 * r) * (1. - .45 * y);
    float h = stroke(vec2(((uv0.x - .5) * 2. - (fract(r * 13.) - .5) * .5) / w, (fract(L) - .5) * 2.3), r, 1.), a = step(0., h) * step(y, .45 + .55 * fract(r * 17.)) * step(0., lake(fp.x * uXR, d)) * vC.a * vK.y;
    if (a < .004) discard;
    o = vec4(mix(kO, vC.rgb, .25 + .5 * fract(r * 7.)) * (.78 + .5 * h), 1.) * min(a, 1.);
    return;
  }
  if (k > 4.5 && k < 5.5) {
    float y = uv0.y, x = abs(uv0.x - .5) * 2., hw = mix(1., .16, y), a = smoothstep(hw, hw * .10, x) * pow(y, 1.3) * smoothstep(0., .10, y) * vC.a * 1.3 * (.5 + vn(uv0.x * 40., .7));
    o = vec4(cL * a, a * .7);
    return;
  }
  if (k > 3.5 && k < 4.5) {
    vec4 s = texture(uSg, t);
    if (s.a < .004) discard;
    vec3 m = s.rgb / s.a;
    ${DECODE(sign)}
    c *= .94 + .12 * vn(t.y * 90. + sin(t.x * 11.) * 1.5, .2);
    o = vec4(c, 1.) * s.a * vK.y;
    return;
  }
  float bl = vZ.y;
  vec4 s, x;
  if (bl < .006) s = S(t, 0.), x = S(t, 2.);
  else {
    s = x = vec4(0.);
    int m = bl < .05 ? 5 : 9;
    for (int i = 0; i < m; i++) {
      vec2 q = vec2(t.x + (float(i) / float(m - 1) - .5) * 2. * bl, t.y);
      s += S(q, 0.);
      x += S(q, 2.);
    }
    s /= float(m);
    x /= float(m);
  }
  float A = s.a;
  if (A < .004) discard;
  vec3 m = clamp(s.rgb / A, 0., 1.), z3 = clamp(x.rgb / A, 0., 1.);
  float r = m.b, tn = clamp(m.g + (fract(r * 7.3) - .5) * .10, 0., 1.);
  // 当季的花和叶：开花的树一团粉白，里头夹几笔新绿；S是白花
  float hue = floor(vK.z), rr = fract(r * 5.31);
  vec3 Bb = mx(kB0, kB1, kB2, tn);
  if (hue > 6.5 && hue < 8.5) {
    Bb = mx(kR0, kR1, kR2, tn);
    if (uSn.y > .5) Bb = hue > 7.5 ? mix(kP0, kR1, tn * .8) : Bb, Bb = mix(Bb, mx(kS0, kS1, kS2, tn), step(rr, .16));
    if (uSn.z > .5) Bb = mix(Bb, mx(kS0, kS1, kS2, tn), step(rr, .10));
  }
  vec3 c = mix(mix(mx(kP0, kP1, kP2, tn), mx(kA0, kA1, kA2, tn), z3.r), mix(Bb, mx(kD0, kD1, kD2, tn), z3.r), z3.g);
  if (fract(vK.z) > .1) c = mix(c, mix(kS0, kS1, rr), step(fract(r * 11.7), .40 * smoothstep(.62, .10, tn))); // 霜落在朝天的一面
  c = mix(c, tn < .5 ? kZ2 : kZ3, step(.86, r) * .26); // 混进去的几笔别的颜色
  c = mix(c, tn < .5 ? kZ0 : kZ1, step(r, .09) * .22);
  c = mix(c, mix(mix(kK0, kP2, .45), vC.rgb, clamp(vC.a, 0., 1.)) * (.86 + .28 * r), z3.b);
  float f = 1. - exp(-max(z - uFg.x, 0.) / uFg.y);
  f = max(f, uFg.z * smoothstep(7., 0., wy) * smoothstep(50., 300., z)) * (1. - vK.w);
  c = mix(c, cF, f);
  if (bl < .006) {
    vec2 ex = dFdx(t) , ey = dFdy(t);
    vec4 sx = S(t + ex, 0.), sy = S(t + ey, 0.);
    c = varnish(c, vec2(sx.r - s.r, sy.r - s.r), pp, 1.7 * (1. - f * .6));
  }
  float a = vK.y;
  if (k > 5.5) {
    vec2 fp = gl_FragCoord.xy / uRz;
    float d = max(uYh - fp.y * uA, 1e-4), Zg = uHc * uF / d, w = uLq.x > .5 ? smoothstep(-.004, .008, lake(fp.x * uXR, d)) : vK.z > 8.5 ? 1. : wet(uCam + (.5 - fp.x) * uXR * Zg / uF, Zg);
    a *= w * .6 * smoothstep(.95, .15, uv0.y) * step(.3, fract(fp.y * 80. + .5 * sin(fp.x * 60.)));
    if (a < .004) discard;
    c = mix(c, kZ1, .35);
  }
  o = vec4(c, 1.) * A * a;
}
`;
// 站台：石板地一笔笔横着铺，远处一道矮石墙，墙头开满薰衣草
export const FS_STA =
  OIL +
  QUAY +
  `
in vec2 v;
out vec4 o;
uniform vec4 uSt, uSp, uGo; // uGo：画家往右走出去几米，还在不在
uniform float uCov;
#define HF 1.72
#define ZB 19.5
void main() {
  float ye = uYh - uF * HF / ZB, m = ZB / uF, X = (XC - v.x) * m, w0 = X - uSt.x;
  vec3 c = kU1;
  vec2 g = vec2(0.);
  float a = 1.;
  St b = St(vec2(0.), vec2(1., 0.), vec2(1.), 0., .5, -1.);
  float top = -1.;
  if (v.y > ye) {
    float h = (v.y - ye) * m;
    if (h > 1.62 || X < uSt.x || X > uSt.y) discard;
    // 墙头的薰衣草：往上散开的细笔
    vec2 q = vec2(w0, h) / vec2(.115, .26);
    ivec2 k0 = ivec2(floor(q));
    float hc = 0.;
    for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
        ivec2 k = k0 + ivec2(x, y);
        float r = h2(k + 11), r2 = h2(k + 511), cy = (float(k.y) + .5 + .5 * (r2 - .5)) * .26, cx = (float(k.x) + .5 + .6 * (r - .5)) * .115, tall = .62 + .60 * (sn(vec2(cx * .11, .3)).r);
        if (cy < .74 || cy > .70 + tall * .95 || r2 > .92) continue;
        float an = 1.5708 + (r - .5) * 1.0, pr = fract(r * 37. + r2) + (1.6 - cy) * .6;
        if (pr < top) continue;
        St t = St(vec2(cx, cy), vec2(cos(an), sin(an)), vec2(.20, .042) * (.8 + .5 * r2), (r - .5) * .6, fract(r * 91.), 1.);
        if (sat(t, vec2(w0, h)) > 0.) top = pr, b = t, hc = cy;
      }
    if (b.on > 0.) {
      float u = clamp((hc - .74) / .55, 0., 1.), r = b.id;
      // 夏天是薰衣草；春天换成鸢尾和小白花，秋天是红了的爬藤，冬天剩一把干枝
      float w = clamp(.75 - u * .8 + (r - .5) * .6, 0., 1.);
      vec3 fl = uSn.y > .5 ? (fract(r * 9.1) < .22 ? mx(kR0, kR1, kR2, w) : fract(r * 9.1) < .74 ? mix(kZ3, kR2, .35 + r * .4) : mx(kS0, kS1, kS2, w)) : uSn.z > .5 ? (fract(r * 9.1) < .62 ? mx(kS0, kS1, kS2, w) : mx(kR0, kR1, kR2, w)) : uDong > .5 ? (fract(r * 9.1) < .40 ? kS0 : mx(kR0, kR1, kR2, w + .2)) : mx(kE0, kE1, kE2, w);
      c = mix(uSn.y > .5 ? mx(kS0, kS1, kS2, .35 + r * .5) : mx(kB0, kB1, kB2, .45 + r * .5), fl, smoothstep(.10, .42, u + (r - .5) * .3));
      c = mix(c, kZ2, step(.86, r) * .5 * u * step(uSn.w, 2.) * step(1., uSn.w));
      float hh = sat(b, vec2(w0, h));
      g = vec2(sat(b, vec2(w0 - uPix.x * m, h)), sat(b, vec2(w0, h + uPix.x * m)));
      g = vec2(max(g.x, .1), max(g.y, .1)) - hh;
    } else if (h < .80) { // 矮墙：一块块石头
      vec2 s = vec2(w0, h) / vec2(.52, .205);
      float ro = floor(s.y);
      s.x += .5 * mod(ro, 2.) + h1(int(ro) * 7) * .3;
      ivec2 k = ivec2(floor(s.x), ro);
      vec2 f = fract(s) * 2. - 1.;
      float r = h2(k + 77), hh = stroke(vec2(f.x * .90, f.y * .94), r, 1.);
      c = hh < 0. ? mix(kP1, kP2, .55) : mx(kP0, kP1, kP2, clamp(.18 + r * .5 + .34 * smoothstep(-.2, -.9, f.y), 0., 1.));
      c = mix(c, kA0, step(.9, r) * .25);
      if (h > .76) c = mx(kP0, kP1, kP2, .08 + .2 * r);
      if (h > .60) c = mix(c, kS0, uDong * step(.70 - (h - .60) * 2.4, fract(r * 3.7) * .5 + .2));
      vec2 f2 = f + vec2(-uPix.x * m / .26, 0.), f3 = f + vec2(0., uPix.x * m / .1025);
      g = hh < 0. ? vec2(0.) : vec2(max(stroke(f2, r, 1.), .1), max(stroke(f3, r, 1.), .1)) - hh;
    } else a = 0.;
    if (a < .01) discard;
  } else {
    float dy = uYh - v.y, rw = pow(dy, .7) * 74., Zf = uF * HF / dy;
    int r0 = int(floor(rw));
    float Zb = Zf, Xb = (XC - v.x) * Zf / uF, Xe = Xb * max(1., 8.15 / Zf); // 台沿底下是立着的一面，尽头也得是直的
    if (Xe < uSt.x || Xe > uSt.y) discard;
    for (int j = -1; j <= 1; j++) {
      int rr = r0 + j;
      if (rr < 1) continue;
      float a0 = pow(float(rr) / 74., 1. / .7), a1 = pow(float(rr + 1) / 74., 1. / .7), hr = a1 - a0, dc = (a0 + a1) * .5, Zr = uF * HF / dc, cw = hr * 4.2 * Zr / uF, xx = (XC - v.x) * Zr / uF - uSt.x;
      int k0 = int(floor(xx / cw));
      for (int i = -1; i <= 1; i++) {
        int k = k0 + i;
        float r = h2(ivec2(k, rr * 7)), r2 = h2(ivec2(k + 401, rr * 7)), pr = float(j) + r * .9;
        if (b.on > 0. && pr < top) continue;
        float dj = dc + (r2 - .5) * hr * .5, xc = (float(k) + .5 + (r - .5) * .6) * cw;
        St t = St(vec2(XC - (xc + uSt.x) * uF / Zr, uYh - dj), normalize(vec2(1., (r - .5) * .12)), hr * vec2(2.7 * (.8 + .4 * r2), .60), (r2 - .5) * .3, fract(r * 91. + r2), 1.);
        if (sat(t, v) > 0.) top = pr, b = t, Zb = uF * HF / dj, Xb = xc + uSt.x;
      }
    }
    float r = b.on > 0. ? b.id : .5, w = Xb - uSt.x;
    vec2 tl = vec2(w / 1.5, Zb / 1.5);
    float jt = step(.94, fract(tl.x + .5 * mod(floor(tl.y), 2.))) + step(.90, fract(tl.y));
    c = mix(kU0, kU1, clamp(.18 + (r - .5) * .55 + .5 * smoothstep(13., 8.6, Zb), 0., 1.));
    c = mix(c, mix(kU1, kP2, .45), min(jt, 1.) * .5);
    c = mix(c, kZ2, step(.88, r) * .28), c = mix(c, kP2, step(r, .10) * .30);
    // 落在地上的花瓣、黄叶，一笔一片；冬天是几摊薄霜
    float li = sn(vec2(w / 26., Zb / 9. + .3)).r, r3 = fract(r * 29.3);
    if (uSn.y + uSn.z > .5) c = mix(c, uSn.y > .5 ? mix(kR0, kR1, r3) : r3 < .5 ? kR1 : r3 < .8 ? kR0 : kS1, step(fract(r * 13.7), .04 + .34 * smoothstep(.42, .66, li)) * step(8.75, Zb));
    c = mix(c, mix(kS0, kS1, r3), uDong * step(fract(r * 13.7), 1.5 * smoothstep(.40, .62, li)) * step(8.75, Zb) * .9);
    // 影子是紫的，斜斜的几道
    float lx = Xb - uSt.z + .62, lz = 11.2 - Zb, sh = step(abs(lz - .11 * abs(lx)), .10) * step(lx, .1) * step(-8., lx) * (1. - uNight * .7);
    // 画家和毛驴的影子连成一片；他走了，带走自己那一截
    float gk = smoothstep(0., 1.1, uGo.x);
    sh = max(sh, step(length(vec2((Xb - uSp.x + mix(1.1, 1.5, gk)) / mix(1.5, 1.05, gk), (Zb - uSp.y + .05) / .22)), 1.) * uSp.w);
    sh = max(sh, step(length(vec2((Xb - uSp.x + uGo.x + .3) / .68, (Zb - uSp.y + .05) / .20)), 1.) * uSp.w * uGo.y);
    c = mix(c, mix(kP2, kU1, .2), sh * .72);
    c = Zb < 8.75 ? (Zb < 8.15 ? mix(kP2, kU2, .65) : mix(kD0, kP0, .3 + r * .4)) : c;
    float q = length(vec2((Xb - uSt.z) / 2.8, (Zb - 11.2) / 2.8));
    c = mix(c, mix(cL, kZ0, r * .6), clamp(1.15 - q - (r - .5) * .5, 0., .85) * uSt.w * uNight);
    if (b.on > 0.) g = slope_(b, v);
    a = quay(dy, 8.15, Xe - uSt.x);
  }
  o = vec4(varnish(c, g, v, 1.5) * a, a);
}
`;
// 隧道：钻进马赛边上那座石灰岩的山，壁上有两万年前画的马、海雀和手印
export const FS_FX =
  OIL +
  `
in vec2 v;
out vec4 o;
uniform vec4 uTun;
uniform float uSpd;
void main() {
  float Z = 3.3, m = Z / uF, X = (XC - v.x) * m, e = .06 + uSpd * .42;
  float in0 = smoothstep(uTun.x - e, uTun.x + e, X) * smoothstep(uTun.y + e, uTun.y - e, X);
  if (in0 < .002) discard;
  float s = uTun.w - uTun.x, w0 = X + s, w = X + s * .06, y = (v.y - uYh) * m, top = -1.;
  vec2 p = vec2(w, y);
  St b = St(p, vec2(1., 0.), vec2(1.), 0., .5, -1.);
  for (int l = 0; l < 2; l++) {
    if (b.on > 0.) break;
    float cs = l == 0 ? .125 : .20;
    vec2 q = p / cs + float(l) * .37;
    ivec2 k0 = ivec2(floor(q));
    for (int j = -1; j <= 1; j++)
      for (int i = -1; i <= 1; i++) {
        ivec2 k = k0 + ivec2(i, j);
        float r = h2(k + l * 977), r2 = h2(k + l * 977 + 401), pr = fract(r * 37. + r2);
        if (pr < top || (l == 0 && r2 > .84)) continue;
        vec2 c = (vec2(k) + .5 + .5 * vec2(r - .5, r2 - .5) - float(l) * .37) * cs;
        float an = (sn(c * vec2(.055, .09) + .2).g - .5) * 5.4 + .4;
        St t = St(c, vec2(cos(an), sin(an)), cs * vec2(1.08, .40) * (.8 + .4 * r2), (r - .5) * .9, fract(r * 91. + r2), 1.);
        if (sat(t, p) > 0.) top = pr, b = t;
      }
  }
  float r = b.id, n = sn(b.c * .06).r, t = clamp(.95 - n * 1.15 + (r - .5) * .45, 0., 1.);
  vec3 c = mx(mix(kP0, kQ0, .45), mix(kQ1, kP1, .45), mix(kP2, kQ2, .55), t);
  c = mix(c, kZ2, step(.90, r) * .35), c = mix(c, kZ1, step(r, .07) * .28);
  // 画：g黑 b红 a手（周围喷一圈赭）
  vec2 u = vec2(w, y - .39) / 2.85;
  vec3 f = texture(uMd, vec2(u.x, .48 - u.y)).gba;
  float ok = step(abs(u.y), .5), jt = (r - .5) * .30;
  vec2 wd = vec2(.05);
  float blk = smoothstep(.5 - .06, .5 + .06, f.x + jt * .5) * ok, red = smoothstep(.44, .56, f.y + jt * .5) * ok, ha = smoothstep(.10, .34, f.z + jt * .4) * smoothstep(.62, .50, f.z) * ok;
  c = mix(c, mix(kA1, kA2, .25 + r * .4), ha * .86);
  c = mix(c, mix(kA0, kA1, r), red * .92);
  c = mix(c, mix(kK0, kP2, .10 + r * .22), blk * .93);
  float lx = (fract(w0 / 24.) - .5) * 24., bb = .16 + uSpd * 1.15, al = max(abs(lx) - bb, 0.), h = y - 1.12, L = .20 + .85 * exp(-al * .30) / (1. + uSpd * .45), up = .55 * exp(-h * h * 1.0) + .5 * exp(-h * h * .16);
  float gl = clamp(L * up * 1.15 + (r - .5) * .14, 0., 1.);
  c *= mix(vec3(.20, .17, .34), mix(vec3(1.), cL * 1.15, .6) * .98, gl);
  vec2 g = vec2(0.);
  if (b.on > 0.) { float z0 = sat(b, p); g = vec2(max(sat(b, p - vec2(uPix.x * m, 0.)), .08), max(sat(b, p + vec2(0., uPix.x * m)), .08)) - z0; }
  c = varnish(c, g, v, 1.5 * (.4 + gl));
  float ly = abs(h) / .05, lh = smoothstep(1., .5, ly) * smoothstep(bb + .55, bb * .45, abs(lx));
  c = mix(c, mix(cL, vec3(1.), .3), lh);
  c = mix(c, cF, clamp((exp(-abs(X - uTun.x) * 1.4) + exp(-abs(X - uTun.y) * 1.4)) * .5, 0., 1.));
  o = vec4(c * in0, in0);
}
`;
// 云：刀背抹上去的一片白，边上是一笔笔的，底下沾着紫
export const FS_XIA =
  OIL +
  CAPS +
  `
in vec2 v;
out vec4 o;
void main() {
  float e, A, d = body(v, .012, e, A), e2, A2;
  o = vec4(0.);
  if (min(d, e) > .022) discard;
  float foot = smoothstep(uE.z - uE.w, uE.z, v.y), top = -1., cs = .0165;
  vec2 q = v / cs;
  ivec2 k0 = ivec2(floor(q));
  St b = St(v, vec2(1., 0.), vec2(1.), 0., .5, -1.);
  float db = 0.;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      ivec2 k = k0 + ivec2(i, j);
      float r = h2(k + 31), r2 = h2(k + 431), pr = fract(r * 37. + r2);
      if (pr < top) continue;
      vec2 c = (vec2(k) + .5 + .5 * vec2(r - .5, r2 - .5)) * cs;
      float dc = body(c, .012, e2, A2);
      if (min(dc, e2) > .0012) continue;
      float an = (r - .5) * .7;
      St t = St(c, vec2(cos(an), sin(an)), cs * vec2(1.12, .42) * (.8 + .4 * r2), (r2 - .5) * .9, fract(r * 91. + r2), 1.);
      if (sat(t, v) > 0.) top = pr, b = t, db = dc;
    }
  float r = b.id, up = body(b.c + vec2(-.0035, .0095), .012, e2, A2), sd = smoothstep(-.007, .003, up), a = b.on > 0. ? 1. : smoothstep(-.001, -.004, d);
  if (a < .004) discard;
  vec3 c = mix(kN0, kN1, clamp(sd * .95 + (r - .5) * .16 * (1. + 2. * sd), 0., 1.));
  c = mix(c, kZ2, step(.86, r) * .30 * smoothstep(-.016, -.002, db)), c = mix(c, kZ1, step(r, .10) * .22 * smoothstep(-.014, -.002, db));
  vec2 g = b.on > 0. ? slope_(b, v) : vec2(0.);
  c = varnish(c, g, v, mix(.45, 1.5, smoothstep(-.014, -.001, d)));
  a *= mix(mix(.25, 1., foot), 1., uSo);
  o = vec4(c * a, a) * A;
}
`;
