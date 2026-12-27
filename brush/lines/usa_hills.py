from here import *
from hills import *; import sys, os, subprocess
OUT = ART + 'usa/'; os.makedirs(OUT, exist_ok=True)
Lt = (-.80, .34, -.50)
def pano(H, LX, LZ, IW, IH, eye, dist, ppm): D, W = H.shape; subprocess.run([TMP + '/pano', *map(str, (LX, LZ, W, D, IW, IH, eye, dist, ppm, TMP + '/pano.f32'))], input=H.astype(np.float32).tobytes(), check=True); a = np.fromfile(TMP + '/pano.f32', np.float32).reshape(IH, IW, 6); os.remove(TMP + '/pano.f32'); return a
def edt(m, cell):  # 首尾相接的离边距离：里面正，外面负
    p = m.shape[1] // 4; q = np.pad(m, ((0, 0), (p, p)), 'wrap'); d = nd.distance_transform_edt(q) - nd.distance_transform_edt(~q); return d[:, p:-p] * cell
def per(h, w, sx, sy, seed, oct=3):  # 首尾相接的分形起伏 -1..1
    o = np.zeros((h, w), np.float32); a = 1; s = 0
    for k in range(oct): o += (soft(h, w, max(2, sx / 2 ** k), max(2, sy / 2 ** k), seed + k) * 2 - 1) * a; s += a; a *= .5
    return o / s
# 一座台地：平顶，直崖，崖下一圈碎石坡。L：[(中心x, 中心z, 半宽x, 半宽z, 顶高, 崖脚高占几成, 有几层台阶)]
def mesas(L, LX, LZ, W, D, seed, flute=1.0):
    X, Z = np.meshgrid(np.arange(W) * LX / W, np.arange(D) * LZ / D); cell = LX / W; H = np.zeros((D, W), np.float32); n1, n2, n3 = per(D, W, 60 / cell, 60 / cell, seed), per(D, W, 13 / cell, 13 / cell, seed + 9, 2), per(D, W, 4.6 / cell, 4.6 / cell, seed + 21, 2)
    for k, (cx, cz, rx, rz, ht, cf, st) in enumerate(L):
        dx = np.abs((X - cx + LX / 2) % LX - LX / 2) / rx; dz = np.abs(Z - cz) / rz; q = (dx ** 3.0 + dz ** 3.0) ** (1 / 3.); d = edt(q + n1 * .20 + n2 * .16 * flute * 14 / max(14, min(rx, rz)) + n3 * .10 * flute * 8 / max(8, min(rx, rz)) < 1, cell)
        hc = ht * cf; o = np.maximum(0, -d); top = ht + n1 * 1.2; h = np.where(d > 0, np.minimum(top, ht - 1.5 + d * .5), 0); 
        cl = 2.6; steps = np.zeros_like(o); 
        prof = np.where(o < cl, ht - (ht - hc) * np.clip(o / cl, 0, 1), hc - (o - cl) * (.72 + .16 * n2)); 
        for j in range(st): zz = hc * (1 - (j + 1) / (st + 1)); w0 = (hc - zz) / .72 + cl; prof = np.where((o > w0) & (o < w0 + 5), np.maximum(prof, zz + 3 - (o - w0) * .1), prof)
        H = np.maximum(H, np.where(d > 0, h, np.maximum(prof, 0)))
    return H
def strata(h, x, seed, n1):  # 岩层：一道道平的颜色带
    r = np.random.default_rng(seed); t = np.cumsum(r.uniform(2.2, 9.5, 60)); v = r.random(60); i = np.searchsorted(t, np.clip(h + n1 * .8, 0, 300)); return v[np.clip(i, 0, 59)]
def calm(a, sg):  # 崖面照细的来，缓坡先把法线抹匀
    q = np.pad(a[..., :3], ((0, 0), (40, 40), (0, 0)), 'wrap'); st = (1 - a[..., 1] > .45).astype(np.float32); w = np.pad((1 - st) * (a[..., 3] > .02), ((0, 0), (40, 40)), 'wrap').astype(np.float32); n = cv2.GaussianBlur(q * w[..., None], (0, 0), sg) / (cv2.GaussianBlur(w, (0, 0), sg)[..., None] + 1e-4); f = cv2.GaussianBlur(q, (0, 0), 1.3); k = cv2.GaussianBlur(np.pad(st, ((0, 0), (40, 40)), 'wrap'), (0, 0), 1.0)[..., None]; n = (f * k + n * (1 - k))[:, 40:-40]; return shade(np.concatenate([n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6), a[..., 3:]], -1), Lt)
def far():
    IW, IH = 6144, 760; LX = 1900.; ppm = IW / LX; R = np.random.default_rng(8); W, D = 4750, 1000; LZ = 900.
    L = []  # 远处一排长台地，中间几座孤峰
    for i in range(9): L.append((i * LX / 9 + R.uniform(-60, 60), 700 + R.uniform(-60, 80), R.uniform(70, 150), 60, R.uniform(96, 150), .52, 1))
    for x, z, rx, ht in [(150, 420, 34, 176), (232, 380, 13, 158), (520, 450, 60, 150), (700, 400, 20, 190), (738, 430, 11, 170), (1010, 440, 84, 138), (1250, 390, 26, 184), (1330, 420, 16, 150), (1560, 450, 54, 166), (1790, 400, 18, 176)]: L.append((x, z, rx, rx * .8 + 6, ht, .46, 1))
    for i in range(12): L.append((i * LX / 12 + R.uniform(-50, 50), 150 + R.uniform(-40, 50), R.uniform(26, 80), R.uniform(20, 34), R.uniform(24, 52), .40, 0))
    H = mesas(L, LX, LZ, W, D, 5); a = pano(H, LX, LZ, IW, IH, 16, 3000, ppm); s = calm(a, 15); M, h, z = a[..., 3] > .02, a[..., 3], a[..., 5]
    T = three(s, .34, -.02, .05, 0); st = strata(h, a[..., 4], 3, per(IH, IW, 500, 300, 40)); steep = 1 - a[..., 1]
    K = soften(tidy((s < -.30) & (steep > .55) & M, 1), .6) * .9
    depth = np.where(z > 560, 1., np.where(z > 280, .5, 0.)); led = soften(((a[..., 1] > .62) & M & (s > -.25)).astype(np.float32), .6) * .45; save(OUT + 'far.webp', np.maximum(np.where(depth > .9, 0, K), led), T, np.clip(st * .49 + depth * .5, 0, 1) * 0 + np.round(depth * 2) / 3 + st * .30, soften(M, .6))
def near():
    IW, IH = 6144, 330; LX = 1100.; ppm = IW / LX; R = np.random.default_rng(3); W, D = 3300, 500; LZ = 260.; X, Z = np.meshgrid(np.arange(W) * LX / W, np.arange(D) * LZ / D); c = LX / W
    H = 12 + 13 * per(D, W, 150 / c, 90 / c, 2, 3) + 3.0 * per(D, W, 22 / c, 16 / c, 7, 2); H = np.maximum(H, 0) * ss(0, 40, Z) + mesas([(i * LX / 7 + R.uniform(-40, 40), 150, R.uniform(18, 46), 16, R.uniform(16, 30), .5, 0) for i in range(7)], LX, LZ, W, D, 9) * .9; a = pano(H, LX, LZ, IW, IH, 4, 900, ppm); s = calm(a, 11); M = a[..., 3] > .3; T = three(s, .32, 0, .06, 0); st = strata(a[..., 3] * 2.2, a[..., 4], 6, per(IH, IW, 400, 200, 4))
    # 坡上的刺柏：一丛一丛的圆冠，右下拖一片影子
    K, F, Sd = (np.zeros((IH, IW), np.uint8) for _ in range(3)); dn = soft(IH, IW, 190, 50, 8); P = [(R.integers(20, IH - 2), R.integers(0, IW)) for _ in range(5200)]
    for y, x in sorted(P):
        if not (M[y, x] and dn[y, x] > .50 and s[y, x] > -.3): continue
        r_ = R.uniform(3.4, 7.6) * (.55 + .85 * y / IH)
        for o in (-IW, 0, IW):
            cv2.ellipse(Sd, (int(x + o + r_ * 1.5), int(y - r_ * .05)), (int(r_ * 1.9) + 1, int(r_ * .34) + 1), 0, 0, 360, 255, -1, cv2.LINE_AA)
            for dx, dy, q in ((-.55, .30, .74), (.55, .28, .74), (0, .75, .86), (.1, .2, .9)): cv2.ellipse(F, (int(x + o + dx * r_), int(y - dy * r_)), (int(r_ * q) + 1, int(r_ * q * .86) + 1), 0, 0, 360, 255, -1, cv2.LINE_AA); cv2.ellipse(K, (int(x + o + dx * r_), int(y - dy * r_)), (int(r_ * q) + 1, int(r_ * q * .86) + 1), 0, 0, 360, 0, -1, cv2.LINE_AA)
            for dx, dy, q in ((.62, .10, .58), (.25, .0, .62), (.5, .42, .40)): cv2.ellipse(K, (int(x + o + dx * r_), int(y - dy * r_)), (int(r_ * q) + 1, int(r_ * q * .8) + 1), 0, 0, 360, 255, -1, cv2.LINE_AA)
    T = np.where((Sd > 127) & (F < 127) & M, 1, T); save(OUT + 'hill.webp', K / 255., T, np.where(F > 127, 1., st * .6), np.maximum(soften(M, .7), F / 255.))
def horn():
    # 拱门：光滑的砂岩坡上立着一道石拱，太阳正好从里头过
    import cairocffi as cairo; from plates import bez, smooth, rough
    IW, IH = 3072, 1180; q = 2; pl = {k: cairo.ImageSurface(cairo.FORMAT_A8, IW * q, IH * q) for k in 'KTBA'}; C = {k: cairo.Context(v) for k, v in pl.items()}; [c.scale(q, q) for c in C.values()]; [c.set_antialias(cairo.ANTIALIAS_NONE) for c in C.values()]
    def put(P, t, b, k=0, holes=()):
        for n, v in (('K', k), ('T', t), ('B', b), ('A', 1)):
            c = C[n]; c.new_path(); c.move_to(*P[0]); [c.line_to(*p) for p in P[1:]]; c.close_path(); [(c.move_to(*h[0]), [c.line_to(*p) for p in h[1:]], c.close_path()) for h in holes]; c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.set_operator(cairo.OPERATOR_DEST_OUT); c.set_source_rgba(0, 0, 0, 1); c.fill_preserve(); c.set_operator(cairo.OPERATOR_OVER); c.set_source_rgba(0, 0, 0, v); c.fill()
    F = lambda x, y: (x, IH - y)
    R = np.random.default_rng(2)
    # 砂岩坡：一层一层像凝住的浪
    base = smooth([F(-60, -20), F(-40, 150), F(300, 210), F(700, 300), F(1050, 372), F(1300, 392), F(1560, 384), F(1850, 402), F(2150, 372), F(2500, 262), F(2850, 180), F(3130, 130), F(3130, -20)], n=14); put(base, 0, .45)
    for i, (dy, t, b) in enumerate([(46, 0, .62), (92, .5, .40), (132, 0, .55), (178, .5, .30), (226, 0, .48), (276, .5, .35), (318, 0, .3)]): P = smooth([F(-60, -20), F(-40, 150 - dy), F(300 + i * 30, 214 - dy * .9), F(720 + i * 24, 300 - dy * 1.1), F(1080 + i * 10, 366 - dy), F(1420 - i * 30, 384 - dy * 1.15), F(1800 + i * 40, 398 - dy * 1.05), F(2170, 366 - dy), F(2520, 258 - dy * .8), F(2860, 176 - dy * .5), F(3130, 126 - dy * .4), F(3130, -20)], n=14); put(P, t, b)
    # 拱：左腿收腰，右腿粗，顶上厚厚一块；亮、半、暗三块切面，切口是折的不是圆的
    O = smooth([F(1130, 360), F(1150, 440), F(1132, 520), F(1168, 600), F(1160, 680), F(1196, 760), F(1262, 836), F(1352, 898), F(1470, 936), F(1600, 940), F(1724, 912), F(1822, 858), F(1892, 784), F(1926, 700), F(1920, 610), F(1956, 530), F(1950, 450), F(1990, 372)], close=False, n=10)
    I = smooth([F(1706, 384), F(1690, 450), F(1700, 520), F(1672, 590), F(1660, 656), F(1618, 712), F(1550, 744), F(1474, 736), F(1416, 694), F(1392, 630), F(1398, 560), F(1366, 500), F(1376, 440), F(1360, 366)], close=False, n=10); arch = O + I; put(arch, 0, .55)
    for c in C.values(): c.save(); c.new_path(); c.move_to(*arch[0]); [c.line_to(*p) for p in arch[1:]]; c.close_path(); c.clip()
    put([F(1330, 900), F(1470, 880), F(1600, 850), F(1700, 800), F(1762, 730), F(1790, 650), F(1776, 580), F(1806, 500), F(1796, 430), F(1812, 340), F(2060, 340), F(2060, 980), F(1300, 980)], .5, .5)
    put([F(1560, 960), F(1690, 884), F(1790, 800), F(1846, 716), F(1850, 620), F(1884, 540), F(1872, 460), F(1896, 340), F(2060, 340), F(2060, 980)], 1, .35)
    put([F(1240, 350), F(1262, 440), F(1246, 520), F(1290, 600), F(1282, 680), F(1330, 760), F(1420, 812), F(1540, 826), F(1640, 790), F(1706, 726), F(1724, 650), F(1650, 640), F(1550, 700), F(1430, 700), F(1380, 600), F(1390, 350)], .5, .45)
    put([F(1302, 350), F(1318, 440), F(1306, 510), F(1346, 590), F(1340, 660), F(1384, 736), F(1462, 782), F(1552, 790), F(1632, 756), F(1676, 700), F(1640, 660), F(1550, 700), F(1430, 700), F(1370, 600), F(1400, 350)], 1, .3)
    for y, h, b in [(410, 13, .82), (470, 24, .2), (556, 10, .82), (628, 22, .2), (706, 10, .8), (780, 20, .22), (852, 11, .82), (900, 18, .22)]:
        c = C['B']; w = lambda x: 7 * math.sin(x * .017 + y) + 4 * math.sin(x * .051 + y * 2); P = [F(1100, y), *[F(x, y + w(x)) for x in range(1120, 2041, 16)], *[F(x, y + h * (.7 + .5 * math.sin(x * .013 + y)) + w(x)) for x in range(2040, 1119, -16)]]; c.new_path(); c.move_to(*P[0]); [c.line_to(*p) for p in P[1:]]; c.close_path(); c.set_operator(cairo.OPERATOR_DEST_OUT); c.set_source_rgba(0, 0, 0, 1); c.fill_preserve(); c.set_operator(cairo.OPERATOR_OVER); c.set_source_rgba(0, 0, 0, b); c.fill()
    for x, y, l, d in [(1210, 700, 130, 14), (1226, 520, 90, -10), (1480, 900, 70, 20), (1640, 880, 60, -16), (1744, 640, 120, 10), (1760, 460, 80, 8), (1190, 440, 60, 6)]: put([F(x, y), F(x + 9, y - l * .4), F(x + d, y - l), F(x - 5, y - l * .45)], 1, .3)
    [c.restore() for c in C.values()]
    put(smooth([F(1090, 362), F(1180, 392), F(1290, 398), F(1390, 380), F(1420, 352), F(1250, 330)], n=8), 0, .45); put(smooth([F(1660, 390), F(1790, 410), F(1920, 408), F(2020, 384), F(2050, 350), F(1840, 340)], n=8), 0, .45); put(smooth([F(1990, 392), F(2160, 366), F(2330, 312), F(2300, 304), F(2120, 340), F(1960, 366)], n=8), 1, .3)
    g = {k: cv2.resize(np.frombuffer(v.get_data(), np.uint8).reshape(IH * q, v.get_stride())[:, :IW * q].astype(np.float32) / 255, (IW, IH), interpolation=cv2.INTER_AREA) for k, v in pl.items()}; X = np.mgrid[0:IH, 0:IW][1] / IW; save(OUT + 'fuji.webp', g['K'], g['T'], g['B'], g['A'] * ss(0, .10, X) * ss(1, .90, X))
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
