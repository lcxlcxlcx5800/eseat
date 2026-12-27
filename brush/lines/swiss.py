# 瑞士：木屋、教堂、云杉、果树、木栅栏、红火车、热气球、湖上的明轮船、滑雪的人和圣伯纳犬、红纸灯
import numpy as np, math, sys
from plates import *; from solid import Solid
R = np.random.default_rng(11); B = {}
def new(n, x0, x1, y0, y1, S, ss=3): p = Pl(x0, x1, y0, y1, S, ss); B[n] = (p, x0, y1, S); return p
def U(a, b): return R.uniform(a, b)
# ── 木屋 ──山墙朝前，石头底子，上面是原木，宽屋檐压着厚雪
def chalet(n, w=9, d=10, h1=2.5, h2=3.4, rise=.42, oh=1.5, yaw=30, shut='b', bal=1, fl=1, seed=1, S=30, dorm=False):
    global R; R = np.random.default_rng(seed); X = max(w, d) * .5 + oh + 3; pl = new(n, -X, X, -.8, h1 + h2 + w * rise + 3.4, S); so = Solid(pl, yaw, 5); a, b = w / 2, d / 2; yw = h1 + h2; yr = yw + a * rise; e = a + oh; ye = yw - oh * rise; F, Bk = b + oh, -b - oh * .7
    # 雪堆
    base = smooth([(-X + 1.2, -.15), (-X * .55, .35), (0, .28), (X * .5, .42), (X - 1.0, -.12), (X * .4, -.5), (-X * .5, -.52)], n=6)
    pl.snowgrad(base, (0, .5), 0, (0, -.5), .8)
    def logs(f, v0, v1, st=.42):
        v = v0 + st
        while v < v1: f.line(0, v, f.W, v, 1.1, 'K', .55); v += st
    def gable(f):
        T = f.t; tri = [(0, h1), (w, h1), (w, yw), (a, yr), (0, yw)]; pl.fill(f.poly(tri), 'a', T); 
        v = h1 + .42
        while v < yr - .3: x = max(0, (v - yw) / rise) if v > yw else 0; f.line(x + .05, v, w - x - .05, v, 1.1, 'K', .5); v += .42
        # 檐下的影
        sh = [(0, yw), (a, yr), (w, yw), (w, yw - .95), (a, yr - 1.05), (0, yw - .95)]; pl.tone(f.poly(sh), 1); pl.key(f.poly([(0, yw), (a, yr), (w, yw), (w, yw - .5), (a, yr - .55), (0, yw - .5)]), .85, False)
        k = 3 if w > 8 else 2
        for i in range(k): f.window(w * (i + .5 + (.12 if k == 3 and i == 1 else 0) * 0) / k, .85, .95, 1.15, 'p', shut)
        for i in range(k): f.window(w * (i + .5) / k, h1 + 1.05, .9, 1.2, 'p', shut)
        if yr - yw > 1.5: f.window(a, yw + .1, .8, .85, 'p', None)
        f.so.pl.key(f.poly([(a, yr - 1.0), (a + .16, yr - 1.22), (a, yr - 1.5), (a - .16, yr - 1.22)]), 1, False)
    def side(L):
        def g(f):
            pl.fill(f.q(0, h1, f.W, yw), 'a', f.t); logs(f, h1, yw); pl.tone(f.q(0, yw - .55, f.W, yw), 1); pl.key(f.q(0, yw - .3, f.W, yw), .8, False); m = 3 if d > 9 else 2
            for i in range(m): f.window(f.W * (i + .5) / m, .85, .9, 1.1, 'p', shut); f.window(f.W * (i + .5) / m, h1 + 1.0, .9, 1.15, 'p', shut)
        return g
    so.face([(-a, 0, b), (a, 0, b), (a, yw, b), (0, yr, b), (-a, yw, b)], 'p', None, gable)
    so.face([(a, 0, b), (a, 0, -b), (a, yw, -b), (a, yw, b)], 'p', None, side(0)); so.face([(-a, 0, -b), (-a, 0, b), (-a, yw, b), (-a, yw, -b)], 'p', None, side(1))
    if bal:  # 阳台和花
        z0, z1, y0, y1 = b, b + 1.15, h1 + .02, h1 + 1.0
        so.face([(-a - .3, y0, z1), (a + .3, y0, z1), (a + .3, y1, z1), (-a - .3, y1, z1)], 'a', None, lambda f: ([f.line(x, .12, x, .86, 1.5, 'K', .8) for x in np.arange(.25, f.W, .3)], f.line(0, .9, f.W, .9, 2.0, 'K', .4)), 3)
        so.face([(a + .3, y0, z1), (a + .3, y0, z0), (a + .3, y1, z0), (a + .3, y1, z1)], 'a', None, None, 3); so.face([(-a - .3, y0, z0), (-a - .3, y0, z1), (-a - .3, y1, z1), (-a - .3, y1, z0)], 'a', None, None, 3)
        so.face([(-a - .3, y0 - .25, z1 + .02), (a + .3, y0 - .25, z1 + .02), (a + .3, y0, z1 + .02), (-a - .3, y0, z1 + .02)], 'a', 1, None, 3.1)
    # 屋顶
    for sg in (1, -1):
        q = [(0, yr + .12, F), (sg * e, ye + .12, F), (sg * e, ye + .12, Bk), (0, yr + .12, Bk)]; q = q if sg > 0 else [q[0], q[3], q[2], q[1]]
        def deco(f, sg=sg):
            for i in range(1, 9): t = i / 9; A = [so.P((sg * e * t, yr + .12 + (ye - yr) * t, F)), so.P((sg * e * t, yr + .12 + (ye - yr) * t, Bk))]; pl.line(A, 1.0, 'K', .5)
        so.face(q, 'a', None, deco, 6)
        # 封檐板
        so.face([(0, yr - .22, F + .02), (sg * e, ye - .22, F + .02), (sg * e, ye + .14, F + .02), (0, yr + .14, F + .02)][::1 if sg > 0 else -1], 'a', .5 if sg < 0 else 1, None, 7)
    so.draw()
    # 屋顶上的雪：比屋面高出半米，边是圆的
    th = .62
    for sg in ((1, -1) if yaw > 0 else (-1, 1)):
        n3 = so.M @ np.array([sg * rise, 1, 0]); A = lambda t, z, h: so.P((sg * e * t * 1.012, yr + .12 + (ye - yr) * t + h, z))
        if n3[2] > 0 or True:
            top = [A(0, F, th), *[A(t, F, th * (1 if t < .93 else .72)) for t in (.3, .6, .93, 1)], *[A(1, z, th * .72 + U(-.05, .05)) for z in np.linspace(F, Bk, 7)[1:]], A(.93, Bk, th), A(0, Bk, th)]
            t = so.shade((sg * rise, 1, 0)); vis = n3[2] > 0
            if vis: pl.snow(top, 0 if t == 0 else .5); eav = [*[A(1, z, th * .72) for z in np.linspace(F, Bk, 7)], *[A(1, z, -.02) for z in np.linspace(Bk, F, 7)]]; pl.snow(eav, 1); pl.snowgrad([A(.72, F, th), A(1, F, th * .72), A(1, Bk, th * .72), A(.72, Bk, th)], A(.72, 0, th), 0 if t == 0 else .5, A(1, 0, th), .62)
        fr = [A(0, F, -.02), *[A(t, F, -.02) for t in (.5, 1)], A(1, F, th * .72), A(.93, F, th), A(.5, F, th * U(.95, 1.1)), A(0, F, th)]; pl.snow(fr, .5 if sg < 0 else 1)
    if bal and fl:  # 阳台上的天竺葵：冬天盖着一溜雪
        for x in np.arange(-a - .15, a + .2, .17): q = so.P((x, h1 + 1.0 + U(-.04, .2), b + 1.2)); pl.fill(circ(*q, U(.09, .17), 7), 'c' if R.random() < .72 else 'b', 0)
        pl.snow([so.P((-a - .35, h1 + 1.0, b + 1.18)), so.P((a + .35, h1 + 1.0, b + 1.18)), so.P((a + .3, h1 + 1.26, b + 1.18)), so.P((0, h1 + 1.33, b + 1.18)), so.P((-a - .3, h1 + 1.24, b + 1.18))], 0)
    # 烟囱
    cx, cz = -a * .35, -b * .3; cy = yr - abs(cx) * rise; c2 = Solid(pl, yaw, 5)
    bx = [(-.38, .38), (-.38, .38)]; x0, x1, z0, z1 = cx - .38, cx + .38, cz - .38, cz + .38; y0, y1 = cy - .1, cy + 1.7
    c2.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]); c2.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)]); c2.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)]); c2.draw()
    q = [c2.P((x0 - .15, y1, z1 + .1)), c2.P((x1 + .15, y1, z1 + .1)), c2.P((x1 + .2, y1 + .16, z1)), c2.P((x0 - .15, y1 + .16, z1))]; pl.fill(q, 'a', 1, .6); m = c2.P((cx, y1 + .16, cz)); pl.snow(circ(m[0], m[1] + .1, .58, 20, .3), 0)
    pl.top = (c2.P((cx, y1 + .3, cz)))
    return pl
# ── 尖顶教堂 ──
def church(n, yaw=34, S=30, seed=3):
    pl = new(n, -9, 9.5, -.8, 24, S); so = Solid(pl, yaw, 5); base = smooth([(-8, -.1), (-4, .4), (1, .3), (6, .4), (8.6, -.1), (3, -.5), (-4, -.5)], n=6); pl.snowgrad(base, (0, .5), 0, (0, -.5), .8)
    a, b, yw, yr = 3.0, 5.2, 4.6, 8.0
    def nave(f): [f.window(f.W * (i + .5) / 3, 1.5, .7, 1.9, 'p', None, (2, 3)) for i in range(3)]; pl.tone(f.q(0, yw - .35, f.W, yw), 1)
    so.face([(a, 0, b), (a, 0, -b), (a, yw, -b), (a, yw, b)], 'p', None, nave); so.face([(-a, 0, -b), (-a, 0, b), (-a, yw, b), (-a, yw, -b)], 'p', None, nave); so.face([(-a, 0, b), (a, 0, b), (a, yw, b), (0, yr, b), (-a, yw, b)], 'p')
    for sg in (1, -1): q = [(0, yr, b + .4), (sg * (a + .5), yw - .5, b + .4), (sg * (a + .5), yw - .5, -b - .4), (0, yr, -b - .4)]; q = q if sg > 0 else [q[0], q[3], q[2], q[1]]; so.face(q, 'a', None, None, 2, snow=True)
    # 钟楼
    t, z0, z1, h = 1.55, b - .3, b + 2.8, 11.5
    def bell(f):
        c = f.W / 2; pl.key(f.poly([(c - .5, h - 2.4), (c + .5, h - 2.4), (c + .5, h - 1.0), *[(c + .5 * math.cos(i / 8 * math.pi), h - 1.0 + .5 * math.sin(i / 8 * math.pi)) for i in range(9)], (c - .5, h - 1.0)]), 1, False); [f.line(c - .45, h - 2.2 + i * .3, c + .45, h - 2.2 + i * .3, 1.2, 'K', 0) for i in range(4)]
        q = f.poly(circ(c, h - 4.0, .72, 24)); pl.fill(q, 'c', f.t); q = f.poly(circ(c, h - 4.0, .55, 24)); pl.fill(q, 'p', f.t * .5); f.line(c, h - 4.0, c, h - 3.6, 1.6); f.line(c, h - 4, c + .28, h - 4.1, 1.6)
        if f.n[2] > .9: d = f.poly([(c - .6, 0), (c + .6, 0), (c + .6, 1.8), *[(c + .6 * math.cos(i / 8 * math.pi), 1.8 + .6 * math.sin(i / 8 * math.pi)) for i in range(9)], (c - .6, 1.8)]); pl.fill(d, 'a', 1)
    so.face([(-t, 0, z1), (t, 0, z1), (t, h, z1), (-t, h, z1)], 'p', None, bell, 6); so.face([(t, 0, z1), (t, 0, z0), (t, h, z0), (t, h, z1)], 'p', None, bell, 6); so.face([(-t, 0, z0), (-t, 0, z1), (-t, h, z1), (-t, h, z0)], 'p', None, bell, 6)
    zc = (z0 + z1) / 2; ap = (0, 22, zc); g = t + .3; C = [(-g, h - .1, z1 + .3), (g, h - .1, z1 + .3), (g, h - .1, z0 - .3), (-g, h - .1, z0 - .3)]
    for i in range(4): so.face([C[i], C[(i + 1) % 4], ap], 'c', None, None, 9)
    so.draw(); tip = so.P(ap)
    for i, (A, D) in enumerate([(C[0], C[1]), (C[1], C[2])]):  # 尖顶上零星几片雪
        for k in range(3): u = .08 + k * .2 + U(0, .06); w = .5 - .12 * k; p = [np.array(A) * (1 - v) * (1 - s_) + np.array(D) * v * (1 - s_) + np.array(ap) * s_ for v, s_ in ((.1, u), (.1 + w, u + .01), (.05 + w * .8, u + .12), (.16, u + .16))]; pl.snow([so.P(q) for q in p], .0 if i == 0 else 1)
    pl.line([tip, (tip[0], tip[1] + 1.2)], 2, cov=True); pl.line([(tip[0] - .3, tip[1] + .8), (tip[0] + .3, tip[1] + .8)], 2, cov=True); return pl
# ── 云杉 ──一层层垂下来的枝，左边受光，雪压在枝上
def spruce(n, H=18, W=6.2, seed=1, S=26, snowy=.8):
    r = np.random.default_rng(seed); pl = new(n, -W * .62, W * .62, -.6, H + .6, S); m = int(H * .78); pl.fill([(-.22, -.5), (.22, -.5), (.16, H * .3), (-.16, H * .3)], 'a', 1, .7)
    T = []
    for i in range(m):
        t = i / (m - 1); y = H * (.055 + .90 * t ** .93); w = W * .5 * (1 - t) ** .86 * r.uniform(.84, 1.1) + .16; dr = (.5 + 1.0 * (1 - t)) * r.uniform(.8, 1.15); hh = H / m * 1.9; T.append((y, w * r.uniform(.92, 1.06), w * r.uniform(.92, 1.06), dr, hh))
    for i, (y, wl, wr, dr, hh) in enumerate(T):
        def side(sg, w):
            k = max(3, int(w * 3.0)); o = [(0, y + hh)]
            up = [(sg * w * u, y + hh * (1 - u) ** 1.6 - dr * u ** 1.5 * .75) for u in np.linspace(.12, 1, 7)]; o += up; lo = []
            for j in range(k): u = 1 - (j + .5) / k; q = sg * w * u; yb = y - dr * u ** 1.3 - .10; lo.append((q + sg * .10, yb + .30 * u)); lo.append((q - sg * .04, yb - r.uniform(.18, .55) * (.5 + u * .5)))
            return o + lo + [(0, y - .05)], up
        L, ul = side(-1, wl); Rr, ur = side(1, wr); pl.fill(L, 'b', .5 if i % 3 else .32); pl.fill(Rr, 'b', 1, .0); 
        pl.key([(0, y + hh * .55), *[(x, yy - .20 - .34 * abs(x) / wr) for x, yy in ur], *Rr[8:]], .92, False)
        # 雪
        for sg, up, w, tn in ((-1, ul, wl, 0), (1, ur, wr, .62)):
            if r.random() > snowy + (.1 if sg < 0 else -.12): continue
            u0 = r.uniform(.0, .22); a_ = [p for p in up if abs(p[0]) > w * u0]; 
            if len(a_) < 3: continue
            th = (.30 + .38 * min(1, w / 2.6)) * r.uniform(.8, 1.2); bt = [(x, yy - th * (.55 + .55 * math.sin(j * 1.9 + i)) * math.sin(max(.12, min(1, abs(x) / w * 1.02)) * math.pi * .93) ** .5) for j, (x, yy) in enumerate(a_)]
            pl.snow([(x, yy + .10) for x, yy in a_] + bt[::-1], tn)
    pl.fill([(-.10, H * .955), (.10, H * .955), (0, H + .4)], 'b', .5); pl.snow([(-.12, H * .95), (.06, H * .95), (0, H + .45)], 0); return pl
# ── 一片林子 ──远处的，只有剪影、受光的一侧和梢头的雪
def grove(n, W=44, H=15, k=34, seed=1, S=15):
    r = np.random.default_rng(seed); pl = new(n, -W / 2, W / 2, -.4, H + 6, S); L = sorted([(r.uniform(-.47, .47) * W, r.uniform(.55, 1)) for _ in range(k)], key=lambda q: -q[1] + r.uniform(0, .3))
    for x, s in L:
        h = H * s * (1.05 - 1.2 * (x / W) ** 2) + r.uniform(0, 2.4); w = h * r.uniform(.15, .20); m = 7
        def half(sg):
            o = [(x, h)]
            for i in range(m): t = (i + 1) / m; yy = h * (1 - t) + .4; o += [(x + sg * w * t * 1.0, yy - .12), (x + sg * w * t * .60, yy + .22)]
            return o + [(x, 0)]
        pl.fill(half(-1), 'b', .5); pl.fill(half(1), 'b', 1, .0); pl.key(half(1), .9, False)
        for i in range(m):
            t = (i + .6) / m; yy = h * (1 - t) + .4
            for sg, tn in ((-1, 0), (1, .6)):
                if r.random() < (.86 if sg < 0 else .5): pl.snow([(x, yy + h / m * .62), (x + sg * w * t, yy - .12), (x + sg * w * t * .66, yy - .06), (x + sg * w * .1, yy + h / m * .16)], tn)
    pl.snow(rough([(-W * .46, -.35), (-W * .3, .5), (0, .7), (W * .3, .45), (W * .46, -.35)], .12, .8, r), .35); return pl
# ── 阔叶树：夏天三块色，冬天光枝压雪 ──
def leaf(n, H=9, W=8, seed=1, S=28):
    r = np.random.default_rng(seed); pl = new(n, -W * .62, W * .62, -.3, H + .8, S); pl.brush([(0, -.2), (.1, H * .22), (-.06, H * .5)], 15, 8, m='a', t=1); [pl.brush([(0, H * .3), (sg * W * .12, H * .48), (sg * W * .24, H * .62)], 7, 3, m='a', t=1) for sg in (-1, 1)]
    P = [(r.normal() * W * .20, H * .62 + r.normal() * H * .12, r.uniform(.15, .24) * W) for _ in range(13)]; P.sort(key=lambda q: -q[1])
    blob = lambda x, y, q, k=1: [(x + math.cos(a) * q * k * (1 + .13 * math.sin(a * 9 + x * 3) + r.normal() * .02), y + math.sin(a) * q * k * .9 * (1 + .13 * math.sin(a * 9 + x * 3))) for a in np.linspace(0, TAU, 46)[:-1]]
    [pl.fill(blob(x, y, q), 'b', 1) for x, y, q in P]; [pl.fill(blob(x - q * .16, y + q * .15, q, .82), 'b', .5) for x, y, q in P]; [pl.fill(blob(x - q * .30, y + q * .30, q, .52), 'b', 0) for x, y, q in P]; return pl
def bare(n, H=8.5, W=9, seed=1, S=28):
    r = np.random.default_rng(seed); pl = new(n, -W * .62, W * .62, -.3, H + 1.2, S); SN = []
    def br(p, a, l, w, d):
        q = [p]; x, y = p
        for i in range(5): a += r.normal() * .16; x += math.cos(a) * l / 5; y += math.sin(a) * l / 5; q.append((x, y))
        pl.brush(q, w, w * .62, v=.95)
        if w > 1.6 and abs(math.cos(a)) > .2: SN.append((q, w))
        if d > 0:
            for i in range(r.integers(2, 4)): br(q[r.integers(3, 6)], a + r.choice([-1, 1]) * r.uniform(.3, .85), l * r.uniform(.6, .82), w * .62, d - 1)
    br((0, -.2), math.pi / 2, H * .30, 13, 0); [br((r.normal() * .1, H * .27), math.pi / 2 + t, H * .30, 7.5, 4) for t in (-.75, -.2, .3, .85)]
    for q, w in SN: pl.snow([(x, y + w * .42 / S) for x, y in q] + [(x, y + w * .42 / S + min(.24, w * .05)) for x, y in q[::-1]], 0)
    return pl
if __name__ == '__main__':
    chalet('ga', 9, 10, 2.5, 3.4, .42, 1.5, 32, 'b', 1, 1, 1); chalet('gb', 8.4, 10.5, 2.4, 3.2, .45, 1.4, -34, 'c', 1, 1, 2); chalet('gc', 10.5, 9.5, 2.6, 5.8, .40, 1.7, 26, 'b', 1, 1, 5); chalet('gd', 7.2, 8.4, 1.3, 2.8, .46, 1.3, -28, 'c', 0, 0, 7); chalet('ge', 7.6, 12, 1.5, 3.0, .44, 1.4, 48, 'b', 0, 0, 9)
    church('gf'); [spruce(f'ced{i+1}', h, w, 20 + i) for i, (h, w) in enumerate([(13, 5.0), (16, 5.6), (19, 6.6), (21, 7.2), (24, 7.4)])]; [grove(f'grove{i+1}', seed=40 + i) for i in range(3)]; [leaf(f'leaf{i+1}', 8 + i * .7, 8, 50 + i) for i in range(3)]; [bare(f'bare{i+1}', 8 + i * .6, 9, 60 + i) for i in range(3)]
