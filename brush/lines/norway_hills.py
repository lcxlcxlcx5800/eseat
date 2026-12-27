from here import *
from hills import *; import sys, os
OUT = ART + 'norway/'; os.makedirs(OUT, exist_ok=True)
Lt = (-.74, .40, -.54)
hs = lambda i, k=0.: (np.sin(np.floor(i) * 12.9898 + k * 78.233 + 1.7) * 43758.5453) % 1
# 顺着坡刻：一刀一刀从山脊往下，粗细看明暗，两头尖，长短不齐
def carve(a, s, P=20, ln=62, seed=1):  # P：两刀隔多少像素
    IH, IW = s.shape; w = a[..., 7]; gx = np.minimum(np.abs(np.roll(w, -1, 1) - w), np.abs(w - np.roll(w, 1, 1))); gy = np.minimum(np.abs(np.roll(w, -1, 0) - w), np.abs(w - np.roll(w, 1, 0))); g = cv2.medianBlur(np.clip(np.hypot(gx, gy), 1e-3, 50).astype(np.float32), 5); g = cv2.GaussianBlur(np.log2(g), (0, 0), 6)
    G = 2. ** np.round(g); u = w / (P * G) + (soft(IH, IW, P * 9, P * 9, seed) - .5) * .9; d = a[..., 5]; i = np.floor(u); f = np.abs(u - i - .5) * 2
    dg = cv2.GaussianBlur(np.clip(np.hypot(np.minimum(np.abs(np.roll(d, -1, 1) - d), np.abs(d - np.roll(d, 1, 1))), np.minimum(np.abs(np.roll(d, -1, 0) - d), np.abs(d - np.roll(d, 1, 0)))), 1e-3, 9).astype(np.float32), (0, 0), 8)
    L = ln * dg * (.6 + .9 * hs(i, 1)); v = d / L + hs(i, 2) * 3; j = np.floor(v); g_ = v - j; jj = i * 57.3 + j; gap = .08 + .26 * hs(jj, 3); e = np.clip(np.minimum(g_, 1 - gap - g_) / (.5 * (1 - gap)), 0, 1); return f, e ** .6, hs(jj, 4)
def wood(a, s, P, ln, seed, lo=.42, hi=-.06):
    f, tp, r = carve(a, s, P, ln, seed); M = a[..., 3] > 0
    dark = ss(lo, hi, s)  # 0亮面 1暗面
    w1 = (.20 + .48 * ss(.72, .22, s)) * tp * (r < .56 + .5 * ss(.8, .1, s)); k1 = f < w1  # 亮面上的黑线
    w2 = (.50 - .42 * ss(.2, -.45, s)) * tp * (r < .92 - .35 * ss(.1, -.5, s)); k2 = ~(f < w2)  # 暗面上的白线
    K = np.where(dark < .5, k1, k2) & M; return K.astype(np.float32)
def aa(fn, IW, IH, q=2):  # 放大画再缩，边才利落
    K, T, B, A = fn(IW * q, IH * q); r = lambda v: cv2.resize(v.astype(np.float32), (IW, IH), interpolation=cv2.INTER_AREA); return r(K), r(T), r(B), r(A)
def far():
    def f(IW, IH):
        LX = 1500.; ppm = IW / LX; sk = Sk(44); R = sk.R
        bk = [(0, .62), (.05, .40), (.10, .88), (.155, .46), (.20, .66), (.245, .38), (.31, 1.0), (.365, .50), (.41, .72), (.455, .40), (.52, .80), (.575, .42), (.63, .60), (.68, .36), (.745, .94), (.80, .48), (.845, .70), (.90, .40), (.95, .58)]
        sk.crest([(x * LX + R.uniform(-6, 6), 420 + R.uniform(-50, 50), h * 212) for x, h in bk], LX, 1.75, jag=.9, lev=2, front=(2, 3), sub=(.5, .5), subk=1.1, horn=1.25, prof=1.3, q=5, jit=.05)
        fr = [(i / 11 + R.uniform(-.02, .02), R.uniform(.6, 1) if i % 2 else R.uniform(.22, .4)) for i in range(11)]
        sk.crest([(x * LX, 170 + R.uniform(-40, 30), h * 92) for x, h in fr], LX, 1.3, jag=1, lev=2, front=(2, 2), sub=(.6, .5), subk=1.05, horn=1.1, prof=1.1, q=4, jit=.06)
        a = look(sk, LX, 560, 6144, 900, IW, IH, 14, 3000, ppm, TMP + '/nf', rnd=2.5); s, M, z = shade(a, Lt), a[..., 3] > 0, a[..., 6]
        K = wood(a, s, 36, 260, 3); T = three(s, .40, -.04, .03, 0); return K, T, ss(330, 480, z), M
    save(OUT + 'far.webp', *aa(f, 6144, 872))
def near():
    def f(IW, IH):
        LX = 1000.; ppm = IW / LX; sk = Sk(12); R = sk.R; m = 12
        sk.crest([(i * LX / m + R.uniform(-24, 24), 150 + R.uniform(-30, 30), (50 if i % 2 else 12) * R.uniform(.6, 1.2)) for i in range(m)], LX, .8, lev=2, front=(2, 2), sub=(.7, .55), subk=1.05)
        a = look(sk, LX, 260, 4096, 520, IW, IH, 4, 900, ppm, TMP + '/nn', rnd=9); s, M = shade(a, Lt), a[..., 3] > .4; K = wood(a, s, 34, 170, 9, .40, .0); T = three(s, .36, .0, .04, 0); return K, T, np.zeros_like(K), M
    save(OUT + 'hill.webp', *aa(f, 6144, 404))
def horn():
    # 斯泰廷山：峡湾里直直立起来的一块花岗岩，顶是平的，左边拖着一条长长的脊
    def f(IW, IH):
        W = 1000.; ppm = IW / W; sk = Sk(3); R = sk.R; X = 520
        def rid(P, ks):
            sk.n += 1
            for (a, b), k in zip(zip(P, P[1:]), ks): sk.seg((X + a[0], 420 + a[1], a[2]), (X + b[0], 420 + b[1], b[2]), k[0], k[1], sk.n)
        rid([(-26, 0, 338), (0, -2, 344), (30, -2, 341), (46, 0, 334)], [(5, 5)] * 3)
        rid([(46, 0, 334), (58, 2, 290), (70, 2, 236), (92, 0, 180), (128, -6, 122), (176, -12, 78), (250, -20, 34)], [(4, 3.6), (3.6, 3.2), (3, 2.6), (2.2, 2), (1.6, 1.5), (1.2, 1.1)])
        rid([(-26, 0, 338), (-40, 2, 296), (-48, 4, 262), (-84, 6, 236), (-140, 10, 206), (-196, 12, 178), (-236, 12, 188), (-280, 14, 150), (-350, 18, 96), (-440, 22, 40)], [(4, 4.4), (4, 4.4), (2.4, 2.8), (2.0, 2.4), (1.8, 2.2), (1.8, 2), (1.6, 1.9), (1.3, 1.5), (1.1, 1.2)])
        rid([(4, -4, 342), (0, -26, 268), (-8, -52, 196), (-20, -96, 128), (-44, -160, 66), (-70, -230, 24)], [(4.2, 4.4), (3.6, 3.8), (2.6, 2.8), (1.8, 1.9), (1.2, 1.3)])
        for x0, z0, h0, x1, z1, h1, k in [(-60, -2, 246, -84, -80, 110, 2.2), (-120, 0, 212, -150, -84, 84, 1.9), (-190, 0, 176, -214, -90, 60, 1.7), (-240, 0, 184, -266, -90, 60, 1.7), (-300, 0, 134, -330, -80, 40, 1.4), (56, -6, 292, 76, -80, 130, 3.0), (100, -10, 168, 138, -90, 60, 1.8), (150, -14, 100, 196, -80, 30, 1.4)]: sk.spur((X + x0, 420 + z0, h0), math.atan2(z1 - z0, x1 - x0), math.hypot(x1 - x0, z1 - z0), h1, k, 1, .2, 5, 1.0, (.42, .4), 1.1)
        for x0, h0, x1, h1, z in [(-480, 20, -300, 46, -60), (250, 30, 400, 58, -20), (400, 58, 480, 26, -40)]: sk.n += 1; sk.seg((X + x0, 420 + z, h0), (X + x1, 420 + z - 10, h1), .8, .8, sk.n); [sk.spur((X + x0 + (x1 - x0) * u, 420 + z, h0 + (h1 - h0) * u), -math.pi / 2 + R.uniform(-.6, .6), 60, 0, .8, 1) for u in (.2, .55, .9)]
        a = look(sk, 4000, 760, 9000, 760, int(4000 * ppm), IH, 10, 3200, ppm, TMP + '/nm', rnd=1.2)[:, :IW]; s, M = shade(a, (-.80, .30, -.50)), a[..., 3] > 0; K = wood(a, s, 38, 330, 5, .36, -.04); T = three(s, .36, -.02, .03, 0); XX = np.mgrid[0:IH, 0:IW][1] / IW; return K, T, np.zeros_like(K), M * ss(0, .10, XX) * ss(1, .88, XX)
    save(OUT + 'fuji.webp', *aa(f, 3072, 1180))
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
