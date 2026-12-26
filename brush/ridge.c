// 山脊网络：主脊→支脊→小脊逐级生长，坡面是干净的折面，像木版画里一刀一刀刻出来的山。
// 通道：R=左侧来光的明暗 G=右侧来光的明暗 B=高度+沟槽(决定哪里留雪) A=覆盖
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef unsigned char u8;
typedef unsigned int u32;
static u32 rs = 1;
static inline float rnd(void) {
  rs ^= rs << 13;
  rs ^= rs >> 17;
  rs ^= rs << 5;
  return (rs >> 8) / 16777216.f;
}
static float rr(float a, float b) {
  return a + (b - a) * rnd();
}
static float gx[4096], gy[4096];
static u8 pm[8192];
static void seed(u32 s) {
  rs = s * 2654435761u | 1;
  for (int i = 0; i < 4096; i++) {
    float a = rnd() * 6.2831853f;
    gx[i] = cosf(a);
    gy[i] = sinf(a);
  }
  for (int i = 0; i < 256; i++) pm[i] = i;
  for (int i = 255; i > 0; i--) {
    int j = (int)(rnd() * (i + 1));
    u8 t = pm[i];
    pm[i] = pm[j];
    pm[j] = t;
  }
  for (int i = 256; i < 8192; i++) pm[i] = pm[i & 255];
}
static inline float gn(float x, float y, int P, int o) {
  int ix = (int)floorf(x), iy = (int)floorf(y);
  float fx = x - ix, fy = y - iy;
  float u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  float r[4];
  for (int k = 0; k < 4; k++) {
    int a = ix + (k & 1), b = iy + (k >> 1);
    a = ((a % P) + P) % P;
    int h = pm[(pm[(a + o * 37) & 255] + b + o * 91) & 255] + ((a * 7 + b * 13 + o * 101) & 3) * 256;
    h &= 4095;
    r[k] = gx[h] * (fx - (k & 1)) + gy[h] * (fy - (k >> 1));
  }
  float a = r[0] + (r[1] - r[0]) * u, b = r[2] + (r[3] - r[2]) * u;
  return (a + (b - a) * v) * 1.5f;
}
static float cl(float x, float a, float b) {
  return x < a ? a : x > b ? b : x;
}
static float ss(float a, float b, float x) {
  float t = cl((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
typedef struct {
  float x0, z0, h0, x1, z1, h1, k;
} Seg;
static Seg S[400000];
static int ns = 0;
static int W, D;
static float SL;
static void seg(float x0, float z0, float h0, float x1, float z1, float h1, float k) {
  if (ns < 400000) {
    Seg s = {x0, z0, h0, x1, z1, h1, k};
    S[ns++] = s;
  }
}
// 一条支脊：从高处往外走，边走边降，左右交替再分叉
static void spur(float x, float z, float h, float ang, float len, int lv, float k) {
  int n = lv == 1 ? 9 : lv == 2 ? 6 : 4;
  float st = len / n;
  int side = rnd() < .5 ? 1 : -1;
  if (h < W * .0022f || z < -W * .02f || len < W * .004f) return;
  float wob = 0, g = k * (lv == 1 ? rr(.56f, .66f) : lv == 2 ? rr(.60f, .74f) : rr(.64f, .80f));
  for (int i = 0; i < n; i++) {
    float t0 = (float)i / n;
    wob = wob * .35f + rr(-.32f, .32f);
    float a = ang + wob;
    float nx = x + cosf(a) * st, nz = z + sinf(a) * st;
    float nh = h - st * g * rr(.75f, 1.25f) * (1.22f - .44f * t0);
    if (nh < 0) nh = 0;
    seg(x, z, h, nx, nz, nh, k);
    if (lv < 4 && (i > 0 || lv == 1)) {
      float l2 = fminf(len *
                           (lv == 1   ? rr(.26f, .44f)
                            : lv == 2 ? rr(.28f, .44f)
                                      : rr(.26f, .40f)) *
                           (1 - t0 * .40f),
                       nh / k * 1.7f);
      spur(nx, nz, nh, a + side * rr(.70f, 1.10f), l2, lv + 1, k);
      side = -side;
      if (lv == 1 && rnd() < .6f) spur(nx, nz, nh, a + side * rr(.70f, 1.10f), l2 * .8f, lv + 1, k);
    }
    x = nx;
    z = nz;
    h = nh;
    if (h <= 0) break;
  }
}
static int argc_;
int main(int c, char** v) {
  argc_ = c;
  W = atoi(v[1]);
  D = atoi(v[2]);
  int OH = atoi(v[3]);
  u32 sd = atoi(v[4]);
  int NP = atoi(v[5]);
  float amp = atof(v[6]);
  SL = atof(v[7]);
  float SY = atof(v[8]), tilt = atof(v[9]);
  float rough = atof(v[10]);
  int UP = 2;
  seed(sd);
  int MODE = argc_ > 12 ? atoi(v[12]) : 0;
  float H = W * amp;
  if (MODE == 1) {
    float cx = W * .5f, cz = D * .62f;
    seg(cx - W * .018f, cz, H, cx + W * .018f, cz, H * .985f, SL);
    for (int i = 0; i < 64; i++) {
      float a = -3.1416f * (i + rr(.1f, .9f)) / 64 + rr(-.02f, .02f);
      float x = cx + cosf(a) * W * .018f, z = cz + sinf(a) * 6, h = H * .985f;
      float g = SL * rr(.90f, .965f);
      int n = 16;
      float st = H / SL * 1.12f / n;
      for (int q = 0; q < n; q++) {
        a += rr(-.035f, .035f);
        float nx = x + cosf(a) * st, nz = z + sinf(a) * st, nh = h - st * g * rr(.92f, 1.08f);
        if (nh < 0) nh = 0;
        seg(x, z, h, nx, nz, nh, SL * 1.02f);
        if (q > 4 && rnd() < .5f) {
          float b = a + (rnd() < .5 ? -1 : 1) * rr(.25f, .5f), l = st * rr(1.5f, 3.f);
          seg(nx, nz, nh, nx + cosf(b) * l, nz + sinf(b) * l, fmaxf(0, nh - l * SL * .93f), SL * 1.02f);
        }
        x = nx;
        z = nz;
        h = nh;
        if (h <= 0) break;
      }
    }
  } else {
    float H = W * amp;
    float mx[256], mz[256], mh[256];
    int M = NP * 4;
    float acc2 = 0, gp[256];
    for (int i = 0; i < M; i++) {
      gp[i] = rr(.45f, 1.6f) * (i % 4 == 0 ? 1.25f : 1.f);
      acc2 += gp[i];
    }
    float run = 0;
    float cur = 1;
    for (int i = 0; i < M; i++) {
      mx[i] = run / acc2 * W;
      run += gp[i];
      mz[i] = D * (.60f + .13f * sinf(i * 1.7f + sd) + rr(-.05f, .05f));
      int p = i % 4;
      if (p == 0) {
        float q = rnd();
        cur = q < .22f ? 1.f : q < .6f ? rr(.62f, .80f) : rr(.40f, .58f);
      }
      mh[i] = H * (p == 0 ? cur : p == 2 ? cur * rr(.46f, .74f) : cur * rr(.62f, .90f));
    }
    for (int i = 0; i < M; i++) {
      int j = (i + 1) % M;
      float x1 = mx[j] + (j == 0 ? W : 0);
      int n = 3;
      float x = mx[i], z = mz[i], h = mh[i];
      for (int q = 1; q <= n; q++) {
        float t = (float)q / n;
        float nx = mx[i] + (x1 - mx[i]) * t + (q < n ? rr(-.02f, .02f) * W / M : 0),
              nz = mz[i] + (mz[j] - mz[i]) * t + (q < n ? rr(-6, 6) : 0),
              nh = mh[i] + (mh[j] - mh[i]) * t - (q < n ? H * rr(.0f, .05f) : 0);
        seg(x, z, h, nx, nz, nh, SL);
        spur(x, z, h, -1.5708f + rr(-.55f, .55f), h / SL * rr(1.45f, 1.75f), 1, SL);
        x = nx;
        z = nz;
        h = nh;
      }
    }
    // 前山：矮一点，压住山脚
    for (int i = 0; i < NP * 3; i++) {
      float x = (i + rnd()) / (NP * 3) * W, z = D * rr(.16f, .30f), h = H * rr(.10f, .26f);
      float x2 = x + W * rr(-.05f, .05f);
      seg(x, z, h, x2, z + rr(-9, 9), h * .7f, SL * .8f);
      spur(x, z, h, -1.5708f + rr(-.7f, .7f), h / SL * 1.6f, 2, SL * .8f);
      spur(x2, z, h * .7f, -1.5708f + rr(-.7f, .7f), h / SL, 2, SL * .8f);
    }
  }
  fprintf(stderr, "segs %d\n", ns);
  float* h = malloc(4 * W * D);
  for (int i = 0; i < W * D; i++) h[i] = 0;
  for (int s = 0; s < ns; s++) {
    Seg q = S[s];
    float R = fmaxf(q.h0, q.h1) / q.k + 2;
    int za = (int)fmaxf(0, fminf(q.z0, q.z1) - R), zb = (int)fminf(D - 1, fmaxf(q.z0, q.z1) + R),
        xa = (int)(fminf(q.x0, q.x1) - R), xb = (int)(fmaxf(q.x0, q.x1) + R);
    float dx = q.x1 - q.x0, dz = q.z1 - q.z0, l2 = dx * dx + dz * dz + 1e-6f;
    for (int z = za; z <= zb; z++)
      for (int x = xa; x <= xb; x++) {
        float t = cl(((x - q.x0) * dx + (z - q.z0) * dz) / l2, 0, 1);
        float ex = x - (q.x0 + dx * t), ez = z - (q.z0 + dz * t);
        float y = q.h0 + (q.h1 - q.h0) * t - q.k * sqrtf(ex * ex + ez * ez);
        int xx = ((x % W) + W) % W;
        float* p = h + z * W + xx;
        if (y > *p) *p = y;
      }
  }
  if (MODE == 1)
    for (int i = 0; i < W * D; i++) {
      float e = h[i] / H;
      e = (expf(1.35f * e) - 1) / (expf(1.35f) - 1);
      int x = i % W;
      float top = .955f + .018f * sinf(x * .21f) + .012f * sinf(x * .53f + 1);
      if (e > top) e = top + (e - top) * .12f;
      h[i] = e * H;
    }
  // 细碎起伏：顺坡方向拉长
  for (int z = 0; z < D; z++)
    for (int x = 0; x < W; x++) {
      float X = (float)x / W, Z = (float)z / W;
      float n =
          gn(X * 30, Z * 12, 30, 1) * .6f + gn(X * 90, Z * 34, 90, 2) * .28f + gn(X * 220, Z * 80, 220, 3) * .10f;
      float e = h[z * W + x] / H;
      h[z * W + x] += n * H * rough * (.25f + e);
      if (h[z * W + x] < 0) h[z * W + x] = 0;
    }
  if (getenv("DUMPH")) {
    FILE* g = fopen(getenv("DUMPH"), "wb");
    fwrite(&W, 4, 1, g);
    fwrite(&D, 4, 1, g);
    fwrite(&H, 4, 1, g);
    fwrite(h, 4, (size_t)W * D, g);
    fclose(g);
  }  // 高程另存一份，给线描用
#define AT(x, z) h[(z) * W + (((x) % W + W) % W)]
  float *L = malloc(4 * W * D), *Rr = malloc(4 * W * D), *Sn = malloc(4 * W * D), *bl = malloc(4 * W * D),
        *t = malloc(4 * W * D);
  int BR = W / 150 + 2;
  for (int z = 0; z < D; z++)
    for (int x = 0; x < W; x++) {
      float s = 0;
      for (int i = -BR; i <= BR; i++) s += AT(x + i, z);
      t[z * W + x] = s / (2 * BR + 1);
    }
  for (int z = 0; z < D; z++)
    for (int x = 0; x < W; x++) {
      float s = 0;
      int n = 0;
      for (int i = -BR; i <= BR; i++) {
        int q = z + i;
        if (q >= 0 && q < D) {
          s += t[q * W + x];
          n++;
        }
      }
      bl[z * W + x] = s / n;
    }
  for (int z = 0; z < D; z++)
    for (int x = 0; x < W; x++) {
      int z0 = z > 0 ? z - 1 : 0, z1 = z < D - 1 ? z + 1 : z;
      float g1 = (AT(x + 1, z) - AT(x - 1, z)) * .5f, g2 = (AT(x, z1) - AT(x, z0)) / (z1 - z0);
      float il = 1 / sqrtf(g1 * g1 + g2 * g2 + 1), nx = -g1 * il, ny = il, nz = -g2 * il;
      float cv = (h[z * W + x] - bl[z * W + x]) / (H * .045f);
      float ao = cl(.72f + cv * .5f, .25f, 1.15f);
      L[z * W + x] = cl((-nx * .86f + ny * .30f - nz * .30f) * 1.05f + .12f, 0, 1) * (.5f + .5f * ao);
      Rr[z * W + x] = cl((nx * .86f + ny * .30f - nz * .30f) * 1.05f + .12f, 0, 1) * (.5f + .5f * ao);
      float e = h[z * W + x] / H;
      Sn[z * W + x] = cl(e * .80f + .12f - cv * .16f + .10f * gn((float)x / W * 60, (float)z / W * 26, 60, 5), 0, 1);
    }
  int OW = W * UP, V = 3;
  float* acc = calloc((size_t)OW * OH * 4, 4);
  for (int X = 0; X < OW; X++) {
    float fx = (X + .5f) / UP - .5f;
    int x0 = (int)floorf(fx);
    float q = fx - x0;
    float top = 0;
    for (int z = 0; z < D - 1; z++)
      for (int sub = 0; sub < 2; sub++) {
        float zz = z + sub * .5f, fz = sub * .5f;
#define BI(A)                                                                                       \
  ((A[z * W + ((x0 % W + W) % W)] * (1 - q) + A[z * W + (((x0 + 1) % W + W) % W)] * q) * (1 - fz) + \
   (A[(z + 1) * W + ((x0 % W + W) % W)] * (1 - q) + A[(z + 1) * W + (((x0 + 1) % W + W) % W)] * q) * fz)
        float y = (BI(h) * SY + zz * tilt) * V;
        if (y > top) {
          float l = BI(L), r = BI(Rr), s = BI(Sn);
          int a = (int)top, b = (int)y;
          for (int yy = a; yy < b; yy++) {
            int oy = OH - 1 - yy / V;
            if (oy < 0) break;
            float* p = acc + ((size_t)oy * OW + X) * 4;
            p[0] += l;
            p[1] += r;
            p[2] += s;
            p[3] += 1;
          }
          top = y;
        }
      }
  }
  if (MODE == 2) {  // 把树种到坡上：从远到近，按深度遮挡
    int nT = argc_ > 13 ? atoi(v[13]) : 9000;
    float* zb = malloc(sizeof(float) * OW * OH);
    for (int i = 0; i < OW * OH; i++) zb[i] = 1e9f;
    for (int X = 0; X < OW; X++) {
      float fx = (X + .5f) / UP - .5f;
      int x0 = (int)floorf(fx);
      float q = fx - x0;
      int top = 0;
      for (int z = 0; z < D - 1; z++) {
        float fz = 0;
        float y = BI(h) * SY + z * tilt;
        for (int yy = top; yy < (int)y; yy++) {
          int oy = OH - 1 - yy;
          if (oy >= 0) zb[oy * OW + X] = z;
        }
        if ((int)y > top) top = (int)y;
      }
    }
    int ns2 = argc_ - 14;
    int sw[16], sh[16];
    u8* sp[16];
    for (int k = 0; k < ns2 && k < 16; k++) {
      FILE* g = fopen(v[14 + k], "rb");
      char ln[128];
      while (fgets(ln, 128, g)) {
        sscanf(ln, "WIDTH %d", &sw[k]);
        sscanf(ln, "HEIGHT %d", &sh[k]);
        if (!strncmp(ln, "ENDHDR", 6)) break;
      }
      sp[k] = malloc(sw[k] * sh[k] * 4);
      fread(sp[k], 1, sw[k] * sh[k] * 4, g);
      fclose(g);
    }
    typedef struct {
      float x, z, s;
      int k;
    } Tr;
    Tr* tr = malloc(sizeof(Tr) * nT);
    int m = 0;
    for (int i = 0; i < nT * 6 && m < nT; i++) {
      float x = rnd() * W, z = powf(rnd(), 1.25f) * (D - 4);
      float d = gn(x / W * 22, z / W * 22, 22, 4) * .6f + gn(x / W * 60, z / W * 60, 60, 6) * .35f;
      if (d < -.10f) continue;
      if (h[(int)z * W + (int)x] < 1.2f) continue;
      tr[m++] = (Tr){x, z, rr(.72f, 1.25f) * (1 + .25f * d), (int)(rnd() * ns2) % ns2};
    }
    for (int i = 0; i < m; i++)
      for (int j = i + 1; j < m && j < i + 1; j++);
    int cmp(const void* a, const void* b) {
      float d = ((Tr*)b)->z - ((Tr*)a)->z;
      return d > 0 ? 1 : d < 0 ? -1 : 0;
    }
    qsort(tr, m, sizeof(Tr), cmp);
    float TH = atof(v[10]) * 0 + W * .0105f;
    for (int i = 0; i < m; i++) {
      Tr t = tr[i];
      int k = t.k;
      int xi = (int)t.x, zi = (int)t.z;
      float y = h[zi * W + xi] * SY + t.z * tilt;
      float ph = TH * UP * t.s * (1.12f - .35f * t.z / D);
      float sc = ph / sh[k];
      int w = (int)(sw[k] * sc) + 1, hh = (int)ph + 1;
      float sl = .55f + .75f * L[zi * W + xi], sr = .55f + .75f * Rr[zi * W + xi];
      for (int py = 0; py < hh; py++)
        for (int px = 0; px < w; px++) {
          float sx0 = px / sc, sx1 = (px + 1) / sc, sy0 = py / sc, sy1 = (py + 1) / sc;
          float a = 0, q0 = 0, q1 = 0, n = 0;
          for (int yy = (int)sy0; yy < sy1 && yy < sh[k]; yy++)
            for (int xx = (int)sx0; xx < sx1 && xx < sw[k]; xx++) {
              u8* u = sp[k] + (yy * sw[k] + xx) * 4;
              float al = u[3] / 255.f;
              a += al;
              q0 += u[0] * al;
              q1 += u[1] * al;
              n++;
            }
          if (n == 0 || a <= 0) continue;
          q0 /= a * 255;
          q1 /= a * 255;
          a /= n;
          int X = (int)(t.x * UP) - w / 2 + px;
          X = ((X % OW) + OW) % OW;
          int oy = OH - 1 - (int)y - (hh - 1 - py) + 1;
          if (oy < 0 || oy >= OH) continue;
          int id = oy * OW + X;
          if (t.z > zb[id] + 1.5f) continue;
          float* p = acc + (size_t)id * 4;
          float n0 = fmaxf(p[3], 1e-3f);
          float b0 = p[0] / n0, b1 = p[1] / n0, b2 = p[2] / n0, ba = cl(p[3] / V, 0, 1);
          b0 = b0 * (1 - a) + q0 * sl * a;
          b1 = b1 * (1 - a) + q0 * sr * a;
          b2 = b2 * (1 - a) + (q1 * .62f) * a;
          ba = ba + (1 - ba) * a;
          p[0] = b0 * ba * V;
          p[1] = b1 * ba * V;
          p[2] = b2 * ba * V;
          p[3] = ba * V;
          if (a > .5f) zb[id] = t.z;
        }
    }
  }
  FILE* f = fopen(v[11], "wb");
  fprintf(f, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", OW, OH);
  u8* o = malloc((size_t)OW * OH * 4);
  for (int i = 0; i < OW * OH; i++) {
    float n = acc[i * 4 + 3];
    for (int k = 0; k < 3; k++) o[i * 4 + k] = n > 0 ? (u8)(cl(acc[i * 4 + k] / n, 0, 1) * 255 + .5f) : 0;
    o[i * 4 + 3] = (u8)(cl(n / V, 0, 1) * 255 + .5f);
  }
  fwrite(o, 1, (size_t)OW * OH * 4, f);
  fclose(f);
  return 0;
}
