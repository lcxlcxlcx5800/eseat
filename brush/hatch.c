// 线描山：读高程，顺着坡往下排线。受光面留白，背光面密；山脊勾一道有粗细的线。
// 通道：R=线 G=明暗 B=雪(高处、缓处) A=覆盖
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
static float cl(float x, float a, float b) {
  return x < a ? a : x > b ? b : x;
}
static float ss(float a, float b, float x) {
  float t = cl((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
static float mx(float a, float b, float t) {
  return a + (b - a) * t;
}
static float hs(int x, int y, int o) {
  u32 n = (u32)x * 374761393u + (u32)y * 668265263u + (u32)o * 1274126177u;
  n = (n ^ (n >> 13)) * 1274126177u;
  return ((n ^ (n >> 16)) & 0xffffff) / 16777216.f;
}
static float vn(float x, float y, int P, int o) {
  int ix = (int)floorf(x), iy = (int)floorf(y);
  float fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  int a = ((ix % P) + P) % P, b = ((ix + 1) % P + P) % P;
  return mx(mx(hs(a, iy, o), hs(b, iy, o), fx), mx(hs(a, iy + 1, o), hs(b, iy + 1, o), fx), fy);
}
static int W, D, UP, OW, OH;
static float HM, SY, TL;
static float *h, *zb, *xb, *L, *Al, *Tn, *Sn;
static int* near_;
static float HA(float x, float z) {
  z = cl(z, 0, D - 1.001f);
  int x0 = (int)floorf(x), z0 = (int)z;
  float fx = x - x0, fz = z - z0;
  int a = ((x0 % W) + W) % W, b = (a + 1) % W;
  return mx(mx(h[z0 * W + a], h[z0 * W + b], fx), mx(h[(z0 + 1) * W + a], h[(z0 + 1) * W + b], fx), fz);
}
static void dab(float x0, float y0, float x1, float y1, float w0, float w1, float k) {
  float R = fmaxf(w0, w1) * .5f + 1.2f;
  int ya = (int)floorf(fminf(y0, y1) - R), yb = (int)ceilf(fmaxf(y0, y1) + R), xa = (int)floorf(fminf(x0, x1) - R),
      xc = (int)ceilf(fmaxf(x0, x1) + R);
  float dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy + 1e-6f;
  for (int y = ya < 0 ? 0 : ya; y <= yb && y < OH; y++)
    for (int x = xa; x <= xc; x++) {
      float t = cl(((x + .5f - x0) * dx + (y + .5f - y0) * dy) / l, 0, 1);
      float ex = x + .5f - x0 - dx * t, ey = y + .5f - y0 - dy * t;
      float d = sqrtf(ex * ex + ey * ey), w = mx(w0, w1, t) * .5f;
      float c = cl(w + .5f - d, 0, 1) * (w < .5f ? w * 2 : 1) * k;
      int X = ((x % OW) + OW) % OW;
      float* p = L + y * OW + X;
      if (c > *p) *p = c;
    }
}
// 图上一点沿坡向下的方向
static int dir(float X, float Y, float* vx, float* vy, float* zz) {
  int x = (((int)floorf(X)) % OW + OW) % OW, y = (int)floorf(Y);
  if (y < 0 || y >= OH) return 0;
  int i = y * OW + x;
  if (zb[i] > 1e8f) return 0;
  float xs = xb[i], zs = zb[i], e = 2.2f;
  float gx = (HA(xs + e, zs) - HA(xs - e, zs)) / (2 * e), gz = (HA(xs, zs + e) - HA(xs, zs - e)) / (2 * e),
        g = sqrtf(gx * gx + gz * gz);
  if (g < .03f) return 0;
  float dx = -gx / g, dz = -gz / g, dy = -g * SY + dz * TL;
  float l = sqrtf(dx * dx + dy * dy) + 1e-6f;
  *vx = dx / l;
  *vy = -dy / l;
  *zz = zs;
  return 1;
}                            // y向下
int main(int c, char** v) {  // hatch 高程 出图 OH UP SY tilt 稀 密 粗 种子 [树数 树高]
  FILE* f = fopen(v[1], "rb");
  fread(&W, 4, 1, f);
  fread(&D, 4, 1, f);
  fread(&HM, 4, 1, f);
  h = malloc(4 * (size_t)W * D);
  fread(h, 4, (size_t)W * D, f);
  fclose(f);
  OH = atoi(v[3]);
  UP = atoi(v[4]);
  SY = atof(v[5]);
  TL = atof(v[6]);
  float sparse = atof(v[7]), dense = atof(v[8]), wd = atof(v[9]);
  rs = atoi(v[10]) * 2654435761u | 1;
  int NT = c > 11 ? atoi(v[11]) : 0;
  float TH = c > 12 ? atof(v[12]) : 0;
  OW = W * UP;
  size_t N = (size_t)OW * OH;
  zb = malloc(4 * N);
  xb = malloc(4 * N);
  L = calloc(N, 4);
  Al = calloc(N, 4);
  Tn = calloc(N, 4);
  Sn = calloc(N, 4);
  for (size_t i = 0; i < N; i++) zb[i] = 1e9f;
  // 投影：每个像素落在坡上哪一点
  for (int X = 0; X < OW; X++) {
    float fx = (X + .5f) / UP;
    float top = 0;
    for (float z = 0; z < D - 1; z += .25f) {
      float y = (HA(fx, z) * SY + z * TL) * UP;
      if (y > top) {
        for (int yy = (int)top; yy < (int)y; yy++) {
          int oy = OH - 1 - yy;
          if (oy < 0) break;
          zb[oy * OW + X] = z;
          xb[oy * OW + X] = fx;
        }
        top = y;
      }
    }
  }
  float* bl = malloc(4 * (size_t)W * D);
  {
    int B = W / 170 + 2;
    float* t = malloc(4 * (size_t)W * D);
    for (int z = 0; z < D; z++)
      for (int x = 0; x < W; x++) {
        float s = 0;
        for (int i = -B; i <= B; i++) s += h[z * W + ((x + i) % W + W) % W];
        t[z * W + x] = s / (2 * B + 1);
      }
    for (int z = 0; z < D; z++)
      for (int x = 0; x < W; x++) {
        float s = 0;
        int n = 0;
        for (int i = -B; i <= B; i++) {
          int q = z + i;
          if (q >= 0 && q < D) {
            s += t[q * W + x];
            n++;
          }
        }
        bl[z * W + x] = s / n;
      }
    free(t);
  }
  for (size_t i = 0; i < N; i++)
    if (zb[i] < 1e8f) {
      float x = xb[i], z = zb[i], e = 1.5f;
      float gx = (HA(x + e, z) - HA(x - e, z)) / (2 * e), gz = (HA(x, z + e) - HA(x, z - e)) / (2 * e),
            il = 1 / sqrtf(gx * gx + gz * gz + 1), nx = -gx * il, ny = il, nz = -gz * il;
      float cv = (h[(int)z * W + ((int)x) % W] - bl[(int)z * W + ((int)x) % W]) / (HM * .045f);
      float ao = cl(.74f + cv * .5f, .2f, 1.15f);
      Tn[i] = cl(((-nx * .86f + ny * .34f - nz * .30f) * 1.05f + .14f) * (.42f + .58f * ao), 0, 1);
      float el = HA(x, z) / HM;
      Sn[i] = cl(el * .85f + .10f - cv * .18f + .14f * (vn(x / W * 70, z / W * 30, 70, 5) - .5f), 0, 1);
      Al[i] = 1;
    }
  // 排线：图面上均匀撒种，越暗越密；碰到别的线、断崖、画外就停
  int CS = 2, GW = OW / CS, GH = OH / CS + 1;
  float* oc = malloc(4 * (size_t)GW * GH);
  for (int i = 0; i < GW * GH; i++) oc[i] = 0;  // 占位格：记下附近线要求的间距
  long tries = (long)N / 5;
  int lines = 0;
  static float px[4096], py[4096];
  for (int pass = 0; pass < 4; pass++)
    for (long t = 0; t < tries; t++) {
      float X = rnd() * OW, Y = rnd() * OH;
      int i = (int)Y * OW + (int)X;
      if (zb[i] > 1e8f) continue;
      float tn = Tn[i], sp = mx(dense, sparse, powf(ss(.10f, .74f, tn), .8f)) * (pass == 0   ? 1.5f
                                                                                 : pass == 1 ? 1.2f
                                                                                             : 1.f);
      if (tn > .80f && rnd() < .93f) continue;
      if (tn > .62f && rnd() < .6f) continue;
#define OCC(x, y, r)                                       \
  ({                                                       \
    int hit = 0;                                           \
    int R_ = (int)((r) / CS) + 0;                          \
    int gx_ = (int)((x) / CS), gy_ = (int)((y) / CS);      \
    for (int b = -R_; b <= R_ && !hit; b++)                \
      for (int a = -R_; a <= R_; a++) {                    \
        if (a * a + b * b > R_ * R_) continue;             \
        int qx = ((gx_ + a) % GW + GW) % GW, qy = gy_ + b; \
        if (qy < 0 || qy >= GH) continue;                  \
        if (oc[qy * GW + qx] > 0) {                        \
          hit = 1;                                         \
          break;                                           \
        }                                                  \
      }                                                    \
    hit;                                                   \
  })
      if (OCC(X, Y, sp)) continue;
      int n = 0;
      float x = X, y = Y, vx, vy, z0, z1;
      if (!dir(x, y, &vx, &vy, &z0)) continue;
      float maxl = rr(26, 130) * (tn < .35f ? 1.25f : .7f) * UP * .5f;
      int cnt = 0;
      px[n] = x;
      py[n++] = y;
      for (float s = 0; s < maxl && n < 4000; s += 1.6f) {
        if (!dir(x, y, &vx, &vy, &z1)) break;
        if (fabsf(z1 - z0) > D * .030f) break;
        z0 = z1;
        float w = (vn(x / 46.f, y / 30.f, OW / 46 + 1, 9) - .5f) * .30f;
        float cx = vx * cosf(w) - vy * sinf(w), cy = vx * sinf(w) + vy * cosf(w);
        x += cx * 1.6f;
        y += cy * 1.6f;
        if (y >= OH - 1 || y < 1) break;
        int j = (int)y * OW + (((int)x) % OW + OW) % OW;
        if (zb[j] > 1e8f) break;
        if (Tn[j] > .80f && ++cnt > 5) break;
        if (OCC(x, y, sp * .52f)) break;
        px[n] = x;
        py[n++] = y;
      }
      if (n < 5) continue;
      float ph = rnd() * 9;
      float kk = mx(1.f, .62f, ss(.2f, .7f, tn));
      for (int q = 0; q < n - 1; q++) {
        float u = (float)q / (n - 1), u2 = (float)(q + 1) / (n - 1);
#define WI(u)                                                                                                       \
  (wd *                                                                                                             \
   (.42f +                                                                                                          \
    .95f * powf(sinf(3.1416f * cl((u) * .86f + .07f, 0, 1)), .7f) * (.72f + .56f * vn((u) * 5 + ph, ph, 999, 3))) * \
   (1.12f - .62f * (u)))
        dab(px[q], py[q], px[q + 1], py[q + 1], WI(u) * kk, WI(u2) * kk, mx(1, .70f, u));
        if ((q & 1) == 0) {
          int gx = (((int)px[q] / CS) % GW + GW) % GW, gy = (int)py[q] / CS;
          if (gy >= 0 && gy < GH) oc[gy * GW + gx] = 1;
        }
      }
      lines++;
    }
  // 勾脊：前后遮挡的边
  for (int X = 0; X < OW; X++)
    for (int y = 1; y < OH; y++) {
      int i = y * OW + X, u = i - OW;
      if (zb[i] > 1e8f) continue;
      float dz = zb[u] > 1e8f ? D * .6f : zb[u] - zb[i];
      if (dz < D * .026f) continue;
      int X2 = (X + 1) % OW;
      int best = -1;
      float bd = 9;
      for (int k = -7; k <= 7; k++) {
        int yy = y + k;
        if (yy < 1 || yy >= OH) continue;
        int j = yy * OW + X2;
        if (zb[j] > 1e8f) continue;
        float d2 = zb[j - OW] > 1e8f ? D * .6f : zb[j - OW] - zb[j];
        if (d2 < D * .020f) continue;
        if (fabsf(zb[j] - zb[i]) > D * .035f) continue;
        if (abs(k) < bd) {
          bd = abs(k);
          best = yy;
        }
      }
      float st = ss(D * .026f, D * .22f, dz);
      float n1 = vn(X / 38.f, zb[i] / 22.f, OW / 38 + 1, 2), n2 = vn(X / 9.f, zb[i] / 9.f, OW / 9 + 1, 7);
      float w = wd * mx(.85f, 2.25f, st) * (.45f + 1.05f * n1) * (.8f + .4f * n2);
      float k = mx(.55f, 1.f, st) * ss(.12f, .30f, n1 + .25f * n2);
      if (best >= 0) dab(X + .5f, y + .3f, X + 1.5f, best + .3f, w, w, k);
    }
  // 种树：从远到近，每棵都挡住身后的线
  if (NT) {
    typedef struct {
      float x, z, s;
    } T;
    T* tr = malloc(sizeof(T) * NT);
    int m = 0;
    for (int i = 0; i < NT * 9 && m < NT; i++) {
      float x = rnd() * W, z = powf(rnd(), 1.2f) * (D - 4);
      float d = vn(x / W * 24, z / W * 24, 24, 4) * .65f + vn(x / W * 66, z / W * 66, 66, 6) * .35f;
      if (d < .47f) continue;
      if (HA(x, z) < 1.0f) continue;
      tr[m++] = (T){x, z, rr(.62f, 1.18f) * (.72f + .55f * d)};
    }
    int cmp(const void* a, const void* b) {
      float d = ((T*)b)->z - ((T*)a)->z;
      return d > 0 ? 1 : d < 0 ? -1 : 0;
    }
    qsort(tr, m, sizeof(T), cmp);
    for (int i = 0; i < m; i++) {
      T t = tr[i];
      float X = t.x * UP, Y = OH - (HA(t.x, t.z) * SY + t.z * TL) * UP;
      float H = TH * UP * t.s * (1.12f - .35f * t.z / D), w = H * rr(.15f, .21f);
      int q = (int)cl(Y - 2, 0, OH - 1) * OW + ((int)X % OW);
      if (zb[q] < t.z - D * .012f) continue;
      for (int y = (int)(Y - H); y <= (int)Y; y++) {
        if (y < 0 || y >= OH) continue;
        float u = (y - (Y - H)) / H, hw = w * (.10f + .95f * u) * (.86f + .14f * sinf(u * 34));
        for (int x = (int)(X - hw); x <= (int)(X + hw); x++) {
          int j = y * OW + ((x % OW) + OW) % OW;
          if (zb[j] < t.z - D * .012f) continue;
          float e = cl(hw - fabsf(x + .5f - X) + .5f, 0, 1);
          L[j] *= 1 - e;
          Al[j] = fmaxf(Al[j], e);
          Tn[j] = mx(Tn[j], .40f + .34f * (x < X) * (1 - u * .4f), e);
          Sn[j] = mx(Sn[j], .55f + .3f * (x < X), e);
          zb[j] = e > .5f ? t.z : zb[j];
        }
      }
      int K = (int)cl(H / 7.5f, 2, 6);
      dab(X, Y - H * 1.03f, X, Y - H * .55f, wd * .40f, wd * .62f, 1);
      for (int k = 0; k < K; k++) {
        float u = .12f + .86f * (k + .5f) / K, y0 = Y - H + u * H - H * .045f;
        for (int sd = -1; sd <= 1; sd += 2) {
          float len = w * (.10f + .95f * u) * rr(.82f, 1.12f), dr = H * .060f * rr(.8f, 1.3f);
          float x0 = X + sd * len * .06f, x1 = X + sd * len * .62f, x2 = X + sd * len;
          float ww = wd * (sd > 0 ? .74f : .46f) * rr(.7f, 1.1f);
          dab(x0, y0, x1, y0 + dr * .72f, ww, ww * .9f, .95f);
          dab(x1, y0 + dr * .72f, x2, y0 + dr * .98f, ww * .9f, ww * .3f, .95f);
          if (0) {
            dab(x1, y0 + dr * .72f, x1 + sd * len * .02f, y0 + dr * 1.5f, ww * .7f, ww * .25f, .8f);
            dab(x0 + sd * len * .26f, y0 + dr * .34f, x0 + sd * len * .28f, y0 + dr * 1.12f, ww * .7f, ww * .25f,
                .8f);
          }
        }
      }
      dab(X, Y - H * .12f, X, Y, wd * .6f, wd * .7f, .8f);
    }
  }
  fprintf(stderr, "线 %d\n", lines);
  f = fopen(v[2], "wb");
  fprintf(f, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", OW, OH);
  u8* o = malloc(N * 4);
  for (size_t i = 0; i < N; i++) {
    o[i * 4] = (u8)(cl(L[i], 0, 1) * 255 + .5f);
    o[i * 4 + 1] = (u8)(Tn[i] * 255 + .5f);
    o[i * 4 + 2] = (u8)(Sn[i] * 255 + .5f);
    o[i * 4 + 3] = (u8)(cl(Al[i], 0, 1) * 255 + .5f);
  }
  fwrite(o, 1, N * 4, f);
  fclose(f);
  return 0;
}
