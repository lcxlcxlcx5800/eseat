# 杜罗河谷：一层层梯田，像等高线一样绕着山走；葡萄一行行点上去。K线 T明暗 B梯田的底色深浅 A盖住
from here import *
from usa_hills import pano, per, edt; from hills import *; import os, sys
OUT = ART + 'portugal/'; os.makedirs(OUT, exist_ok=True); Lt = (-.74, .44, -.50)
def lines(h, dh, w):  # 每隔dh米高一道线，画面上粗细一样
    gy, gx = np.gradient(cv2.GaussianBlur(h, (0, 0), .8)); g = np.hypot(gx, gy) + 1e-4; f = np.abs(h / dh - np.floor(h / dh) - .5); d = (.5 - f) * dh / g; return np.clip(w - d + .5, 0, 1) * (g < 6) * np.clip((dh / g - 3.2) / 3, 0, 1), g
def valley(W, D, LX, LZ, hmax, seed, spur, rough=1.0, z0=0., pw=.9):
    X, Z = np.meshgrid(np.arange(W) * LX / W, np.arange(D) * LZ / D); c = LX / W; n1 = per(D, W, 520 / c, 900 / c, seed, 2) * .5 + .5; wx = per(D, W, 260 / c, 300 / c, seed + 5, 2) * 60; k = int(round(LX / spur)); s = np.abs(np.sin((X + wx + Z * .10) / LX * math.pi * k)); s = s ** 1.25; n2 = per(D, W, 150 / c, 170 / c, seed + 9, 3)
    t = np.clip((Z - z0 + s * 120 - 60) / (LZ - z0), 0, 1); return hmax * (t ** pw) * (.45 + .75 * n1) * (.70 + .42 * s) + n2 * 9 * rough * np.clip(t * 4, 0, 1)
def paint(H, LX, LZ, IW, IH, eye, dist, ppm, name, dh, q=2, sky=None, wood=True, sg=5):
    a = pano(H.astype(np.float32), LX, LZ, IW * q, IH * q, eye, dist, ppm * q); M = a[..., 3] > .05; h = a[..., 3]; n = cv2.GaussianBlur(np.pad(a[..., :3], ((0, 0), (40, 40), (0, 0)), 'wrap'), (0, 0), sg)[:, 40:-40]; s = shade(np.concatenate([n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-6), a[..., 3:]], -1), Lt); T = three(s, .52, .12, .07, 0); x, z = a[..., 4], a[..., 5]
    w = per(IH * q, IW * q, 300 * q, 160 * q, 3, 2) * 14; pid, ed = cells(IH * q, IW * q, 330 * q, 150 * q, 4, None, None); kind = np.floor(pid * 5.999).astype(int)  # 一块块地：梯田、直垄、橄榄、树林
    K, g = lines(h, dh, .75 * q); ks, _ = lines(h, dh * .5, .4 * q); B = np.where(kind % 2 == 0, .55, .2)
    f = h / dh - np.floor(h / dh); u = (x + z * .35 + np.floor(h / dh) * 1.7) / (dh * .52); fu = np.abs(u - np.floor(u) - .5) * 2; vine = (np.abs(f - .5) < .24) & (fu < .56) & (dh / g > 7)  # 梯田上的葡萄，一丛丛
    row = np.abs((x * .8 + w * .3) / (dh * .42) - np.floor((x * .8 + w * .3) / (dh * .42)) - .5) * 2; up = (row < .34) & (dh / g > 4)
    K = np.where(kind == 3, np.where(up, .9, K * .25), np.where(kind == 5, K * .3, np.maximum(K, vine * .85)))
    if wood:
        r = np.random.default_rng(6); C = np.zeros((IH * q, IW * q), np.uint8); Q = C.copy()
        for _ in range(9000):
            xx, yy = r.integers(0, IW * q), r.integers(4, IH * q - 2)
            if M[yy, xx] and kind[yy, xx] == 5: rr_ = r.uniform(3.2, 5.6) * q; [(cv2.circle(C, (int(xx + o), int(yy - rr_ * .5)), int(rr_), 255, -1, cv2.LINE_AA), cv2.circle(C, (int(xx + o - rr_ * .25), int(yy - rr_ * .75)), int(rr_ * .72), 90, -1, cv2.LINE_AA)) for o in (-IW * q, 0, IW * q)]
        K = np.maximum(K, C / 255. * .9)
    edge = (ed < .016) & M; K = np.maximum(K, edge * .8); d = np.zeros_like(h); up_ = np.roll(z, 1, 0); up_[0] = 0; sil = ((np.abs(z - up_) > LZ * .05) & M) | (M & ~np.roll(M, 1, 0)); sil = cv2.dilate(sil.astype(np.uint8), np.ones((q + 1, q + 1), np.uint8)); K = np.maximum(K, sil)
    R = lambda v: cv2.resize(v.astype(np.float32), (IW, IH), interpolation=cv2.INTER_AREA); depth = np.clip(z / LZ, 0, 1); save(OUT + name, np.round(R(K) * 31) / 31, np.round(R(T) * 15) / 15, np.round((R(B) * .5 + .5 * np.round(R(depth) * 4) / 4) * 15) / 15, R(M))
def far(): IW, IH = 4608, 620; LX = 1500.; W, D = 3000, 900; H = valley(W, D, LX, 1100., 250, 3, 210); paint(H, LX, 1100., IW, IH, 10, 1500, IW / LX, 'far.webp', 9)
def near(): IW, IH = 4608, 250; LX = 1000.; W, D = 2400, 420; H = valley(W, D, LX, 260., 46, 8, 170, .4, 0, .8); paint(H, LX, 260., IW, IH, 4, 700, IW / LX, 'hill.webp', 5, sg=4)
def horn():
    # 波尔图的双层铁桥：一道大铁拱，上下两层桥面，两岸是层层叠叠的房子
    import cairocffi as cairo; IW_, H = 2560, 900; q = 2; S = {k: cairo.ImageSurface(cairo.FORMAT_A8, IW_ * q, H * q) for k in 'KTBA'}; C = {k: cairo.Context(v) for k, v in S.items()}; [(c.scale(q, q), c.set_antialias(cairo.ANTIALIAS_NONE), c.set_line_join(cairo.LINE_JOIN_ROUND), c.set_line_cap(cairo.LINE_CAP_ROUND)) for c in C.values()]; r = np.random.default_rng(5)
    def path(c, P, cl=True): c.new_path(); c.move_to(*P[0]); [c.line_to(*p) for p in P[1:]]; c.close_path() if cl else None
    def fill(P, t, b=.2, k=0, ln=2.4):
        for n, v in (('K', k), ('T', t), ('B', b), ('A', 1)): c = C[n]; path(c, P); c.set_operator(cairo.OPERATOR_DEST_OUT); c.set_source_rgba(0, 0, 0, 1); c.fill_preserve(); c.set_operator(cairo.OPERATOR_OVER); c.set_source_rgba(0, 0, 0, v); c.fill()
        if ln: line(P + [P[0]], ln)
    def line(P, w, v=1.0):
        for n in 'KA': c = C[n]; path(c, P, False); c.set_line_width(w); c.set_source_rgba(0, 0, 0, v if n == 'K' else 1); c.stroke()
    def lampk(P): c = C['B']; path(c, P); c.set_operator(cairo.OPERATOR_DEST_OUT); c.set_source_rgba(0, 0, 0, 1); c.fill_preserve(); c.set_operator(cairo.OPERATOR_OVER); c.set_source_rgba(0, 0, 0, .96); c.fill()
    # 两岸的山和房子
    for x0, x1, sg in ((40, 800, 1), (1770, 2520, -1)):
        top = lambda x: H - 150 - 330 * (ss(0, 1, (x - x0) / 420) if sg > 0 else ss(0, 1, (x1 - x) / 420)) - 30 * np.sin(x * .013); P = [(x, top(x)) for x in np.linspace(x0, x1, 40)]; fill([(x0, H + 4)] + P + [(x1, H + 4)], .5, .2)
        for row in range(9):
            y = H - 430 + row * 52; x = x0 + 30 + r.uniform(0, 40)
            while x < x1 - 30:
                w, h = r.uniform(38, 74), r.uniform(48, 84); yb = y + 60
                if top(x + w / 2) < yb - 26 and yb < H + 30:
                    t = r.choice([0, 0, 0, .5]); fill([(x, yb), (x + w, yb), (x + w, yb - h), (x, yb - h)], t, r.uniform(.05, .3), 0, 1.8); fill([(x + w * .74, yb), (x + w, yb), (x + w, yb - h), (x + w * .74, yb - h)], 1 if t else .5, .2, 0, 0); rf = [(x - 4, yb - h), (x + w + 4, yb - h), (x + w * .82, yb - h - 15), (x + w * .18, yb - h - 15)]; fill(rf, .5, .8, 0, 1.8); [line([(x + w * u, yb - h - 13), (x + w * (u * 1.06 - .03), yb - h)], 1.0, .6) for u in np.linspace(.2, .8, 6)]; nx = max(2, int(w // 17)); ny = max(2, int(h // 21))
                    for i in range(nx):
                        for j in range(ny): a, b = x + w * (i + .5) / nx, yb - h + 9 + (h - 12) * (j + .1) / ny; Q = [(a - 3.6, b), (a + 3.6, b), (a + 3.6, b + 10), (a - 3.6, b + 10)]; fill(Q, 1, .2, .75, 0); lampk(Q) if r.random() < .5 else None
                x += w + r.uniform(0, 8)
    X0, Y0 = 470, H - 486; fill([(X0 - 44, Y0), (X0 + 44, Y0), (X0 + 44, Y0 - 34), (X0 - 44, Y0 - 34)], 0, .1); tw = [(X0 - 22, Y0 - 34), (X0 - 22, Y0 - 190), (X0 - 13, Y0 - 206), (X0 - 13, Y0 - 224), (X0, Y0 - 252), (X0 + 13, Y0 - 224), (X0 + 13, Y0 - 206), (X0 + 22, Y0 - 190), (X0 + 22, Y0 - 34)]; fill(tw, 0, .1); fill([(X0 + 8, Y0 - 34), (X0 + 8, Y0 - 212), (X0 + 13, Y0 - 206), (X0 + 22, Y0 - 190), (X0 + 22, Y0 - 34)], .5, .1, 0, 0); [(fill([(X0 - 9, y), (X0 + 5, y), (X0 + 5, y - 20), (X0 - 2, y - 28), (X0 - 9, y - 20)], 1, .1, .8, 1), fill([(X0 - 27, y + 12), (X0 + 27, y + 12), (X0 + 27, y + 7), (X0 - 27, y + 7)], 0, .1, 0, 1.6)) for y in (Y0 - 54, Y0 - 104, Y0 - 154)]; line([(X0, Y0 - 252), (X0, Y0 - 284)], 3)  # 山头上的钟楼
    # 铁桥
    L, R_, yd, yl = 700, 1868, H - 420, H - 116; cx = (L + R_) / 2; arc = lambda x, a, b: b - (b - a) * (1 - ((x - cx) / ((R_ - L) / 2)) ** 2); X = np.linspace(L, R_, 61); up = [(x, arc(x, yd + 14, H - 96)) for x in X]; dn = [(x, arc(x, yd + 64, H - 30)) for x in X]
    for (a, b), (c, d) in zip(zip(up, up[1:]), zip(dn, dn[1:])): line([a, d], 2.0); line([b, c], 2.0); line([a, c], 2.4)
    for P in (up, dn): line(P, 7); 
    for x in np.arange(560, 2010, 40): y = arc(min(max(x, L), R_), yd + 14, H - 96) if L < x < R_ else H - 20; (line([(x, yd + 10), (x, y)], 2.6), None)[1] if abs(x - cx) > 70 and (int(x) // 40) % 3 == 0 else None
    for x in (640, 1928): fill([(x - 26, H + 4), (x + 26, H + 4), (x + 20, yd), (x - 20, yd)], .5, .1); [line([(x - 24, y), (x + 24, y + 12)], 1.6, .7) for y in range(int(yd) + 20, H, 26)]
    for y, a, b, hh in ((yd, 470, 2100, 13), (yl, 640, 1930, 10)): fill([(a, y - hh), (b, y - hh), (b, y + 4), (a, y + 4)], 0, .1, 0, 3); [line([(x, y - hh), (x + 9, y + 4)], 1.3, .8) for x in range(a, b, 18)]; line([(a, y - hh - 14), (b, y - hh - 14)], 1.6); [line([(x, y - hh), (x, y - hh - 14)], 1.2) for x in range(a, b, 26)]
    [line([(x, arc(x, yd + 64, H - 30)), (x, yl - 8)], 2.0) for x in np.linspace(L + 190, R_ - 190, 11) if arc(x, yd + 64, H - 30) < yl - 20]
    a = {k: cv2.resize(np.frombuffer(bytes(v.get_data()), np.uint8).reshape(H * q, v.get_stride())[:, :IW_ * q].astype(np.float32) / 255, (IW_, H), interpolation=cv2.INTER_AREA) for k, v in S.items()}; save(OUT + 'fuji.webp', np.round(a['K'] * 31) / 31, np.round(a['T'] * 15) / 15, a['B'], a['A'])
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
