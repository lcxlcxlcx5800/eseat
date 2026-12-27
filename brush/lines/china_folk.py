# 房子和树
from here import *
from china import *
# 一件件的小画：多三层——R朱砂 L灯火 Y叶子（冬天不显）
class Pian(Juan):
    def __init__(s, W, H, seed=1): super().__init__(W, H, False, seed); s.R, s.L, s.X, s.Y = (np.zeros((H, W), np.float32) for _ in range(4)); s.lf = False; s.gr = .10
    def cv(s, G, v):
        if s.lf: s.Y[G] = np.maximum(s.Y[G], v)
        else: s.A[G] = np.maximum(s.A[G], v)
    def wipe(s, G, q): s.R[G] *= 1 - q; s.L[G] *= 1 - q; s.Y[G] *= 1 - q
    def red(s, m, x0, y0, k, mot=.25):
        for G, l in s.each(m, x0, y0): d = np.clip(m[l] * (k[l] if isinstance(k, np.ndarray) else k) * (1 - mot + 2 * mot * s.m2[G]), 0, 1); s.R[G] = 1 - (1 - s.R[G]) * (1 - d); s.cv(G, m[l] * min(1, 1.2 * (k.max() if isinstance(k, np.ndarray) else k)))
    def glow(s, m, x0, y0, k=1.):
        for G, l in s.each(m, x0, y0): q = m[l] * k; s.L[G] = np.maximum(s.L[G] * (1 - m[l]), q); s.K[G] *= 1 - m[l]; s.P[G] *= 1 - m[l]; s.R[G] *= 1 - m[l]; s.cv(G, m[l])
    def out(s): f = lambda *a: (np.clip(np.stack(a, -1), 0, 1) * 255 + .5).astype(np.uint8); return f(s.K, s.P, s.U, s.A), f(s.R, s.L, s.X, s.Y)
class Bi:  # 笔：米为单位，y朝上，原点在脚下
    def __init__(s, J, S, ox, oy, fx=1): s.J, s.S, s.ox, s.oy, s.fx = J, S, ox, oy, fx
    def T(s, P): P = np.asarray(P, float).reshape(-1, 2); return np.stack([s.ox + P[:, 0] * s.S * s.fx, s.oy - P[:, 1] * s.S], 1)
    def _(s, P, sm): P = s.T(P); return chaikin(np.concatenate([P, P[:1]]), sm) if sm else P
    def l(s, P, w=2.6, k=.88, dry=.14, taper=(.08, .25), wob=.3, sm=0): P = s.T(P); s.J.pen(chaikin(P, sm) if sm else P, w, k, dry, taper, wob)
    def ls(s, L, w=2., k=.8, dry=.14, taper=(.08, .3), wob=.3): s.J.ink([s.J.ribbon(s.T(P), w, taper, wob, 1.5) for P in L], k, dry)
    def f(s, P, sm=0): return s.J.face(s._(P, sm))
    def _m(s, P, sm, soft): m, x0, y0 = s.J.mask([s._(P, sm)], 3 + int(soft * 3)); return (cv2.GaussianBlur(m, (0, 0), soft) if soft else m), x0, y0
    def _k(s, m, y0, k, g): v = (s.oy - (np.arange(m.shape[0]) + y0)) / s.S; return (k * g(v)[:, None] * np.ones((1, m.shape[1]))).astype(np.float32) if g else k
    def w(s, P, k=.5, sm=0, soft=0, g=None, cov=1., mot=.4):
        m, x0, y0 = s._m(P, sm, soft); f = soft and cov >= 1; s.J.wash(np.clip(m * 5, 0, 1) if f else m, x0, y0, s._k(m, y0, k, g), mot)
        for G, l in s.J.each(m, x0, y0): s.J.cv(G, m[l] * cov)
    def t(s, P, p=.6, u=.5, sm=0, soft=0, g=None, cov=1., mot=.3):
        m, x0, y0 = s._m(P, sm, soft); s.J.tint(m, x0, y0, s._k(m, y0, p, g), u, mot)
        for G, l in s.J.each(m, x0, y0): s.J.cv(G, m[l] * cov)
    def r(s, P, k=.95, sm=0, soft=0, g=None): m, x0, y0 = s._m(P, sm, soft); s.J.red(m, x0, y0, s._k(m, y0, k, g))
    def g(s, P, k=1., sm=0): m, x0, y0 = s._m(P, sm, 0); s.J.glow(m, x0, y0, k)
    def o(s, x, y, a, b=None, n=20): t = np.linspace(0, math.tau, n + 1)[:-1]; b = b or a; return np.stack([x + np.cos(t) * a, y + np.sin(t) * b], 1)
B = {}
def new(n, w, h, S, x0, y1, seed=1): W, H = int(w * S + .5), int(h * S + .5); J = Pian(W, H, seed); B[n] = (J, x0, y1, S); return J, Bi(J, S, -x0 * S, y1 * S)
def look(names, p, night=0, cols=4, sc=1., bg=None):  # 看一眼：铺在绢上
    hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255; P = {k: hx(v) for k, v in (NIGHT if night else DAY2).items()}; T = []
    for n in names:
        J = B[n][0]; U = J.U[..., None]; pg = np.where(U < .5, P['och'] + (P['grn'] - P['och']) * U * 2, P['grn'] + (P['blu'] - P['grn']) * (U * 2 - 1)); c = P['face'] * np.ones((J.H, J.W, 1), np.float32); c = c + (P['lamp'] - c) * J.L[..., None]; c = c + (pg - c) * J.P[..., None] * .85; c = c + (P['leaf'] - c) * J.Y[..., None] * .55; c = c + (P['red'] - c) * J.R[..., None]; c = c + (P['ink'] - c) * J.K[..., None]; A = np.maximum(J.A, J.Y)[..., None]; b = P['mist'] * np.ones_like(c); T.append((np.clip(b + (c - b) * A, 0, 1) * 255).astype(np.uint8))
    T = [cv2.resize(t, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA) if sc != 1 else t for t in T]; R = [T[i:i + cols] for i in range(0, len(T), cols)]; w = max(sum(t.shape[1] + 12 for t in r) for r in R); h = sum(max(t.shape[0] for t in r) + 12 for r in R); o = np.zeros((h, w, 3), np.uint8); o[:] = (P['mist'] * 255).astype(np.uint8); y = 0
    for r in R:
        x = 0; m = max(t.shape[0] for t in r)
        for t in r: o[y + m - t.shape[0]:y + m, x:x + t.shape[1]] = t; x += t.shape[1] + 12
        y += m + 12
    Image.fromarray(o).save(p, quality=92)
DAY2 = dict(DAY, red='b8402c', lamp='f4dfae', leaf='7fa88a'); NIGHT = dict(top='14283a', mist='4e6f7e', face='9fb6ba', ink='0c1720', och='8f7a5c', grn='2f7f78', blu='2a6596', red='c8402a', lamp='ffbf62', leaf='3d6f6a')
# 徽州的房子：高高的白墙，一层层跌下去的马头墙，墙头压着黛瓦；墙上有雨水淌下来的旧痕
def stain(s, x0, x1, y1, y0, k=.22, n=None):  # 雨痕：从瓦檐底下往下洇
    J = s.J; r = J.r; w = x1 - x0
    for i in range(n or max(2, int(w * 1.6))): a = r.uniform(x0, x1); d = r.uniform(.10, .5); l = (y1 - y0) * r.uniform(.15, .75); s.w([(a - d / 2, y1), (a + d / 2, y1), (a + d * .3, y1 - l), (a - d * .2, y1 - l * .9)], k * r.uniform(.3, 1.), 0, 3.2, None, 0, .6)
def coping(s, x0, x1, y, t=.34, lift=.16, e=.24, kl=1, kr=1):  # 墙头的瓦：一道浓墨，两头翘起来
    J = s.J; P = [(x0 - e * kl, y - .02 + lift * kl), (x0 - e * kl * .3, y + .04), (x0 + .3, y + .06), (x1 - .3, y + .06), (x1 + e * kr * .3, y + .04), (x1 + e * kr, y - .02 + lift * kr), (x1 + e * kr * .7, y + t * .62 + lift * .8 * kr), (x1 - .2, y + t), (x0 + .2, y + t), (x0 - e * kl * .7, y + t * .62 + lift * .8 * kl)]; s.f(P); s.w(P, .84, 1, 0, None, 1, .12); n = max(3, int((x1 - x0) / .26)); s.ls([[(x, y + .02), (x, y - .10)] for x in np.linspace(x0, x1, n)], s.S * .055, .75, .1, (.1, .2), .1); s.l([(x0 - e * kl * .4, y + t + .02), (x1 + e * kr * .4, y + t + .02)], s.S * .05 + .6, .9, .05, (.05, .05), .2)
def gable(s, x0, x1, H, d, fr=(.17, .19, .28, .19, .17), y0=0., st=.22):  # 马头墙：中间高，两边一级级跌下来
    J = s.J; n = len(fr); xs = np.r_[x0, x0 + np.cumsum(fr) / sum(fr) * (x1 - x0)]; hs = [H - abs(i - (n - 1) / 2) * d for i in range(n)]; P = [(x0, y0)]
    for i in range(n): P += [(xs[i], hs[i]), (xs[i + 1], hs[i])]
    P += [(x1, y0)]; s.f(P); [stain(s, xs[i] + .1, xs[i + 1] - .1, hs[i], y0, st) for i in range(n)]; s.w([(x0, y0), (x1, y0), (x1, y0 + .5), (x0, y0 + .4)], .20, 0, 5, None, 0, .7); s.l([(x0, y0), (x0, hs[0])], s.S * .055 + .5, .72, .2, (.1, .1)); s.l([(x1, hs[-1]), (x1, y0)], s.S * .065 + .5, .8, .2, (.1, .1))
    for i in sorted(range(n), key=lambda i: hs[i]): L = i == 0 or hs[i - 1] < hs[i]; R = i == n - 1 or hs[i + 1] < hs[i]; coping(s, xs[i] - (.12 if L else 0), xs[i + 1] + (.12 if R else 0), hs[i], .34, .18, .26, int(L), int(R)); [s.l([(xs[i + q], hs[i]), (xs[i + q], hs[i] - d + .3)], s.S * .05 + .4, .7, .2, (.05, .1)) for q, c in ((0, L and i > 0), (1, R and i < n - 1)) if c]
    return xs, hs
def win(s, x, y, w=.42, h=.55, hood=1, lit=1.):  # 小窗：一点灯，上头一片瓦
    s.g([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)], lit); q = s.S * .045 + .6; s.l([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h), (x - w / 2, y)], q * 1.2, .85, .05, (.02, .02), .15); s.ls([[(x, y), (x, y + h)], [(x - w / 2, y + h * .5), (x + w / 2, y + h * .5)]], q * .8, .7, .05, (.05, .05), .1)
    if hood: s.w([(x - w * .85, y + h + .10), (x + w * .85, y + h + .10), (x + w * .66, y + h + .34), (x - w * .66, y + h + .34)], .85, 0, 0, None, 1, .1)
def door(s, x, y=0., w=.95, h=1.75, lit=.0):  # 大门：石框、门罩，两边一副春联
    s.w([(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x - w / 2, y + h)], .72, 0, 0, None, 1, .2); s.g([(x - w * .08, y + .05), (x + w * .08, y + .05), (x + w * .08, y + h - .1), (x - w * .08, y + h - .1)], 1.) if lit else None; q = s.S * .05 + .5; s.l([(x - w * .62, y), (x - w * .62, y + h + .14), (x + w * .62, y + h + .14), (x + w * .62, y)], q, .8, .1, (.02, .02)); [s.r([(x + sg * w * .78 - .10, y + .35), (x + sg * w * .78 + .10, y + .35), (x + sg * w * .78 + .10, y + h - .05), (x + sg * w * .78 - .10, y + h - .05)], .92) for sg in (-1, 1)]
    P = [(x - w * 1.28, y + h + .42), (x - w * .9, y + h + .40), (x + w * .9, y + h + .40), (x + w * 1.28, y + h + .42), (x + w * 1.08, y + h + .72), (x + w * .8, y + h + .98), (x - w * .8, y + h + .98), (x - w * 1.08, y + h + .72)]; s.f(P); s.w(P, .82, 0, 0, None, 1, .12); [s.l([(x + sg * w * .7, y + h + .16), (x + sg * w * .98, y + h + .42)], q * 1.2, .85, .05) for sg in (-1, 1)]
def tiles(s, P, n=26, k=.62):  # 瓦面：一垄一垄竖着的瓦。P：左下 右下 右上 左上
    a, b, c, d = map(np.array, P); s.f(P); s.w(P, k, 0, 0, None, 1, .3); s.ls([[tuple(d + (c - d) * u), tuple(a + (b - a) * u)] for u in np.linspace(.01, .99, n)], s.S * .05 + .3, .72, .18, (.05, .05), .3); s.l([tuple(a), tuple(b)], s.S * .10 + .6, .9, .05, (.02, .02), .2); s.l([tuple(d), tuple(c)], s.S * .15 + .6, .92, .05, (.02, .02), .2)
def houses():
    S = 30
    # 一：山墙朝外，五级马头
    J, s = new('wu1', 11.4, 10.4, S, -5.7, 10.1, 3); gable(s, -4.6, 4.6, 8.3, 1.05); win(s, -2.6, 4.4); win(s, 2.5, 4.4); win(s, 0, 5.6, .5, .6); door(s, .2, 0, 1., 1.8, 1)
    # 二：两头马头墙，当中一面瓦坡，楼上一排格子窗
    J, s = new('wu2', 17.4, 9.4, S, -8.7, 9.1, 5); tiles(s, [(-6.6, 5.0), (6.6, 5.0), (6.2, 7.1), (-6.2, 7.1)], 44); s.f([(-6.4, 0), (6.4, 0), (6.4, 5.0), (-6.4, 5.0)]); s.w([(-6.4, 4.3), (6.4, 4.3), (6.4, 5.0), (-6.4, 5.0)], .34, 0, 6, None, 0); stain(s, -6, 6, 3.0, 0, .2); [win(s, x, 3.35, .8, .95, 0) for x in np.linspace(-4.6, 4.6, 7)]; s.l([(-6.4, 3.1), (6.4, 3.1)], 2.4, .8, .1, (.02, .02)); s.ls([[(x, 3.1), (x, 3.32)] for x in np.linspace(-6.2, 6.2, 50)], 1.5, .7, .1); door(s, -.6, 0, 1.1, 1.8, 1); win(s, 3.8, 1.3); win(s, -4.2, 1.3); gable(s, -8.0, -5.2, 7.7, .8, (.3, .4, .3)); gable(s, 5.2, 8.0, 7.7, .8, (.3, .4, .3)); win(s, -6.6, 4.6); win(s, 6.6, 4.6)
    # 三：前后叠着的三堵墙
    J, s = new('wu3', 15.4, 11.4, S, -7.7, 11.1, 7); gable(s, -1.2, 5.4, 9.2, .95, (.2, .2, .24, .2, .2)); win(s, 2.1, 6.6); win(s, 4.2, 5.4); tiles(s, [(-6.4, 5.2), (.4, 5.2), (.2, 7.0), (-6.0, 7.0)], 24); gable(s, -7.0, -2.6, 7.4, .9, (.26, .48, .26)); win(s, -4.8, 4.9); s.f([(-2.8, 0), (1.2, 0), (1.2, 5.0), (-2.8, 5.0)]); stain(s, -2.6, 1.0, 4.9, 0, .22); [win(s, x, 3.2, .7, .85, 0) for x in (-2., -.9, .2)]; gable(s, .6, 6.9, 6.1, .85, (.18, .2, .24, .2, .18)); win(s, 2.2, 3.2); win(s, 5.2, 3.2); door(s, 3.8, 0, 1., 1.75, 1); s.l([(-7, 0), (6.9, 0)], 2.4, .5, .3)
    # 四：祠堂，三间，檐角高高地挑起来
    J, s = new('ci', 16.4, 10.4, S, -8.2, 10.1, 9); s.f([(-6.6, 0), (6.6, 0), (6.6, 4.4), (-6.6, 4.4)]); s.w([(-6.4, .3), (6.4, .3), (6.4, 4.2), (-6.4, 4.2)], .5, 0, 3); [s.g([(x - .62, .4), (x + .62, .4), (x + .62, 3.4), (x - .62, 3.4)]) for x in (-4.4, -2.2, 0, 2.2, 4.4)]; s.ls([[(x + a, .4), (x + a, 3.4)] for x in (-4.4, -2.2, 0, 2.2, 4.4) for a in (-.62, -.3, 0, .3, .62)], 2., .8, .06, (.02, .02)); s.ls([[(x - .62, y), (x + .62, y)] for x in (-4.4, -2.2, 0, 2.2, 4.4) for y in (1.4, 2.4, 3.4)], 1.8, .7, .06); [s.l([(x, 0), (x, 4.4)], 6, .92, .1, (.02, .02)) for x in (-5.6, -3.3, -1.1, 1.1, 3.3, 5.6)]
    def eave(w, y, h, up, wt): P = [(-w - .5, y + up), (-w * .86, y + .12), (-w * .4, y), (w * .4, y), (w * .86, y + .12), (w + .5, y + up), (w * .94, y + h * .55), (wt, y + h), (-wt, y + h), (-w * .94, y + h * .55)]; Q = chaikin(np.array(P + P[:1]), 2); s.f(Q); s.w(Q, .66, 0, 0, None, 1, .3); s.ls([[(u * wt, y + h - .05), (u * w * .97, y + .12 + up * .5 * abs(u) ** 5)] for u in np.linspace(-.97, .97, 46)], 1.8, .75, .15, (.05, .05)); s.l(Q[:len(Q) // 2], 3.6, .92, .06, (.05, .05)); s.l([(-wt - .1, y + h), (wt + .1, y + h)], 6, .94, .04, (.03, .03))
    eave(7.2, 4.4, 1.7, .75, 5.2); s.f([(-3.4, 6.1), (3.4, 6.1), (3.4, 7.1), (-3.4, 7.1)]); s.w([(-3.4, 6.1), (3.4, 6.1), (3.4, 7.1), (-3.4, 7.1)], .4); s.r([(-1.1, 6.25), (1.1, 6.25), (1.1, 6.95), (-1.1, 6.95)], .8); eave(4.6, 7.1, 1.6, .8, 3.0); [s.l([(sg * 3.0, 8.7), (sg * 3.3, 9.3), (sg * 2.9, 9.5)], 4, .92, .05) for sg in (-1, 1)]
    # 五：牌坊，四柱三间
    J, s = new('fang', 10.4, 11.4, S, -5.2, 11.1, 11); xs = (-4.0, -1.5, 1.5, 4.0)
    for x, h in zip(xs, (6.6, 9.2, 9.2, 6.6)): s.f([(x - .26, 0), (x + .26, 0), (x + .24, h), (x - .24, h)]); s.w([(x + .02, 0), (x + .26, 0), (x + .24, h), (x + .02, h)], .45); stain(s, x - .2, x + .2, h, 0, .3, 3); s.l([(x - .26, 0), (x - .24, h)], 2.6, .85, .2, (.05, .05)); s.l([(x + .26, 0), (x + .24, h)], 3, .88, .2, (.05, .05)); s.f([(x - .5, 0), (x + .5, 0), (x + .42, .9), (x - .42, .9)]); s.w([(x, 0), (x + .5, 0), (x + .42, .9), (x, .9)], .4); s.l([(x - .5, 0), (x - .42, .9), (x + .42, .9), (x + .5, 0)], 2.4, .85, .2)
    for a, b, ys in ((-1.5, 1.5, (5.0, 6.4, 7.6)), (-4.0, -1.5, (4.0, 5.3)), (1.5, 4.0, (4.0, 5.3))):
        for i, y in enumerate(ys): s.f([(a - .1, y), (b + .1, y), (b + .1, y + .46), (a - .1, y + .46)]); s.w([(a - .1, y), (b + .1, y), (b + .1, y + .14), (a - .1, y + .14)], .5); s.l([(a - .1, y), (b + .1, y)], 3, .88, .16, (.02, .02)); s.l([(a - .1, y + .46), (b + .1, y + .46)], 2.4, .85, .2, (.02, .02))
        if len(ys) > 2: s.w([(a + .5, ys[1] + .56), (b - .5, ys[1] + .56), (b - .5, ys[2] - .1), (a + .5, ys[2] - .1)], .55)
    def top(x, w, y): P = [(x - w - .3, y + .42), (x - w * .8, y + .06), (x + w * .8, y + .06), (x + w + .3, y + .42), (x + w * .8, y + .62), (x + w * .5, y + .8), (x - w * .5, y + .8), (x - w * .8, y + .62)]; s.f(P, 1); s.w(P, .7, 1); s.l(P[:4], 3.4, .9, .1, (.04, .04)); s.l([P[7], P[6], P[5], P[4]], 3., .9, .1, (.04, .04))
    top(-2.75, 1.5, 6.5); top(2.75, 1.5, 6.5); top(0, 1.8, 9.1); s.l([(0, 9.9), (0, 10.5)], 5, .9, .1)
    # 六：文峰塔，七层
    S = 24; J, s = new('ta', 8.4, 25.4, S, -4.2, 25.1, 13); y = 0.
    for i in range(7):
        w = 2.5 - i * .21; h = 2.35 - i * .10; s.f([(-w, y), (w, y), (w * .97, y + h), (-w * .97, y + h)]); s.w([(w * .34, y), (w, y), (w * .97, y + h), (w * .34, y + h)], .36, 0, 1.5); s.w([(-w, y), (-w * .45, y), (-w * .45, y + h), (-w * .97, y + h)], .12, 0, 1.5); stain(s, -w, w, y + h, y, .25, 5); s.l([(-w, y), (-w * .97, y + h)], 2.4, .82, .2); s.l([(w, y), (w * .97, y + h)], 2.8, .86, .2); s.l([(w * .34, y), (w * .34, y + h)], 1.8, .6, .3); s.l([(-w * .45, y), (-w * .45, y + h)], 1.6, .5, .3)
        c = -w * .05; a = .34 - i * .015; s.g([(c - a, y + .35), (c + a, y + .35), (c + a, y + h * .52), (c, y + h * .70), (c - a, y + h * .52)], 1.); s.l([(c - a, y + .35), (c - a, y + h * .52), (c, y + h * .70), (c + a, y + h * .52), (c + a, y + .35)], 2.2, .85, .05); y += h; e = w + .75 - i * .03; P = [(-e, y + .30), (-w, y - .02), (w, y - .02), (e, y + .30), (w * .9, y + .50), (-w * .9, y + .50)]; s.f(P); s.w(P, .82, 1, 0, None, 1, .12); s.l([(-e - .1, y + .38), (-w * .8, y + .02), (w * .8, y + .02), (e + .1, y + .38)], 3.2, .92, .05, (.03, .03)); y += .42
    P = [(-1.5, y + .1), (1.5, y + .1), (.5, y + 1.5), (.12, y + 2.5), (-.12, y + 2.5), (-.5, y + 1.5)]; s.f(P); s.w(P, .8, 1); s.l([(0, y + 2.4), (0, y + 4.9)], 4, .92, .05); [s.w(s.o(0, y + q, z), .9) for q, z in ((2.8, .26), (3.4, .20), (3.9, .15))]
    # 七：水口亭
    S = 34; J, s = new('ting', 7.4, 7.4, S, -3.7, 7.1, 15); s.f([(-2.5, 0), (2.5, 0), (2.4, .5), (-2.4, .5)]); s.w([(-2.5, 0), (2.5, 0), (2.4, .5), (-2.4, .5)], .25); s.l([(-2.6, .5), (2.6, .5)], 3, .85, .15); s.ls([[(x, 0), (x, .5)] for x in np.linspace(-2.3, 2.3, 9)], 1.8, .6, .2); s.w([(-1.7, .5), (1.7, .5), (1.7, 3.3), (-1.7, 3.3)], .10, 0, 8, None, .0); [s.l([(x, .5), (x, 3.4)], w, .9, .1, (.02, .02)) for x, w in ((-2., 4.6), (-.8, 3.4), (.8, 3.4), (2., 4.6))]; s.l([(-2, 1.15), (-.8, 1.15)], 2.4, .8, .1); s.l([(.8, 1.15), (2, 1.15)], 2.4, .8, .1); s.ls([[(x, .5), (x, 1.15)] for x in [*np.linspace(-1.9, -.9, 6), *np.linspace(.9, 1.9, 6)]], 1.6, .7, .1); P = [(-3.5, 3.9), (-2.7, 3.45), (-1.2, 3.35), (1.2, 3.35), (2.7, 3.45), (3.5, 3.9), (2.3, 4.35), (1.0, 5.2), (.25, 6.2), (-.25, 6.2), (-1.0, 5.2), (-2.3, 4.35)]; Q = chaikin(np.array(P + P[:1]), 2); s.f(Q); s.w(Q, .64, 0, 0, None, 1, .3); s.ls([[(u * .3, 6.0), (u * 1.1, 5.0), (u * 2.9, 3.62 + .25 * abs(u) ** 4)] for u in np.linspace(-1, 1, 23)], 2., .78, .14, (.05, .05)); s.l(Q[: int(len(Q) * .46)], 4., .93, .05, (.04, .04)); s.l([(0, 6.1), (0, 6.7)], 7, .93, .05, (.1, .5)); s.w(s.o(0, 6.5, .2), .92); s.g(s.o(0, 2.75, .20, .24)); s.l([(0, 3.3), (0, 3.0)], 1.6, .8, .05)
# 树：冬天只剩一把枝子，墨色有浓有淡；叶子和花另记一层，到了季节才显
def branch(J, x, y, a, l, w, d, r, o, tips, bend=.10, spread=.42, keep=.66, up=.0, curl=0.):  # 一根枝：走两折，再分叉
    n = 4; P = [(x, y)]; b = a
    for i in range(n): b += r.normal() * bend + curl; P.append((P[-1][0] + math.cos(b) * l / n, P[-1][1] - math.sin(b) * l / n))
    o.setdefault(d, []).append(J.ribbon(chaikin(P), w, (.01, .30), .28, 1.6)); e = P[-1]
    if d == 0: tips.append(e); return
    m = P[int(n * r.uniform(.45, .8))]; sg = 1 if r.random() < .5 else -1; branch(J, *e, b + sg * spread * r.uniform(.3, .9) + up * (math.pi / 2 - b), l * keep * r.uniform(.8, 1.15), max(1., w * .66), d - 1, r, o, tips, bend * 1.15, spread, keep, up, curl); branch(J, *e, b - sg * spread * r.uniform(.6, 1.3) + up * (math.pi / 2 - b), l * keep * r.uniform(.7, 1.05), max(1., w * .56), d - 1, r, o, tips, bend * 1.15, spread, keep, up, curl)
    if r.random() < .75: branch(J, *m, b + sg * spread * r.uniform(1.2, 2.0), l * keep * r.uniform(.55, .85), max(1., w * .46), max(0, d - 2), r, o, tips, bend * 1.2, spread, keep, up, curl)
def tree(J, x, y, h, r, d=5, w=None, lean=0., k=.9, spread=.42, up=.08, bend=.10, keep=.68, tr=.34, curl=0.):
    o, tips = {}, []; branch(J, x, y, math.pi / 2 + lean, h * tr, w or h * .035, d, r, o, tips, bend, spread, keep, up, curl)
    for q in sorted(o): J.ink(o[q], k * (.62 + .38 * q / d), .12)
    return tips
def leaves(J, tips, r, n=9, sp=14., z=3.4, k=.42, tone=.6, big=30):  # 叶子一层：远看是一团团，近看是点
    J.lf = True; o = []
    for t in tips:
        for i in range(n): c = (t[0] + r.normal() * sp, t[1] + r.normal() * sp * .62); q = z * r.uniform(.6, 1.4); e = np.linspace(0, math.tau, 8)[:-1]; o.append(np.stack([c[0] + np.cos(e) * q * 1.35, c[1] + np.sin(e) * q * .75], 1))
    m, x0, y0 = J.mask(o, 40); b = np.clip(cv2.GaussianBlur(m, (0, 0), big * .28) * 1.7, 0, 1) * tone
    for G, l in J.each(b, x0, y0): J.cv(G, np.maximum(b[l], m[l]))
    J.ink(o, k, .06); J.lf = False
def trees():
    # 一二三：杂木
    for i, (w, h, H, d, sp, up, sd) in enumerate(((10.4, 9.8, 8.4, 5, .46, .10, 3), (12.4, 9.0, 7.8, 5, .56, .02, 8), (12.0, 11.4, 9.4, 5, .34, .22, 21))): S = 46; J, s = new(f'shu{i+1}', w, h, S, -w / 2, h - .3, 20 + i); r = np.random.default_rng(sd); T = tree(J, s.ox, s.oy, H * S, r, d, H * S * .034, r.normal() * .04, .92, sp, up); leaves(J, T, r, 7, 15, 3.6, .34)
    # 樟：村口的大树，一团团的浓荫，上头见光，底下压墨，四季不落
    S = 44; J, s = new('zhang', 14.4, 10.8, S, -7.2, 10.5, 30); r = np.random.default_rng(5); T = tree(J, s.ox, s.oy, 8.4 * S, r, 5, 8.4 * S * .062, .02, .94, .62, .0, .09, .70, .26)
    for (cx, cy, a, b) in ((0, 8.5, 2.3, 1.1), (-2.4, 7.3, 2.3, 1.2), (2.5, 7.5, 2.4, 1.2), (0, 6.9, 2.2, 1.1), (-4.6, 5.7, 1.9, 1.1), (4.7, 6.0, 2.0, 1.1), (-2.5, 5.1, 2.2, 1.0), (2.3, 5.2, 2.2, 1.0), (-.1, 4.9, 1.8, .9)):
        x, y = s.T([(cx, cy)])[0]; g = [closed_blob(x + r.normal() * a * S * .3, y + r.normal() * b * S * .2, a * S * .8, b * S * .75, r) for _ in range(3)]; m, x0, y0 = J.mask(g, 40); m = cv2.GaussianBlur(np.clip(m, 0, 1), (0, 0), 9); [J.cv(G, m[l] * .82) for G, l in J.each(m, x0, y0)]; q = np.clip((np.arange(m.shape[0]) + y0 - (y - b * S)) / (2 * b * S), 0, 1)[:, None]; J.tint(m, x0, y0, (.62 - .30 * q * np.ones_like(m)).astype(np.float32), .46); J.wash(m, x0, y0, (.10 + .42 * q ** 1.6 * np.ones_like(m)).astype(np.float32), .5); o = []
        for i in range(int(a * b * 95)): u, v = r.normal() * .52, r.beta(1.6, 1.1) * 2 - 1; c = (x + u * a * S * .95, y + v * b * S * .95 * math.sqrt(max(.05, 1 - min(1, u * u * .8)))); z = 3.5 * r.uniform(.6, 1.4); e = np.linspace(0, math.tau, 8)[:-1]; o.append((np.stack([c[0] + np.cos(e) * z * 1.35, c[1] + np.sin(e) * z * .75], 1), v))
        J.ink([p for p, v in o if v < .1], .46, .10); J.ink([p for p, v in o if v >= .1], .80, .08)
    # 松：近处看得见鳞皮，几层平平的叶
    for i, (d, sd) in enumerate(((1, 4), (-1, 9))):
        S = 48; J, s = new(f'song{i+1}', 10.4, 9.8, S, -5.2, 9.5, 34 + i); r = np.random.default_rng(sd); x, y = s.ox, s.oy; H = 8.6 * S; P = chaikin([(x, y), (x + d * H * .03, y - H * .2), (x - d * H * .05, y - H * .42), (x + d * H * .04, y - H * .66), (x + d * H * .12, y - H * .90)], 3); J.face(np.concatenate([P + (-H * .022, 0), (P + (H * .022, 0))[::-1]])) if False else None; Q, u = path(P, 3); W_ = H * .058 * (1 - .72 * u / u[-1]); L_, R_ = Q - np.stack([W_ / 2, 0 * W_], 1), Q + np.stack([W_ / 2, 0 * W_], 1); m, x0, y0 = J.face(np.concatenate([L_, R_[::-1]])); J.wash(m, x0, y0, .20); J.tint(m, x0, y0, .35, .04); J.pen(L_, 2.8, .88, .2, (.02, .3), .5); J.pen(R_, 3.8, .92, .14, (.02, .3), .5); o = []
        for q in range(int(H / 9)): t = r.random() ** 1.2 * .92; j = int(t * (len(Q) - 1)); c = Q[j] + (r.uniform(-.38, .38) * W_[j], 0); z = 4.2 * (1 - .5 * t); e = np.linspace(-.3, math.pi + .3, 7); o.append(J.ribbon(np.stack([c[0] + np.cos(e) * z, c[1] + np.sin(e) * z * .8], 1), 1.5, (.2, .3), .3, 1.5))
        J.ink(o, .7, .15)
        for t, sg, ln, L, hh in ((.44, -d, .30, .44, .070), (.55, d, .30, .50, .075), (.66, -d, .26, .46, .075), (.76, d, .24, .46, .072), (.86, -d, .14, .40, .068), (.99, d, .04, .42, .070)): a = Q[int(t * (len(Q) - 1))]; c = (a[0] + sg * H * ln, a[1] - H * r.uniform(-.01, .03)); J.pen(chaikin([a, ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + H * .018), (c[0] + sg * H * .05, c[1] + H * .006)], 2), H * .014, .9, .14, (.03, .5)); needles(J, c[0], c[1], H * L, H * hh, r, .98); needles(J, c[0] - sg * H * .12, c[1] + H * .032, H * L * .6, H * hh * .75, r, .9)
    # 梅：老干横斜，红的白的，冬天就开
    for i, (d, sd, red) in enumerate(((1, 6, 1), (-1, 12, 0))):
        S = 56; J, s = new(f'mei{i+1}', 8.6, 7.4, S, -4.3, 7.1, 40 + i); r = np.random.default_rng(sd); x, y = s.ox, s.oy; H = 5.4 * S; o, T = {}, []; P = chaikin([(x, y), (x - d * H * .10, y - H * .18), (x + d * H * .05, y - H * .34), (x + d * H * .02, y - H * .46)], 2); J.pen(P, H * .062, .94, .16, (.01, .3), .5); e = P[-1]; m = P[len(P) // 2]; [branch(J, *q, a, H * l, H * w, 3, r, o, T, .16, .52, .72, .10) for q, a, l, w in ((e, math.pi / 2 + .75 * d, .26, .026), (e, math.pi / 2 - .55 * d, .30, .030), (e, math.pi / 2 + .05, .24, .022), (m, math.pi / 2 - 1.0 * d, .26, .024), (m, math.pi / 2 + 1.05 * d, .20, .02))]; [J.ink(o[q], .90 * (.7 + .1 * q), .14) for q in sorted(o)]
        fl = []; pts = [np.array(p[: len(p) // 2]) for q in o for p in o[q] if q < 3]
        for p in pts:
            for j in range(int(r.integers(1, 5))): c = p[int(r.integers(len(p)))] + r.normal(size=2) * 3; fl.append((c, r.uniform(3.2, 5.6)))
        for t in T: [fl.append((np.array(t) + r.normal(size=2) * 6, r.uniform(2.6, 5.))) for _ in range(3)]
        for c, z in fl:
            a0 = r.uniform(0, 6); e_ = np.linspace(0, math.tau, 9)[:-1]; pet = [np.stack([c[0] + math.cos(a0 + q * 1.2566) * z * .62 + np.cos(e_) * z * .52, c[1] + math.sin(a0 + q * 1.2566) * z * .56 + np.sin(e_) * z * .46], 1) for q in range(5)]; m_, x0, y0 = J.mask(pet)
            for G, l in J.each(m_, x0, y0): q_ = m_[l]; J.K[G] *= 1 - q_ * (.92 if red else 1); J.P[G] *= 1 - q_; J.cv(G, q_)
            if red: J.red(m_, x0, y0, r.uniform(.7, .98)); J.ink([np.stack([c[0] + np.cos(e_) * z * .22, c[1] + np.sin(e_) * z * .2], 1)], .55, 0)
            else: [J.red(M_, x_, y_, .16) for M_, x_, y_ in (J.mask(pet),)]; [J.red(M_, x_, y_, .62) for M_, x_, y_ in (J.mask([np.stack([c[0] + np.cos(e_) * z * .30, c[1] + np.sin(e_) * z * .27], 1)]),)]; J.ink([J.ribbon(np.concatenate([q_, q_[:1]])[:6], 1.0, (.2, .2), .2, 1.2) for q_ in pet[: int(r.integers(2, 5))]], .50, .1)
    # 竹
    for i, (n, sd) in enumerate(((17, 3), (11, 7))): S = 46; J, s = new(f'zhu{i+1}', 8.4 if i == 0 else 6.0, 10.4, S, -4.2 if i == 0 else -3., 10.1, 46 + i); r = np.random.default_rng(sd); bamboo(J, s.ox, s.oy, 9.2 * S, (5.0 if i == 0 else 3.0) * S, n, r)
    # 柳：水边，枝条垂下来；叶子也留一层
    S = 46; J, s = new('liu', 8.8, 8.2, S, -4.4, 7.9, 50); r = np.random.default_rng(2); x, y = s.ox, s.oy; H = 7.2 * S; o, T = {}, []; P = chaikin([(x, y), (x + H * .05, y - H * .2), (x - H * .02, y - H * .42)], 2); J.pen(P, H * .055, .93, .16, (.01, .3), .4); [branch(J, *P[-1], a, H * .24, H * .026, 2, r, o, T, .12, .5, .75, .0) for a in (2.4, 1.9, 1.45, 1.0, .7)]; [J.ink(o[q], .86, .14) for q in o]; dr, lv = [], []
    for t in T:
        for j in range(8): c = np.array(t) + (r.normal() * 16, r.normal() * 8); L = H * r.uniform(.22, .52); b = r.normal() * 12; Q = chaikin([c, c + (b * .4, L * .25), c + (b, L)], 2); dr.append(J.ribbon(Q, 1.5, (.02, .5), .2, 2)); lv += [J.ribbon([q, (q[0] + r.normal() * 3.4, q[1] + r.uniform(5, 9))], 2.6, (.1, .6), .1, 1.2) for q in Q[1:: 1] for _ in range(1)]
    J.ink(dr, .58, .12); J.lf = True; m, x0, y0 = J.mask(lv, 14); b = np.clip(cv2.GaussianBlur(m, (0, 0), 5) * 1.5, 0, .5); [J.cv(G, np.maximum(b[l], m[l])) for G, l in J.each(b, x0, y0)]; J.ink(lv, .22, .05); J.lf = False
    # 芦苇、水草，石头
    for i in range(2):
        S = 60; J, s = new(f'wei{i+1}', 3.4, 2.6, S, -1.7, 2.4, 54 + i); r = np.random.default_rng(60 + i); a, b = [], []
        for j in range(26): x = r.normal() * .62; h = r.uniform(1.0, 2.15); q = r.uniform(-.1, .5); P = chaikin([(x, 0), (x + q * .2, h * .55), (x + q, h)], 2); a.append(J.ribbon(s.T(P), 2.4, (.02, .7), .3, 2)); b += [J.ribbon(s.T([(x + q - .02, h - .02), (x + q + .20 + r.normal() * .05, h - r.uniform(.02, .34))]), 2.6, (.1, .7), .4, 1.5) for _ in range(5)] if r.random() < .55 else []; a.append(J.ribbon(s.T(chaikin([(x, 0), (x + q * .5 + r.normal() * .1, h * .4), (x + q * 1.6 + r.normal() * .3, h * .52)], 2)), 2.6, (.02, .8), .3, 2))
        J.ink(a, .82, .10); m, x0, y0 = J.mask(b, 6); J.tint(cv2.GaussianBlur(m, (0, 0), 1.2), x0, y0, .85, .02); [J.cv(G, cv2.GaussianBlur(m, (0, 0), 2.)[l]) for G, l in J.each(m, x0, y0)]; J.ink(b, .46, .12)
    for i in range(2): S = 60; J, s = new(f'shi{i+1}', 4.2, 2.4, S, -2.1, 2.1, 58 + i); r = np.random.default_rng(70 + i); heap(J, s.ox, s.oy - .2 * S, 2.2 * S, 5, 1.15 * S, r, .95, 1, .5, 2.8, .5); [J.ink([J.ribbon(s.T([(x, 0), (x + r.normal() * .12, r.uniform(.2, .5))]), 2.2, (.02, .7), .3, 1.5) for x in r.uniform(-1.9, 1.9, 26)], .7, .15)]
def bamboo(J, x, y, h, w, n, r):  # 竿子一节一节，叶子像燕尾，三两片一撮
    st, lf = [], []
    for i in range(n):
        a = x + (i / (n - 1) - .5) * w + r.normal() * w * .05; H = h * r.uniform(.66, 1.02); b = (1 if a > x else -1) * H * r.uniform(.02, .20) * (1 if r.random() < .85 else -1); P = chaikin([(a, y), (a + b * .08, y - H * .4), (a + b * .4, y - H * .76), (a + b * 1.1, y - H * .97), (a + b * 1.6, y - H)], 3); Q, u = path(P, 2); L = u[-1]; k = 0.
        while k < L * .9: g = L * .075 * r.uniform(.85, 1.15); i0, i1 = int(k / 2), int(min(L, k + g * .92) / 2); st.append(J.ribbon(Q[i0:i1 + 1], max(1.6, h * .012 * (1 - .6 * k / L)), (.02, .02), .12, 2)) if i1 - i0 > 2 else None; k += g
        for v in np.linspace(.34, 1., 18):
            q = Q[min(len(Q) - 1, int(v * (len(Q) - 1)))]; sg = r.choice([-1, 1]); e = q + (sg * H * r.uniform(.01, .075), -H * r.uniform(-.012, .02)); 
            for j in range(int(r.integers(2, 5))): t = math.pi / 2 + sg * r.uniform(-.2, 1.05) * -1; l = H * r.uniform(.030, .062); d = np.array([math.cos(t), math.sin(t)]); lf.append(J.ribbon([e, e + d * l * .5 + (sg * l * .05, 0), e + d * l], max(1.8, h * .0088), (.12, .6), .1, 1.5))
    m, x0, y0 = J.mask(lf, 12); b = cv2.GaussianBlur(m, (0, 0), 5.5); J.tint(np.clip(b * 1.5, 0, 1), x0, y0, .5, .48); [J.cv(G, np.clip(b[l] * 1.2, 0, .75)) for G, l in J.each(b, x0, y0)]; J.ink([q for q in st if q is not None], .66, .14); J.ink(lf, .76, .08)
