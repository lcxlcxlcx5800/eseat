# 杜罗：白房子的庄园、小教堂、运酒的帆船、橄榄、柏树、橘子树、葡萄架、风车。白釉底上用钴蓝勾、染
import numpy as np, math
from plates import *; from solid import Solid; from kit import *
B = {}; R = np.random.default_rng(41); L3 = (-.72, .45, .53)
def new(n, x0, x1, y0, y1, S, ss=3): p = Pl(x0, x1, y0, y1, S, ss); B[n] = (p, x0, y1, S); return p
def ol(pl, P, w=2.4, close=True): pl.line(P + ([P[0]] if close else []), w, cov=True)
def shape(pl, P, m='p', t=0, w=2.4, k=0): pl.fill(P, m, t, k); ol(pl, P, w)
def shadow(pl, x0, x1, h=.4, y=0): q = [(x0, y - h * .5), (x0, y + h * .3), (x0 + (x1 - x0) * .55, y + h * .6), (x1, y + h * .3), (x1 - (x1 - x0) * .1, y - h * .15), (x0 + (x1 - x0) * .5, y - h * .55)]; pl.fill(q, 'p', .5); hatch(pl, q, 8, .16, 1.6, 2.2, 3, gap=.2, ln=1.6)
def win(f, u, v, w, h, arch=False):
    pl = f.so.pl; o = f.q(u - w / 2 - .14, v - .14, u + w / 2 + .14, v + h + .14); pl.fill(o, 'c', .0); ol(pl, o, 1.6); g = f.q(u - w / 2, v, u + w / 2, v + h); pl.fill(g, 'p', 1, .5); pl.lamp(g); [pl.erase([f.at(u, v), f.at(u, v + h)], 1.8, k) for k in 'LK']; [pl.erase([f.at(u - w / 2, v + h * .55), f.at(u + w / 2, v + h * .55)], 1.8, k) for k in 'LK']
def house(n, w, d, h, rise, yaw, S=30, fl=1, door=True, hip=False, wing=None, X=9):
    top = h + rise; pl = new(n, -X, X + 5, -1.6, top + 2.4, S); shadow(pl, 0, X + 4); so = Solid(pl, yaw, 5, L3)
    def block(x0, z0, w, d, h, rise, fl, door):
        a, b = w / 2, d / 2; P = lambda x, y, z: (x0 + x, y, z0 + z); yr = h + rise
        def wall(f):
            pl.tone(f.q(0, 0, f.W, h), 0 if f.t < .4 else .5 if f.t < .8 else 1) if f.t < .8 else pl.tone(f.q(0, 0, f.W, h), .5)
            if f.t > .4: hatch(pl, f.q(0, 0, f.W, h), 52, .20, 1.4, 2.2, int(f.W * 10), gap=.12, ln=h * 1.4)
            pl.fill(f.q(0, 0, f.W, .45), 'p', 1); k = max(2, int(f.W / 2.3)); [win(f, f.W * (i + .5) / k, 1.0 + j * 2.7, .8, 1.15) for i in range(k) for j in range(fl) if not (door and j == 0 and i == k // 2 and f.t < .8)]
            if door and f.t < .8: i = k // 2; u = f.W * (i + .5) / k; g = f.q(u - .6, 0, u + .6, 2.2); pl.fill(g, 'c', .5); ol(pl, g, 2)
            ol(pl, f.q(0, 0, f.W, h), 2.2)
        so.face([P(-a, 0, b), P(a, 0, b), P(a, h, b), P(0, yr, b), P(-a, h, b)], 'p', None, lambda f: (pl.tone(f.poly([(0, h), (w, h), (a, yr)]), 0 if f.t < .4 else .5), hatch(pl, f.poly([(0, h), (w, h), (a, yr)]), 52, .2, 1.4, 2.2, 3, gap=.12) if f.t > .4 else None, wall(f), ol(pl, f.poly([(0, 0), (w, 0), (w, h), (a, yr), (0, h)]), 2.4))); so.face([P(a, 0, b), P(a, 0, -b), P(a, h, -b), P(a, h, b)], 'p', None, wall); so.face([P(-a, 0, -b), P(-a, 0, b), P(-a, h, b), P(-a, h, -b)], 'p', None, wall); so.draw(); o = .35
        for sg in ((1, -1) if yaw < 0 else (-1, 1)):
            q = [P(0, yr, b + o), P(sg * (a + o), h - o * rise / a, b + o), P(sg * (a + o), h - o * rise / a, -b - o), P(0, yr, -b - o)]; Q = [so.P(p) for p in q]; q2 = q if sg > 0 else [q[0], q[3], q[2], q[1]]
            def deco(f, Q=Q):
                m = int(d * 2.2); [pl.line([(Q[0][0] + (Q[3][0] - Q[0][0]) * u, Q[0][1] + (Q[3][1] - Q[0][1]) * u), (Q[1][0] + (Q[2][0] - Q[1][0]) * u, Q[1][1] + (Q[2][1] - Q[1][1]) * u)], 1.5, 'K', .85) for u in np.linspace(.04, .96, m)]; [pl.line([(Q[0][0] + (Q[1][0] - Q[0][0]) * u, Q[0][1] + (Q[1][1] - Q[0][1]) * u), (Q[3][0] + (Q[2][0] - Q[3][0]) * u, Q[3][1] + (Q[2][1] - Q[3][1]) * u)], 1.2, 'K', .55) for u in (.25, .5, .75)]; ol(pl, Q, 2.6)
            so.face(q2, 'a', None, deco, 4)
        so.draw(); c = Solid(pl, yaw, 5, L3); x, z, s_ = x0 + a * .3, z0 - b * .3, .42; [c.face([(x - s_, yr - .6, z + s_), (x + s_, yr - .6, z + s_), (x + s_, yr + 1.0, z + s_), (x - s_, yr + 1.0, z + s_)], 'p', None, lambda f: ol(pl, f.q(0, 0, f.W, f.H), 2)), c.face([(x + s_, yr - .6, z + s_), (x + s_, yr - .6, z - s_), (x + s_, yr + 1.0, z - s_), (x + s_, yr + 1.0, z + s_)], 'p', None, lambda f: ol(pl, f.q(0, 0, f.W, f.H), 2)), c.face([(x - s_, yr - .6, z - s_), (x - s_, yr - .6, z + s_), (x - s_, yr + 1.0, z + s_), (x - s_, yr + 1.0, z - s_)], 'p', None, lambda f: ol(pl, f.q(0, 0, f.W, f.H), 2))]; c.draw()
    block(0, 0, w, d, h, rise, fl, door)
    if wing: block(*wing)
    return pl
def chapel(n, S=28):
    pl = new(n, -7, 12, -.7, 15.5, S); shadow(pl, 0, 11); fr = [(-3.6, 0), (3.6, 0), (3.6, 6.4)] + bez([(3.6, 6.4), (3.5, 7.6), (2.2, 7.4), (2.0, 8.4), (1.6, 9.8), (.6, 9.8), (0, 10.4), (-.6, 9.8), (-1.6, 9.8), (-2.0, 8.4), (-2.2, 7.4), (-3.5, 7.6), (-3.6, 6.4)], 8); sd = [(3.6, 0), (6.4, .5), (6.4, 6.2), (3.6, 6.3)]; shape(pl, sd, 'p', .5); hatch(pl, sd, 60, .2, 1.4, 2.2, 5, gap=.1, ln=6); rf = [(3.6, 6.3), (6.4, 6.2), (5.4, 7.6), (3.2, 7.8)]; shape(pl, rf, 'a', .5); [pl.line([(3.3 + u * 2.1, 7.75 - u * .1), (3.65 + u * 2.7, 6.3)], 1.4, 'K', .8) for u in np.linspace(.1, .9, 7)]; shape(pl, fr, 'p', 0, 2.8); [pl.line([(x, 0), (x, 6.6)], 1.8) for x in (-3.1, 3.1)]; [pl.line([(-3.6, y), (3.6, y)], 2) for y in (.6, 6.4, 6.8)]; dr = [(-1.1, 0), (1.1, 0), (1.1, 2.7)] + circ(0, 2.7, 1.1, 14, a0=0, a1=math.pi) + [(-1.1, 2.7)]; shape(pl, [(x * 1.25, y * 1.06) for x, y in dr], 'c', 0, 2); shape(pl, dr, 'b', .5, 2); [pl.line([(x, 0), (x, 3.6)], 1.4, 'K', .8) for x in (-.55, 0, .55)]; o = circ(0, 5.4, .72, 24); shape(pl, circ(0, 5.4, .95, 24), 'c', 0, 1.8); shape(pl, o, 'p', 1, 1.8); pl.lamp(o); 
    for sx in (-1, 1): q = [(sx * 2.7 - .55, 1.2), (sx * 2.7 + .4, 1.2), (sx * 2.7 + .4, 3.6), (sx * 2.7 - .55, 3.6)] if False else None
    be = [(-.75, 8.2), (.75, 8.2), (.75, 9.0)] + circ(0, 9.0, .75, 10, a0=0, a1=math.pi) + [(-.75, 9.0)]; shape(pl, be, 'p', 1, 1.8); pl.fill([(-.38, 8.5), (.38, 8.5), (.2, 9.2), (-.2, 9.2)], 'c', .5); pl.line([(0, 10.3), (0, 12.2)], 3.4, cov=True); pl.line([(-.5, 11.5), (.5, 11.5)], 3.4, cov=True); return pl
def olive(n, W=6, H=5, seed=1, S=34, fruit=False):
    r = np.random.default_rng(seed); pl = new(n, -W * .8, W * 1.4, -.5, H + 1, S); shadow(pl, 0, W * 1.2, .36)
    for a, w in ((-.8, 9), (.5, 11), (.05, 14)): q = bez([(a * .3, -.2), (a * .1 - .2, H * .2), (a * W * .2, H * .25), (a * W * .34, H * .5)], 10); pl.brush(q, w, 5, m='p', t=.5); pl.brush([(x + .09, y) for x, y in q], w * .4, 2, v=1)
    C = mound(r, 14, W, H, H * .30, .13, .19); [pl.fill(circ(x, y, q, 24, q * .9), 'b', .5) for x, y, q in C]
    for x, y, q in sorted(C, key=lambda c: -c[1]):
        pl.fill(circ(x, y, q, 24, q * .9), 'b', .5); pl.tone(circ(x - q * .28, y + q * .26, q * .66, 20, q * .56), 0); hatch(pl, circ(x + q * .28, y - q * .26, q * .7, 18), -48, .13, 1.6, 2.6, int(x * 50) & 255, gap=.2, ln=.7); k = 9
        for i in range(k): a0 = i / k * TAU + r.uniform(0, .3); pl.line(circ(x + math.cos(a0) * q * .86, y + math.sin(a0) * q * .78, q * .26, 8, a0=a0 - 1.5, a1=a0 + 1.5), 2.0, cov=True)
    if fruit:
        for i in range(24): x, y, q = C[r.integers(0, len(C))]; p = circ(x + r.uniform(-.8, .8) * q, y + r.uniform(-.8, .7) * q, .17, 12); shape(pl, p, 'c', 0, 1.4); pl.tone([(px + .05, py - .05) for px, py in circ(p[0][0] - .17, p[0][1], .09, 8)], .5)
    return pl
def cypress(n, H=13, W=2.4, seed=1, S=30):
    r = np.random.default_rng(seed); pl = new(n, -W, W * 2.6, -.5, H + .8, S); shadow(pl, 0, W * 2.3, .34); T = np.linspace(0, 1, 30); wd = W * .5 * (np.sin(np.clip(T + .10, 0, 1) * math.pi) ** .62) * (1 - T * .4); y = H * T + .2; P = list(zip(-wd * (1 + .08 * np.sin(T * 40)), y)) + list(zip(wd * (1 + .08 * np.sin(T * 37)), y))[::-1]; pl.fill([(-.14, -.2), (.14, -.2), (.14, .6), (-.14, .6)], 'p', 1, 1); shape(pl, P, 'b', .5, 2.4); pl.tone(list(zip(-wd * .92, y)) + list(zip(-wd * .15, y))[::-1], 0); clip(pl, P, 'K')
    for i in range(int(H * 5)): t = r.uniform(0, .95); k = int(t * 29); u = r.uniform(-.7, 1); x = wd[k] * u; l = r.uniform(.5, 1.2); pl.brush([(x, y[k]), (x + .05 - u * .1, y[k] + l * .5), (x - u * .22, y[k] + l)], 2.6 if u > .1 else 1.6, .8)
    unclip(pl, 'K'); return pl
def rabelo(n, S=36):  # 运酒的平底帆船：方帆、长桨舵、一排酒桶
    pl = new(n, -7.6, 7.2, -.5, 9.6, S); H = bez([(-5.6, 2.5), (-5.2, 1.2), (-4.4, .2), (-3.2, 0), (-1, -.14), (1.4, -.12), (3.4, 0), (4.6, .3), (5.2, 1.4), (5.7, 3.1)], 10); D = bez([(5.7, 3.1), (4.2, 1.7), (2.2, 1.3), (0, 1.2), (-2.2, 1.25), (-4.2, 1.5), (-5.6, 2.5)], 12); shape(pl, H + D, 'a', .5, 3); [pl.line([(x * .985, y * u + (1 - u) * 1.4) for x, y in H], 1.6, 'K', .8) for u in (.35, .7)]
    for i in range(6): x = -2.9 + i * 1.0; b = circ(x, 1.62, .46, 18, .40); shape(pl, b, 'c', 0, 2); [pl.line([(x + u, 1.62 - .36), (x + u, 1.62 + .36)], 1.4) for u in (-.2, .2)]; 
    for i in range(5): x = -2.4 + i * 1.0; shape(pl, circ(x, 2.32, .46, 18, .40), 'c', .0, 2)
    pl.fill([(-.10, 1.2), (.10, 1.2), (.07, 9.2), (-.07, 9.2)], 'p', 1, 1); s = bez([(-2.7, 8.4), (-2.2, 6.8), (-2.4, 5.0), (-3.1, 3.4), (-1, 3.9), (1, 3.9), (3.1, 3.4), (2.6, 5.0), (2.5, 6.8), (2.7, 8.4), (1, 8.55), (-1, 8.55), (-2.7, 8.4)], 9); shape(pl, s, 'p', 0, 2.8); hatch(pl, [(1.2, 3.8), (3.0, 3.6), (2.5, 5.4), (2.7, 8.3), (1.4, 8.4)], 90, .16, 1.4, 2.4, 4, gap=.15, ln=1.8); [pl.line([(x, 8.3), (x * 1.06, 3.85)], 1.3, 'K', .6) for x in (-1.6, -.55, .55, 1.6)]; pl.line([(-2.9, 8.46), (2.9, 8.46)], 4, cov=True)
    q = (0, 6.2); [shape(pl, circ(q[0], q[1], r_, 26), m, t, 2) for r_, m, t in ((1.15, 'c', 0), (.78, 'p', 0))]; [pl.fill([(q[0] + math.cos(a) * .12 - math.sin(a) * .1, q[1] + math.sin(a) * .12 + math.cos(a) * .1), (q[0] + math.cos(a) * .7, q[1] + math.sin(a) * .7), (q[0] + math.cos(a) * .12 + math.sin(a) * .1, q[1] + math.sin(a) * .12 - math.cos(a) * .1)], 'b', 1) for a in np.linspace(0, TAU, 9)[:-1]]
    pl.line([(5.0, 2.9), (-1.2 + 7.6, .1)], 5, cov=True); pl.line([(3.0, 3.8), (6.6, 0)], 4, cov=True); shape(pl, [(3.2, 1.5), (4.8, 1.8), (4.8, 3.6), (3.2, 3.4)], 'p', 0, 2); pl.line([(0, 9.0), (-5.4, 2.6)], 1.3, cov=True); pl.line([(0, 9.0), (5.5, 3.1)], 1.3, cov=True); return pl
def vines(n, seed, S=60, W=5.2):  # 近处一行葡萄：桩、铁丝、叶子、几串紫的
    r = np.random.default_rng(seed); pl = new(n, -W / 2 - .4, W / 2 + .4, -.1, 2.2, S)
    for x in np.linspace(-W / 2, W / 2, 4): shape(pl, [(x - .06, 0), (x + .06, 0), (x + .05, 1.8), (x - .05, 1.8)], 'p', .5, 1.8)
    [pl.line([(-W / 2, y), (W / 2, y)], 1.6, cov=True) for y in (.9, 1.5)]
    for i in range(4): x = -W / 2 + .7 + i * W / 4; pl.brush(bez([(x, 0), (x + .12, .3), (x - .15, .6), (x + .05, .95)], 10), 8, 4)
    for i in range(38):
        x, y = r.uniform(-W / 2, W / 2), r.uniform(.75, 1.75); q = r.uniform(.15, .22); a = r.uniform(0, 6.28); L = [(x + math.cos(a + t) * q * (1 + .32 * math.cos(5 * t)), y + math.sin(a + t) * q * .9 * (1 + .32 * math.cos(5 * t))) for t in np.linspace(0, TAU, 26)[:-1]]; shape(pl, L, 'b', r.choice([0, 0, .5, 1]), 1.5); pl.line([(x, y), (x + math.cos(a) * q, y + math.sin(a) * q * .9)], 1.1)
    for i in range(6): x, y = r.uniform(-W / 2 + .4, W / 2 - .4), r.uniform(.8, 1.05); [shape(pl, circ(x + dx * .075, y - dy * .085, .055, 10), 'b', 1, 1.1) for dy, n_ in enumerate((3, 4, 3, 2, 1)) for dx in np.arange(n_) - (n_ - 1) / 2]
    return pl
def mill(n, S=28):
    pl = new(n, -6.6, 9, -.6, 12.4, S); shadow(pl, 0, 8); b = [(-2.2, 0), (2.2, 0), (1.8, 6.6), (-1.8, 6.6)]; shape(pl, b, 'p', 0, 2.6); q = [(.7, 0), (2.2, 0), (1.8, 6.6), (.55, 6.6)]; pl.tone(q, .5); hatch(pl, q, 90, .16, 1.4, 2.4, 4, gap=.12, ln=2.4); [pl.fill([(-2.2 + .4 * y / 6.6, y), (2.2 - .4 * y / 6.6, y), (2.2 - .4 * y / 6.6, y + .5), (-2.2 + .4 * y / 6.6, y + .5)], 'c', 0) for y in (0,)]; shape(pl, [(-2.0, 6.5), (2.0, 6.5), (0, 8.7)], 'b', .5, 2.6); g = [(-.5, 0), (.5, 0), (.5, 1.9), (-.5, 1.9)]; shape(pl, g, 'b', 1, 2); g = [(-.35, 3.8), (.35, 3.8), (.35, 4.7), (-.35, 4.7)]; shape(pl, g, 'p', 1, 1.8); pl.lamp(g)
    for i in range(4):
        a = i * math.pi / 2 + .5; d, m = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a)); P = lambda u, v: (u * d[0] + v * m[0] - .1, 7.2 + u * d[1] + v * m[1]); s = [P(.7, .05), P(4.6, .05), P(4.6, 1.5), P(.7, .3)]; shape(pl, s, 'p', 0 if i in (1, 2) else .5, 2.2); pl.line([P(0, 0), P(5, 0)], 3.6, cov=True)
    ol(pl, circ(-.1, 7.2, 4.7, 40), 1.2); return pl
if __name__ == '__main__':
    house('ga', 6.4, 10, 5.4, 2.0, 30, fl=2, X=11, wing=(-1.4, 7.4, 4.6, 5, 2.9, 1.2, 1, False)); house('gb', 7.2, 8, 3.0, 1.9, -32, X=9); house('gc', 6.0, 13, 5.6, 1.9, -46, fl=2, X=12); chapel('gf'); mill('mill'); [olive(f'oli{i+1}', 5.4 + i * .6, 4.4 + i * .5, 50 + i) for i in range(2)]; olive('lar1', 4.8, 4.8, 60, fruit=True); [cypress(f'cyp{i+1}', h, w, 30 + i) for i, (h, w) in enumerate([(11, 2.2), (14, 2.5)])]; rabelo('sail'); [vines(f'vin{i+1}', 70 + i) for i in range(2)]
