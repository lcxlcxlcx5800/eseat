# 普罗旺斯：石头农舍、鸽楼、风车、山头上的钟楼、丝柏、橄榄、向日葵、草垛、尖头渔船
import numpy as np, math
from oil import *; from solid import Solid; from kit import *
B = {}; R = np.random.default_rng(17)
def new(n, x0, x1, y0, y1, S, lay=None): p = Po(x0, x1, y0, y1, S, 1); [c.set_antialias(cairo.ANTIALIAS_NONE) for c in p.c.values()]; p.seed = len(B) * 7 + 3; p.lay = lay or p.lay; B[n] = (p, x0, y1, S); return p
L3 = (-.72, .45, .53); BIG = ((7, 19, 1.3, 0), (4.4, 12, 1.4, 0), (2.8, 7, 1.8, 1)); MID = ((5.5, 14, 1.4, 0), (3.6, 9, 1.4, 0), (2.3, 5.5, 2, 1))
def ang(p, q): return math.degrees(math.atan2(q[1] - p[1], q[0] - p[0]))
def shadow(pl, x0, x1, h=.5, y=0): q = [(x0, y - h * .5), (x0, y + h * .3), (x0 + (x1 - x0) * .55, y + h * .6), (x1, y + h * .3), (x1 - (x1 - x0) * .1, y - h * .15), (x0 + (x1 - x0) * .5, y - h * .55)]; pl.fill(q, 'p', .95); pl.way(q, 0)
# 一座石头房：墙是横一笔竖一笔的，瓦顺着坡，窗板是蓝绿的
def mas(n, parts, yaw=30, S=24, extra=None, X=11, H=11):
    pl = new(n, -X, X + 5, -.8, H, S, MID); shadow(pl, 0, X + 3.5, .7); so = Solid(pl, yaw, 5, L3)
    def wall(f, h, wins, door=None):
        q = f.q(0, 0, f.W, h); base = .06 if f.t < .4 else .42 if f.t < .8 else .80; pl.tone(q, base); pl.way(q, 90 if f.t > .3 else ang(f.at(0, 0), f.at(1, 0)))
        for _ in range(int(f.W * h * .7)): u, v = R.uniform(.1, f.W - .3), R.uniform(.1, h - .2); s = f.q(u, v, u + R.uniform(.4, 1.0), v + R.uniform(.2, .4)); pl.tone(s, min(1, base + R.uniform(-.12, .26)))  # 石头深浅不一
        for u, v, w, hh in wins:
            for a, b in ((u - w * .5 - w * .52, u - w * .5), (u + w * .5, u + w * .5 + w * .52)): g = f.q(a, v - .05, b, v + hh + .05); pl.fill(g, 'b', .30 + .4 * f.t); pl.way(g, 90)
            g = f.q(u - w * .5, v, u + w * .5, v + hh); pl.fill(g, 'p', 1); pl.lamp(g); pl.way(g, 90)
        if door: u, w, hh = door; g = f.q(u - w / 2, 0, u + w / 2, hh); pl.fill(g, 'b', .6); pl.way(g, 90)
    for (x, z, w, d, h, rise, ax, wins_f, wins_s, door) in parts:  # ax=0山墙朝前，1山墙朝侧
        a, b = w / 2, d / 2; P = lambda px, py, pz: (x + px, py, z + pz); yr = h + rise
        if ax == 0: so.face([P(-a, 0, b), P(a, 0, b), P(a, h, b), P(0, yr, b), P(-a, h, b)], 'p', None, lambda f, h=h, wf=wins_f, dr=door: (pl.tone([so.P(p) for p in f_pts(f)], .06 if f.t < .4 else .42 if f.t < .8 else .80) if False else None, wall(f, h, wf, dr)))
        else: so.face([P(-a, 0, b), P(a, 0, b), P(a, h, b), P(-a, h, b)], 'p', None, lambda f, h=h, wf=wins_f, dr=door: wall(f, h, wf, dr))
        for sg in (1, -1):
            e = [P(sg * a, 0, b), P(sg * a, 0, -b), P(sg * a, h, -b)] + ([P(sg * a, yr, 0)] if ax else []) + [P(sg * a, h, b)]; e = e if sg > 0 else e[::-1][-1:] + e[::-1][:-1]
            so.face(e if sg > 0 else [P(-a, 0, -b), P(-a, 0, b), P(-a, h, b)] + ([P(-a, yr, 0)] if ax else []) + [P(-a, h, -b)], 'p', None, lambda f, h=h, ws=wins_s: wall(f, h, ws))
        o = .35
        for sg in (1, -1):
            if ax == 0: q = [P(0, yr, b + o), P(sg * (a + o), h - o * rise / a, b + o), P(sg * (a + o), h - o * rise / a, -b - o), P(0, yr, -b - o)]; dn = ((0, yr, 0), (sg * (a + o), h - o * rise / a, 0))
            else: q = [P(a + o, yr, 0), P(-a - o, yr, 0), P(-a - o, h - o * rise / b, sg * (b + o)), P(a + o, h - o * rise / b, sg * (b + o))]; dn = ((0, yr, 0), (0, h - o * rise / b, sg * (b + o)))
            n_ = np.cross(np.array(q[1]) - np.array(q[0]), np.array(q[2]) - np.array(q[1])); q = q if n_[1] > 0 else q[::-1]
            def roof(f, dn=dn):
                Q = [so.P(p) for p in ROOF[id(f)]] if False else None
            so.face(q, 'a', None, lambda f, q=q, dn=dn: (pl.tone([so.P(p) for p in q], .10 if f.t < .4 else .45 if f.t < .8 else .85), pl.way([so.P(p) for p in q], ang(so.P(P(*dn[0])), so.P(P(*dn[1])))), [pl.brush([lerp(so.P(q[0]), so.P(q[1]), u), lerp(so.P(q[3]), so.P(q[2]), u)], 2.2, 2.2, m='a', t=min(1, (.10 if f.t < .4 else .45 if f.t < .8 else .85) + .3)) for u in np.arange(.08, 1, .11)] if False else None), 2.5)
        so.draw()
    if extra: extra(pl, so)
    return pl
lerp = lambda a, b, u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
# 丝柏：一把火苗，笔往上走，左边透着亮
def cypress(n, H=14, W=2.8, seed=1, S=24, lean=0):
    r = np.random.default_rng(seed); pl = new(n, -W * 1.3, W * 2.6, -.6, H + 1, S, ((5.5, 20, 1.3, 0), (3.8, 14, 1.4, 0), (2.6, 9, 1.0, 1))); shadow(pl, 0, W * 2.3, .5); T = np.linspace(0, 1, 26); ph = r.uniform(0, 6); wd = W * .5 * (np.sin(np.clip(T * 1.02 + .10, 0, 1) * math.pi) ** .62) * (1 - T * .42); cx = lean * T ** 2 + .12 * W * np.sin(T * 5 + ph); L_ = cx - wd * (1 + .14 * np.sin(T * 17 + ph)); R_ = cx + wd * (1 + .14 * np.sin(T * 15 + ph * 2)); y = H * T; pl.fill([(-.18, -.3), (.18, -.3), (.14, .8), (-.14, .8)], 'p', 1); o = list(zip(L_, y + .3)) + list(zip(R_, y + .3))[::-1]; pl.fill(o, 'b', .92); pl.way(o, 88)
    for i in range(int(H * 7)):  # 一缕一缕往上窜
        t = r.uniform(0, .92); u = r.uniform(-1, 1); k = int(t * 25); x = cx[k] + wd[k] * u * .86; l = H * r.uniform(.06, .15); a = 90 - u * 22 + r.normal() * 6; e = (x + math.cos(math.radians(a)) * l, H * t + .3 + math.sin(math.radians(a)) * l); tn = np.clip(.72 + .42 * u + r.normal() * .14, .12, 1); q = [(x - .16, H * t + .3), (x + .16, H * t + .3), e]; pl.tone(q, tn); pl.way(q, a)
        if u < -.2 and r.random() < .20: pl.mat(q, 'c', .35 + .3 * r.random()); pl.way(q, a)
    return pl
def olive(n, W=6, H=5, seed=1, S=24):
    r = np.random.default_rng(seed); pl = new(n, -W * .8, W * 1.4, -.6, H + 1, S, ((5, 11, 1.5, 0), (3.4, 8, 1.7, 0), (2.4, 5.5, 1.4, 1))); shadow(pl, 0, W * 1.2, .6)
    for a, w in ((-.8, 7), (.5, 9), (.05, 11)): q = bez([(a * .3, -.2), (a * .1 - .2, H * .2), (a * W * .2, H * .25), (a * W * .36, H * .5)], 10); pl.brush(q, w, 4, m='p', t=.9); pl.brush([(x - .08, y) for x, y in q], w * .4, 1.6, m='p', t=.45)
    for x, y, q in sorted(mound(r, 15, W, H, H * .30, .12, .18), key=lambda c: -c[1]):
        c = circ(x, y, q, 20, q * .88); pl.fill(c, 'b', .74); pl.way(c, r.uniform(20, 160)); c = circ(x - q * .22, y + q * .22, q * .70, 16, q * .6); pl.tone(c, .34); pl.way(c, r.uniform(0, 180)); c = circ(x - q * .36, y + q * .40, q * .38, 12, q * .3); pl.tone(c, .05); pl.way(c, r.uniform(0, 180))
        if r.random() < .4: pl.fill(circ(x + r.uniform(-.5, .5) * q, y + r.uniform(-.5, .5) * q, q * .22, 8), 'p', r.uniform(.1, .5))
    return pl
def pine(n, seed, S=24, H=11, W=9):  # 伞松
    r = np.random.default_rng(seed); pl = new(n, -W * .7, W * 1.2, -.6, H + 1, S, ((5, 12, 1.5, 0), (3.4, 9, 1.6, 0), (2.4, 6, 1.2, 1))); shadow(pl, 1, W * 1.05, .6); q = bez([(0, -.3), (.5, H * .25), (-.4, H * .45), (.2, H * .78)], 14); pl.brush(q, 12, 7, m='a', t=.75); pl.brush([(x - .12, y) for x, y in q], 4, 2.5, m='a', t=.25); [pl.brush(bez([(0, H * .55), (a * .3, H * .62), (a * .7, H * .68), (a, H * .76)], 8), 6, 3, m='a', t=.8) for a in (-2.6, 2.4)]
    for i in range(15): x = ((i * .618 + .1) % 1 * 2 - 1) * W * .40; y = H * (.80 + .13 * math.cos(x / W * 3.2)) + r.uniform(-.3, .3); q_ = W * r.uniform(.12, .17); c = circ(x, y, q_ * 1.3, 20, q_ * .82); pl.fill(c, 'b', .86); pl.way(c, r.uniform(-25, 25) + 90 * (r.random() < .3)); c = circ(x - q_ * .2, y + q_ * .26, q_ * .92, 16, q_ * .48); pl.tone(c, .45); pl.way(c, r.uniform(-30, 30)); c = circ(x - q_ * .3, y + q_ * .44, q_ * .5, 12, q_ * .24); pl.tone(c, .12)
    return pl
def sunf(n, seed, S=70, k=6):  # 近处一丛向日葵
    r = np.random.default_rng(seed); pl = new(n, -1.7, 1.7, -.1, 2.6, S, ((5.5, 16, 1.4, 0), (3.6, 10, 1.5, 0), (2.6, 7, 1.4, 1)))
    for i in range(34): a = r.uniform(-1, 1); q = bez([(a * .9, -.05), (a * .95, .4), (a * 1.1, .8), (a * 1.25 + r.normal() * .15, r.uniform(.7, 1.4))], 8); pl.brush(q, 9, 4, m='b', t=r.uniform(.3, .95)); pl.way([(x - .06, y) for x, y in q] + [(x + .06, y) for x, y in q[::-1]], ang(q[0], q[-1]))
    for i in range(k):
        x = -1.15 + 2.3 * i / (k - 1) + r.normal() * .08; y = r.uniform(1.25, 2.15); q = bez([(x * .8, 0), (x * .85, .6), (x, 1.0), (x, y)], 8); pl.brush(q, 6, 5, m='b', t=.6); rr = r.uniform(.26, .36)
        for j in range(18): a = j / 18 * TAU + r.normal() * .08; p = lambda d, da: (x + math.cos(a + da) * d, y + math.sin(a + da) * d * .92); o = [p(rr * .42, -.22), p(rr * .85, -.17), p(rr * 1.12, 0), p(rr * .85, .17), p(rr * .42, .22)]; pl.fill(o, 'c', np.clip(.30 - .3 * math.cos(a - 2.3) + r.normal() * .1, 0, .7)); pl.way(o, math.degrees(a))
        c = circ(x, y, rr * .46, 16); pl.fill(c, 'c', 1); pl.tone(circ(x - rr * .1, y + rr * .1, rr * .22, 10), .75)
    return pl
def bush(n, seed, S=70, m='lav'):  # 近处一团薰衣草
    r = np.random.default_rng(seed); pl = new(n, -1.3, 1.3, -.1, 1.7, S, ((5, 16, 1.4, 0), (3.4, 10, 1.5, 0), (2.4, 6, 1.2, 1)))
    for i in range(70): a = r.uniform(-1.15, 1.15); l = r.uniform(.75, 1.3) * (1 - .12 * abs(a)); x0 = a * .25; e = (x0 + math.sin(a) * l * .9, math.cos(a) * l); s = (x0 + math.sin(a) * l * .45, math.cos(a) * l * .45); pl.brush([(x0, -.03), s, e], 3.4, 2.6, m='b', t=np.clip(.55 + a * .3 + r.normal() * .1, 0, 1)); q = [lerp(s, e, u) for u in (.35, .7, 1.1)]; pl.brush(q, 6.5, 4.5, m='a', t=np.clip(.45 + a * .38 + r.normal() * .16, 0, 1)); pl.lamp([(q[0][0] - .05, q[0][1]), (q[0][0] + .05, q[0][1]), (q[2][0] + .04, q[2][1]), (q[2][0] - .04, q[2][1])], 0); pl.way([(q[0][0] - .06, q[0][1]), (q[0][0] + .06, q[0][1]), (q[2][0] + .05, q[2][1]), (q[2][0] - .05, q[2][1])], ang(q[0], q[2]))
    return pl
def stack(n, S=30):  # 草垛
    pl = new(n, -3.2, 5.4, -.6, 5, S, BIG); shadow(pl, 0, 4.9, .6); o = smooth([(-2.2, 0), (-2.4, 1.4), (-1.9, 2.5), (-.9, 3.5), (0, 4.2), (.9, 3.5), (1.9, 2.5), (2.4, 1.4), (2.2, 0)], close=False, n=6); pl.fill(o, 'c', .30); pl.way(o, 82); q = smooth([(.2, 0), (.3, 2.0), (.1, 3.4), (0, 4.2), (.9, 3.5), (1.9, 2.5), (2.4, 1.4), (2.2, 0)], close=False, n=6); pl.tone(q, .85); pl.way(q, 100); q = [(-2.2, .1), (-2.35, 1.4), (-1.9, 2.4), (-1.2, 2.6), (-1.3, .1)]; pl.tone(q, .02); pl.way(q, 78); return pl
def mill(n, S=24):  # 石头风车
    pl = new(n, -7, 9, -.6, 13.5, S, MID); shadow(pl, 0, 8, .6); pl.fill([(-2.3, 0), (2.3, 0), (1.8, 7.4), (-1.8, 7.4)], 'p', .30); pl.way([(-2.3, 0), (2.3, 0), (1.8, 7.4), (-1.8, 7.4)], 0); pl.tone([(-2.3, 0), (-1.0, 0), (-.8, 7.4), (-1.8, 7.4)], .02); pl.tone([(.9, 0), (2.3, 0), (1.8, 7.4), (.7, 7.4)], .85); c = [(-2.1, 7.3), (2.1, 7.3), (0, 9.7)]; pl.fill(c, 'a', .3); pl.tone([(.4, 7.3), (2.1, 7.3), (0, 9.7)], .85); pl.way(c, 60); g = [(-.4, 0), (.5, 0), (.5, 1.9), (-.4, 1.9)]; pl.fill(g, 'b', .7); g = [(-.35, 4.2), (.35, 4.2), (.35, 5.1), (-.35, 5.1)]; pl.fill(g, 'p', 1); pl.lamp(g)
    for i in range(4):
        a = i * math.pi / 2 + .45; d, m = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); P = lambda u, v: (u * d[0] + v * m[0] - .1, 8.0 + u * d[1] + v * m[1]); pl.fill([P(0, -.09), P(5.4, -.09), P(5.4, .09), P(0, .09)], 'p', 1); q = [P(1.0, .1), P(5.3, .1), P(5.3, 1.05), P(1.0, .9)]; pl.fill(q, 'p', .04 if i in (1, 2) else .5); pl.way(q, math.degrees(a)); [pl.brush([P(u, .1), P(u, .98)], 2.2, 2.2, m='p', t=.9) for u in np.arange(1.0, 5.4, .72)]
    return pl
def boat(n, S=34):  # 尖头渔船，一面斜帆
    pl = new(n, -4.4, 4.4, -.4, 7.6, S, MID); H = bez([(-3.6, 1.5), (-3.2, .5), (-2.4, 0), (-1.2, -.1), (0, -.15), (1.4, -.1), (2.6, 0), (3.2, .5), (3.6, 1.6)], 10); D = bez([(3.6, 1.6), (1.6, .95), (-1.6, .9), (-3.6, 1.5)], 12); pl.fill(H + D, 'p', .06); pl.way(H + D, 0); pl.fill([(x, y) for x, y in H if y < .55] + [(3.0, .55), (-3.1, .55)], 'a', .35); pl.brush(D, 6, 6, m='b', t=.4); pl.fill([(-.35, .9), (-.2, .9), (-.15, 5.4), (-.3, 5.4)], 'p', 1); q = bez([(-3.0, 2.0), (-1.2, 3.8), (.6, 5.6), (2.6, 7.2), (1.4, 5.0), (.6, 3.2), (.4, 1.9), (-.8, 1.7), (-1.8, 1.8), (-3.0, 2.0)], 10); pl.fill(q, 'p', .12); pl.way(q, 52); pl.tone(bez([(.4, 1.9), (.6, 3.2), (1.4, 5.0), (2.6, 7.2), (1.0, 5.6), (-.2, 3.6), (.0, 1.8), (.1, 1.8), (.2, 1.8), (.4, 1.9)], 8), .7); pl.brush([(-3.2, 1.85), (2.75, 7.35)], 3.4, 2.4, m='p', t=1); return pl
def village(n, S=20):  # 山头上的村子：层层叠叠的墙和瓦，顶上一座钟楼
    pl = new(n, -19, 19, -.6, 22, S, ((5, 12, 1.4, 0), (3.2, 8, 1.6, 0), (2.2, 5, 1.8, 1))); hill = smooth([(-18.5, -.5), (-14, 2.4), (-8, 5.0), (0, 6.6), (8, 5.4), (14, 2.6), (18.5, -.5)], close=False, n=8); pl.fill(hill, 'b', .5); pl.way(hill, 20); r = np.random.default_rng(5)
    for row, y0, k in ((0, 7.6, 7), (1, 5.4, 9), (2, 3.0, 10)):
        for i in sorted(range(k), key=lambda i: r.random()):
            x = (i - (k - 1) / 2) * (2.9 - row * .05) + r.normal() * .4; y = y0 - (x / 19) ** 2 * (11 - row * 1.5) - .6; w, h = r.uniform(2.0, 3.2), r.uniform(2.2, 3.6); q = [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)]; pl.fill(q, 'p', r.uniform(.02, .3)); pl.way(q, 90); s = [(x + w * .18, y), (x + w / 2, y), (x + w / 2, y + h), (x + w * .18, y + h)]; pl.tone(s, r.uniform(.6, .85)); rf = [(x - w / 2 - .2, y + h - .05), (x + w / 2 + .2, y + h - .05), (x + w / 2 - .1, y + h + .75), (x - w / 2 + .3, y + h + .85)]; pl.fill(rf, 'a', r.uniform(.05, .5)); pl.way(rf, 80)
            for _ in range(2): wx, wy = x + r.uniform(-.36, .1) * w, y + r.uniform(.25, .7) * h; g = [(wx, wy), (wx + .34, wy), (wx + .34, wy + .55), (wx, wy + .55)]; pl.fill(g, 'p', 1); pl.lamp(g)
    q = [(-1.3, 7.5), (1.3, 7.5), (1.3, 15.4), (-1.3, 15.4)]; pl.fill(q, 'p', .06); pl.way(q, 90); pl.tone([(.3, 7.5), (1.3, 7.5), (1.3, 15.4), (.3, 15.4)], .75); g = [(-.6, 12.8), (.1, 12.8), (.1, 14.6), (-.25, 14.9), (-.6, 14.6)]; pl.fill(g, 'p', 1); pl.lamp(g); pl.fill([(-1.6, 15.3), (1.6, 15.3), (1.6, 15.8), (-1.6, 15.8)], 'p', .3); [pl.brush(bez([(a, 15.8), (a * 1.2, 17.2), (a * .7, 18.4), (0, 19.0)], 10), 2.6, 2.2, m='p', t=1) for a in (-1.2, -.5, .5, 1.2)]; pl.brush([(0, 18.8), (0, 20.8)], 2.6, 2, m='p', t=1); pl.fill(circ(0, 17.0, .42, 10), 'c', .3)
    for x, h in ((-9.5, 5.2), (-6.4, 6.0), (6.8, 6.2), (10.2, 5.0), (3.6, 7)): y = 6.2 - (x / 19) ** 2 * 9; o = [(x - .5, y), (x + .5, y), (x + .35, y + h * .6), (x, y + h), (x - .4, y + h * .6)]; pl.fill(o, 'b', .92); pl.way(o, 90); pl.tone([(x - .5, y), (x - .1, y), (x - .05, y + h * .9), (x - .4, y + h * .6)], .55)
    return pl
if __name__ == '__main__':
    W2 = lambda f, h: [(f * .28, 1.0, .85, 1.25), (f * .72, 1.0, .85, 1.25)] + ([(f * .28, 3.7, .8, 1.1), (f * .72, 3.7, .8, 1.1)] if h > 5 else [])
    mas('ga', [(0, 0, 7, 10, 5.6, 1.9, 0, W2(7, 5.6), W2(10, 5.6), (3.5, 1.1, 2.2)), (-1.2, 7.2, 4.6, 5, 3.2, 1.0, 0, [(2.3, 1.2, .8, 1.0)], [(2.5, 1.1, .8, 1.0)], None)], 30, 24, X=12)
    mas('gb', [(0, 0, 12, 6.4, 5.8, 1.7, 1, [(2, 1.0, .9, 1.3), (6, 3.8, .8, 1.1), (10, 1.0, .9, 1.3), (2, 3.8, .8, 1.1), (10, 3.8, .8, 1.1)], [(3.2, 1.2, .8, 1.1)], (6, 1.3, 2.3)), (8.0, .4, 5, 5.4, 3.4, 1.2, 1, [(2.5, 1.1, .9, 1.1)], [], None)], -22, 24, X=13)
    mas('gc', [(0, 0, 4.4, 4.4, 8.6, 1.5, 0, [(2.2, 5.6, .8, 1.1)], [(2.2, 5.6, .7, 1.0)], (2.2, 1.0, 2.1)), (4.6, .6, 5, 5, 3.2, 1.1, 1, [(2.5, 1.0, .9, 1.1)], [], None)], -30, 24, X=11, H=12)
    mill('mill'); village('gf'); stack('stack'); [cypress(f'cyp{i+1}', h, w, 30 + i, lean=l) for i, (h, w, l) in enumerate([(12, 2.6, .5), (15.5, 3.0, -.6), (10, 2.8, .3)])]; [olive(f'oli{i+1}', 5.6 + i * .6, 4.6 + i * .5, 50 + i) for i in range(3)]; [pine(f'pin{i+1}', 60 + i, H=10 + i * 2) for i in range(2)]; [sunf(f'sun{i+1}', 70 + i) for i in range(2)]; boat('boat')
