from here import *
from oil import *; import sys
OUT = ART + 'france/'; os.makedirs(OUT, exist_ok=True)
Lt = (-.72, .46, -.52)
IW = 3072
def far():
    LX = 1700.; IH = 372; ppm = IW / LX; sk = Sk(21); R = sk.R
    # 远远一道蓝山，前面是石灰岩的小山包，一块块白崖
    sk.crest([(x * LX, 520 + R.uniform(-40, 40), h * 118) for x, h in [(0, .7), (.09, .86), (.17, .62), (.26, .9), (.36, .7), (.45, 1.0), (.55, .72), (.64, .88), (.74, .60), (.84, .92), (.93, .66)]], LX, .62, jag=.5, lev=2, front=(2, 2), sub=(.6, .5), subk=.8, horn=1.0, prof=.9, q=5, jit=.05)
    sk.crest([(x * LX + R.uniform(-8, 8), 250 + R.uniform(-40, 40), h * 92) for x, h in [(0, .34), (.06, .72), (.12, .30), (.20, .95), (.25, .62), (.32, .28), (.41, .80), (.47, .40), (.55, .22), (.62, .70), (.68, 1.0), (.735, .46), (.81, .24), (.88, .84), (.945, .50)]], LX, 1.15, jag=1.4, lev=2, front=(2, 3), sub=(.55, .5), subk=1.0, horn=1.0, prof=1.0, q=4, jit=.09)
    a = look(sk, LX, 640, 5600, 860, IW, IH, 12, 2600, ppm, TMP + '/ff', rnd=3); s, M, z, h = shade(a, Lt), a[..., 3] > .02, a[..., 6], a[..., 3]; n = soft(IH, IW, 40, 23, 4); st = 1 - a[..., 1]
    mat = np.where((z < 400) & ((st < .30 + .16 * n) | (h < 16 + 22 * n)), 2, 0); t = np.clip(.70 - s * 1.05 + (soft(IH, IW, 80, 40, 9) - .5) * .34, 0, 1); t = np.where(z > 400, t * .5 + .36, t)
    o = oil(mat, t, M * 1., -flow(a) * np.where(z > 400, .4, 1), None, ((13, 38, 1.3, 0), (8, 24, 1.2, 0), (4.4, 12, 1.0, 1)), 1, 3, 3); saveo(OUT + 'far.webp', o)
def near():
    LX = 1000.; IH = 200; ppm = IW / LX; sk = Sk(5); R = sk.R; m = 11
    sk.crest([(i * LX / m + R.uniform(-24, 24), 150 + R.uniform(-30, 30), (36 if i % 2 else 9) * R.uniform(.6, 1.2)) for i in range(m)], LX, .55, lev=2, front=(2, 2), sub=(.7, .55), subk=.9)
    a = look(sk, LX, 260, 4096, 520, IW, IH, 4, 900, ppm, TMP + '/fn', rnd=12); s, M = shade(a, Lt), a[..., 3] > .4; t = np.clip(.62 - s * .85 + (soft(IH, IW, 90, 40, 19) - .5) * .3, 0, 1); mat = np.full((IH, IW), 2); H_ = np.zeros((IH, IW)); D = -flow(a, 9)
    # 坡上的橄榄园和松林：一颗颗圆的
    dn = soft(IH, IW, 140, 40, 8); P = sorted([(R.integers(24, IH - 4), R.integers(0, IW)) for _ in range(1700)]); T = np.zeros((IH, IW), np.float32); C = np.zeros((IH, IW), np.uint8)
    for y, x in P:
        if not M[y, x] or dn[y, x] < .46: continue
        r_ = R.uniform(4, 9) * (.6 + .8 * y / IH)
        for ox in (-IW, 0, IW):
            if -20 < x + ox < IW + 20: c = (int(x + ox), int(y - r_ * .7)); cv2.circle(C, c, int(r_), 255, -1); cv2.circle(T, c, int(r_), .96, -1); cv2.circle(T, (int(c[0] - r_ * .3), int(c[1] - r_ * .3)), int(r_ * .62), .62, -1); cv2.circle(T, (int(c[0] - r_ * .42), int(c[1] - r_ * .44)), max(1, int(r_ * .3)), .30, -1)
    t = np.where(C > 0, T, t); mat = np.where((C == 0) & (soft(IH, IW, 100, 27, 3) > .56), 0, mat); o = oil(mat, t, np.maximum(M, C > 0) * 1., np.where(C > 0, .9, D), None, ((10, 30, 1.3, 0), (5.5, 14, 1.3, 0), (3.4, 8, 1.2, 1)), 1, 3, 5); saveo(OUT + 'hill.webp', o)
def horn():
    # 圣维克多山：西头一座陡陡的白峰，往东拖一道长长的石灰岩山脊，脚下是松林和红土
    W = 1000.; IW_ = 1792; IH = 630; ppm = IW_ / W; sk = Sk(7); R = sk.R; X = 470
    def rid(P, ks):
        sk.n += 1
        for (a, b), k in zip(zip(P, P[1:]), ks): sk.seg((X + a[0], 420 + a[1], a[2]), (X + b[0], 420 + b[1], b[2]), k[0], k[1], sk.n)
    rid([(-14, 0, 262), (8, 0, 272), (30, 0, 262), (64, 2, 236), (110, 4, 226), (170, 6, 218), (232, 8, 196), (300, 10, 170), (366, 12, 128), (440, 14, 74)], [(1.5, 1.5)] * 3 + [(1.35, 1.35)] * 6)
    rid([(-14, 0, 262), (-52, -4, 214), (-104, -10, 158), (-168, -16, 108), (-246, -24, 66), (-340, -30, 34)], [(1.45, 1.4), (1.3, 1.25), (1.1, 1.05), (.9, .85), (.8, .75)])
    for x0, h0, x1, z1, h1, k in [(0, 266, -22, -120, 96, 1.35), (40, 252, 44, -130, 80, 1.25), (92, 228, 104, -120, 70, 1.2), (150, 220, 158, -125, 62, 1.2), (214, 200, 232, -118, 54, 1.1), (284, 174, 300, -100, 44, 1.0), (-70, 194, -100, -100, 60, 1.1), (-140, 128, -170, -80, 36, .95), (350, 136, 372, -80, 30, .9)]: sk.spur((X + x0, 420, h0), math.atan2(z1, x1 - x0), math.hypot(x1 - x0, z1), h1, k, 2, .22, 5, 1.0, (.5, .4), 1.05)
    for x0, h0, x1, h1, z in [(-480, 24, -260, 52, -150), (-260, 52, -60, 40, -170), (-60, 44, 160, 62, -180), (160, 62, 480, 30, -160)]: sk.n += 1; sk.seg((X + x0, 420 + z, h0), (X + x1, 420 + z - 10, h1), .5, .5, sk.n); [sk.spur((X + x0 + (x1 - x0) * u, 420 + z, h0 + (h1 - h0) * u), -math.pi / 2 + R.uniform(-.7, .7), 70, 2, .5, 1) for u in (.2, .5, .8)]
    a = look(sk, 4000, 760, 8000, 760, int(4000 * ppm), IH, 10, 3000, ppm, TMP + '/fm', rnd=2.4)[:, :IW_]; s, M, h, z = shade(a, Lt), a[..., 3] > .02, a[..., 3], a[..., 6]; n = soft(IH, IW_, 63, 35, 4); n2 = soft(IH, IW_, 26, 17, 14); st = 1 - a[..., 1]
    low = h < 58 + 34 * n; mat = np.where(low & (n2 > .34), 2, 0); mat = np.where(~low & (st < .26) & (n2 > .60), 2, mat); t = np.clip(.5 + (.40 - s) * 1.7 + (n - .5) * .30, 0, 1); t = np.where(mat == 2, np.clip(t + .18, 0, 1), t); XX = np.mgrid[0:IH, 0:IW_][1] / IW_
    o = oil(mat, t, M * 1., -flow(a, 7), None, ((20, 54, 1.3, 0), (12, 34, 1.2, 0), (6, 16, 1.0, 1)), 0, 3, 9).copy(); o[..., 3] = (o[..., 3] * ss(0, .13, XX) * ss(1, .86, XX)).astype(np.uint8); saveo(OUT + 'fuji.webp', o)
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
