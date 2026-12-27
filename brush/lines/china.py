# 新安画派一路的山石树木：大块空白的面，窄窄一道侧面染深；崖上斜出来的松，坡上一丛丛点叶的树
from ink import *
def jit(P, a, r): P = np.array(P, float); P[1:-1] += r.normal(size=P[1:-1].shape) * a; return P
def ticks(J, P, r, dens=.5, h=7., k=.8, up=True, run=.5):  # 崖顶上的草和苔：一簇一簇的短竖、点子
    Q, u = path(P, 1.5); L = u[-1]; o = []; x = r.uniform(0, 10); on = r.random() < run
    while x < L:
        if on:
            l = r.uniform(14, 60)
            y = x
            while y < min(x + l, L):
                i = min(len(Q) - 1, int(y / 1.5)); a = Q[i]; hh = h * r.uniform(.4, 1.3)
                if r.random() < .62: o.append(J.ribbon([(a[0], a[1] + 1.5), (a[0] + r.normal() * hh * .12, a[1] - hh)], max(1.4, hh * .22), (.05, .8), .2, 1.2))
                else: c = a + (r.normal() * 1.5, -r.uniform(0, hh * .5)); q = r.uniform(1.3, 2.6) * h / 7; t = np.linspace(0, math.tau, 8)[:-1]; o.append(np.stack([c[0] + np.cos(t) * q * 1.25, c[1] + np.sin(t) * q * .8], 1))
                y += r.uniform(1.6, 5) / dens
            x += l
        else: x += r.uniform(20, 90) / dens
        on = not on
    J.ink(o, k, .12)
def slab(J, x, y, w, h, side=1, sw=.24, lean=0., tl=.93, tr=.96, tp=.1, k=1., lw=3.2, tone=.5, blue=.5, lines=1., tick=1., dome=.0, r=None, halo=.8, hr=None, foot=.36, hue=1., cun=1., ledge=0):
    r = r or J.r; S = sw * w; sg = side; X = lambda u: x + sg * u  # u从亮边往暗边走：-w/2 … w/2
    BL = (X(-w / 2), y); TL = (X(-w / 2) + lean + sg * w * .03, y - h * tl); TP = (X(w * tp) + lean, y - h); TR = (X(w / 2 - S) + lean, y - h * tr); BR = (X(w / 2 - S * .75), y); OT = (X(w / 2 - S * .10) + lean, y - h * tr * r.uniform(.88, .97)); OB = (X(w / 2) + sg * w * .02, y)
    jog = min(9, w * .035 + 1.5); st = max(26, h * .17)
    E1 = cliff(BL, TL, r, st, jog); mid = lambda a, b, s: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - s); top = np.concatenate([cliff(TL, mid(TL, TP, h * dome * .5 + abs(TP[1] - TL[1]) * .22), r, max(14, w * .16), jog * .5), cliff(mid(TL, TP, h * dome * .5 + abs(TP[1] - TL[1]) * .22), TP, r, max(14, w * .16), jog * .5)[1:], cliff(TP, TR, r, max(14, w * .16), jog * .5)[1:]]); E2 = cliff(TR, BR, r, st * .8, jog); T2 = cliff(TR, OT, r, max(10, S * .5), jog * .4); E3 = cliff(OT, OB, r, st * .9, jog * 1.2)
    E1, top, E2, T2, E3 = [chaikin(q, 1) for q in (E1, top, E2, T2, E3)]
    front = np.concatenate([E1, top[1:], E2[1:]]); sidep = np.concatenate([E2[::-1], T2, E3])
    if halo: J.halo(np.concatenate([E1, top[1:], T2[1:], E3[1:]]), hr or min(90, h * .16), halo)
    # 侧面：一缕深一缕浅地竖着淌下来，靠里的那条缝最黑
    m, x0, y0 = J.face(sidep); hh, ww = m.shape; yy = (np.arange(hh) + y0)[:, None]; xx = (np.arange(ww) + x0)[None]; v = np.clip((y - yy) / h, 0, 1); e2 = np.interp(yy[:, 0], E2[:, 1], E2[:, 0])[:, None]; q = np.clip(sg * (xx - e2) / max(S, 1), 0, 1); st_ = noise(hh, ww, 170, max(4., S * .085), int(r.integers(1e6)), False); g = (.42 + .58 * ss(.05, .85, v)) * (.42 + 1.15 * st_) * (.80 + .55 * np.exp(-q * 7) - .25 * ss(.25, .75, q) * (1 - .5 * v)); J.wash(m, x0, y0, (tone * k * g).astype(np.float32), .35); J.tint(m, x0, y0, blue * .55, .5 + .45 * hue)
    o = []; n = int(S / 4.6 * lines)
    for i in range(n):
        u = r.random() ** 1.3; a = E2[int(r.uniform(0, .55) * (len(E2) - 1))]; b = E3[int(r.uniform(0, .55) * (len(E3) - 1))]; p = a * (1 - u) + b * u; l = h * r.uniform(.08, .36); dx = (E3[-1][0] - E3[0][0]) * l / max(h, 1); o.append(J.ribbon(jit([p, p + (dx * .5 + r.normal() * 2, l * .5), p + (dx + r.normal() * 2, l)], 1.2, r), r.uniform(1.4, 3.8) * lw / 3.2, (.06, .75), .6))
    J.ink(o, .66 * k, .34)
    # 正面：空着，只在近顶、近暗边的地方淡淡染一点
    m, x0, y0 = J.face(front); hh, ww = m.shape; yy = (np.arange(hh) + y0)[:, None]; xx = (np.arange(ww) + x0)[None]; v = np.clip((y - yy) / h, 0, 1); ue = np.clip((sg * (xx - x) + w / 2) / w, 0, 1); f = .10 * ss(.55, 1., v) + .10 * ss(.55, 1., ue) * ss(0, .7, v); J.wash(m, x0, y0, (f * k).astype(np.float32), .6); J.tint(m, x0, y0, (blue * (.85 * ss(.38, 1., v) ** 1.35 + .10)).astype(np.float32), (.42 + (.58 * hue + .04) * ss(.40, .92, v)).astype(np.float32) * np.ones((1, ww), np.float32)); J.tint(m, x0, y0, (.22 * ss(.62, .2, v) * ss(0, .15, v)).astype(np.float32) * np.ones((1, ww), np.float32), .02)
    # 正面上几道裂，一道跟着轮廓走的重线
    o = []; nl = int(r.integers(2, 5) * lines * min(1.6, w / 90 + .4))
    for i in range(nl): u = r.uniform(.45, .97) if r.random() < .75 else r.uniform(.08, .45); a = top[int(u * (len(top) - 1))]; l = h * r.uniform(.12, .5); c = cliff(a + (0, h * r.uniform(.0, .10)), (a[0] + (BR[0] - TR[0]) * l / h + r.normal() * 3, a[1] + l), r, 26, 2.6); o.append(J.ribbon(chaikin(c), lw * r.uniform(.42, .7), (.05, .6), .45))
    if w > 46: q = top.copy(); q[:, 1] += h * r.uniform(.035, .06) + 3; q[:, 0] += sg * w * .03; a, b = int(len(q) * r.uniform(.05, .3)), int(len(q) * r.uniform(.5, .8)); o.append(J.ribbon(q[a:b], lw * .5, (.2, .5), .5)) if b - a > 3 else None
    for i in range(int(r.integers(1, 4) * lines)): t = r.uniform(.25, .9); a = np.array(TR) * t + np.array(BR) * (1 - t); l = w * r.uniform(.08, .26); o.append(J.ribbon(cliff(a, (a[0] - sg * l, a[1] + r.normal() * 3), r, 12, 1.6), lw * .55, (.05, .8), .5))
    J.ink([q for q in o if q is not None], .66 * k, .40)
    # 皴：顶上垂下来的几缕，暗边旁的一排短擦。越靠暗边越密
    if cun:
        o = []; N = int(w * .16 * cun)
        for i in range(N):
            u = 1 - r.random() ** 1.7 * .95; a = top[int(u * (len(top) - 1))]; l = h * r.uniform(.03, .13) * (1.5 if r.random() < .2 else 1); o.append(J.ribbon(jit([a + (0, 2), a + ((BR[0] - TR[0]) * l / h * .5, l * .5), a + ((BR[0] - TR[0]) * l / h + r.normal() * 2, l)], .8, r), lw * r.uniform(.28, .5), (.05, .85), .4))
        for i in range(int(h * .10 * cun)):
            t = r.uniform(.02, .6) ** 1.1; p = E2[int(t * (len(E2) - 1))] - (sg * r.uniform(2, w * .10), 0); l = h * r.uniform(.03, .09); o.append(J.ribbon(jit([p, p + (-sg * l * .10, l * .5), p + (-sg * l * .28, l)], .8, r), lw * r.uniform(.28, .5), (.1, .8), .4))
        J.ink(o, .42 * k, .34)
    # 轮廓：干笔，有断有续
    J.pen(E1, lw * .95, .86 * k, .30, (.3, .1), .45); J.pen(top, lw, .90 * k, .26, (.04, .06), .45); J.pen(E2, lw * 1.05, .88 * k, .28, (.03, .35), .5); J.pen(T2, lw * .8, .8 * k, .3, (.1, .1), .4); J.pen(E3, lw * .9, .84 * k, .32, (.05, .35), .5)
    if foot:
        U = np.concatenate([E1, top[1:], T2[1:], E3[1:]]); x0, y0, ww, hh = J.box([U], 8); m = cv2.dilate(J.raster([U], x0, y0, ww, hh), np.ones((9, 9))); v = (y - (np.arange(hh) + y0)[:, None]) / h; f = 1 - m * (1 - ss(.0, foot, v + (J.m[np.clip(np.arange(hh) + y0, 0, J.H - 1)][:, np.clip(np.arange(ww) + x0, 0, J.W - 1)] - .5) * foot * .9)) * .96
        for G, L in J.each(f, x0, y0): J.K[G] *= f[L]; J.P[G] *= f[L]
    if tick: ticks(J, top, r, .6 * tick, max(4.5, lw * 2.1), .82 * k, True, .5); ticks(J, T2, r, .8 * tick, max(4.5, lw * 1.9), .8 * k, True, .7); ticks(J, E3[: len(E3) // 2], r, .5 * tick, lw * 1.5, .7 * k, True, .35)
    return dict(top=top, side=E3, E1=E1, E2=E2)
def strata(J, x, y, w, h, n=5, side=1, k=1., lw=2.6, tone=.35, blue=.4, r=None):  # 一层层横着叠的石
    r = r or J.r; yy = y; hs = r.uniform(.7, 1.3, n); hs = hs / hs.sum() * h; cx = x
    for i, d in enumerate(hs):
        ww = w * (1 - .35 * i / n) * r.uniform(.8, 1.08); cx += r.normal() * w * .05; a, b = cx - ww / 2, cx + ww / 2; T = chaikin(jit([(a + 3, yy - d * .92), (a + ww * .25, yy - d * 1.04), (cx, yy - d), (b - ww * .2, yy - d * 1.05), (b - 2, yy - d * .9)], 1.3, r)); P = np.concatenate([[(a, yy + 1)], T, [(b + 1, yy + 1)]]); m, x0, y0 = J.face(P); q = np.linspace(0, 1, m.shape[1])[None] if side > 0 else np.linspace(1, 0, m.shape[1])[None]; J.wash(m, x0, y0, (tone * k * (.15 + .85 * ss(.3, 1., q))).astype(np.float32) * np.ones((m.shape[0], 1), np.float32)); J.tint(m, x0, y0, blue * .35, .6); J.pen(T, lw, .86 * k, .28, (.05, .2), .45); J.pen(np.array([(a, yy), (a + 3, yy - d * .92)]), lw * .8, .7 * k, .3); J.pen(np.array([(b - 2, yy - d * .9), (b + 1, yy)]), lw * .9, .8 * k, .3)
        o = [J.ribbon([(q_, yy - d * .96), (q_ + r.normal(), yy - d * r.uniform(.2, .7))], lw * .5, (.05, .8), .4, 1.5) for q_ in np.linspace(a + 4, b - 3, max(3, int(ww / 8))) + r.normal(size=max(3, int(ww / 8))) * 3 if r.random() < .4 + .4 * (q_ - a) / ww * (1 if side > 0 else -1) + (0 if side > 0 else .4)]; J.ink(o, .6 * k, .4); yy -= d * .93
    return yy
# 黄山松：干斜着出来，叶子一层一层平平地铺开
def on(q, side, t): P = q[side]; i = int(np.clip(t, 0, 1) * (len(P) - 1)); return float(P[i][0]), float(P[i][1])
def pine(J, x, y, s, r, d=1, k=1., n=None, out=.30):
    n = n or int(r.integers(3, 5)); T = chaikin(jit([(x, y), (x + d * s * out * .7, y - s * .10), (x + d * s * out, y - s * .36), (x + d * s * out * .82, y - s * .62), (x + d * s * out * 1.15, y - s * .86)], s * .02, r), 2); w = s * .05 + .8; J.pen(T, w, .92 * k, .16, (.02, .6), .35); P, u = path(T, 2); C = []
    for i in range(n): t = .50 + .46 * (i + .2) / n; a = P[min(len(P) - 1, int(t * (len(P) - 1)))]; sg = (d if i % 2 == 0 else -d) if r.random() < .8 else d; L = s * r.uniform(.46, .78) * (1.08 if sg == d else .8); C.append((a, a[0] + sg * L * r.uniform(.28, .52), a[1] - s * r.uniform(-.02, .05), L))
    C.append((P[-1], P[-1][0] + d * s * .06, P[-1][1] - s * .02, s * r.uniform(.55, .8)))
    for a, cx, cy, L in C: J.pen(chaikin([a, ((a[0] + cx) / 2, (a[1] + cy) / 2 + s * .035), (cx + (cx - a[0]) * .25, cy + s * .01)]), w * .45, .88 * k, .16, (.05, .6)); needles(J, cx, cy, L, s * r.uniform(.085, .12), r, k)
def needles(J, x, y, L, h, r, k=1.):  # 一片松针：底平顶拱，密密的小竖
    t = np.linspace(-1, 1, 17); up = h * (1 - np.abs(t) ** 2.6) * r.uniform(.75, 1.2, 17); P = np.concatenate([np.stack([x + t * L / 2, y - up], 1), np.stack([x + t[::-1] * L / 2 * .95, y + h * .28 * r.uniform(.1, 1, 17)], 1)]); m, x0, y0 = J.mask([P]); J.wash(m, x0, y0, .62 * k, .3); J.tint(m, x0, y0, .5, .6)
    for G, l in J.each(m, x0, y0): J.cv(G, m[l] * .9)
    o = []; n = max(8, int(L * 1.5 / 2.2))
    for i in range(n): u = r.uniform(-1, 1); q = h * (1 - abs(u) ** 2.6); a = x + u * L / 2; b = y - r.uniform(-.15, .85) * q; hh = h * r.uniform(.30, .62) + 1.2; e = u * .7 + r.normal() * .22; o.append(J.ribbon([(a, b), (a + e * hh, b - hh * (.9 if u * e < .6 else .5))], max(1.1, h * .10), (.05, .7), .1, 1.2))
    J.ink(o, .90 * k, .05)
# 杂树：两笔干，几笔枝，冬天没叶子
def bare(J, x, y, s, r, k=1., leaf=None, lean=0.):
    o = []; tips = []
    def go(p, a, l, w, d):
        e = (p[0] + math.cos(a) * l, p[1] - math.sin(a) * l); m = ((p[0] + e[0]) / 2 + r.normal() * l * .07, (p[1] + e[1]) / 2 + r.normal() * l * .05); o.append(J.ribbon(chaikin([p, m, e]), w, (.01, .35), .25, 1.5))
        if d == 0: tips.append(e); return
        for i in range(2 if r.random() < .72 else 3): go(e if i == 0 else ((p[0] * .35 + e[0] * .65), (p[1] * .35 + e[1] * .65)), a + r.normal() * .22 + (.42 if i == 1 else -.42 if i == 2 else 0) * (1 if r.random() < .5 else -1), l * r.uniform(.58, .82), max(1., w * .66), d - 1)
    go((x, y), math.pi / 2 + lean + r.normal() * .06, s * .34, max(1.5, s * .034), 4 if s > 60 else 3); J.ink(o, .88 * k, .16); return tips
def grove(J, P, r, n=8, s=26., k=1., a=.1, b=.9, kind=0):  # 崖顶上一排远远的小树：细干，几点叶
    Q, u = path(P, 2); o, o2 = [], []
    for t in np.sort(r.uniform(a, b, n)):
        p = Q[int(t * (len(Q) - 1))]; h = s * r.uniform(.6, 1.25); o.append(J.ribbon([p, (p[0] + r.normal() * h * .05, p[1] - h)], max(1.3, h * .06), (.02, .5), .2, 1.5))
        if kind == 0:
            for j in range(int(r.integers(4, 8))): v = r.uniform(.35, 1.0); l = h * (.34 - .22 * v) * r.uniform(.7, 1.3); c = (p[0], p[1] - h * v); o2.append(J.ribbon([(c[0] - l, c[1] + r.uniform(0, 2)), (c[0], c[1] - 1), (c[0] + l, c[1] + r.uniform(0, 2))], max(1.4, h * .085), (.3, .3), .3, 1.5))
        else:
            for j in range(int(r.integers(7, 13))): q = r.uniform(1.2, 2.8) * s / 26; c = (p[0] + r.normal() * h * .20, p[1] - h * r.uniform(.55, 1.1)); e = np.linspace(0, math.tau, 8)[:-1]; o2.append(np.stack([c[0] + np.cos(e) * q * 1.3, c[1] + np.sin(e) * q * .8], 1))
    J.ink(o, .8 * k, .12); J.ink(o2, .72 * k, .14)
def stone(J, x, y, w, h, r, side=1, k=1., lw=2.8, blue=.4, tone=.46, tick=.5, foot=0., halo=0.):  # 一块方石：顶是平的或斜的，暗的一面在旁边
    sg = side; X = lambda u: x + sg * w * u; tl, tr = r.uniform(.62, .95), r.uniform(.8, 1.); s = r.uniform(.24, .42); A_ = (X(-.5), y); B_ = (X(-.46 + r.normal() * .04), y - h * tl); C_ = (X(r.uniform(-.2, .05)), y - h * r.uniform(.96, 1.06)); D_ = (X(.5 - s), y - h * tr); E_ = (X(.5 - s * .1), y - h * tr * r.uniform(.72, .95)); F_ = (X(.52), y); G_ = (X(.5 - s * .8), y)
    T = chaikin(jit([B_, C_, D_], h * .03, r), 1); L1 = chaikin(cliff(A_, B_, r, h * .4, w * .04)); L2 = chaikin(cliff(D_, G_, r, h * .4, w * .05)); L3 = chaikin(cliff(E_, F_, r, h * .4, w * .05)); full = np.concatenate([L1, T, [E_], L3])
    if halo: J.halo(full, max(10, h * .5), halo)
    m, x0, y0 = J.face(np.concatenate([L2[::-1], [E_], L3])); J.wash(m, x0, y0, tone * k, .4); J.tint(m, x0, y0, blue * .5, .9); m, x0, y0 = J.face(np.concatenate([L1, T[1:], L2[1:]])); J.wash(m, x0, y0, .07 * k, .5); J.tint(m, x0, y0, blue * .5, .85)
    o = [J.ribbon([(D_[0] + sg * w * s * u, D_[1] + h * r.uniform(.05, .3)), (D_[0] + sg * w * s * (u + .06), D_[1] + h * r.uniform(.4, .8))], lw * .55, (.05, .7), .4, 1.5) for u in r.uniform(.1, .9, max(2, int(w * s / 6)))]; J.ink(o, .6 * k, .36); c = r.uniform(-.3, .2); J.pen([(X(c), y - h * .93), (X(c + r.normal() * .04), y - h * r.uniform(.35, .6))], lw * .5, .6 * k, .4)
    J.pen(L1, lw * .85, .82 * k, .28, (.2, .1)); J.pen(T, lw, .88 * k, .24, (.05, .1)); J.pen(L2, lw * .9, .84 * k, .28, (.04, .3)); J.pen(np.concatenate([[D_], [E_], L3]), lw * .85, .82 * k, .28, (.05, .3))
    if tick: ticks(J, T, r, .7 * tick, lw * 1.7, .8 * k, True, .6)
def caps(J, P, r, n=4, s=60., at=None, k=1., side=1, blue=.5, lw=2.8):  # 峰顶上叠的石头：挤在一头，大的在后，小的在前
    Q, u = path(P, 2); at = at if at is not None else (r.uniform(.55, .85) if r.random() < .7 else r.uniform(.12, .4))
    for i in range(n): f = 1 - i / n * .65; t = np.clip(at + r.normal() * .10 + (r.random() - .5) * .10 * i, .02, .98); p = Q[int(t * (len(Q) - 1))]; h = s * f * r.uniform(.8, 1.2); stone(J, p[0], p[1] + h * .55, h * r.uniform(.8, 1.35), h * 1.35, r, side if r.random() < .85 else -side, k, lw * .8, blue)
def heap(J, x, y, w, n, s, r, k=1., side=1, blue=.35, lw=2.8, halo=.6):  # 一堆石头：后面高，前面矮
    for i in range(n): f = i / max(1, n - 1); h = s * (1.15 - .6 * f) * r.uniform(.7, 1.2); stone(J, x + r.uniform(-.5, .5) * w * (1 if i else .3), y + s * .22 * f, h * r.uniform(.9, 1.6), h, r, side if r.random() < .8 else -side, k, lw, blue, halo=halo)
def fall(J, P, w, r, k=1.):  # 一线瀑布：暗壁上留出来的一条白，几根细线顺着落
    Q, u = path(P, 4); n = len(Q); W = w * (.62 + .55 * np.linspace(0, 1, n)) * (1 + .22 * wig(u, 46, r)); poly = np.concatenate([np.stack([Q[:, 0] - W / 2 + wig(u, 9, r) * .8, Q[:, 1]], 1), np.stack([Q[:, 0] + W / 2 + wig(u, 9, r) * .8, Q[:, 1]], 1)[::-1]]); m, x0, y0 = J.mask([poly]); yy = np.arange(m.shape[0]) + y0; m = m * ss(1.0, .86, (yy - Q[0, 1]) / (Q[-1, 1] - Q[0, 1]))[:, None]
    for G, L in J.each(m, x0, y0): J.K[G] *= 1 - m[L] * .97; J.P[G] *= 1 - m[L] * .97
    J.ink([J.ribbon(np.stack([Q[i:j, 0] + W[i:j] * o_, Q[i:j, 1]], 1), 1.7, (.15, .6), .3) for o_ in (-.30, -.06, .20, .36) for i, j in ((int(n * r.uniform(0, .15)), int(n * r.uniform(.5, .9))),) if j - i > 3], .42 * k, .3); J.ink([J.ribbon(np.stack([Q[:, 0] + sg * W * .56, Q[:, 1]], 1)[: int(n * .8)], 3., (.05, .5), .6) for sg in (-1, 1)], .8 * k, .25)
def ting(J, x, y, s, k=1.):  # 崖边一座小亭
    o = lambda *P, w=2.2, a=.9: J.pen(np.array(P, float), w * max(.7, s / 40), a * k, .1, (.02, .05), .2); m = J.face([(x - s * .30, y), (x + s * .30, y), (x + s * .30, y - s * .42), (x - s * .30, y - s * .42)]); [o((x + a * s, y), (x + a * s, y - s * .44)) for a in (-.30, -.10, .10, .30)]; o((x - s * .36, y), (x + s * .36, y), w=2.6); o((x - s * .3, y - s * .13), (x + s * .3, y - s * .13), w=1.4)
    R = chaikin([(x - s * .52, y - s * .40), (x - s * .36, y - s * .47), (x - s * .12, y - s * .72), (x, y - s * .84), (x + s * .12, y - s * .72), (x + s * .36, y - s * .47), (x + s * .52, y - s * .40)], 2); m, x0, y0 = J.face(R); J.wash(m, x0, y0, .62 * k, .2, .1); J.pen(R, 2.4 * max(.7, s / 40), .92 * k, .08, (.05, .05)); o((x - s * .5, y - s * .40), (x + s * .5, y - s * .40), w=2.6); o((x, y - s * .82), (x, y - s * .95), w=2.6)
def miao(J, x, y, s, r, k=1.):  # 树里露出来的一角古寺：两重屋顶，一堵赭墙
    def roof(cx, cy, w, h): R = chaikin([(cx - w * .56, cy + h * .06), (cx - w * .40, cy - h * .10), (cx - w * .22, cy - h * .78), (cx - w * .20, cy - h), (cx + w * .20, cy - h), (cx + w * .22, cy - h * .78), (cx + w * .40, cy - h * .10), (cx + w * .56, cy + h * .06)], 2); m, x0, y0 = J.face(np.concatenate([R, [(cx + w * .3, cy + h * .02), (cx - w * .3, cy + h * .02)]])); J.wash(m, x0, y0, .58 * k, .25, .1); J.ink([J.ribbon([(cx + w * u * .40, cy - h * .95), (cx + w * u, cy - h * .02)], 1.5, (.1, .1), .2, 1.5) for u in np.linspace(-.44, .44, max(5, int(w / 7)))], .7 * k, .15); J.pen(R, 2.5, .92 * k, .08, (.05, .05)); J.pen([(cx - w * .24, cy - h), (cx + w * .24, cy - h)], 3.6, .92 * k, .05, (.05, .05))
    def wall(cx, cy, w, h): m, x0, y0 = J.face([(cx - w / 2, cy), (cx + w / 2, cy), (cx + w / 2, cy - h), (cx - w / 2, cy - h)]); J.tint(m, x0, y0, .75, .03, .2); J.pen([(cx - w / 2, cy), (cx - w / 2, cy - h)], 2., .8 * k, .1); J.pen([(cx + w / 2, cy), (cx + w / 2, cy - h)], 2., .8 * k, .1); J.ink([np.array([(cx + a * w - w * .05, cy), (cx + a * w + w * .05, cy), (cx + a * w + w * .05, cy - h * .62), (cx + a * w - w * .05, cy - h * .62)]) for a in (-.28, 0, .28)], .7 * k, 0)
    wall(x + s * .30, y - s * .34, s * .7, s * .24); roof(x + s * .30, y - s * .56, s * .9, s * .30); wall(x, y, s * .95, s * .30); roof(x, y - s * .28, s * 1.18, s * .34)
def stairs(J, P, s, r, k=1.):  # 一线石阶：一截一截的短横
    Q, u = path(P, s); d = np.gradient(Q, axis=0); J.ink([J.ribbon([(q[0] - s * .9, q[1] + r.normal() * .3), (q[0] + s * .9, q[1] + r.normal() * .3)], 1.7, (.1, .2), .2, 1.5) for q in Q], .7 * k, .2)
def mist(J, x, y, w, h, k=1., seed=0, n=5):  # 一带云：横着拉长的几团，边软
    x0, y0, ww, hh = int(x - w * .7), int(y - h * 1.3), int(w * 1.4), int(h * 2.6); yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32); f = cloudy(hh, ww, h * .8, seed + 71, 4, 3.4); q = np.sqrt(((xx + x0 - x) / (w * .5)) ** 2 + ((yy + y0 - y) / (h * .5)) ** 2) + (f - .5) * 1.5; J.veil(ss(1.25, .45, q) * k, x0, y0)
def show(J, P, p, box=None, sc=1):
    hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255; c = {k: hx(v) for k, v in P.items()}; H, W = J.H, J.W; y = np.linspace(0, 1, H)[:, None, None]; bg = c['top'] * (1 - y) + c['mist'] * y; bg = np.broadcast_to(bg, (H, W, 3)); U = J.U[..., None]; pg = np.where(U < .5, c['och'] + (c['grn'] - c['och']) * U * 2, c['grn'] + (c['blu'] - c['grn']) * (U * 2 - 1)); f = c['face'] * (1 + (J.m[..., None] - .5) * .06); f = f + (pg - f) * J.P[..., None] * .8; f = f * (1 - J.K[..., None]) + c['ink'] * J.K[..., None]; o = bg + (f - bg) * J.A[..., None]; o *= 1 + (J.g[..., None] - .5) * .035; im = Image.fromarray((np.clip(o, 0, 1) * 255).astype(np.uint8)); im = im.crop(box) if box else im; im = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS) if sc != 1 else im; im.save(p, quality=92)
DAY = dict(top='e9e0cb', mist='f6f0e3', face='f3ede0', ink='23282b', och='c99a62', grn='5fa08a', blu='3f7fa8')
def peak(J, x, y, w, h, side, sw, lean, tl, tr, tp, k, lw, tone, blue, cap=0, cs=50, tree=0, ts=28, at=None, **o):
    if cap: X = lambda u: x + side * u; T = [(X(-w / 2) + lean, y - h * tl), (X(w * tp) + lean, y - h), (X(w / 2 - sw * w) + lean, y - h * tr)]; caps(J, T if side > 0 else T[::-1], J.r, cap, cs, at if at is None or side > 0 else 1 - at, k, side, blue, lw)
    q = slab(J, x, y, w, h, side, sw, lean, tl, tr, tp, k, lw, tone, blue, **o)
    if tree: grove(J, q['top'], J.r, tree, ts, k, .05, .95, int(J.r.integers(2)))
    return q
# 远山：没有线，一刷子淡色，顶上清楚，脚下化掉
def yuan(J, base, peaks, k, blue, u=.92, seed=1, depth=150, rough=2.2):
    W = J.W; X = np.arange(W).astype(np.float32); y = np.zeros(W, np.float32); r = np.random.default_rng(seed)
    for x, h, wl, wr, p in peaks:
        for o in (-W, 0, W): t = (X - x - o) / np.where(X < x + o, wl, wr); q = np.clip(1 - np.abs(t) ** p, 0, 1) ** 1.35; y = np.maximum(y, h * q) if False else np.log(np.exp(y / 14) + np.exp(h * q / 14)) * 14 - 14 * np.log(2) * np.exp(-np.maximum(y, h * q) / 14)
    n = noise(1, W, 1, 46, seed + 3)[0] - .5; n2 = noise(1, W, 1, 11, seed + 4)[0] - .5; y = y + (n * 9 + n2 * rough * 1.6) * ss(6, 60, y); yy = np.arange(J.H)[:, None]; top = base - y[None]; d = yy - top; m = np.clip(d + .5, 0, 1) * (y[None] > 3); f = np.exp(-np.clip(d, 0, None) / depth) * .8 + .2 * np.exp(-np.clip(d, 0, None) / 16); f = f * ss(base + 4, base - 70, yy) * m; f = f.astype(np.float32)
    A = f * np.clip(.62 + k, 0, 1); q = A.clip(0, 1); J.K = J.K * (1 - q) + q * k * (.75 + .5 * J.m); J.P = J.P * (1 - q) + q * blue; J.U = J.U * (1 - q) + q * u; J.A = np.maximum(J.A, q); return y
def run(r, W, n, h, w, p=(1.3, 1.9), j=.3): return [((i + .5 + r.uniform(-j, j)) * W / n, h * r.uniform(.5, 1.1), w * r.uniform(.6, 1.3), w * r.uniform(.6, 1.3), r.uniform(*p)) for i in range(n)]
def bank(J, y0, a, seed, sp=300, ax=3.2, amp=150): f = cloudy(J.H, J.W, sp, seed, 5, ax); yy = np.arange(J.H)[:, None]; J.veil(ss(-60, 60, yy - y0 + (f - .5) * amp) * a, 0, 0)
def dots(J, x, y, w, h, r, n, s=3., k=.75, p=.5, u=.45):  # 一丛树：点叶，上密下疏
    o = []
    for i in range(n): a = r.uniform(0, math.tau); q = r.random() ** .6; c = (x + math.cos(a) * w / 2 * q, y - h * .5 - math.sin(a) * h / 2 * q); z = s * r.uniform(.6, 1.35); e = np.linspace(0, math.tau, 9)[:-1]; o.append(np.stack([c[0] + np.cos(e) * z * 1.35, c[1] + np.sin(e) * z * .72], 1))
    m, x0, y0 = J.mask([closed_blob(x, y - h * .5, w * .52, h * .52, r)]); J.tint(cv2.GaussianBlur(m, (0, 0), 2.2), x0, y0, p, u, .3)
    for G, l in J.each(m, x0, y0): J.cv(G, m[l] * .55)
    J.ink(o, k, .10)
def closed_blob(x, y, a, b, r, n=14): t = np.linspace(0, math.tau, n + 1)[:-1]; f = r.uniform(.8, 1.15, n); P = np.stack([x + np.cos(t) * a * f, y + np.sin(t) * b * f], 1); P = np.concatenate([P, P[:1]]); return chaikin(P, 2)
def shu(J, x, y, s, r, k=.8, u=.45, p=.5, kind=None):  # 一棵杂树：细干分两三枝，顶上点叶
    kind = kind if kind is not None else int(r.integers(3)); d = r.normal() * .08
    J.pen(chaikin([(x, y), (x + d * s * .3 + r.normal() * s * .02, y - s * .35), (x + d * s, y - s * .72)]), s * .035 + 1, .9 * k, .12, (.02, .5)); [J.pen([(x + d * s * .5, y - s * .42), (x + d * s * .5 + sg * s * .20, y - s * .68)], s * .02 + .8, .85 * k, .12, (.02, .5)) for sg in (-1, 1)]
    if kind == 0: [dots(J, x + d * s + a * s, y - s * (.42 + b), s * .42, s * .28, r, 15, s * .034, .72 * k, p, u) for a, b in ((-.20, .10), (.20, .13), (0, .32))]
    elif kind == 1: [J.ink([J.ribbon([(x + d * s * v - l, y - s * v), (x + d * s * v, y - s * (v + .02)), (x + d * s * v + l, y - s * v)], s * .035 + .6, (.3, .3), .3, 1.5) for v in np.linspace(.36, 1.02, 9) for l in (s * (.30 - .24 * (v - .3) / .75) * r.uniform(.8, 1.2),)], .78 * k, .10)]
    else: dots(J, x + d * s, y - s * .42, s * .62, s * .56, r, 34, s * .034, .72 * k, p, u)
def zhu(J, x, y, s, n, r, k=.7):  # 一片竹：弯弯的细竿，梢头低下来
    o, o2 = [], []
    for i in range(n):
        a = x + r.uniform(-.5, .5) * s * 1.5; h = s * r.uniform(.7, 1.15); b = r.choice([-1, 1]) * h * r.uniform(.06, .24); P = chaikin([(a, y), (a + b * .12, y - h * .5), (a + b * .5, y - h * .86), (a + b * 1.1, y - h)], 2); o.append(J.ribbon(P, max(1.3, s * .018), (.01, .5), .15, 2))
        for q in P[int(len(P) * .45):: 1]: [o2.append(J.ribbon([q, (q[0] + r.normal() * h * .07, q[1] + r.uniform(.02, .09) * h)], max(1.3, s * .024), (.1, .7), .2, 1.2)) for _ in range(2)]
    m, x0, y0 = J.mask([closed_blob(x, y - s * .62, s * .95, s * .48, r)]); J.tint(cv2.GaussianBlur(m, (0, 0), 5), x0, y0, .42, .48, .3)
    for G, l in J.each(m, x0, y0): J.cv(G, cv2.GaussianBlur(m, (0, 0), 5)[l] * .5)
    J.ink(o, .62 * k, .12); J.ink(o2, .74 * k, .10)
def po(J, xl, xp, xr, base, h, r, k=.85, hue=.42, tea=0, blue=.7, lw=3.2):  # 一面缓坡
    X = np.arange(int(xl), int(xr) + 1).astype(float); u = np.where(X < xp, (X - xl) / (xp - xl), (xr - X) / (xr - xp)); y = h * np.sin(np.clip(u, 0, 1) * math.pi / 2) ** r.uniform(1.25, 1.7); n = noise(1, len(X), 1, 60, int(r.integers(1e6)), False)[0] - .5; y = y + n * h * .10 * ss(0, .4, u); top = np.stack([X, base - y], 1)[::5]; poly = np.concatenate([[(xl, base + 4)], top, [(xr, base + 4)]]); J.halo(poly, 34, .85); m, x0, y0 = J.face(poly); yy = np.arange(m.shape[0]) + y0; d = np.clip((yy[:, None] - np.interp(np.arange(m.shape[1]) + x0, X, base - y)[None]), 0, None) / h; J.tint(m, x0, y0, (blue * np.exp(-d * 3.4)).astype(np.float32), hue); J.wash(m, x0, y0, (.20 * np.exp(-d * 7)).astype(np.float32) * k, .5)
    o = []
    for i in range(int((xr - xl) / 15)):  # 披麻：从坡顶往两边滑下去
        a = r.uniform(.06, .94); j = int(a * (len(X) - 1)); sg = -1 if X[j] < xp else 1; l = h * r.uniform(.25, .7); P = [(X[j], base - y[j] + r.uniform(3, h * .16))]
        for q in range(1, 5): xx = X[j] + sg * l * 1.5 * q / 4 + r.normal(); yb = np.interp(xx, X, base - y); P.append((xx, max(yb + 2, P[0][1]) + (l * .42) * (q / 4) ** 1.3))
        o.append(J.ribbon(chaikin(P), lw * r.uniform(.3, .55), (.1, .75), .5))
    J.ink([q for q in o], .46 * k, .30)
    if tea:  # 茶垄：一道道跟着坡走的弧，每道上一排圆点
        o = []
        for q in np.linspace(.18, .62, tea):
            a, b = xp - (xp - xl) * .62, xp + (xr - xp) * .55; xs = np.arange(a, b, 7.); ys = np.interp(xs, X, base - y) + h * q; e = np.linspace(0, math.tau, 8)[:-1]; o += [np.stack([x + np.cos(e) * 4.4, y_ - 1 + np.sin(e) * 2.6 - (np.sin(e) < 0) * 1.2], 1) for x, y_ in zip(xs, ys) if r.random() < .93]
        m2, x1, y1 = J.mask(o); J.tint(cv2.GaussianBlur(m2, (0, 0), 1.5), x1, y1, .7, .46, .2); J.ink(o, .50 * k, .22)
    J.pen(top, lw, .88 * k, .22, (.1, .1), .5); ticks(J, top, r, .7, 7, .78 * k, True, .5); return top, X, base - y
