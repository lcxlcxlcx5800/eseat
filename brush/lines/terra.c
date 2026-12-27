// 山脊骨架 → 地形 → 从正面看过去的一长条山。
// 每条脊是一段线，山面从脊往两边匀着降下去：H = max(脊高 − 坡度·离脊多远)。面和面在脊、谷相接，所以天生就是大块平面。
// 输入（标准输入，二进制float32）：n行，每行 x0 z0 h0 x1 z1 h1 kl kr id；参数：LX LZ 网格W 网格D 图W 图H 视线高 远近 每米像素 输出前缀 [圆化] [噪声]
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f;
typedef struct { f x0, z0, h0, x1, z1, h1, kl, kr, id; } R;
static f hsh(int x, int y, int s) { unsigned h = x * 374761393u + y * 668265263u + s * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777216.f; }
static f vn(f x, f y, int px, int s) { int i = floorf(x), j = floorf(y); f u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
#define W_(a) (((a) % px + px) % px)
  f a = hsh(W_(i), j, s), b = hsh(W_(i + 1), j, s), c = hsh(W_(i), j + 1, s), d = hsh(W_(i + 1), j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
int main(int c, char **v) {
  f LX = atof(v[1]), LZ = atof(v[2]); int W = atoi(v[3]), D = atoi(v[4]), IW = atoi(v[5]), IH = atoi(v[6]); f eye = atof(v[7]), dist = atof(v[8]), ppm = atof(v[9]); char *out = v[10]; f rnd = c > 11 ? atof(v[11]) : 0, nz = c > 12 ? atof(v[12]) : 0; int seed = c > 13 ? atoi(v[13]) : 1;
  static R r[60000]; int n = fread(r, sizeof(R), 60000, stdin);
  f *H = malloc(sizeof(f) * W * D), *ID = malloc(sizeof(f) * W * D), *DS = malloc(sizeof(f) * W * D), *SS = calloc(W * D, sizeof(f)); for (int i = 0; i < W * D; i++) H[i] = -1e9, ID[i] = -1, DS[i] = 0;
  f sx = LX / W, sz = LZ / D;
  for (int q = 0; q < n; q++) { R a = r[q]; f dx = a.x1 - a.x0, dz = a.z1 - a.z0, L2 = dx * dx + dz * dz + 1e-6f, mh = fmaxf(a.h0, a.h1), mk = fminf(a.kl, a.kr), rad = mh / mk;
    f xa = fminf(a.x0, a.x1) - rad, xb = fmaxf(a.x0, a.x1) + rad, za = fminf(a.z0, a.z1) - rad, zb = fmaxf(a.z0, a.z1) + rad;
    int i0 = floorf(xa / sx), i1 = ceilf(xb / sx), j0 = fmaxf(0, za / sz), j1 = fminf(D - 1, zb / sz); if (i1 - i0 > W) i1 = i0 + W;
    for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) { f x = i * sx, z = j * sz, wx = nz ? (vn(x / 40 + 3, z / 40, 1 << 20, seed) - .5f) * nz : 0, wz = nz ? (vn(x / 40 + 91, z / 40, 1 << 20, seed + 5) - .5f) * nz : 0; f px = x + wx - a.x0, pz = z + wz - a.z0, t = (px * dx + pz * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        f ex = px - dx * t, ez = pz - dz * t, d = sqrtf(ex * ex + ez * ez), sd = dx * pz - dz * px, k = sd > 0 ? a.kl : a.kr, h = a.h0 + (a.h1 - a.h0) * t - k * (rnd > 0 ? sqrtf(d * d + rnd * rnd) - rnd : d); int w = j * W + ((i % W) + W) % W; if (h > H[w]) { H[w] = h; ID[w] = a.id * 2 + (sd > 0); DS[w] = d; { f l = sqrtf(L2), t2 = (px * dx + pz * dz) / L2; SS[w] = a.id * 977.f + (t2 < 0 ? -atan2f(-t2 * l, fabsf(sd) / l) * 14.f : t2 > 1 ? l + atan2f((t2 - 1) * l, fabsf(sd) / l) * 14.f : t2 * l); } } } }
  // 正面看过去：一列一列，由近及远，露出来的才画
  f *N = calloc(IW * IH * 8, sizeof(f)); // nx ny nz 高 id 离脊
  for (int X = 0; X < IW; X++) { f gx = (X + .5f) / IW * W - .5f; int i = floorf(gx); f u = gx - i; int I0 = ((i % W) + W) % W, I1 = (I0 + 1) % W; int top = IH; f py = 1e9; 
    f ph = -1e9; for (int j = 0; j < D; j++) { f h = H[j * W + I0] * (1 - u) + H[j * W + I1] * u; if (h < 0) h = 0; f z = dist + j * sz, y = IH - (h - eye) * dist / z * ppm - eye * ppm; int yy = floorf(y); if (yy < 0) yy = 0;
      if (yy < top && h > .001f) { int j1 = j + 1 < D ? j + 1 : j, j0 = j > 0 ? j - 1 : j; int nn = u > .5f ? I1 : I0; f hx = (H[j * W + I1] - H[j * W + I0]) / sx, hz = (H[j1 * W + nn] - H[j0 * W + nn]) / (sz * (j1 - j0)), l = 1 / sqrtf(1 + hx * hx + hz * hz);
        for (int y2 = yy; y2 < top; y2++) { f *o = N + (y2 * IW + X) * 8; o[0] = -hx * l; o[1] = l; o[2] = -hz * l; o[3] = fmaxf(h, .01f); o[4] = ID[j * W + nn]; o[5] = DS[j * W + nn]; o[6] = j * sz; o[7] = SS[j * W + nn]; } top = yy; } ph = h; py = y; } }
  char p[400]; sprintf(p, "%s.f32", out); FILE *o = fopen(p, "wb"); fwrite(N, sizeof(f), IW * IH * 8, o); fclose(o); return 0;
}
