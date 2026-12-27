# 挪威：红木屋、木板教堂、晾鱼架、渔船、方帆船、红灯塔、云杉和白桦、极地火车、天鹅、裹红围巾提灯的人、驯鹿
import numpy as np, math
from plates import *; from solid import Solid; from kit import *
B = {}; R = np.random.default_rng(5)
def new(n, x0, x1, y0, y1, S, ss=3): p = Pl(x0, x1, y0, y1, S, ss); B[n] = (p, x0, y1, S); return p
def drift(pl, X, y=0, seed=1, h=.4): r = np.random.default_rng(seed); q = smooth([(-X, y - .12), (-X * .55, y + h * .8), (0, y + h * .65), (X * .5, y + h), (X * .95, y - .1), (X * .4, y - .42), (-X * .5, y - .45)], n=6); pl.snow(q, 0); [pl.snow([(x, y - .06 - k * .1), (x + l * .5, y - .10 - k * .1), (x + l, y - .06 - k * .1), (x + l * .5, y - .13 - k * .1)], 1) for k in range(3) for x, l in [(r.uniform(-X * .8, X * .5), r.uniform(.8, 2.2)) for _ in range(5)]]
# 一面墙：竖板。亮面黑线细，暗面几乎全黑、只留几道本色
def planks(f, u0, v0, u1, v1, seed, st=.34):
    pl = f.so.pl; q = f.q(u0, v0, u1, v1); d = f.at(0, 1), f.at(0, 0); ang = math.degrees(math.atan2(d[0][1] - d[1][1], d[0][0] - d[1][0])); sp = st * abs(f.at(1, 0)[0] - f.at(0, 0)[0]) + .02
    if f.t < .4: hatch(pl, q, ang, sp, 1.6, 2.2, seed, gap=.12, ln=(v1 - v0) * 1.2)
    elif f.t < .8: hatch(pl, q, ang, sp * .8, 3.4, 4.6, seed, gap=.06, ln=(v1 - v0) * 1.1)
    else: pl.key(q, 1, False); hatch(pl, q, ang, sp, 2.6, 3.4, seed, er=True, gap=.18, ln=(v1 - v0) * .9)
def win(f, u, v, w, h, bars=(2, 2)):
    pl = f.so.pl; pl.fill(f.q(u - w / 2 - .13, v - .13, u + w / 2 + .13, v + h + .13), 'p', .0 if f.t < .8 else .5); g = f.q(u - w / 2, v, u + w / 2, v + h); pl.fill(g, 'p', 1, 1); pl.lamp(g)
    for i in range(1, bars[0]): x = u - w / 2 + w * i / bars[0]; [pl.erase([f.at(x, v), f.at(x, v + h)], 2.6, k) for k in 'LK']
    for i in range(1, bars[1]): y = v + h * i / bars[1]; [pl.erase([f.at(u - w / 2, y), f.at(u + w / 2, y)], 2.6, k) for k in 'LK']
def cabin(n, w=5.6, d=8, h=3.1, pitch=42, yaw=30, m='a', stilt=1.5, dorm=False, seed=1, S=32, fl=1, chim=True):
    a, b = w / 2, d / 2; rise = math.tan(math.radians(pitch)); y0 = stilt; yw = y0 + h * fl; yr = yw + a * rise; oh = .35; X = max(w, d) * .5 + 2.6; pl = new(n, -X, X, -.7, yr + 2.4, S); so = Solid(pl, yaw, 5); drift(pl, X * .92, 0, seed, .3 if stilt else .42)
    if stilt:  # 木桩和栈台
        for z in (-b, -b * .3, b * .35, b + 1.3):
            for x in (-a - .1, 0, a + .1): p, q = so.P((x, -.3, z)), so.P((x, y0, z)); pl.fill([(p[0] - .11, p[1]), (p[0] + .11, p[1]), (q[0] + .11, q[1]), (q[0] - .11, q[1])], 'a', 1, 1)
        so.face([(-a - .4, y0 - .26, b + 1.5), (a + .4, y0 - .26, b + 1.5), (a + .4, y0, b + 1.5), (-a - .4, y0, b + 1.5)], 'd' if False else 'a', 1, lambda f: pl.key(f.q(0, 0, f.W, f.H), 1, False)); so.face([(a + .4, y0 - .26, b + 1.5), (a + .4, y0 - .26, -b), (a + .4, y0, -b), (a + .4, y0, b + 1.5)], 'a', 1, lambda f: pl.key(f.q(0, 0, f.W, f.H), 1, False)); so.face([(-a - .4, y0 - .26, -b), (-a - .4, y0 - .26, b + 1.5), (-a - .4, y0, b + 1.5), (-a - .4, y0, -b)], 'a', 1, lambda f: pl.key(f.q(0, 0, f.W, f.H), 1, False)); so.face([(-a - .4, y0, b + 1.5), (a + .4, y0, b + 1.5), (a + .4, y0, -b), (-a - .4, y0, -b)], 'p', .5, None, -1, snow=0); so.draw()
    def corner(f, H): [pl.fill(f.q(u, 0, u + .16, H), 'p', .0 if f.t < .8 else .5) for u in (0, f.W - .16)]
    def gable(f):
        planks(f, 0, 0, w, h * fl, seed); T = f.poly([(0, h * fl), (w, h * fl), (a, yr - y0)]); f2 = f
        d_ = f.at(0, 1), f.at(0, 0); ang = math.degrees(math.atan2(d_[0][1] - d_[1][1], d_[0][0] - d_[1][0])); hatch(pl, T, ang, .27, *((1.6, 2.2) if f.t < .4 else (3.4, 4.6)), seed + 3, gap=.12) if f.t < .8 else (pl.key(T, 1, False), hatch(pl, T, ang, .30, 2.6, 3.4, seed + 3, er=True))
        corner(f, h * fl); pl.fill(f.q(a - .5, 0, a + .5, 2.0), 'p', 0 if f.t < .8 else .5); pl.fill(f.q(a - .38, 0, a + .38, 1.9), 'b', f.t); [win(f, u, .95, .8, 1.0) for u in ((w * .2, w * .8) if w > 5 else (w * .2,))]; [win(f, u, h + .9, .8, 1.0) for u in (w * .22, a, w * .78)] if fl > 1 else None
        if a * rise > 1.7: win(f, a, h * fl + .35, .72, .85)
        s = [(0, h * fl), (a, yr - y0), (w, h * fl), (w, h * fl - .34), (a, yr - y0 - .42), (0, h * fl - .34)]; pl.key(f.poly(s), 1, False)
    def side(f): planks(f, 0, 0, d, h * fl, seed + 7); corner(f, h * fl); k = 3 if d > 7.5 else 2; [win(f, d * (i + .5) / k, .95 + j * h, .8, 1.0) for i in range(k) for j in range(fl)]; pl.key(f.q(0, h * fl - .25, d, h * fl), 1, False)
    so.face([(-a, y0, b), (a, y0, b), (a, yw, b), (0, yr, b), (-a, yw, b)], m, None, gable); so.face([(a, y0, b), (a, y0, -b), (a, yw, -b), (a, yw, b)], m, None, side); so.face([(-a, y0, -b), (-a, y0, b), (-a, yw, b), (-a, yw, -b)], m, None, side)
    e = a + oh; ye = yw - oh * rise; F, Bk = b + oh, -b - oh
    for sg in (1, -1): q = [(0, yr + .08, F), (sg * e, ye + .08, F), (sg * e, ye + .08, Bk), (0, yr + .08, Bk)]; q = q if sg > 0 else [q[0], q[3], q[2], q[1]]; so.face(q, 'b', None, None, 5); so.face([(0, yr - .16, F + .02), (sg * e, ye - .16, F + .02), (sg * e, ye + .10, F + .02), (0, yr + .10, F + .02)][::1 if sg > 0 else -1], 'p', 0, None, 6)
    so.draw(); th = .42; A = lambda sg, t, z, hh: so.P((sg * e * t * 1.01, yr + .08 + (ye - yr) * t + hh, z))
    for sg in ((1, -1) if yaw > 0 else (-1, 1)):
        if (so.M @ np.array([sg * rise, 1, 0]))[2] > 0:
            t = so.shade((sg * rise, 1, 0)); q = [A(sg, 0, F, th), A(sg, .95, F, th), A(sg, 1, F, th * .6), A(sg, 1, Bk, th * .6), A(sg, .95, Bk, th), A(sg, 0, Bk, th)]; pl.snow(q, 0 if t < .8 else .5)
            for k in range(int(d * 3.2)):  # 雪面上几刀影子，从檐口往上
                z = R.uniform(Bk + .3, F - .3); t1 = R.uniform(.62, .9); t0 = t1 - R.uniform(.12, .42); p0, p1 = A(sg, t0, z, th), A(sg, t1, z, th); dx, dy = p1[0] - p0[0], p1[1] - p0[1]; l = math.hypot(dx, dy) + 1e-6; w_ = .05 if t < .8 else .075; nx, ny = -dy / l * w_, dx / l * w_; pl.snow([p0, ((p0[0] + p1[0]) / 2 + nx, (p0[1] + p1[1]) / 2 + ny), p1, ((p0[0] + p1[0]) / 2 - nx, (p0[1] + p1[1]) / 2 - ny)], .5 if t < .8 else 1)
            pl.snow([A(sg, 1, F, th * .6), A(sg, 1, Bk, th * .6), *[A(sg, 1, z, -.05 - .10 * abs(math.sin(z * 2.1 + seed))) for z in np.linspace(Bk, F, 12)]], 1)
        pl.snow([A(sg, 0, F, 0), A(sg, 1, F, 0), A(sg, 1, F, th * .6), A(sg, .95, F, th), A(sg, 0, F, th)], .5)
    if chim: c = Solid(pl, yaw, 5); x0, x1, z0, z1 = a * .1, a * .1 + .7, -b * .3 - .35, -b * .3 + .35; y1 = yr + 1.0; c.face([(x0, yr - .5, z1), (x1, yr - .5, z1), (x1, y1, z1), (x0, y1, z1)], 'a'); c.face([(x1, yr - .5, z1), (x1, yr - .5, z0), (x1, y1, z0), (x1, y1, z1)], 'a'); c.face([(x0, yr - .5, z0), (x0, yr - .5, z1), (x0, y1, z1), (x0, y1, z0)], 'a'); c.draw(); m_ = c.P(((x0 + x1) / 2, y1, (z0 + z1) / 2)); pl.snow(circ(m_[0], m_[1] + .08, .52, 16, .22), 0)
    return pl
# ── 木板教堂 ──一层层陡屋顶叠上去，屋角翘着龙头
def stave(n, yaw=32, S=32):
    pl = new(n, -8, 8, -.7, 20.5, S); so = Solid(pl, yaw, 5); drift(pl, 7.2, 0, 3)
    def shing(f):
        q = [f.so.P(p) for p in f.P3] if hasattr(f, 'P3') else None
    def box(w, d, y0, y1, pitch, roof=True, wm='a', oh=.5, dragon=True, win_=0):
        a, b = w / 2, d / 2; rise = math.tan(math.radians(pitch)); yr = y1 + a * rise
        def wall(f):
            planks(f, 0, 0, f.W, y1 - y0, int(w * 7), .30)
            if win_: [win(f, f.W * (i + .5) / win_, (y1 - y0) * .35, .34, .6, (1, 1)) for i in range(win_)]
        def gab(f): wall(f); T = f.poly([(0, y1 - y0), (w, y1 - y0), (a, yr - y0)]); pl.key(T, 1, False) if f.t > .8 else hatch(pl, T, 90, .3, 3, 4, 3)
        so.face([(-a, y0, b), (a, y0, b), (a, y1, b), (0, yr, b), (-a, y1, b)], wm, None, gab); so.face([(a, y0, b), (a, y0, -b), (a, y1, -b), (a, y1, b)], wm, None, wall); so.face([(-a, y0, -b), (-a, y0, b), (-a, y1, b), (-a, y1, -b)], wm, None, wall); so.draw()
        e = a + oh; ye = y1 - oh * rise; F, Bk = b + oh, -b - oh
        for sg in ((-1, 1) if yaw > 0 else (1, -1)):
            q = [(0, yr, F), (sg * e, ye, F), (sg * e, ye, Bk), (0, yr, Bk)]; q = q if sg > 0 else [q[0], q[3], q[2], q[1]]
            def deco(f, sg=sg):
                Q = [so.P(p) for p in ((0, yr, F), (sg * e, ye, F), (sg * e, ye, Bk), (0, yr, Bk))]; pl.key(Q, 1, False)
                for k in range(1, int(e * 3.4)):  # 一排排鱼鳞瓦
                    t = k / (e * 3.4); A_, C_ = so.P((sg * e * t, yr + (ye - yr) * t, F)), so.P((sg * e * t, yr + (ye - yr) * t, Bk)); m_ = int(d * 2.6); [pl.erase([(A_[0] + (C_[0] - A_[0]) * (i + .5 * (k % 2)) / m_, A_[1] + (C_[1] - A_[1]) * (i + .5 * (k % 2)) / m_), (A_[0] + (C_[0] - A_[0]) * (i + .62 + .5 * (k % 2)) / m_, A_[1] + (C_[1] - A_[1]) * (i + .62 + .5 * (k % 2)) / m_ - .03)], 2.2) for i in range(m_)]
            so.face(q, 'a', None, deco); so.draw()
            n3 = so.M @ np.array([sg * rise, 1, 0])
            if n3[2] > 0:  # 雪留在上半截，下边露出瓦
                t = so.shade((sg * rise, 1, 0)); lo = [so.P((sg * e * tt, yr + (ye - yr) * tt + .16, z)) for z, tt in zip(np.linspace(Bk, F, 14), [.52 + .16 * math.sin(k * 1.7 + w) for k in range(14)])]; pl.snow([so.P((0, yr + .2, F)), so.P((0, yr + .2, Bk))] + lo, 0 if t < .8 else .5)
            pl.fill([so.P((0, yr - .22, F + .02)), so.P((sg * e, ye - .22, F + .02)), so.P((sg * e, ye + .02, F + .02)), so.P((0, yr + .02, F + .02))], 'a', 0 if sg < 0 else .5)
        if dragon:  # 龙头
            for z in (F, Bk): x, y = so.P((0, yr, z)); s_ = -1 if (z == F) == (yaw > 0) else 1; pl.brush(bez([(x, y - .1), (x + s_ * .05, y + .5), (x + s_ * .55, y + .55), (x + s_ * .62, y + 1.05)], 10), 7, 2.5); pl.brush([(x + s_ * .60, y + 1.0), (x + s_ * .85, y + .98), (x + s_ * 1.0, y + .86)], 5, 1.5)
        return yr
    box(9.4, 10.6, 0, 1.9, 40, oh=.4, dragon=False); y = box(6.6, 7.8, 3.0, 5.6, 55, oh=.55, win_=0); y = box(4.2, 5.2, 7.6, 9.6, 58, oh=.5, win_=4); y = box(2.3, 2.6, 11.7, 13.4, 60, oh=.4, win_=2, dragon=False)
    top = so.P((0, y, 0)); pl.fill([(top[0] - .62, top[1] - .5), (top[0] + .62, top[1] - .5), (top[0], top[1] + 3.6)], 'a', 1, 1); pl.snow([(top[0] - .55, top[1] - .3), (top[0] - .1, top[1] - .4), (top[0] - .03, top[1] + 2.6)], 0); pl.line([(top[0], top[1] + 3.4), (top[0], top[1] + 4.4)], 2.4, cov=True); return pl
# ── 云杉、白桦 ──黑的树身，雪是刻出来的
def spruce(n, H=15, W=5.4, seed=1, S=28):
    r = np.random.default_rng(seed); pl = new(n, -W * .62, W * .62, -.4, H + .5, S); m = int(H * .95); pl.fill([(-.2, -.4), (.2, -.4), (.12, H * .3), (-.12, H * .3)], 'a', 1, 1)
    for i in range(m):
        t = i / (m - 1); y = H * (.05 + .92 * t ** .95); w = W * .5 * (1 - t) ** .82 * r.uniform(.82, 1.12) + .12; hh = H / m * 2.0; dr = .35 + .8 * (1 - t)
        for sg in (-1, 1):
            k = max(3, int(w * 2.6)); o = [(0, y + hh)] + [(sg * w * u, y + hh * (1 - u) ** 1.5 - dr * u ** 1.4 * .7) for u in np.linspace(.15, 1, 6)]; o += [p for j in range(k) for u in [1 - (j + .5) / k] for p in ((sg * w * u + sg * .05, y - dr * u ** 1.2 + .12 * u), (sg * w * u - sg * .05, y - dr * u ** 1.2 - r.uniform(.2, .5)))] + [(0, y - .1)]; pl.fill(o, 'b', 1, 1); 
            for j in range(max(1, int(w * 1.5))):  # 枝上的几刀：左边多是雪，右边露一点墨绿
                u0 = r.uniform(.05, .62); u1 = u0 + r.uniform(.20, .42); c = [(sg * w * u, y + hh * (1 - u) ** 1.5 * .72 - dr * u ** 1.4 * .72 - .04 - j * .10) for u in np.linspace(u0, min(1, u1), 5)]; wd = r.uniform(.10, .20) * (1 if sg < 0 else .7); q = [(x, yy + wd * math.sin(math.pi * (q_ + .5) / 5) * .9) for q_, (x, yy) in enumerate(c)] + [(x, yy - wd * .25) for x, yy in c[::-1]]
                (pl.snow(q, 0 if sg < 0 else .5) if r.random() < (.88 if sg < 0 else .55) else pl.mat(q, 'b', .5 if sg < 0 else 1))
    return pl
def birch(n, H=9, seed=1, S=30):
    r = np.random.default_rng(seed); pl = new(n, -7.5, 7.5, -.3, H + 5, S)
    def limb(p, a, l, w, d, white):
        q = [p]; x, y = p
        for i in range(6): a += r.normal() * .12; x += math.cos(a) * l / 6; y += math.sin(a) * l / 6; q.append((x, y))
        if white: pl.brush([(x + .05, y) for x, y in q], w + 3.2, w * .6 + 1.6, v=1); pl.brush(q, w, w * .55, m='p', t=0); [pl.key([(q[j][0] - w * .45 / S, q[j][1] + r.uniform(-.2, .2)), (q[j][0] + w * r.uniform(-.1, .35) / S, q[j][1] + .03 + r.uniform(-.2, .2)), (q[j][0] - w * .45 / S, q[j][1] + .12)], 1, False) for j in range(1, 6) for _ in range(2)]
        else: pl.brush(q, w, w * .5, v=1)
        if d > 0: [limb(q[r.integers(2, 7)], a + r.choice([-1, 1]) * r.uniform(.25, .75) * (1 if d > 1 else 1.2), l * r.uniform(.5, .74), max(1.1, w * .55), d - 1, white and d > 2) for _ in range(r.integers(3, 5))]
    for x0, a in ((-.2, math.pi / 2 + .10), (.25, math.pi / 2 - .16)): limb((x0, -.2), a, H * .62, 8.5, 3, True)
    return pl
# ── 晾鱼架、渔船、方帆、灯塔、礁 ──
def rack(n, S=30):
    pl = new(n, -7, 7, -.5, 5.6, S); so = Solid(pl, 18, 5); drift(pl, 6.4, 0, 8, .3)
    for z in (-1.6, 1.6):
        for x in (-5.4, -1.8, 1.8, 5.4): [pl.fill([(p[0] - .07, p[1]), (p[0] + .07, p[1]), (q[0] + .07, q[1]), (q[0] - .07, q[1])], 'a', 1, 1) for p, q in ((so.P((x - .9, 0, z)), so.P((x + .25, 5.2, z))), (so.P((x + .9, 0, z)), so.P((x - .25, 5.2, z))))]
    for y in (3.0, 4.6): 
        for z in (-1.6, 0, 1.6):
            p, q = so.P((-6, y, z)), so.P((6, y, z)); pl.line([p, q], 3, cov=True)
            if z >= 0:
                for x in np.arange(-5.6, 5.7, .30): a = so.P((x + R.uniform(-.05, .05), y, z)); l = R.uniform(.75, 1.05); pl.fill([(a[0] - .03, a[1]), (a[0] + .03, a[1]), (a[0] + .11, a[1] - l * .55), (a[0] + .03, a[1] - l * .86), (a[0] + .10, a[1] - l), (a[0] - .10, a[1] - l), (a[0] - .03, a[1] - l * .86), (a[0] - .11, a[1] - l * .55)], 'p', .5 if R.random() < .5 else 1, .0 if R.random() < .55 else 1)
            pl.snow([(p[0], p[1] + .04), (q[0], q[1] + .04), (q[0], q[1] + .14), (p[0], p[1] + .14)], 0)
    return pl
def boat(n, S=44):
    pl = new(n, -4.6, 4.6, -.3, 5.2, S); H = bez([(-4.0, 1.75), (-3.6, .7), (-2.9, .05), (-2.2, 0), (0, -.12), (1.9, -.05), (3.0, .02), (3.35, .5), (3.5, 1.05)], 10); D = bez([(3.5, 1.05), (1.5, .80), (-1.5, .85), (-4.0, 1.75)], 14); pl.fill(H + D, 'p', 0); lo = [(x, y) for x, y in H if y < .7]; pl.fill([(-3.45, .62), *lo, (3.36, .52), (0, .36)], 'a', .5); hatch(pl, H + D, 4, .17, 1.4, 2.4, 3, gap=.35, ln=2.4); pl.brush(D, 4, 4, m='b', t=1)
    c = [(-.3, .84), (1.9, .84), (1.9, 2.5), (-.1, 2.5)]; pl.fill(c, 'p', .0); pl.fill([(1.1, .84), (1.9, .84), (1.9, 2.5), (1.1, 2.5)], 'p', 1); pl.fill([(-.35, 2.45), (2.15, 2.45), (2.1, 2.72), (-.3, 2.72)], 'a', .5); [(pl.fill(q, 'p', 1, 1), pl.lamp(q)) for q in ([(-.02, 1.6), (.45, 1.6), (.45, 2.2), (.03, 2.2)], [(.6, 1.6), (1.0, 1.6), (1.0, 2.2), (.6, 2.2)], [(1.25, 1.6), (1.72, 1.6), (1.72, 2.2), (1.25, 2.2)])]
    pl.fill([(-1.55, .85), (-1.42, .85), (-1.45, 4.9), (-1.52, 4.9)], 'a', 1, 1); pl.line([(-1.5, 4.7), (-3.9, 1.8)], 1.6, cov=True); pl.line([(-1.5, 4.7), (3.4, 1.1)], 1.4, cov=True); pl.line([(-1.48, 2.0), (.0, 4.1)], 3, cov=True); pl.fill([(-1.5, 4.55), (-.95, 4.42), (-1.5, 4.28)], 'a', 0); pl.snow([(-.4, 2.70), (2.2, 2.70), (2.0, 2.92), (.6, 2.98), (-.3, 2.88)], 0); return pl
def sail(n, S=40):
    pl = new(n, -4.4, 4.4, -.3, 8.2, S); H = bez([(-3.7, 2.3), (-3.6, 1.2), (-2.8, .12), (-1.6, 0), (0, -.1), (1.6, 0), (2.8, .12), (3.6, 1.2), (3.7, 2.3), (3.2, 1.3), (2.2, .85), (0, .75), (-2.2, .85), (-3.2, 1.3), (-3.7, 2.3)], 8); pl.fill(H, 'a', 1, .0); hatch(pl, H, 3, .13, 3.4, 4.6, 5, gap=.1, ln=3); pl.fill([(-.07, .7), (.07, .7), (.05, 7.6), (-.05, 7.6)], 'a', 1, 1); s = bez([(-2.5, 6.9), (-2.1, 5.2), (-2.3, 3.4), (-2.9, 1.9), (-1.0, 2.5), (1.0, 2.5), (2.5, 2.0), (2.3, 3.6), (2.2, 5.2), (2.4, 6.9), (1, 7.05), (-1, 7.05), (-2.5, 6.9)], 8); pl.fill(s, 'p', 0)
    clip(pl, s, 'TKab'); [pl.mat([(x, 1), (x + .55, 1), (x + .5, 8), (x + .05, 8)], 'a', 0) for x in (-2.3, -1.2, -.1, 1.0, 2.1)]; unclip(pl, 'TKab'); hatch(pl, s, 90, .24, 1.2, 2.8, 7, gap=.4, ln=1.6, grow=lambda p: .3 + max(0, p[0]) * .8); pl.brush([(-2.7, 6.95), (2.6, 6.95)], 5, 5); pl.fill(circ(-3.68, 2.42, .16, 12), 'a', 1, 1); return pl
def light(n, S=30):
    pl = new(n, -5, 5, -.4, 16.5, S); rk = rough([(-4.6, -.3), (-3.8, .8), (-2.4, 1.5), (-.4, 1.9), (1.6, 1.7), (3.2, 1.0), (4.5, -.3)], .08, .5, R); pl.fill(rk, 'p', 1, 1); hatch(pl, rk, 62, .24, 3, 4.5, 3, er=True, gap=.3, ln=.9); pl.snow([(-3.7, .85), (-2.4, 1.52), (-.4, 1.92), (1.6, 1.72), (3.0, 1.1), (1.4, 1.36), (-.6, 1.5), (-2.4, 1.1)], 0)
    T = lambda y: 1.55 - (y - 1.7) * .062
    for y0, y1, m in ((1.7, 5, 'a'), (5, 7.6, 'p'), (7.6, 11.4, 'a')): pl.fill([(-T(y0), y0), (T(y0), y0), (T(y1), y1), (-T(y1), y1)], m, 0); pl.fill([(T(y0) * .25, y0), (T(y0), y0), (T(y1), y1), (T(y1) * .25, y1)], m, 1); hatch(pl, [(-T(y0), y0), (T(y0), y0), (T(y1), y1), (-T(y1), y1)], 90, .17, 1.4, 3.2, int(y0 * 3), gap=.2, ln=1.8, grow=lambda p: max(0, p[0] + .4))
    pl.fill([(-1.45, 11.4), (1.45, 11.4), (1.45, 11.7), (-1.45, 11.7)], 'p', 1, 1); [pl.line([(x, 11.7), (x, 12.4)], 2, cov=True) for x in np.linspace(-1.4, 1.4, 7)]; pl.line([(-1.45, 12.4), (1.45, 12.4)], 2.4, cov=True); g = [(-.75, 11.7), (.75, 11.7), (.75, 13.6), (-.75, 13.6)]; pl.fill(g, 'p', 0); pl.lamp(g); [pl.line([(x, 11.7), (x, 13.6)], 2, cov=True) for x in (-.72, -.25, .25, .72)]; pl.fill([(-1.0, 13.6), (1.0, 13.6), (.5, 14.6), (0, 14.95), (-.5, 14.6)], 'a', .5); pl.line([(0, 14.9), (0, 15.8)], 2.6, cov=True); pl.snow([(-1.0, 13.66), (.1, 13.72), (.2, 14.7), (-.5, 14.6)], 0); return pl
def isle(n, W, seed, S=22, hut=False):
    r = np.random.default_rng(seed); pl = new(n, -W / 2 - 1, W / 2 + 1, -.4, 9, S); k = 9; top = [(-W / 2 + W * i / k, (math.sin(math.pi * i / k) ** .8) * W * .16 * r.uniform(.7, 1.3)) for i in range(k + 1)]; q = rough([(-W / 2 - .5, -.3)] + top[1:-1] + [(W / 2 + .5, -.3)], .10, .7, r); pl.fill(q, 'p', 1, 1); hatch(pl, q, 70, .34, 3, 5, seed, er=True, gap=.25, ln=1.3); pl.snow([(x, y + .12) for x, y in top[1:-1]] + [(x + r.uniform(-.3, .3), y - W * r.uniform(.03, .07)) for x, y in top[1:-1]][::-1], 0)
    if hut: x, y = top[4]; pl.fill([(x - 1.3, y - .2), (x + 1.3, y - .2), (x + 1.3, y + 1.5), (x - 1.3, y + 1.5)], 'a', 0); hatch(pl, [(x - 1.3, y - .2), (x + 1.3, y - .2), (x + 1.3, y + 1.5), (x - 1.3, y + 1.5)], 90, .25, 2, 2.6, 3); pl.fill([(x - 1.6, y + 1.4), (x + 1.6, y + 1.4), (x + .9, y + 2.6), (x - .9, y + 2.6)], 'b', 1, 1); pl.snow([(x - 1.6, y + 1.45), (x + 1.6, y + 1.45), (x + .9, y + 2.75), (x - .9, y + 2.75)], 0); w = [(x - .3, y + .5), (x + .3, y + .5), (x + .3, y + 1.1), (x - .3, y + 1.1)]; pl.fill(w, 'p', 1, 1); pl.lamp(w)
    return pl
if __name__ == '__main__':
    cabin('ga', 5.8, 8.4, 3.0, 42, 30, 'a', 1.5, seed=1); cabin('gb', 5.4, 7.6, 2.9, 44, -34, 'a', 1.5, seed=2); cabin('gc', 7.2, 9.6, 2.7, 40, 26, 'c', 0, seed=3, fl=2); cabin('gd', 5.0, 6.6, 2.8, 45, -26, 'p', 0, seed=4); cabin('ge', 6.0, 11, 3.0, 42, 46, 'a', 1.3, seed=5); stave('gf')
    [spruce(f'ced{i+1}', h, w, 20 + i) for i, (h, w) in enumerate([(11, 4.4), (14, 5.2), (17, 5.8)])]; [birch(f'bir{i+1}', 8 + i, 30 + i) for i in range(3)]; rack('rack'); boat('boat'); sail('sail'); light('light'); isle('isle1', 26, 3, hut=True); isle('isle2', 17, 4)
