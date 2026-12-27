# 美国：刺柏、三角叶杨、山艾、风车和水箱、红谷仓、牧场木屋、加油站、餐车馆、水塔、皮卡、电杆。平涂，圆角，不勾线
import numpy as np, math
from plates import *; from solid import Solid; from kit import *
B = {}; R = np.random.default_rng(11)
def new(n, x0, x1, y0, y1, S, ss=3): p = Pl(x0, x1, y0, y1, S, ss); B[n] = (p, x0, y1, S); return p
L3 = (-.72, .45, .53)
def rr(x0, y0, x1, y1, r, n=6): r = min(r, (x1 - x0) / 2, (y1 - y0) / 2); return [(x1 - r + r * math.cos(a), y0 + r + r * math.sin(a)) for a in np.linspace(-math.pi / 2, 0, n)] + [(x1 - r + r * math.cos(a), y1 - r + r * math.sin(a)) for a in np.linspace(0, math.pi / 2, n)] + [(x0 + r + r * math.cos(a), y1 - r + r * math.sin(a)) for a in np.linspace(math.pi / 2, math.pi, n)] + [(x0 + r + r * math.cos(a), y0 + r + r * math.sin(a)) for a in np.linspace(math.pi, 1.5 * math.pi, n)]
def shadow(pl, x0, x1, h=.34, y=0): pl.fill([(x0, y - h * .5), (x0, y + h * .3), (x0 + (x1 - x0) * .55, y + h * .62), (x1, y + h * .34), (x1 - (x1 - x0) * .12, y - h * .1), (x0 + (x1 - x0) * .5, y - h * .55)], 'p', 1)  # 地上长长一道影子
# 一团树冠：几个圆叠起来，左上亮、中间半、右下暗，三层平涂
def crown(pl, C, m, r0=0, dark=.5, snow=True):
    U = lambda dx, dy, k: [circ(x + dx * r, y + dy * r, r * k, 26, r * k * .86) for x, y, r in C]
    [pl.fill(q, m, 1) for q in U(0, 0, 1)]; [pl.fill(q, m, .5) for q in U(-.16, .14, .80)]; [pl.fill(q, m, 0) for q in U(-.30, .30, .50)]
    if snow: [pl.snow(circ(x - .18 * r, y + .46 * r, r * .52, 20, r * .26), 0) for x, y, r in C[::2]]
def juniper(n, W=5, H=4.4, seed=1, S=40):
    r = np.random.default_rng(seed); pl = new(n, -W * .8, W * 1.7, -.3, H + 1, S); shadow(pl, -.4, W * 1.5, .36)
    for a, w in ((-.5, 9), (.15, 13), (.7, 8)): pl.brush(bez([(a * .25, -.1), (a * .1 + r.uniform(-.2, .2), H * .2), (a * W * .3, H * .22), (a * W * .38, H * .5)], 10), w, 4, m='c', t=1); pl.brush(bez([(a * .25 - .05, -.1), (a * .1 - .05, H * .2), (a * W * .3 - .05, H * .22), (a * W * .38 - .04, H * .5)], 10), w * .35, 1.5, m='c', t=.5)
    leaves(pl, mound(r, 13, W, H, H * .30, .13, .19), 'b', .17, seed, 1.0, .62, snow=.8); return pl
def cotton(n, W=9, H=12, seed=1, S=30, m='c'):
    r = np.random.default_rng(seed); pl = new(n, -W * .75, W * 1.5, -.3, H + 1.5, S); shadow(pl, -.5, W * 1.35, .5)
    for a, w, t in ((-.65, 9, 1), (.62, 9, 1), (.02, 17, 1), (-.3, 6, .5)): pl.brush(bez([(a * .5, -.2), (a * .3, H * .2), (a * W * .20, H * .3), (a * W * .36, H * .62)], 12), w, 4, m='p', t=t)
    leaves(pl, mound(r, 22, W, H, H * .30, .10, .16), m, .30, seed, 1.0, .60); return pl
def bare(n, W=8, H=11, seed=1, S=30):
    r = np.random.default_rng(seed); pl = new(n, -W, W, -.3, H + 3, S)
    def limb(p, a, l, w, d):
        q = [p]; x, y = p
        for i in range(5): a += r.normal() * .13; x += math.cos(a) * l / 5; y += math.sin(a) * l / 5; q.append((x, y))
        pl.brush(q, w, w * .55, m='p', t=1); pl.brush([(x - w * .22 / S, y) for x, y in q], w * .4, w * .22, m='p', t=.5) if w > 3 else None
        if d: [limb(q[r.integers(2, 6)], a + s * r.uniform(.3, .8), l * r.uniform(.5, .72), max(1.2, w * .55), d - 1) for s in (-1, 1, r.choice([-1, 1]))]
    limb((-.2, -.2), math.pi / 2 + .12, H * .5, 14, 3); limb((.2, -.2), math.pi / 2 - .22, H * .45, 11, 3); return pl
def sage(n, W=1.6, seed=1, S=70, m='b'):  # 山艾：一丛灰绿的细枝，左边受光
    r = np.random.default_rng(seed); pl = new(n, -W * .85, W * .85, -.1, W * .9, S); K = 90
    for i in range(K):
        t = 1 if i < K * .42 else .5 if i < K * .75 else 0; a = r.uniform(-1.25, 1.25) if t == 1 else r.uniform(-1.1, .8) if t == .5 else r.uniform(-1.05, .3); l = W * r.uniform(.42, .66) * (1.0 if t == 1 else .92 if t else .84) * (1 - .18 * abs(a)); x0 = a * W * .14; e = (x0 + math.sin(a) * l, math.cos(a) * l * .86); mid = (x0 + math.sin(a * .7) * l * .55, math.cos(a * .7) * l * .5); pl.brush([(x0 * .6, -.03), mid, e], 2.2, 5.2 if t == 1 else 4.4, m=m, t=t)
    return pl
def grassy(n, seed, S=70):
    r = np.random.default_rng(seed); pl = new(n, -1.2, 1.2, -.1, 1.5, S); [pl.brush(bez([(x0, -.05), (x0 * 1.1, .4), (x0 * 1.6 + d, .8), (x0 * 2.1 + d * 2, h)], 10), 3.4, .8, m='c', t=t) for x0, d, h, t in [(r.uniform(-.35, .35), r.uniform(-.12, .16), r.uniform(.6, 1.25), r.choice([0, .5, 1])) for _ in range(34)]]; return pl
# 风车：木塔、铁叶、尾舵；旁边一只水箱
def pump(n, S=34):
    pl = new(n, -4, 13, -.4, 13.5, S); H = 10; shadow(pl, 0, 11.5, .30)
    for a, b in ((-1.3, -.22), (1.3, .22), (-.55, -.08), (.62, .1)): pl.fill([(a - .08, 0), (a + .08, 0), (b + .06, H), (b - .06, H)], 'p', 1, .55 if abs(a) > 1 else .2)
    for i in range(5): y = H * (.10 + .18 * i); w = lambda y: 1.3 + (.22 - 1.3) * y / H; [pl.fill([(-w(y) , y - .06), (w(y), y - .06), (w(y), y + .06), (-w(y), y + .06)], 'p', 1, .5), pl.line([(-w(y), y), (w(y + H * .18), y + H * .18)], 2.4, cov=True, v=.6), pl.line([(w(y), y), (-w(y + H * .18), y + H * .18)], 2.4, cov=True, v=.6)]
    c = (0, H + .7); pl.fill([(.2, c[1] - .06), (2.3, c[1] - .06), (2.3, c[1] + .06), (.2, c[1] + .06)], 'p', 1, .5); pl.fill([(2.1, c[1] - .12), (3.5, c[1] - .62), (3.5, c[1] + .62), (2.1, c[1] + .12)], 'a', 0); pl.fill([(2.1, c[1] - .12), (3.5, c[1] - .62), (3.5, c[1]), (2.1, c[1])], 'a', 1)
    for i in range(16): a = i / 16 * TAU + .1; p = lambda r, d: (c[0] + math.cos(a + d) * r, c[1] + math.sin(a + d) * r); pl.fill([p(.45, -.10), p(1.75, -.14), p(1.75, .10), p(.45, .12)], 'p', 0 if math.cos(a - 2.2) > .2 else .5 if math.cos(a - 2.2) > -.5 else 1)
    pl.fill(circ(*c, .26, 16), 'a', .5)
    pl.fill([(2.6, 0), (5.9, 0), (5.9, 1.6), (2.6, 1.6)], 'p', .5); pl.fill([(4.9, 0), (5.9, 0), (5.9, 1.6), (4.9, 1.6)], 'p', 1); pl.fill([(2.6, 0), (3.3, 0), (3.3, 1.6), (2.6, 1.6)], 'p', 0); [pl.line([(2.6, y), (5.9, y)], 2, 'K', .7) for y in (.4, 1.2)]; pl.snow([(2.6, 1.6), (5.9, 1.6), (5.7, 1.78), (2.8, 1.78)], 0); return pl
# 一座房：山墙朝右前；gam=谷仓那种两折的顶
def house(n, w, d, h, pitch, yaw, m, roof='p', gam=False, porch=False, S=32, trim='p', doors='barn', rt=None):
    a, b = w / 2, d / 2; X = max(w, d) * .5 + 3; rise = math.tan(math.radians(pitch)); 
    prof = [(a + .3, h - .2), (a * .62, h + a * .85), (0, h + a * 1.18)] if gam else [(a + .4, h - .4 * rise), (0, h + a * rise)]
    top = prof[-1][1]; pl = new(n, -X, X + top * 1.3, -.6, top + 2, S); shadow(pl, 0, X * .82 + top * 1.2, .62); so = Solid(pl, yaw, 5, L3)
    def side(f):
        for u in np.arange(.5, f.W, .5): f.line(u, 0, u, h, 1.6, 'T', min(1, f.t + .5)) if f.t < 1 else None
        k = max(2, int(d / 3)); [f.window(f.W * (i + .5) / k, 1.1, .9, 1.1, trim, None, (2, 2), .1, 1.6, False) for i in range(k)]
    def gable(f):
        P = f.poly([(0, 0), (w, 0), (w, h)] + [(a + sx * x, y - .1) for x, y, sx in ([(p[0], p[1], 1) for p in prof[1:]] + [(p[0], p[1], -1) for p in prof[1:-1][::-1]])] + [(0, h)]); pl.fill(P, m, f.t)
        for u in np.arange(.5, w, .5): f.line(u, 0, u, h, 1.6, 'T', min(1, f.t + .5)) if f.t < 1 else None
        if doors == 'barn':
            q = f.q(a - 1.3, 0, a + 1.3, 2.7); pl.fill(q, trim, min(f.t, .5)); pl.fill(f.q(a - 1.12, .12, a - .06, 2.52), m, min(1, f.t + .5)); pl.fill(f.q(a + .06, .12, a + 1.12, 2.52), m, min(1, f.t + .5))
            for s0, s1 in ((a - 1.12, a - .06), (a + .06, a + 1.12)): [pl.brush([f.at(s0 + .08, .2), f.at(s1 - .08, 2.44)], 4, 4, m=trim, t=min(f.t, .5)), pl.brush([f.at(s1 - .08, .2), f.at(s0 + .08, 2.44)], 4, 4, m=trim, t=min(f.t, .5))]
            f.window(a, h + .5, .95, 1.0, trim, None, (2, 2), .12, 1.6, False)
        else: pl.fill(f.q(a - .55, 0, a + .55, 2.1), trim, f.t * .5); pl.fill(f.q(a - .43, 0, a + .43, 2.0), 'a', f.t); [f.window(u, 1.0, 1.0, 1.1, trim, None, (2, 2), .1, 1.6, False) for u in (w * .2, w * .8)]
    so.face([(-a, 0, b), (a, 0, b), (a, h, b), (0, top, b), (-a, h, b)], m, None, gable); so.face([(a, 0, b), (a, 0, -b), (a, h, -b), (a, h, b)], m, None, side); so.face([(-a, 0, -b), (-a, 0, b), (-a, h, b), (-a, h, -b)], m, None, side); so.draw(); F, Bk = b + .35, -b - .35
    for sg in ((1, -1) if yaw < 0 else (-1, 1)):
        for (x0, y0), (x1, y1) in zip(prof[1:], prof[:-1]):
            q = [(sg * x0, y0, F), (sg * x1, y1, F), (sg * x1, y1, Bk), (sg * x0, y0, Bk)]; q = q if sg > 0 else [q[0], q[3], q[2], q[1]]
            def deco(f, q=q):
                P = [so.P(p) for p in q]; t = f.t
                for i in range(1, 9): u = i / 9; g = lambda A, B_: (A[0] + (B_[0] - A[0]) * u, A[1] + (B_[1] - A[1]) * u); pl.line([g(P[0], P[3]), g(P[1], P[2])] if sg > 0 else [g(P[0], P[1]), g(P[3], P[2])], 1.6, 'T', min(1, t + .5)) if t < 1 else None
            so.face(q, roof, rt, deco, 4, snow=True)
        so.draw(); [pl.fill([so.P((sg * x0, y0 + .04, F)), so.P((sg * x1, y1 + .04, F)), so.P((sg * x1, y1 - .22, F)), so.P((sg * x0, y0 - .22, F))], trim, 0 if sg * yaw < 0 else .5) for (x0, y0), (x1, y1) in zip(prof[1:], prof[:-1])]
    if porch:
        for z in np.linspace(-b + .2, b - .2, 4): sx = 1 if yaw < 0 else -1; p, q = so.P((sx * (a + 1.7), 0, z)), so.P((sx * (a + 1.7), 2.2, z)); pl.fill([(p[0] - .08, p[1]), (p[0] + .08, p[1]), (q[0] + .08, q[1]), (q[0] - .08, q[1])], trim, .5)
        sx = 1 if yaw < 0 else -1; q = [(sx * a, h - .1, b), (sx * (a + 1.9), 2.2, b), (sx * (a + 1.9), 2.2, -b), (sx * a, h - .1, -b)]; so.face(q if sx > 0 else [q[0], q[3], q[2], q[1]], roof, None, None, 9, snow=True); so.draw()
    return pl
# 加油站：流线型，圆角雨棚，一圈霓虹
def gas(n, S=36):
    pl = new(n, -8, 13, -.4, 7.2, S); shadow(pl, -4, 12.4, .5); pl.fill(rr(-7.2, 0, 1.2, 3.4, .5), 'p', 0); pl.fill([(-1.4, 0), (1.2, 0), (1.2, 3.2), (.8, 3.4), (-1.4, 3.4)], 'p', .5); g = rr(-6.5, .55, -2.3, 2.3, .3); pl.fill(g, 'p', 1, 1); pl.lamp(g); [pl.erase([(x, .5), (x, 2.4)], 5, k) for x in (-5.1, -3.7) for k in 'LK']; dr = [(-1.1, 0), (-.1, 0), (-.1, 2.2), (-1.1, 2.2)]; pl.fill(dr, 'p', 1, 1); pl.lamp(dr); pl.fill(rr(-7.4, 2.75, 7.2, 3.45, .34), 'p', 0); pl.fill(rr(-7.4, 2.75, 7.2, 3.02, .13), 'p', 1); [pl.fill([(-7.3, y), (7.1, y), (7.1, y + .10), (-7.3, y + .10)], 'a', 0) for y in (3.10, 3.28)]; pl.lamp([(-7.3, 3.28), (7.1, 3.28), (7.1, 3.36), (-7.3, 3.36)], .8)
    pl.fill([(5.6, 0), (5.9, 0), (5.9, 2.8), (5.6, 2.8)], 'p', .5); pl.fill([(5.8, 0), (5.95, 0), (5.95, 2.8), (5.8, 2.8)], 'p', 1)
    for x in (2.6, 4.0): pl.fill(rr(x - .34, 0, x + .34, 1.55, .12), 'a', 0); pl.fill([(x + .08, .05), (x + .34, .05), (x + .34, 1.5), (x + .08, 1.5)], 'a', 1); pl.fill(rr(x - .24, .85, x + .10, 1.25, .06), 'p', 0); pl.fill(circ(x, 1.86, .30, 22), 'p', 0); pl.lamp(circ(x, 1.86, .27, 22))
    pl.fill([(-3.2, 3.4), (-1.2, 3.4), (-1.2, 6.3), (-2.2, 6.9), (-3.2, 6.3)], 'a', 0); pl.fill([(-1.8, 3.4), (-1.2, 3.4), (-1.2, 6.3), (-1.8, 6.65)], 'a', 1); [pl.fill(rr(-3.0, 3.7 + i * .5, -1.4, 3.92 + i * .5, .1), 'p', 0) for i in range(5)]; [pl.lamp(rr(-3.0, 3.7 + i * .5, -1.4, 3.92 + i * .5, .1)) for i in range(5)]; pl.snow([(-7.3, 3.42), (-3.2, 3.42), (-3.2, 3.62), (-7.0, 3.6)], 0); pl.snow([(-1.2, 3.42), (7.1, 3.42), (6.8, 3.6), (-1.2, 3.62)], 0); return pl
# 餐车馆：不锈钢车厢改的，圆头，横的亮条
def diner(n, S=36):
    pl = new(n, -7.6, 12.5, -.4, 6.4, S); shadow(pl, -4, 12, .5); body = rr(-6.8, .35, 6.8, 3.5, 1.1, 12); pl.fill(body, 'p', 0); pl.fill([(-6.6, 0), (6.6, 0), (6.6, .5), (-6.6, .5)], 'p', 1, .5); clip(pl, body, 'KTabA')
    for i, (y, t) in enumerate([(.5, 1), (.72, .5), (.94, 0), (1.12, .5), (3.05, .5), (3.22, 0)]): pl.tone([(-7, y), (7, y), (7, y + .14), (-7, y + .14)], t)
    pl.fill([(-7, 1.30), (7, 1.30), (7, 1.46), (-7, 1.46)], 'a', 0); pl.fill([(-7, 2.80), (7, 2.80), (7, 2.92), (-7, 2.92)], 'a', 0); pl.tone([(5.4, .5), (7, .5), (7, 3.5), (5.4, 3.5)], .5); unclip(pl, 'KTabA'); g = [(-5.6, 1.55), (5.6, 1.55), (5.6, 2.70), (-5.6, 2.70)]; pl.fill(g, 'p', 1, 1); pl.lamp(g); [pl.erase([(x, 1.5), (x, 2.8)], 5, k) for x in np.linspace(-4.2, 4.2, 7) for k in 'LK']; pl.fill(rr(-.62, .4, .62, 2.75, .2), 'p', .5); q = rr(-.44, 1.2, .44, 2.6, .14); pl.fill(q, 'p', 1, 1); pl.lamp(q)
    pl.fill([(-2.9, 3.45), (2.9, 3.45), (2.9, 3.6), (-2.9, 3.6)], 'p', 1); s = rr(-2.7, 3.9, 2.7, 5.5, .7, 10); pl.fill(s, 'a', 0); pl.fill(rr(-2.45, 4.12, 2.45, 5.28, .5, 10), 'a', 1); [pl.fill([(x - .05, 3.5), (x + .05, 3.5), (x + .05, 4), (x - .05, 4)], 'p', 1) for x in (-1.8, 1.8)]; pl.lamp(rr(-2.58, 4.0, 2.58, 5.4, .6, 10)); pl.fill(rr(-2.40, 4.17, 2.40, 5.23, .46, 10), 'a', 1); glyph(pl, 'E', 0, 4.70, .78, '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 'L'); pl.snow([(-5.9, 3.45), (-2.8, 3.5), (-2.8, 3.68), (-5.6, 3.66)], 0); pl.snow([(2.8, 3.5), (5.9, 3.45), (5.6, 3.66), (2.8, 3.68)], 0); return pl
def tower(n, S=32):
    pl = new(n, -3.6, 15, -.4, 14.5, S); H = 8; shadow(pl, -1, 14, .4)
    for a, b in ((-2.3, -1.5), (2.3, 1.5), (-.8, -.6), (.9, .6)): pl.fill([(a - .1, 0), (a + .1, 0), (b + .09, H), (b - .09, H)], 'c', 1, .4 if abs(a) > 2 else .1)
    for y0, y1 in ((.4, 4), (4, 7.8)): w = lambda y: 2.3 + (1.5 - 2.3) * y / H; pl.line([(-w(y0), y0), (w(y1), y1)], 2.6, cov=True, v=.6); pl.line([(w(y0), y0), (-w(y1), y1)], 2.6, cov=True, v=.6); pl.fill([(-w(y1), y1 - .08), (w(y1), y1 - .08), (w(y1), y1 + .08), (-w(y1), y1 + .08)], 'c', 1, .4)
    pl.fill([(-2.3, 8), (2.3, 8), (2.3, 11.8), (-2.3, 11.8)], 'c', 0); pl.fill([(-.2, 8), (2.3, 8), (2.3, 11.8), (-.2, 11.8)], 'c', .5); pl.fill([(1.3, 8), (2.3, 8), (2.3, 11.8), (1.3, 11.8)], 'c', 1); [pl.line([(x, 8), (x, 11.8)], 1.6, 'T', 1 if x > .2 else .5) for x in np.arange(-2.0, 2.2, .36)]; [pl.line([(-2.3, y), (2.3, y)], 2.4, 'K', .8) for y in (8.5, 9.9, 11.3)]; pl.fill(circ(-.55, 9.9, 1.0, 30), 'a', 0); pl.fill([(-2.7, 11.7), (2.7, 11.7), (0, 13.9)], 'a', 0); pl.fill([(.4, 11.7), (2.7, 11.7), (0, 13.9)], 'a', 1); pl.snow([(-2.7, 11.75), (.3, 11.75), (0, 14.05)], 0); return pl
# 皮卡：五十年代那种圆头圆屁股
def truck(n, S=60):
    pl = new(n, -2.9, 2.9, -.1, 2.1, S); pl.fill(bez([(-2.6, .45), (-2.75, .9), (-2.5, 1.12), (-2.1, 1.12), (-1.5, 1.12), (-1.25, 1.08), (-1.15, 1.12), (-.95, 1.75), (-.7, 1.86), (-.4, 1.86), (.1, 1.86), (.35, 1.86), (.42, 1.6), (.46, 1.3), (.46, 1.2), (.5, 1.12), (1.2, 1.12), (2.2, 1.12), (2.62, 1.10), (2.66, .9), (2.66, .7), (2.6, .45), (0, .42), (-2, .42), (-2.6, .45)], 6), 'a', 0); pl.fill([(-2.62, .45), (2.6, .45), (2.62, .72), (-2.68, .72)], 'a', 1); pl.fill([(.5, .72), (2.62, .72), (2.62, .84), (.5, .84)], 'a', .5); w = [(-1.02, 1.18), (-.84, 1.66), (-.66, 1.74), (.1, 1.74), (.28, 1.66), (.30, 1.18)]; pl.fill(w, 'p', 1, .8); pl.lamp(w, .55); pl.fill([(-.38, 1.18), (-.30, 1.18), (-.30, 1.75), (-.38, 1.75)], 'a', 0); pl.fill(circ(-2.52, .92, .13, 14), 'p', 0); pl.lamp(circ(-2.52, .92, .12, 14)); [pl.fill([(-2.8, y), (-2.4, y), (-2.4, y + .06), (-2.8, y + .06)], 'p', 0) for y in (.5,)]
    for x in (-1.75, 1.6): pl.fill(circ(x, .52, .60, 24, a0=0, a1=math.pi), 'a', .5); pl.fill(circ(x, .38, .42, 26), 'p', 1, 1); pl.fill(circ(x, .38, .20, 20), 'p', 0)
    return pl
def pole(n, S=34):
    pl = new(n, -1.8, 1.8, -.2, 9.6, S); pl.fill([(-.13, 0), (.13, 0), (.09, 9.2), (-.09, 9.2)], 'c', 1, .5); pl.fill([(-.13, 0), (-.03, 0), (-.03, 9.2), (-.09, 9.2)], 'c', .5)
    for y, w in ((8.6, 1.5), (7.7, 1.25)): pl.fill([(-w, y - .09), (w, y - .09), (w, y + .09), (-w, y + .09)], 'c', 1, .5); [pl.fill([(x - .07, y + .09), (x + .07, y + .09), (x + .05, y + .30), (x - .05, y + .30)], 'b', 0) for x in (-w + .12, -w * .5, w * .5, w - .12)]; pl.brush([(-w * .55, y - .05), (0, y - .7)], 2.6, 2.6, v=.6); pl.brush([(w * .55, y - .05), (0, y - .7)], 2.6, 2.6, v=.6); pl.snow([(-w, y + .08), (w, y + .08), (w, y + .15), (-w, y + .15)], 0)
    return pl
if __name__ == '__main__':
    house('ga', 6.4, 9, 3.2, 40, 32, 'a', 'p', gam=True); house('gb', 6.2, 9.5, 2.7, 26, -34, 'p', 'a', porch=True, doors='x', trim='p'); house('gc', 5.0, 6.4, 2.6, 34, 28, 'c', 'p', doors='x'); gas('gd'); diner('ge'); pump('gf'); tower('twr')
    [juniper(f'jun{i+1}', w, h, 3 + i * 7) for i, (w, h) in enumerate([(4.6, 3.8), (5.6, 4.6), (4.2, 5.0)])]; [cotton(f'cot{i+1}', w, h, 40 + i) for i, (w, h) in enumerate([(9, 11), (11, 12.5), (8, 13)])]; [bare(f'cob{i+1}', 8, 11 + i, 60 + i) for i in range(2)]; [sage(f'sag{i+1}', 1.4 + .3 * i, 9 + i) for i in range(3)]; grassy('gr1', 3); truck('truck'); pole('pole')
