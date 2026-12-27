from here import *
from mural import *; import sys
OUT = ART + 'china/'
IW = 4608
def far():
    H = 640; W = Wall(IW, H, True, 5); r = np.random.default_rng(31)
    def row(base, n, wl, wr, h, pigs, tr, ln, k, dens=1., fl=.12):
        xs = [(i + .5) / n * IW + r.uniform(-.28, .28) * IW / n for i in range(n)]
        for x in sorted(xs, key=lambda q: r.random()):
            s = r.uniform(.62, 1.22); L, R = wl * s * r.uniform(.8, 1.3), wr * s * r.uniform(.8, 1.25); hh = h * s * r.uniform(.82, 1.12); f = r.random() < fl; wave(W, x - (R if f else L), x if not f else x - R + L, x + (L if f else R), base, hh, pigs[int(r.integers(len(pigs)))], r, k, ln, r.uniform(1.7, 2.5), tr if r.random() < .5 else 0, True, dens, f) if not f else wave(W, x - L, x, x + R, base, hh, pigs[int(r.integers(len(pigs)))], r, k, ln, r.uniform(1.7, 2.5), tr if r.random() < .5 else 0, True, dens, True)
    row(H - 190, 17, 470, 150, 215, (BLUE, BLUE, OLIVE), 0, 3.0, 2, .9); row(H - 96, 10, 900, 260, 400, (GREEN, GREEN, GREEN, OLIVE), 1., 3.8, 4); row(H - 44, 13, 720, 210, 236, (GREEN, GREEN, BLUE, GREEN, OLIVE), 1., 3.6, 3); row(H + 6, 14, 640, 190, 150, (GREEN, OLIVE, GREEN), 1., 3.4, 3); W.save(OUT + 'far.webp')
def near():
    H = 300; W = Wall(IW, H, True, 6); r = np.random.default_rng(12)
    for base, n, wl, wr, h, tr in ((H - 40, 9, 820, 260, 180, 1.1), (H + 10, 11, 760, 220, 120, 1.1)):
        for x in sorted([(i + .5) / n * IW + r.uniform(-.25, .25) * IW / n for i in range(n)], key=lambda q: r.random()): s_ = r.uniform(.7, 1.2); wave(W, x - wl * s_, x, x + wr * s_, base, h * s_, (GREEN, GREEN, OLIVE)[int(r.integers(3))], r, 3, 3.6, 2.2, tr if r.random() < .5 else 0)
    W.save(OUT + 'hill.webp')
def horn():
    # 莫高窟：山崖上一层层洞子，正中倚着一座红柱青瓦的高阁；身后是青绿山，云从腰上绕过去
    import china as C; IW_, H = 2560, 930; W = Wall(IW_, H, False, 9); r = np.random.default_rng(5)
    for xl, xp, xr, b, h, p in ((60, 760, 1180, H - 60, 560, GREEN), (900, 1960, 2380, H - 60, 640, GREEN), (620, 1330, 1720, H - 120, 700, BLUE)): wave(W, xl, xp, xr, b, h, p, r, 4, 4.2, 2.0, .62)
    top = lambda x: H - 250 - 34 * math.sin(x * .0021 + .4) - 16 * math.sin(x * .0068) - 40 * math.exp(-((x - 1290) / 260) ** 2); X = np.linspace(150, 2430, 90); P = [(150, H + 6), (128, H - 120)] + [(x, top(x)) for x in X[4:-4]] + [(2452, H - 130), (2440, H + 6)]; m, x0, y0 = W.poly(P); hh, ww = m.shape; yy = (np.arange(hh) + y0)[:, None]; tp = np.interp(np.arange(ww) + x0, X, [top(x) for x in X])[None]; W.lay(m, x0, y0, RED, np.clip(.62 - (yy - tp) / 230, .10, .7) * (.8 + .4 * soft(hh, ww, 90, 40, 3, False))); W.ink(P[1:-1], 5, 1, .1)
    for k in range(5):  # 崖上的层理
        y1 = lambda x: top(x) + 34 + k * 46 + 8 * math.sin(x * .011 + k); a, b = 180 + r.uniform(0, 160), 2400 - r.uniform(0, 160); W.ink([(x, y1(x)) for x in np.linspace(a, b, 80)], 2.4, .55, .3, .6)
    for row, (dy, w0) in enumerate(((60, 26), (116, 30), (176, 30))):
        x = 230 + row * 17
        while x < 2370:
            w = w0 * r.uniform(.8, 1.3); h = w * r.uniform(1.25, 1.6); y = top(x) + dy + h * .5
            if not 1070 < x < 1510 and r.random() > .14:
                q = [(x - w / 2, y), (x - w / 2, y - h * .6)] + [(x + math.cos(a) * w / 2, y - h * .6 - math.sin(a) * h * .4) for a in np.linspace(math.pi, 0, 9)] + [(x + w / 2, y - h * .6), (x + w / 2, y)]
                if r.random() < .6: f = [(x + (px - x) * 1.5, y + (py - y) * 1.22) for px, py in q]; W.fill(f, (WHITE, GREEN, BLUE, WHITE)[int(r.integers(4))], .6, 5, 2.2)
                W.fill(q, LAMP, .95, 0, 2.2); W.ink([(x - w * .9, y + 2), (x + w * .9, y + 2)], 3, .9, .3)
            x += w * r.uniform(1.5, 2.2)
        W.ink([(q, top(q) + dy + w0 * .75) for q in np.linspace(190, 2400, 90)], 2.6, .8, .2)
    # 阁：一层层收上去，红柱、白墙、绿窗棂，瓦是石绿的
    cx, y = 1290, H - 4; tiers = [(400, 74), (360, 60), (326, 58), (294, 55), (264, 52), (236, 50), (208, 48), (182, 46), (156, 50)]
    for i, (w, h) in enumerate(tiers):
        b = h * .58; W.fill([(cx - w / 2, y), (cx + w / 2, y), (cx + w / 2, y - b), (cx - w / 2, y - b)], WHITE, .4, 6, 2.2); n = 9 - i // 2; xs = np.linspace(cx - w / 2 + 6, cx + w / 2 - 6, n)
        for j in range(n - 1): a, c = xs[j] + 5, xs[j + 1] - 5; g = (j == (n - 1) // 2) or (j + i) % 3 == 0; W.fill([(a, y - 4), (c, y - 4), (c, y - b + 8), (a, y - b + 8)], LAMP if g else GREEN, .95 if g else .7, 0 if g else 4, 1.5); [W.ink([(q, y - 5), (q, y - b + 9)], 1.2, .7, .1) for q in np.linspace(a, c, 5)[1:-1]] if not g else None
        for q in xs: W.fill([(q - 3.6, y), (q + 3.6, y), (q + 3.6, y - b), (q - 3.6, y - b)], RED, .95, 0, 1.3)
        W.fill([(cx - w / 2 - 6, y - b), (cx + w / 2 + 6, y - b), (cx + w / 2 + 14, y - b - 9), (cx - w / 2 - 14, y - b - 9)], RED, .7, 0, 1.6); e = w / 2 + 40 - i * 1.6; yy_ = y - b - 8; tw = tiers[i + 1][0] / 2 + 4 if i < 8 else 40
        L = spline([(cx - e, yy_ - 15), (cx - e * .80, yy_ - 2), (cx - e * .4, yy_ + 2), (cx, yy_ + 2), (cx + e * .4, yy_ + 2), (cx + e * .80, yy_ - 2), (cx + e, yy_ - 15)], 8); U = spline([(cx + e, yy_ - 15), (cx + e * .80, yy_ - 13), (cx + tw + 8, yy_ - 21), (cx + tw, yy_ - 32), (cx - tw, yy_ - 32), (cx - tw - 8, yy_ - 21), (cx - e * .80, yy_ - 13), (cx - e, yy_ - 15)], 6); W.fill(np.concatenate([L, U]), GREEN, .95, 12, 2.6); [W.ink([(cx + u * tw, yy_ - 31), (cx + u * e * .93, yy_ - 1 - 6 * abs(u) ** 6)], 1.2, .6, .1) for u in np.linspace(-1, 1, 25 - i)]; W.ink(L, 3.6, 1, .1); y -= h
    W.fill(closed([(cx - 13, y + 14), (cx - 20, y - 4), (cx - 9, y - 22), (cx, y - 50), (cx + 9, y - 22), (cx + 20, y - 4), (cx + 13, y + 14)], 6), GOLD, .8, 5, 2.2)
    for x, y, k, sd, c in ((520, H - 330, .62, 4, (BLUE, GREEN)), (1700, H - 420, .7, 9, (GREEN, BLUE)), (1010, H - 520, .5, 15, (RED, GREEN))): C.cloud(W, x, y, k, sd, c, 8, 1000)
    for x, h_ in ((250, 150), (420, 190), (640, 160), (900, 180), (1660, 170), (1880, 200), (2120, 170), (2310, 140)): C.crown(W, x, H + 2, h_ * 1.05, r, (GREEN, OLIVE, GREEN)[int(r.integers(3))])
    W.save(OUT + 'fuji.webp')
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
