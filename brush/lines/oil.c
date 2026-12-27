// 油画笔：把分好的色版一笔一笔盖上去。输入（逐像素）：料子 明暗 灯 盖住 方向；输出：颜料厚薄 明暗 每笔的随机数 盖住 料子 灯
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef float f; typedef uint8_t u8;
static uint32_t S = 1; static inline f R(void) { S ^= S << 13; S ^= S >> 17; S ^= S << 5; return (S >> 8) / 16777216.f; }
static inline f hs(int a, int b) { uint32_t x = a * 747796405u + b * 2891336453u + 12345u; x = ((x >> ((x >> 28) + 4)) ^ x) * 277803737u; x = (x >> 22) ^ x; return (x >> 8) / 16777216.f; }
static inline f vn(f x, int id) { int i = floorf(x); f t = x - i; t = t * t * (3 - 2 * t); return hs(i, id) * (1 - t) + hs(i + 1, id) * t; }
// 参数：宽 高 首尾相接? 出界几像素 种子 层数 [宽 长 密度 只补细节?]...
int main(int c, char **v) {
  int W = atoi(v[1]), H = atoi(v[2]), wrap = atoi(v[3]), out = atoi(v[4]); S = atoi(v[5]) * 2654435761u + 1; int nl = atoi(v[6]); size_t N = (size_t)W * H;
  u8 *mat = malloc(N), *lamp = malloc(N), *cov = malloc(N), *det = malloc(N); f *ton = malloc(N * 4), *dir = malloc(N * 4);
  if (fread(mat, 1, N, stdin) != N || fread(ton, 4, N, stdin) != N || fread(lamp, 1, N, stdin) != N || fread(cov, 1, N, stdin) != N || fread(dir, 4, N, stdin) != N || fread(det, 1, N, stdin) != N) return 1;
  u8 *O = calloc(N, 6); // 厚 明暗 随机 盖住 料子 灯
  int id = 0;
  for (int l = 0; l < nl; l++) {
    f w0 = atof(v[7 + l * 4]), l0 = atof(v[8 + l * 4]), den = atof(v[9 + l * 4]); int fine = atoi(v[10 + l * 4]); f sp = sqrtf(w0 * 2 * l0 * 2) * .62f / sqrtf(den); int nx = ceilf(W / sp), ny = ceilf(H / sp), n = nx * ny; int *ord = malloc(sizeof(int) * n);
    for (int i = 0; i < n; i++) ord[i] = i;
    for (int i = n - 1; i > 0; i--) { int j = R() * (i + 1); int t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
    for (int k = 0; k < n; k++) {
      int gx = ord[k] % nx, gy = ord[k] / nx; f x = (gx + R()) * sp, y = (gy + R()) * sp; int xi = x, yi = y; if (yi < 0 || yi >= H || xi >= W) continue; size_t p = (size_t)yi * W + xi; if (cov[p] < 128) continue; if (fine && det[p] < 60 && R() > .16f) continue;
      f a = dir[p] + (R() - .5f) * .42f, ca = cosf(a), sa = sinf(a), w = w0 * (.7f + .6f * R()), L = l0 * (.6f + .8f * R()), bend = (R() - .5f) * .5f, rd = R(), t = ton[p] + (rd - .5f) * .16f, base = .30f + .16f * R(); u8 m = mat[p], lp = lamp[p]; int id0 = ++id, r = ceilf(L + w + 1);
      if (det[p] > 120 && !fine) L *= .55f, w *= .8f;
      for (int yy = yi - r; yy <= yi + r; yy++) { if (yy < 0 || yy >= H) continue;
        for (int xx = xi - r; xx <= xi + r; xx++) { int X = xx; if (X < 0 || X >= W) { if (!wrap) continue; X = (X % W + W) % W; } size_t q = (size_t)yy * W + X;
          f dx = xx - x, dy = yy - y, u = (dx * ca + dy * sa) / L, vv = (-dx * sa + dy * ca) / w - bend * (u * u - .3f); if (vv < -1 || vv > 1) continue;
          f br = vn(vv * w * .55f + 50, id0), b2 = vn(vv * w * 1.3f + 90, id0 + 7), e = 1 - .34f * br - .10f * vv * vv; if (u < -e || u > e) continue;
          if (cov[q] < 128 && !(out > 0 && cov[q] > 0)) continue;
          f ed = fabsf(vv), rel = base + .34f * (br * .6f + b2 * .4f) + .26f * powf(ed, 5) + .14f * powf((u + 1) * .5f, 6) - .10f * (u + 1) * .5f; if (rel < 0) rel = 0; if (rel > 1) rel = 1;
          u8 *o = O + q * 6; f tt = t + (br - .5f) * .10f; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt; o[0] = rel * 255; o[1] = tt * 255; o[2] = rd * 255; o[3] = 255; o[4] = m; o[5] = lp; } } }
    free(ord); }
  fwrite(O, 6, N, stdout); return 0;
}
