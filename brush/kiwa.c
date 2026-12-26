// 建筑、站台、人、船：有向距离场渲染成"明暗稿"。R=明暗 G=积雪 B=灯光 A=覆盖。颜色运行时按时辰和季节上。
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct {
  float x, y, z;
} V;
static inline V v3(float x, float y, float z) {
  V r = {x, y, z};
  return r;
}
static inline V ad(V a, V b) {
  return v3(a.x + b.x, a.y + b.y, a.z + b.z);
}
static inline V sb(V a, V b) {
  return v3(a.x - b.x, a.y - b.y, a.z - b.z);
}
static inline V ml(V a, float k) {
  return v3(a.x * k, a.y * k, a.z * k);
}
static inline float dt(V a, V b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
static inline float ln(V a) {
  return sqrtf(dt(a, a));
}
static inline V nm(V a) {
  return ml(a, 1 / ln(a));
}
#define mn fminf
#define mxx fmaxf
static inline float cl(float x, float a, float b) {
  return x < a ? a : x > b ? b : x;
}
static inline float ss(float a, float b, float x) {
  float t = cl((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}
static inline float box(V p, V b, float r) {
  float x = fabsf(p.x) - b.x + r, y = fabsf(p.y) - b.y + r, z = fabsf(p.z) - b.z + r;
  float o = sqrtf(mxx(x, 0) * mxx(x, 0) + mxx(y, 0) * mxx(y, 0) + mxx(z, 0) * mxx(z, 0));
  return o + mn(mxx(x, mxx(y, z)), 0) - r;
}
static inline float sg2(float x, float y, float ax, float ay, float bx, float by) {
  float dx = bx - ax, dy = by - ay, t = cl(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  float ex = x - ax - dx * t, ey = y - ay - dy * t;
  return sqrtf(ex * ex + ey * ey);
}
static inline float cap(V p, V a, V b, float r) {
  V d = sb(b, a), q = sb(p, a);
  float t = cl(dt(q, d) / dt(d, d), 0, 1);
  return ln(sb(q, ml(d, t))) - r;
}
static inline float cyl(V p, float r, float h) {
  float a = sqrtf(p.x * p.x + p.z * p.z) - r, b = fabsf(p.y) - h;
  return mn(mxx(a, b), 0) + sqrtf(mxx(a, 0) * mxx(a, 0) + mxx(b, 0) * mxx(b, 0));
}
static inline float smin(float a, float b, float k) {
  float h = cl(.5f + .5f * (b - a) / k, 0, 1);
  return b + (a - b) * h - k * h * (1 - h);
}
static float hs(int x, int y) {
  unsigned n = (unsigned)x * 374761393u + (unsigned)y * 668265263u;
  n = (n ^ (n >> 13)) * 1274126177u;
  return ((n ^ (n >> 16)) & 0xffffff) / 16777216.f;
}
static float ns(float x, float y) {
  int i = (int)floorf(x), j = (int)floorf(y);
  float u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  return (hs(i, j) * (1 - u) + hs(i + 1, j) * u) * (1 - v) + (hs(i, j + 1) * (1 - u) + hs(i + 1, j + 1) * u) * v;
}
static V ry(V p, float a) {
  float c = cosf(a), s = sinf(a);
  return v3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}
enum { WOOD = 1, THATCH, SNOW, WIN, WHITE, METAL, RED, DARK, GLOW, CLOTH, SKIN, PAPER };
static int KIND, WINTER, VAR;
static float YAW;
static int M;
static float LT;  // 命中材质、灯光强度
#define U(d, m)     \
  {                 \
    float q_ = (d); \
    if (q_ < r) {   \
      r = q_;       \
      M = m;        \
    }               \
  }
// 屋顶截面：一对斜面。hw半宽 hr脊高 he檐高 th厚
static float roof(V p, float hw, float hr, float he, float hz, float th, float curve) {
  float x = fabsf(p.x);
  float t = cl((hr - p.y) / (hr - he), 0, 1);
  float bend = curve * sinf(t * 3.1416f);
  float d = sg2(x, p.y + bend, 0, hr, hw, he) - th;
  float z = fabsf(p.z) - hz;
  return mn(mxx(d, z), 0) + sqrtf(mxx(d, 0) * mxx(d, 0) + mxx(z, 0) * mxx(z, 0));
}
static float gassho(V p, float W, float D, float HR, float HE) {
  float r = 1e9f;
  float hw = W * .5f + 1.7f, hz = D * .5f + 1.15f, th = .42f;
  float rf = roof(p, hw, HR, HE - .5f, hz, th, .18f);
  U(rf, THATCH);
  // 山墙三角 + 底层
  float x = fabsf(p.x);
  float nx = HR - HE + .5f, ny = hw;
  float l = sqrtf(nx * nx + ny * ny);
  float tri = ((x - 0) * nx + (p.y - HR) * ny) / l + .30f;
  float wall = mxx(mxx(tri, fabsf(p.z) - D * .5f), 1.9f - p.y);
  U(wall, WOOD);
  U(box(sb(p, v3(0, HE * .5f, 0)), v3(W * .5f, HE * .5f, D * .5f), .05f), WOOD);
  U(box(sb(p, v3(0, HE + .05f, 0)), v3(W * .5f + .25f, .14f, D * .5f + .75f), .03f), THATCH);
  U(cyl(v3(p.x, p.z, p.y - HR - .36f), .30f, hz + .1f), THATCH);
  for (int i = -2; i <= 2; i++)
    U(cap(p, v3(-.95f, HR + .30f, i * D * .2f), v3(.95f, HR + .30f, i * D * .2f), .10f), WOOD);
  if (WINTER) {
    float w = .10f * ns(p.x * 1.3f + 7, p.z * .9f) + .16f * ns(p.x * .5f, p.z * .45f + 3);
    float sx = fabsf(p.x);
    float s = roof(v3(p.x, p.y - .62f - w, p.z), hw - .10f, HR + .10f, HE - .28f, hz - .12f, .50f + .10f * w, .10f);
    s = smin(s, cyl(v3(p.x, p.z, p.y - HR - .98f - w), .48f, hz - .2f), .6f);
    U(s, SNOW);
    float qd = mxx(0, mxx(fabsf(p.x) - W * .5f, fabsf(p.z) - D * .5f));
    float g = p.y - (1.05f * expf(-qd * qd * .16f) * (.8f + .4f * ns(p.x * .5f + 3, p.z * .5f)) - .10f);
    U(g * .7f, SNOW);
    (void)sx;
  }
  return r;
}
static float minka(V p, float W, float D, float HR, float HE) {
  float r = 1e9f;
  float hw = D * .5f + 1.5f, hz = W * .5f + 1.2f;
  V q = v3(p.z, p.y, p.x);
  float rf = roof(q, hw, HR, HE - .25f, hz, .30f, .42f);
  U(rf, THATCH);
  U(box(sb(p, v3(0, HE * .5f, 0)), v3(W * .5f, HE * .5f, D * .5f), .05f), WOOD);
  float x = fabsf(q.x), nx = HR - HE, ny = hw, l = sqrtf(nx * nx + ny * ny);
  U(mxx(mxx((x * nx + (p.y - HR) * ny) / l + .25f, fabsf(p.x) - W * .5f), 2 - p.y), WHITE);
  U(cyl(v3(q.x, q.z, q.y - HR - .22f), .26f, hz + .05f), THATCH);
  U(box(sb(p, v3(0, HE * .62f, -D * .5f - 1.0f)), v3(W * .36f, .08f, 1.1f), .03f), THATCH);
  if (WINTER) {
    float w = .12f * ns(p.x * .8f + 7, p.z * .9f);
    U(roof(v3(q.x, q.y - .50f - w, q.z), hw - .1f, HR + .05f, HE - .10f, hz - .1f, .40f + .1f * w, .34f), SNOW);
    U(box(sb(p, v3(0, HE * .62f + .26f, -D * .5f - 1.0f)), v3(W * .36f, .17f, 1.05f), .14f), SNOW);
    float qd = mxx(0, mxx(fabsf(p.x) - W * .5f, fabsf(p.z) - D * .5f));
    U((p.y - (.95f * expf(-qd * qd * .17f) * (.8f + .4f * ns(p.x * .5f + 3, p.z * .5f)) - .10f)) * .7f, SNOW);
  }
  return r;
}
static float kura(V p) {
  float r = 1e9f;
  float W = 5, D = 7, HE = 5.2f, HR = 7.6f;
  U(box(sb(p, v3(0, HE * .5f, 0)), v3(W * .5f, HE * .5f, D * .5f), .06f), p.y < 1.6f ? WOOD : WHITE);
  float hw = W * .5f + .7f;
  float x = fabsf(p.x), nx = HR - HE, l = sqrtf(nx * nx + hw * hw);
  U(mxx(mxx((x * nx + (p.y - HR) * hw) / l + .2f, fabsf(p.z) - D * .5f), 4.6f - p.y), WHITE);
  U(roof(p, hw, HR, HE - .05f, D * .5f + .6f, .20f, .1f), THATCH);
  if (WINTER) {
    U(roof(v3(p.x, p.y - .42f, p.z), hw - .05f, HR + .05f, HE + .05f, D * .5f + .5f, .33f, .1f), SNOW);
    float qd = mxx(0, mxx(fabsf(p.x) - W * .5f, fabsf(p.z) - D * .5f));
    U((p.y - (.95f * expf(-qd * qd * .2f) - .10f)) * .7f, SNOW);
  }
  return r;
}
static float torii(V p) {
  float r = 1e9f;
  float x = fabsf(p.x);
  U(cap(v3(x, p.y, p.z), v3(3.30f, 0, 0), v3(2.92f, 7.15f, 0), .36f), RED);
  float y = p.y - 7.62f - .0125f * x * x;
  U(box(v3(p.x, y, p.z), v3(5.15f, .24f, .40f), .05f), RED);
  U(box(v3(p.x, y - .42f, p.z), v3(5.55f, .17f, .56f), .05f), DARK);
  U(box(v3(p.x, p.y - 5.85f, p.z), v3(4.25f, .26f, .24f), .03f), RED);
  U(box(v3(p.x, p.y - 6.75f, p.z), v3(.32f, .72f, .12f), .02f), DARK);
  for (int s = -1; s <= 1; s += 2) {
    U(cap(v3(x, p.y, p.z), v3(3.3f, 0, s * 2.0f), v3(3.12f, 3.4f, s * 1.8f), .22f), RED);
  }
  U(box(v3(x - 3.2f, p.y - 2.7f, p.z), v3(.15f, .17f, 2.35f), .02f), RED);
  if (WINTER) U(box(v3(p.x, y - .74f - .05f * ns(p.x * 2, 3), p.z), v3(5.4f, .19f, .50f), .17f), SNOW);
  return r;
}
static float lampp(V p) {
  float r = 1e9f;
  U(cap(p, v3(0, 0, 0), v3(0, 4.05f, 0), .048f), METAL);
  U(cap(p, v3(0, 3.95f, 0), v3(-.62f, 4.18f, 0), .030f), METAL);
  V q = sb(p, v3(-.72f, 4.05f, 0));
  float cone = mxx(sqrtf(q.x * q.x + q.z * q.z) - (.34f - q.y * 1.05f), fabsf(q.y - .07f) - .11f);
  U(cone * .7f, METAL);
  U(ln(v3(q.x, (q.y + .06f), q.z)) - .105f, GLOW);
  U(box(p, v3(.13f, .35f, .13f), .02f), METAL);
  if (WINTER) {
    U(ln(v3(q.x * .80f, (q.y - .20f) * 2.1f, q.z * .80f)) * .6f - .13f, SNOW);
    U(cap(p, v3(-.02f, 4.03f, 0), v3(-.5f, 4.22f, 0), .04f), SNOW);
  }
  return r;
}
static float shelter(V p) {
  float r = 1e9f;
  float W = 4.4f, D = 2.0f;
  U(box(sb(p, v3(0, 1.15f, D * .5f)), v3(W * .5f, 1.15f, .06f), .01f), WOOD);
  for (int s = -1; s <= 1; s += 2) {
    U(box(sb(p, v3(s * W * .5f, 1.15f, .0f)), v3(.06f, 1.15f, D * .5f), .01f), WOOD);
    U(box(sb(p, v3(s * W * .5f, 1.25f, -D * .5f)), v3(.085f, 1.25f, .085f), .01f), WOOD);
  }
  V q = v3(p.x, p.y - 2.52f - p.z * -.16f, p.z);
  U(box(q, v3(W * .5f + .42f, .07f, D * .5f + .50f), .02f), THATCH);
  U(box(sb(p, v3(0, .47f, .62f)), v3(W * .42f, .045f, .24f), .01f), WOOD);
  for (int s = -1; s <= 1; s++) U(box(sb(p, v3(s * W * .36f, .23f, .62f)), v3(.04f, .23f, .2f), .01f), WOOD);
  if (WINTER)
    U(box(v3(q.x, q.y - .24f - .05f * ns(p.x * 1.7f, p.z * 2), q.z), v3(W * .5f + .36f, .19f, D * .5f + .45f), .16f),
      SNOW);
  return r;
}
static float person(V p) {
  float r = 1e9f;  // 撑伞的人，侧身
  V u = sb(p, v3(-.02f, 1.83f, -.02f));
  {
    float a = -.16f;
    float c = cosf(a), s = sinf(a);
    float ux = c * u.x + s * u.y, uy = -s * u.x + c * u.y;
    float rr = sqrtf(ux * ux + u.z * u.z);
    float an = atan2f(u.z, ux);
    float rib = .012f * cosf(an * 12);
    float d = sg2(rr, uy, 0, .30f, .76f + rib * 2, -.02f + .0f) - .012f;
    U(d * .8f, PAPER);
    U(cap(v3(ux, uy, u.z), v3(0, .28f, 0), v3(.03f, -.95f, 0), .014f), DARK);
    U(cap(v3(ux, uy, u.z), v3(0, .28f, 0), v3(0, .37f, 0), .018f), DARK);
    if (WINTER) {
      float w = .022f * ns(ux * 9, u.z * 9);
      U((sg2(rr, uy - .050f - w, 0, .31f, .63f, .045f) - .036f) * .8f, SNOW);
    }
  }
  U(ln(v3((p.x - .04f), (p.y - 1.52f) * .92f, p.z)) - .105f, SKIN);
  U(ln(v3((p.x - .025f), (p.y - 1.555f) * .95f, p.z * 1.0f)) - .116f, DARK);
  float bw = .155f + .105f * ss(1.30f, .42f, p.y);
  float bd = sqrtf(p.x * p.x * 1.15f + p.z * p.z * 1.5f) - bw;
  float coat = mxx(bd, mxx(p.y - 1.40f, .40f - p.y)) * .75f;
  coat = smin(coat, ln(v3(p.x * .95f, (p.y - 1.33f) * 1.25f, p.z * 1.15f)) - .175f, .07f);
  U(coat, CLOTH);
  U(cap(p, v3(.05f, 1.36f, 0), v3(-.06f, 1.42f, -.03f), .092f), RED);
  U(cap(p, v3(-.10f, 1.33f, -.06f), v3(-.10f, 1.22f, -.16f), .050f), RED);
  U(cap(p, v3(.03f, 1.24f, -.15f), v3(.13f, 1.02f, -.20f), .052f), CLOTH);
  U(cap(p, v3(.13f, 1.02f, -.20f), v3(.02f, 1.12f, -.18f), .045f), CLOTH);
  for (int s = -1; s <= 1; s += 2) {
    U(cap(p, v3(s * .075f, .44f, s * .03f), v3(s * .080f, .07f, s * .03f), .052f), DARK);
    U(cap(p, v3(s * .080f, .05f, s * .03f), v3(s * .080f + .11f, .045f, s * .03f), .048f), DARK);
  }
  U(box(sb(p, v3(-.24f, .62f, -.10f)), v3(.17f, .13f, .065f), .03f), WOOD);
  U(cap(p, v3(-.24f, .76f, -.10f), v3(-.20f, .86f, -.12f), .012f), DARK);
  return r;
}
static float boat(V p) {
  float r = 1e9f;
  float t = cl((p.x + 3.6f) / 7.2f, 0, 1);
  float w = 1.05f * sqrtf(mxx(0, 1 - powf(fabsf(p.x + .4f) / 4.0f, 2.4f))) + .02f;
  float y0 = .10f + .10f * (p.x * p.x) * .06f, y1 = .95f + .055f * p.x * p.x * .8f;
  float hull = mxx(fabsf(p.z) - w * (.62f + .38f * cl((p.y - y0) / (y1 - y0), 0, 1)), mxx(p.y - y1, y0 - p.y));
  U(hull * .6f, WHITE);
  U(mxx(hull * .6f - .03f, fabsf(p.y - y1 + .05f) - .06f), RED);
  U(box(sb(p, v3(-1.2f, 1.65f, 0)), v3(.85f, .75f, .62f), .06f), WHITE);
  U(box(sb(p, v3(-1.2f, 2.46f, 0)), v3(1.0f, .06f, .74f), .03f), DARK);
  U(cap(p, v3(-.2f, 1, 0), v3(-.2f, 4.2f, 0), .045f), DARK);
  U(cap(p, v3(-.2f, 4.0f, 0), v3(3.0f, 1.5f, 0), .012f), DARK);
  U(ln(sb(p, v3(-.2f, 3.6f, 0))) - .13f, GLOW);
  (void)t;
  return r;
}
static float light_(V p) {
  float r = 1e9f;
  float w = 1.55f - .055f * p.y;
  U(mxx(sqrtf(p.x * p.x + p.z * p.z) - w, mxx(p.y - 11.5f, -p.y)) * .95f, WHITE);
  U(cyl(sb(p, v3(0, 11.7f, 0)), 1.55f, .16f), DARK);
  U(cyl(sb(p, v3(0, 12.65f, 0)), .72f, .85f), GLOW);
  U(mxx(sqrtf(p.x * p.x + p.z * p.z) - (1.0f - (p.y - 13.5f) * .85f), mxx(p.y - 14.6f, 13.5f - p.y)) * .7f, DARK);
  U(box(sb(p, v3(2.6f, 1.4f, .3f)), v3(1.8f, 1.4f, 1.5f), .05f), WHITE);
  U(box(sb(p, v3(2.6f, 2.95f, .3f)), v3(2.0f, .14f, 1.7f), .03f), DARK);
  return r;
}
static float car(V p) {
  float r = 1e9f;
  float b = box(sb(p, v3(0, 2.25f, 0)), v3(9.2f, 1.35f, 1.4f), .34f);
  U(b, WHITE);
  U(box(sb(p, v3(0, 3.62f, 0)), v3(8.9f, .10f, 1.2f), .08f), DARK);
  U(box(sb(p, v3(0, .72f, 0)), v3(8.4f, .26f, 1.15f), .05f), DARK);
  for (int s = -1; s <= 1; s += 2)
    for (int k = -1; k <= 1; k += 2) U(cyl(v3(p.x - s * 5.9f - k * 1.05f, p.z, p.y - .43f), .43f, 1.1f), DARK);
  if (WINTER) U(box(sb(p, v3(0, 3.86f, 0)), v3(8.7f, .14f, 1.15f), .12f), SNOW);
  return r;
}
static float signalp(V p) {
  float r = 1e9f;
  U(cap(p, v3(0, 0, 0), v3(0, 5.0f, 0), .07f), METAL);
  U(box(sb(p, v3(0, 4.45f, -.10f)), v3(.27f, .72f, .10f), .09f), DARK);
  for (int i = 0; i < 3; i++) {
    U(cyl(v3(p.x, p.z + .22f, p.y - 4.45f - (1 - i) * .40f), .125f, .05f), i == 0 ? GLOW : DARK);
  }
  if (WINTER) U(box(sb(p, v3(0, 5.22f, -.10f)), v3(.25f, .09f, .12f), .08f), SNOW);
  return r;
}
static float passp(V p) {
  float r = 1e9f;
  V q = v3(p.x / 15.f, p.y / 9.2f, (p.z - 3.f) / 9.f);
  float w = .055f * ns(p.x * .32f, p.y * .35f + p.z * .2f) + .03f * ns(p.x * .9f, p.y * .9f);
  float hill = (sqrtf(q.x * q.x + q.y * q.y + q.z * q.z) - 1.f + w * .6f) * 8.0f;
  V a = v3(p.x - 1.5f, p.y, p.z);
  float arch = mxx(
      mn(box(sb(a, v3(0, 1.5f, 0)), v3(2.3f, 1.5f, 20.f), .02f), sqrtf(a.x * a.x + (a.y - 3.f) * (a.y - 3.f)) - 2.3f),
      -a.y);
  float cut = mxx(hill, -mxx(arch - .0f, p.z + 1.5f));
  U(cut * .7f, WINTER ? SNOW : THATCH);
  float ring = mxx(arch - .55f, -(arch - .02f));
  U(mxx(ring, fabsf(p.z + 5.6f) - 1.7f) * .8f, WHITE);
  U(mxx(arch, fabsf(p.z + 3.2f) - .4f), GLOW);
  return r;
}
static float moundp(V p) {
  float r = 1e9f;
  float w = .060f * ns(p.x * .17f, p.y * .22f + p.z * .13f) + .035f * ns(p.x * .52f, p.y * .60f + p.z * .3f) +
            .014f * ns(p.x * 1.5f, p.y * 1.6f);
  struct {
    float x, rx, ry, rz;
  } B[4] = {{0, 17, 11.2f, 9}, {12.5f, 12.5f, 6.6f, 7}, {-13.5f, 11.5f, 5.8f, 7}, {5.f, 13.f, 8.9f, 8}};
  float h = 1e9f;
  for (int i = 0; i < 4; i++) {
    V q = v3((p.x - B[i].x) / B[i].rx, p.y / B[i].ry, (p.z - 1.f) / B[i].rz);
    float d = (sqrtf(q.x * q.x + q.y * q.y + q.z * q.z) - 1.f) * B[i].ry * .9f;
    float k = 2.2f, t = cl(.5f + .5f * (d - h) / k, 0, 1);
    h = i ? (d * (1 - t) + h * t - k * t * (1 - t)) : d;
  }
  U((h + w * 5.f) * .62f, WINTER ? SNOW : THATCH);
  return r;
}
static float mp(V p) {
  if (KIND == 13) return moundp(p);
  if (KIND == 12) return passp(p);
  if (KIND == 0) return gassho(p, 9.f, 14.f, 11.8f, 2.9f);
  if (KIND == 1) return gassho(p, 8.2f, 10.5f, 10.2f, 2.7f);
  if (KIND == 2) return minka(p, 11.f, 7.5f, 7.4f, 3.1f);
  if (KIND == 3) return kura(p);
  if (KIND == 4) return torii(p);
  if (KIND == 5) return lampp(p);
  if (KIND == 6) return shelter(p);
  if (KIND == 7) return person(p);
  if (KIND == 8) return boat(p);
  if (KIND == 9) return light_(p);
  if (KIND == 10) return car(p);
  return signalp(p);
}
static V nrm(V p) {
  float e = KIND >= 5 && KIND <= 7 ? .004f : .018f;
  float a = mp(v3(p.x + e, p.y - e, p.z - e)), b = mp(v3(p.x - e, p.y - e, p.z + e)),
        c = mp(v3(p.x - e, p.y + e, p.z - e)), d = mp(v3(p.x + e, p.y + e, p.z + e));
  return nm(v3(a - b - c + d, -a - b + c + d, -a + b - c + d));
}
// 山墙上的窗：返回灯光 0..1，窗棂为暗
static float pane(float x, float y, float cx, float cy, float hw, float hh, int nx, int ny, float seed) {
  float u = (x - cx) / hw, v = (y - cy) / hh;
  if (fabsf(u) > 1 || fabsf(v) > 1) return -1;
  float gx = fabsf(fmodf((u * .5f + .5f) * nx + 100, 1) - .5f),
        gy = fabsf(fmodf((v * .5f + .5f) * ny + 100, 1) - .5f);
  float bar = mn((.5f - gx) * 2 * hw / nx, (.5f - gy) * 2 * hh / ny);
  float edge = mn((1 - fabsf(u)) * hw, (1 - fabsf(v)) * hh);
  float on = .72f + .28f * (1 - fabsf(v) * .5f) + .12f * seed;
  if (edge < .07f) return 0;
  return on * (bar < .028f ? .45f : 1);
}
static float shade(V p, V n, int m, float* snow, float* lit) {
  V L = nm(v3(.70f, .62f, -.46f));
  float dif = cl(dt(n, L), 0, 1);
  float sh = 1;
  {
    float t = KIND >= 5 && KIND <= 7 ? .02f : .10f;
    int M0 = M;
    for (int i = 0; i < 26; i++) {
      float h = mp(ad(p, ml(L, t)));
      if (h < .004f) {
        sh = 0;
        break;
      }
      sh = mn(sh, 8 * h / t);
      t += cl(h, .03f, 1.2f);
      if (t > 22) break;
    }
    M = M0;
  }
  float ao = 0, k = 1;
  {
    int M0 = M;
    float s0 = KIND >= 5 && KIND <= 7 ? .035f : .28f;
    for (int i = 1; i <= 5; i++) {
      float s = s0 * i;
      ao += (s - mp(ad(p, ml(n, s)))) * k;
      k *= .72f;
    }
    M = M0;
    ao = cl(1 - ao * (KIND >= 5 && KIND <= 7 ? 2.2f : .40f), .18f, 1);
  }
  float amb = .42f + .30f * n.y;
  float l = amb * ao + .78f * dif * sh;
  *snow = 0;
  *lit = 0;
  float al = .5f;
  if (KIND == 12 && m == GLOW) {
    *lit = cl(1.05f - p.y * .16f, 0, 1);
    return .9f;
  }
  if (m == SNOW) {
    *snow = 1;
    return cl(.10f + .92f * l, 0, 1);
  }
  if (m == THATCH) {
    float g = .90f + .20f * ns(p.x * 9, p.y * 2.2f + p.z * 3);
    al = .62f * g;
  } else if (m == WOOD) {
    V q = ry(p, 0);
    float pl = fabsf(fmodf((fabsf(n.z) > .6f ? q.x : q.z) * 2.2f + 100, 1) - .5f);
    al = .40f * (pl < .06f ? .70f : 1) * (.9f + .2f * ns(p.x * 3, p.y * 7));
  } else if (m == WHITE)
    al = .98f;
  else if (m == METAL)
    al = .42f;
  else if (m == RED)
    al = .60f;
  else if (m == DARK)
    al = .20f;
  else if (m == CLOTH)
    al = .36f;
  else if (m == SKIN)
    al = .85f;
  else if (m == PAPER)
    al = .70f;
  else if (m == GLOW) {
    *lit = 1;
    return .9f;
  }
  if (m == WOOD || m == WHITE) {
    float w = -1;
    if (KIND <= 1 && n.z < -.7f) {
      float W = KIND == 0 ? 9.f : 8.2f, HE = KIND == 0 ? 2.9f : 2.7f, HR = KIND == 0 ? 11.8f : 10.2f;
      for (int i = -2; i <= 2 && w < 0; i++) {
        float cx = i * W * .185f;
        if (hs(i + 7, VAR) < .90f) w = pane(p.x, p.y, cx, HE * .50f, W * .080f, HE * .30f, 2, 3, hs(i, VAR));
      }
      float y2 = HE + (HR - HE) * .20f, y3 = HE + (HR - HE) * .43f, y4 = HE + (HR - HE) * .63f;
      for (int i = -1; i <= 1 && w < 0; i++)
        if (hs(i + 3, VAR + 5) < .92f) w = pane(p.x, p.y, i * W * .17f, y2, W * .070f, .62f, 2, 2, .3f);
      for (int i = -1; i <= 1 && w < 0; i += 2)
        if (hs(i + 9, VAR + 2) < .85f) w = pane(p.x, p.y, i * W * .085f, y3, W * .066f, .55f, 2, 2, .2f);
      if (w < 0 && hs(4, VAR) < .8f) w = pane(p.x, p.y, 0, y4, W * .055f, .40f, 2, 1, 0);
    } else if (KIND <= 1 && fabsf(n.x) > .7f) {
      for (int i = -2; i <= 2 && w < 0; i++)
        if (hs(i + 21, VAR) < .55f) w = pane(p.z, p.y, i * 2.3f, 1.35f, .78f, .62f, 3, 2, .2f);
    } else if (KIND == 2 && n.z < -.7f) {
      for (int i = -3; i <= 3 && w < 0; i++)
        if (hs(i + 31, VAR) < .72f) w = pane(p.x, p.y, i * 1.5f, 1.35f, .62f, .92f, 2, 3, hs(i, VAR + 1));
    } else if (KIND == 3 && n.z < -.7f) {
      w = pane(p.x, p.y, 0, 4.35f, .34f, .40f, 2, 2, .2f);
    } else if (KIND == 10 && n.z < -.7f) {
      for (int i = -6; i <= 6 && w < 0; i++)
        if (i != -4 && i != 4) w = pane(p.x, p.y, i * 1.28f, 2.62f, .50f, .44f, 1, 1, .35f);
      for (int s = -1; s <= 1 && w < 0; s += 2) w = pane(p.x, p.y, s * 5.12f, 2.2f, .40f, .92f, 2, 1, .2f);
      if (w < 0 && p.y < 1.62f && p.y > 1.30f) al = .35f;
    } else if (KIND == 8 && n.z < -.7f && p.y > 1.2f) {
      w = pane(p.x, p.y, -1.45f, 1.92f, .26f, .24f, 1, 1, .3f);
      if (w < 0) w = pane(p.x, p.y, -.80f, 1.92f, .26f, .24f, 1, 1, .3f);
    } else if (KIND == 9 && n.z < -.5f && p.x > 1) {
      w = pane(p.x, p.y, 2.3f, 1.5f, .36f, .45f, 2, 2, .3f);
    }
    if (w >= 0) {
      *lit = cl(w, 0, 1);
      return .12f;
    }
  }
  return cl(al * l * 1.12f, 0, 1);
}

// 界画：把模型里的转折、交界、前后遮挡都勾成线。R=线 G=底色深浅 B=灯 A=覆盖
typedef struct {
  float t;
  V n, p;
  int m;
  float li, tn;
} Px;
int main(int c, char** v) {
  KIND = atoi(v[1]);
  WINTER = atoi(v[2]);
  YAW = atof(v[3]) * .0174533f;
  VAR = atoi(v[4]);
  float S = atof(v[5]), x0 = atof(v[6]), x1 = atof(v[7]), y0 = atof(v[8]), y1 = atof(v[9]);
  float EL = atof(v[10]) * .0174533f, LW = c > 12 ? atof(v[12]) : 1.f;
  int W = (int)((x1 - x0) * S + .5f), H = (int)((y1 - y0) * S + .5f), AA = 4;
  int w = W * AA, h = H * AA;
  Px* g = calloc((size_t)w * h, sizeof(Px));
  V rd = v3(0, -sinf(EL), cosf(EL)), up = v3(0, cosf(EL), sinf(EL));
  rd = ry(rd, YAW);
  V upR = ry(up, YAW), rt = ry(v3(1, 0, 0), YAW);
  float s = S * AA;
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      float x = x0 + (i + .5f) / s, y = y1 - (j + .5f) / s;
      V ro = ad(ad(ml(rt, x), ml(upR, y)), ml(rd, -60));
      float t = 20;
      int hit = 0;
      for (int k = 0; k < 220; k++) {
        V p = ad(ro, ml(rd, t));
        float d = mp(p);
        if (d < .0022f) {
          hit = 1;
          break;
        }
        t += d * .82f;
        if (t > 110) break;
      }
      if (!hit) continue;
      V p = ad(ro, ml(rd, t));
      if (p.y < -.04f) continue;
      mp(p);
      Px* q = g + (size_t)j * w + i;
      q->t = t;
      q->p = p;
      q->n = nrm(p);
      mp(p);
      q->m = M;
      float sn, li;
      float l = shade(p, q->n, q->m, &sn, &li);
      q->li = li;
      q->tn = q->m == SNOW ? (KIND <= 3 ? (.50f + .30f * l) + .26f * cl((p.y - 2.6f) / 8.f, 0, 1) : .62f + .38f * l)
              : q->m == THATCH                 ? .30f + .34f * l
              : q->m == WHITE || q->m == PAPER ? .42f + .40f * l
              : q->m == GLOW                   ? .9f
                                               : .10f + .30f * l;
    }
  float* E = calloc((size_t)w * h, 4);
#define G(i, j) g[(size_t)(j) * w + (i)]
  int snowy = WINTER;
  for (int j = 0; j < h; j++)
    for (int i = 0; i < w; i++) {
      Px* a = &G(i, j);
      float r = 0;
      for (int k = 0; k < 2; k++) {
        int ii = i + (k == 0), jj = j + (k == 1);
        Px z = {0};
        Px* b = ii < w && jj < h ? &G(ii, jj) : &z;
        int ma = a->m, mb = b->m;
        if (!ma && !mb) continue;
        if (!ma || !mb) {
          float gy = ma ? a->p.y : b->p.y;
          r = mxx(r, gy < .12f ? .0f : 1.30f);
          continue;
        }
        if (ma != mb) {
          int gl = (ma == GLOW || mb == GLOW);
          r = mxx(r, gl ? .5f : 1.f);
        } else if (fabsf(a->t - b->t) > .34f)
          r = mxx(r, 1.f);
        else if (dt(a->n, b->n) < (ma == SNOW ? .80f : .86f))
          r = mxx(r, .72f);
        if ((a->li > 0) != (b->li > 0)) r = mxx(r, .60f);
      }
      // 顺着屋面排的草线、木板的缝
      if (a->m) {
        float sp = 0, q = 0, brk = 0, wd = .55f;
        if ((KIND <= 1 || KIND == 3) && a->m == THATCH && fabsf(a->n.x) > .35f) {
          sp = .46f;
          q = a->p.z;
          brk = a->p.y;
        } else if (KIND == 2 && a->m == THATCH && fabsf(a->n.z) > .25f) {
          sp = .46f;
          q = a->p.x;
          brk = a->p.y;
        } else if (a->m == SNOW && KIND <= 3 && a->p.y > 2.2f) {
          sp = .58f;
          q = KIND == 2 ? a->p.x : a->p.z;
          brk = a->p.y;
          wd = .40f;
        } else if (a->m == WOOD && KIND <= 3 && a->li <= 0 && fabsf(a->n.y) < .4f) {
          sp = .95f;
          q = fabsf(a->n.z) > .6f ? a->p.x : a->p.z;
          brk = a->p.y * .5f;
          wd = .36f;
        }
        if (sp > 0) {
          float u = q / sp + .16f * (ns(q * 1.7f, brk * .8f) - .5f);
          int id = (int)floorf(u);
          float f = fabsf(u - id - .5f) * sp * s;
          float on = ns(id * 3.7f + 11, brk * (a->m == SNOW ? 1.7f : .85f) + id * 5.1f);
          float cut = a->m == SNOW ? .50f : .36f;
          if (on > cut && f < LW * AA * .5f * wd * (.6f + 1.1f * (on - cut) / (1 - cut)))
            E[(size_t)j * w + i] = mxx(E[(size_t)j * w + i], .86f);
        }
      }
      if (r > 0) {
        float nz = .72f + .56f * ns(i * .018f + 3, j * .018f);
        int R = (int)ceilf(LW * AA * .5f * r * nz);
        float R2 = LW * AA * .5f * r * nz;
        R2 *= R2;
        for (int b = -R; b <= R; b++)
          for (int d = -R; d <= R; d++) {
            if (d * d + b * b > R2 + .3f) continue;
            int X = i + d, Y = j + b;
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            E[(size_t)Y * w + X] = 1;
          }
      }
    }
  (void)snowy;
  unsigned char* o = malloc(W * H * 4);
  for (int j = 0; j < H; j++)
    for (int i = 0; i < W; i++) {
      float L = 0, T = 0, B = 0, A = 0, N = 0;
      for (int b = 0; b < AA; b++)
        for (int a = 0; a < AA; a++) {
          size_t k = (size_t)(j * AA + b) * w + i * AA + a;
          L += E[k];
          if (g[k].m) {
            N++;
            T += g[k].tn;
            B += g[k].li;
          }
          if (g[k].m || E[k] > 0) A++;
        }
      float n = AA * AA;
      unsigned char* u = o + (j * W + i) * 4;
      u[0] = (unsigned char)(cl(L / n, 0, 1) * 255 + .5f);
      u[1] = (unsigned char)(N > 0 ? cl(T / N, 0, 1) * 255 + .5f : 0);
      u[2] = (unsigned char)(N > 0 ? cl(B / N, 0, 1) * 255 + .5f : 0);
      u[3] = (unsigned char)(A / n * 255 + .5f);
    }
  FILE* f = fopen(v[11], "wb");
  fprintf(f, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", W, H);
  fwrite(o, 1, W * H * 4, f);
  fclose(f);
  return 0;
}
