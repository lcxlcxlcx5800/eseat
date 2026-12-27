// 高度图 → 从正面看过去的一长条。标准输入：W*D个float高度；参数 LX LZ W D 图W 图H 视线高 远近 每米像素 输出 。每像素输出 nx ny nz 高 x z
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef float f;
int main(int c, char **v) {
  f LX = atof(v[1]), LZ = atof(v[2]); int W = atoi(v[3]), D = atoi(v[4]), IW = atoi(v[5]), IH = atoi(v[6]); f eye = atof(v[7]), dist = atof(v[8]), ppm = atof(v[9]), sx = LX / W, sz = LZ / D;
  f *H = malloc(sizeof(f) * W * D); if (fread(H, sizeof(f), (size_t)W * D, stdin) != (size_t)W * D) return 1; f *N = calloc((size_t)IW * IH * 6, sizeof(f));
  for (int X = 0; X < IW; X++) { f gx = (X + .5f) / IW * W - .5f; int i = floorf(gx); f u = gx - i; int a = ((i % W) + W) % W, b = (a + 1) % W; int top = IH;
    for (int j = 0; j < D; j++) { f h0 = H[j * W + a] * (1 - u) + H[j * W + b] * u; int jn = j + 1 < D ? j + 1 : j; f h1 = H[jn * W + a] * (1 - u) + H[jn * W + b] * u;
      for (int s = 0; s < 3; s++) { f t = s / 3.f, h = h0 + (h1 - h0) * t, zz = (j + t) * sz, y = IH - (h - eye) * dist / (dist + zz) * ppm - eye * ppm; int yy = floorf(y); if (yy < 0) yy = 0;
        if (yy < top && h > .001f) { int nn = u > .5f ? b : a, l = (nn + W - 1) % W, r = (nn + 1) % W, p = j > 0 ? j - 1 : j; f hx = (H[j * W + r] - H[j * W + l]) / (2 * sx), hz = (H[jn * W + nn] - H[p * W + nn]) / (sz * (jn - p)), k = 1 / sqrtf(1 + hx * hx + hz * hz);
          for (int q = yy; q < top; q++) { f *o = N + ((size_t)q * IW + X) * 6; f hh = (IH - q - .5f) / ppm; o[0] = -hx * k; o[1] = k; o[2] = -hz * k; o[3] = fmaxf(.01f, fminf(h, (hh - eye) * (dist + zz) / dist + eye)); o[4] = gx * sx; o[5] = zz; } top = yy; } } } }
  FILE *o = fopen(v[10], "wb"); fwrite(N, sizeof(f), (size_t)IW * IH * 6, o); fclose(o); return 0;
}
