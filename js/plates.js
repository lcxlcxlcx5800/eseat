// 制版。素材照着整块桌面画，一扇小窗用不着那么细：先看眼下这块画布上每样东西最大画多大，多出来的细节不要，重新排一张紧的；
// 再把通道两两一组压成BC5，4×4一块，只记两端和中间几级深浅。看上去一样，显存只要原来的几分之一。版印好了，原来那几张大图就放掉。
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
`,
  VS = `#version 300 es
layout(location = 0) in vec2 q;
void main() { gl_Position = vec4(q * 2. - 1., 0., 1.); }
`,
  // 一整条山：照抄第uK级，不够的几行用最底下那行补
  STRIP =
    HEAD +
    `
uniform sampler2D uA;
uniform ivec4 uR; // 从哪儿到哪儿
uniform ivec2 uO; // 放在哪儿
uniform int uK;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
void main() {
  vec4 s = texelFetch(uA, clamp(ivec2(gl_FragCoord.xy) - uO + uR.xy, uR.xy, uR.zw - 1), uK);
  o0 = vec4(s.rg, 0., 1.);
  o1 = vec4(s.ba, 0., 1.);
}
`,
  // 图集里的一样东西：墨线 深浅 ｜ 第三色 盖住 ｜ 料子甲 料子乙 ｜ 灯 雪（中国那条是叶）。当季不要雪，就连雪盖出去的那一圈也不要
  SHEET =
    HEAD +
    `
uniform sampler2D uA, uX;
uniform ivec4 uR;
uniform ivec2 uO;
uniform int uK;
uniform int uHalf; // 料子那张下半截从第几行起，0就是没有这一张
uniform float uOn; // 雪（叶）要不要：1要，0不要
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
layout(location = 3) out vec4 o3;
const float E = 1. / 255.;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) - uO + uR.xy;
  vec4 s = texelFetch(uA, p, uK), x = vec4(0.), y = vec4(0., s.a, 0., 0.);
  if (uHalf > 0) x = texelFetch(uX, p, uK), y = texelFetch(uX, p + ivec2(0, uHalf), uK);
  float A = mix(min(y.g, s.a), s.a, uOn), sn = clamp(y.r / max(s.a, E), 0., 1.) * uOn;
  vec3 m = clamp(s.rgb / max(s.a, E), 0., 1.) * A, z = clamp(x.rgb / max(y.g, E), 0., 1.) * A;
  o0 = vec4(m.rg, 0., 1.);
  o1 = vec4(m.b, A, 0., 1.);
  o2 = vec4(z.rg, 0., 1.);
  o3 = vec4(z.b, sn * A, 0., 1.);
}
`,
  // 一块十六个点压成两端加编号。两种记法都算一遍：八级的；或者六级另加纯黑纯白。哪种差得少用哪种
  PRESS =
    HEAD +
    `
uniform sampler2DArray uT;
uniform ivec2 uL; // 第几层，第几级
out uvec4 o;
uvec2 pack(int v[16]) {
  int lo = 255, hi = 0, l = 255, h = 0;
  for (int i = 0; i < 16; i++) {
    lo = min(lo, v[i]), hi = max(hi, v[i]);
    if (v[i] > 0 && v[i] < 255) l = min(l, v[i]), h = max(h, v[i]);
  }
  if (lo == hi) return uvec2(uint(hi) | uint(lo) << 8, 0u);
  int A[16], B[16];
  float ea = 0., eb = 0., wa = 7. / float(hi - lo), wb = h > l ? 5. / float(h - l) : 0.;
  bool two = h >= l && (lo == 0 || hi == 255);
  for (int i = 0; i < 16; i++) {
    int q = int(float(v[i] - lo) * wa + .5);
    float d = float(v[i] - lo) - float(q) / wa;
    ea += d * d;
    A[i] = q == 7 ? 0 : q == 0 ? 1 : 8 - q;
    if (!two) continue;
    if (v[i] == 0) B[i] = 6;
    else if (v[i] == 255) B[i] = 7;
    else {
      q = int(float(v[i] - l) * wb + .5);
      d = wb > 0. ? float(v[i] - l) - float(q) / wb : 0.;
      eb += d * d;
      B[i] = q == 0 ? 0 : q == 5 ? 1 : q + 1;
    }
  }
  bool b = two && eb < ea;
  uvec2 r = b ? uvec2(uint(l) | uint(h) << 8, 0u) : uvec2(uint(hi) | uint(lo) << 8, 0u);
  for (int i = 0; i < 16; i++) {
    uint k = uint(b ? B[i] : A[i]);
    int s = i * 3;
    if (s < 16) {
      r.x |= k << uint(16 + s);
      if (s > 13) r.y |= k >> uint(16 - s);
    } else r.y |= k << uint(s - 16);
  }
  return r;
}
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 4, m = textureSize(uT, uL.y).xy - 1;
  int r[16], g[16];
  for (int i = 0; i < 16; i++) {
    vec2 c = floor(texelFetch(uT, ivec3(min(b + ivec2(i & 3, i >> 2), m), uL.x), uL.y).rg * 255. + .5);
    r[i] = int(c.r), g[i] = int(c.g);
  }
  o = uvec4(pack(r), pack(g));
}
`;
const RG_RGTC2 = 0x8dbd,
  up = (n, m) => Math.ceil(n / m) * m;

export class Plates {
  // quad：画满一整块用的那个顶点数组；raw：不压，给不认BC5的机器用，也留着比对
  constructor(gl, quad, raw) {
    this.gl = gl;
    this.quad = quad;
    this.bc = !raw && gl.getExtension('EXT_texture_compression_rgtc');
    this.max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.p = {};
  }
  _prog(k, fs) {
    if (this.p[k]) return this.p[k];
    const gl = this.gl,
      p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error('制版: ' + gl.getShaderInfoLog(x));
      gl.attachShader(p, x);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('制版: ' + gl.getProgramInfoLog(p));
    const u = {};
    for (const n of ['uA', 'uX', 'uR', 'uO', 'uK', 'uHalf', 'uOn', 'uT', 'uL']) u[n] = gl.getUniformLocation(p, n);
    return (this.p[k] = { p, u });
  }
  // 临时放一张进显卡，连同它的各级缩小
  _in(im, w = im.naturalWidth, h = im.naturalHeight) {
    const gl = this.gl,
      t = gl.createTexture();
    let src = im;
    if (w !== src.naturalWidth || h !== src.naturalHeight) {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, w, h);
      src = c;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    im.src = ''; // 解开的原图几十兆一张，进了显卡就放掉，不等下一张也解开
    gl.generateMipmap(gl.TEXTURE_2D);
    return { t, w, h };
  }
  _array(f, w, h, n, lv, rep) {
    const gl = this.gl,
      t = gl.createTexture(),
      q = (a, b) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, b);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, f, w, h, n);
    q(gl.TEXTURE_WRAP_S, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    q(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    q(gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    q(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }
  // 先印成没压过的一叠：每层两个通道
  _print(w, h, n, lv, rep, draw) {
    const gl = this.gl,
      t = this._array(gl.RG8, w, h, n, lv, rep),
      fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    for (let i = 0; i < n; i++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t, 0, i);
    gl.drawBuffers([...Array(n).keys()].map((i) => gl.COLOR_ATTACHMENT0 + i));
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.quad);
    gl.enable(gl.SCISSOR_TEST);
    draw();
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    return this.bc ? this._press(t, w, h, n, lv, rep) : t;
  }
  _press(src, w, h, n, lv, rep) {
    const gl = this.gl,
      t = this._array(RG_RGTC2, w, h, n, lv, rep),
      { p, u } = this._prog('press', PRESS),
      rb = gl.createRenderbuffer(),
      fb = gl.createFramebuffer(),
      d = new Uint32Array(w * h * 0.25);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA32UI, w / 4, h / 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    gl.useProgram(p);
    gl.uniform1i(u.uT, 0);
    for (let l = 0; l < lv; l++)
      for (let i = 0; i < n; i++) {
        const W = w >> l,
          H = h >> l,
          m = (W * H) / 4;
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, src);
        gl.viewport(0, 0, W / 4, H / 4);
        gl.uniform2i(u.uL, i, l);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.readPixels(0, 0, W / 4, H / 4, gl.RGBA_INTEGER, gl.UNSIGNED_INT, d);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
        gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, l, 0, 0, i, W, H, 1, RG_RGTC2, d.subarray(0, m));
      }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteRenderbuffer(rb);
    gl.deleteTexture(src);
    return t;
  }
  // 一整条山。k：缩几级。返回贴图，和画真正占了几成高
  strip(img, k, rep) {
    const gl = this.gl,
      z = Math.min(1, this.max / Math.max(img.naturalWidth, img.naturalHeight)), // 有的手机装不下这么大一张
      a = this._in(img, Math.round(img.naturalWidth * z), Math.round(img.naturalHeight * z)),
      w = a.w >> k,
      h = a.h >> k,
      W = up(w, 32),
      H = up(h, 32),
      { p, u } = this._prog('strip', STRIP);
    const t = this._print(W, H, 2, 4, rep, () => {
      gl.useProgram(p);
      gl.uniform1i(u.uA, 0);
      gl.uniform1i(u.uK, k);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.uniform4i(u.uR, 0, 0, w, h);
      gl.uniform2i(u.uO, 0, 0);
      gl.scissor(0, 0, W, H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.deleteTexture(a.t);
    return { t, y: h / H, x: w / W, bytes: this._size(W, H, 2, 4) };
  }
  // 一张图集。map里每行头四个数是它在原图里的位置；k(名字)：缩几级；on：雪（叶）要不要
  sheet(img, aux, map, k, on = 1) {
    const gl = this.gl,
      z = Math.min(1, this.max / Math.max(img.naturalWidth, img.naturalHeight, aux?.naturalHeight || 0)),
      w0 = Math.round(img.naturalWidth * z),
      h0 = Math.round((img.naturalHeight * z) / 8) * 8,
      a = this._in(img, w0, h0),
      x = aux ? this._in(aux, w0, h0 * 2) : null,
      L = [];
    for (const n in map) {
      const [u, v, w, h] = map[n],
        q = k(n),
        s = 2 ** q,
        X = (u * a.w) / s,
        Y = (v * a.h) / s,
        x0 = Math.floor(X + 0.01),
        y0 = Math.floor(Y + 0.01),
        x1 = Math.min(a.w >> q, Math.ceil(X + (w * a.w) / s - 0.01)),
        y1 = Math.min(a.h >> q, Math.ceil(Y + (h * a.h) / s - 0.01));
      // 和原图对齐到同一格，再往下缩几级，得到的还是原来那几级
      L.push({ n, q, x0, y0, x1, y1, X, Y, w: (w * a.w) / s, h: (h * a.h) / s, dx: x0 & 7, dy: y0 & 7 });
    }
    const lay = this._pack(L),
      { W, H } = lay,
      out = {},
      n = x ? 4 : 2,
      { p, u } = this._prog(
        'sheet' + n,
        n === 4 ? SHEET : SHEET.replace(/layout\(location = [23]\).*\n|  o[23] = .*\n/g, ''),
      );
    const t = this._print(W, H, n, 5, 0, () => {
      gl.useProgram(p);
      gl.uniform1i(u.uA, 0);
      gl.uniform1i(u.uX, 1);
      gl.uniform1f(u.uOn, on);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, x ? x.t : a.t);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, a.t);
      for (const o of L) {
        const X0 = o.px + o.dx,
          Y0 = o.py + o.dy;
        gl.uniform1i(u.uK, o.q);
        gl.uniform1i(u.uHalf, x ? a.h >> o.q : 0);
        gl.uniform4i(u.uR, o.x0, o.y0, o.x1, o.y1);
        gl.uniform2i(u.uO, X0, Y0);
        gl.scissor(X0, Y0, o.x1 - o.x0, o.y1 - o.y0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        out[o.n] = [(X0 + o.X - o.x0) / W, (Y0 + o.Y - o.y0) / H, o.w / W, o.h / H, ...map[o.n].slice(4)];
      }
    });
    gl.deleteTexture(a.t);
    if (x) gl.deleteTexture(x.t);
    return { t, map: out, bytes: this._size(W, H, n, 5), W, H };
  }
  // 像码箱子：高的先放，每一件都放到能落得最低的地方；几种宽度试一遍，挑最省的
  _pack(L) {
    let all = 0;
    for (const o of L) {
      o.bw = up(o.dx + o.x1 - o.x0 + 4, 8);
      o.bh = up(o.dy + o.y1 - o.y0 + 4, 8);
      all += o.bw * o.bh;
    }
    const S = [...L].sort((a, b) => b.bh - a.bh || b.bw - a.bw),
      wide = Math.max(...S.map((o) => o.bw)),
      side = Math.sqrt(all);
    let best = null;
    for (const k of [0.6, 0.75, 0.9, 1, 1.12, 1.3, 1.5, 1.8]) {
      const W = Math.min(up(Math.max(side * k, wide), 64), this.max & ~63),
        N = W / 8,
        top = new Uint16Array(N), // 每八个像素宽的一条，已经码到多高
        at = [];
      let H = 0;
      for (const o of S) {
        const n = o.bw / 8;
        let x = 0,
          y = 1e9;
        for (let i = 0; i + n <= N; i++) {
          let m = 0,
            j = i;
          for (; j < i + n && m < y; j++) if (top[j] > m) m = top[j];
          if (j === i + n && m < y) ((x = i), (y = m));
        }
        top.fill(y + o.bh, x, x + n);
        at.push([o, x * 8, y]);
        H = Math.max(H, y + o.bh);
      }
      H = up(H, 64);
      if (H <= this.max && !(best && W * H >= best.W * best.H)) best = { W, H, at };
    }
    for (const [o, x, y] of best.at) ((o.px = x), (o.py = y));
    return best;
  }
  _size(w, h, n, lv) {
    let s = 0;
    for (let l = 0; l < lv; l++) s += (w >> l) * (h >> l) * n * (this.bc ? 1 : 2);
    return s;
  }
}
