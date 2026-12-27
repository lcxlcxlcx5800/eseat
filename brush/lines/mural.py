# 壁画：泥墙上一层薄薄的矿物色，再勾墨线。一张图四层：R墨 G颜料浓淡 B哪种颜料 A盖住
import cairocffi as cairo, numpy as np, cv2, math, os
from scipy import ndimage as nd
from PIL import Image
GREEN, BLUE, OLIVE, RED, WHITE, BLACK, GOLD, LAMP = range(8)
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def soft(h, w, sx, sy, seed, wrap=True):
    r = np.random.default_rng(seed); nx = max(2, int(round(w / sx))); ny = max(2, int(h / sy) + 3); a = r.random((ny, nx)).astype(np.float32); a = np.concatenate([a[:, -2:], a, a[:, :2]], 1); b = cv2.resize(a, (int(w * (nx + 4) / nx), int(ny * sy)), interpolation=cv2.INTER_CUBIC); o = int(round(2 * w / nx)); return np.clip(b[:h, o:o + w], 0, 1)
def spline(P, n=14):  # 过这些点的一条顺滑的线
    P = np.array(P, float); Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); o = []
    for i in range(1, len(Q) - 2): t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(o + [P[-1:]])
def closed(P, n=10): P = [tuple(p) for p in P]; q = spline(P[-2:] + P + P[:2], n); return q[2 * n:-(2 * n + 0)] if len(q) > 4 * n else q
class Wall:
    def __init__(s, W, H, wrap=True, seed=1): s.W, s.H, s.wrap = W, H, wrap; s.r = np.random.default_rng(seed); s.K, s.D, s.A = (np.zeros((H, W), np.float32) for _ in range(3)); s.I = np.zeros((H, W), np.uint8)
    def _m(s, draw, x0, y0, w, h, ss_=1):
        sf = cairo.ImageSurface(cairo.FORMAT_A8, max(1, w), max(1, h)); c = cairo.Context(sf); c.translate(-x0, -y0); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_source_rgba(0, 0, 0, 1); draw(c); sf.flush(); return np.frombuffer(bytes(sf.get_data()), np.uint8).reshape(h, sf.get_stride())[:, :w].astype(np.float32) / 255
    def box(s, P, pad=6): P = np.asarray(P); x0, y0 = np.floor(P.min(0)).astype(int) - pad; x1, y1 = np.ceil(P.max(0)).astype(int) + pad; return int(x0), int(y0), int(x1 - x0), int(y1 - y0)
    def poly(s, P, pad=6): x0, y0, w, h = s.box(P, pad); return s._m(lambda c: (c.move_to(*P[0]), [c.line_to(*p) for p in P[1:]], c.close_path(), c.fill()), x0, y0, w, h), x0, y0
    def _each(s, m, x0, y0):
        h, w = m.shape; a, b = max(0, y0), min(s.H, y0 + h)
        if b <= a: return
        for o in ((-s.W, 0, s.W) if s.wrap else (0,)):
            l, r = max(0, x0 + o), min(s.W, x0 + o + w)
            if r > l: yield slice(a, b), slice(l, r), slice(a - y0, b - y0), slice(l - x0 - o, r - x0 - o)
    # 上色：m遮罩，pig颜料，d浓淡（数或图）；keep=True只染不盖墨线
    def lay(s, m, x0, y0, pig, d=1., clear=True):
        for Y, X, y, x in s._each(m, x0, y0):
            q = m[y, x]; dd = d[y, x] if isinstance(d, np.ndarray) else d; s.D[Y, X] = s.D[Y, X] * (1 - q) + dd * q; s.I[Y, X] = np.where(q > .5, pig, s.I[Y, X]); s.A[Y, X] = np.maximum(s.A[Y, X], q)
            if clear: s.K[Y, X] *= 1 - q
    def fill(s, P, pig, d=.8, edge=0, line=0, clear=True):  # 一块平涂；edge>0边上深、里头浅
        P = np.asarray(P, float); m, x0, y0 = s.poly(P)
        if edge: t = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5); d = d * (.52 + .48 * np.exp(-t / edge))
        s.lay(m, x0, y0, pig, d if edge else float(d), clear)
        if line: s.ink(np.concatenate([P, P[:1]]), line, taper=0)
    def cloth(s, P, pig, ang, d=.9, sp=5., lo=.45):  # 顺着一个方向刷的一块颜色，边上深
        s.clothm(*s.poly(np.asarray(P, float)), pig, ang, d, sp, lo)
    def clothm(s, m, x0, y0, pig, ang, d=.9, sp=5., lo=.45):
        h, w = m.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); a = math.radians(ang); v = -xx * math.sin(a) + yy * math.cos(a); u = xx * math.cos(a) + yy * math.sin(a); r = np.random.default_rng(int(s.r.integers(1e6))); g = r.random((64, 512)).astype(np.float32); g = nd.gaussian_filter(g, (1.2, .8)); g = (g - g.mean()) / g.std(); n = cv2.remap(g, ((v / sp) % 511), ((u / 34) % 63), cv2.INTER_LINEAR); t = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5); D = np.clip(lo + (d - lo) * np.exp(-t / (sp * 3.2)) + n * .13, .08, 1); s.lay(m, x0, y0, pig, D)
    # 墨线：起笔收笔尖，中间有提按
    def ink(s, P, w=3., k=1., taper=.5, wob=.35, seed=None):
        P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(4, int(L[-1] / 5)); u = np.linspace(0, L[-1], n); X, Y = np.interp(u, L, P[:, 0]), np.interp(u, L, P[:, 1]); t = u / max(L[-1], 1e-6); ph = s.r.uniform(0, 9, 3); W = w * (1 + wob * (.6 * np.sin(u / 47 + ph[0]) + .4 * np.sin(u / 17 + ph[1])))
        if taper: W = W * np.clip(np.minimum(t, 1 - t) / (taper * .5), 0, 1) ** .6
        dx, dy = np.gradient(X), np.gradient(Y); l = np.hypot(dx, dy) + 1e-6; nx, ny = -dy / l * W / 2, dx / l * W / 2; o = np.concatenate([np.stack([X + nx, Y + ny], 1), np.stack([X - nx, Y - ny], 1)[::-1]]); m, x0, y0 = s.poly(o, 3)
        for Yy, Xx, y, x in s._each(m, x0, y0): s.K[Yy, Xx] = np.maximum(s.K[Yy, Xx], m[y, x] * k); s.A[Yy, Xx] = np.maximum(s.A[Yy, Xx], m[y, x])
    # 飘带：沿着P走，w(t)宽窄；cols=[(到哪儿, 颜料)]一段一段翻面；两边深、当中浅，笔毛顺着走
    def scarf(s, P, w0, wm, w1, cols, line=1.6, d=.95, pk=.5, clear=True):
        P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(12, int(L[-1] * 1.6)); u = np.linspace(0, L[-1], n); X, Y = np.interp(u, L, P[:, 0]), np.interp(u, L, P[:, 1]); t = u / L[-1]; q0 = np.clip(np.sin(np.clip(t / pk, 0, 1) * math.pi / 2), 0, 1) ** 1.2; q1 = np.clip(np.cos(np.clip((t - pk) / (1 - pk), 0, 1) * math.pi / 2), 0, 1) ** 1.2; W = np.where(t < pk, w0 + (wm - w0) * q0, w1 + (wm - w1) * q1); W = W * (.90 + .10 * np.sin(u / 60 + s.r.uniform(0, 6)) + .04 * np.sin(u / 19 + s.r.uniform(0, 6)))
        for a, _ in cols[:-1]: W = W * (1 - .58 * np.exp(-((t - a) / .020) ** 2))  # 翻面的地方收窄
        dx, dy = np.gradient(nd.gaussian_filter1d(X, 3)), np.gradient(nd.gaussian_filter1d(Y, 3)); l = np.hypot(dx, dy) + 1e-6; nx, ny = -dy / l, dx / l; m = max(6, int(wm * 1.8)); c = np.linspace(-1, 1, m)[None]; r = s.r; K = max(4, n // 26); br = np.stack([np.interp(np.arange(n), np.linspace(0, n, K), r.normal(size=K)) for _ in range(m)], 1); br = nd.gaussian_filter1d(br, .7, axis=1); lit = r.uniform(-.25, .25); D = np.clip(.40 + .52 * np.abs(c - lit * .6) ** 1.35 + br * .17, .12, 1) * d; pig = np.zeros(n, int); a0 = 0
        for a, g in cols: pig[(t >= a0) & (t <= a)] = g; a0 = a
        XX = np.round(X[:, None] + nx[:, None] * W[:, None] * c / 2).astype(int); YY = np.round(Y[:, None] + ny[:, None] * W[:, None] * c / 2).astype(int); XX = XX % s.W if s.wrap else XX; ok = (YY >= 0) & (YY < s.H) & (XX >= 0) & (XX < s.W); PG = np.broadcast_to(pig[:, None], D.shape); s.D[YY[ok], XX[ok]] = D[ok]; s.I[YY[ok], XX[ok]] = PG[ok]; s.A[YY[ok], XX[ok]] = 1; s.K[YY[ok], XX[ok]] = 0
        for sg in (-1, 1): s.ink(np.stack([X + nx * W * sg / 2, Y + ny * W * sg / 2], 1)[::3], line, .85, .12, .45)
        return X, Y
    def save(s, p, q=40): o = np.stack([np.round(s.K * 31) / 31, np.round(s.D * q) / q, (s.I * 32 + 16) / 255., s.A], -1); o = (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8); o[o[..., 3] < 3] = 0; Image.fromarray(o).save(p, 'WEBP', lossless=True, quality=70, method=4, exact=True); print(os.path.basename(p), o.shape, os.path.getsize(p) // 1024, 'KB')
    def out(s): o = np.stack([np.round(s.K * 31) / 31, np.round(s.D * 16) / 16, (s.I * 32 + 16) / 255., s.A], -1); o = (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8); o[o[..., 3] < 3] = 0; return o, np.zeros_like(o)
# 一座山：左边长长一道缓坡扫上来，右边急急落下；里头几道山脊跟着走，每道底下晕一层色，化开了再接下一道
def wave(W, xl, xp, xr, base, h, pig, r, n=3, line=3.6, p=2.1, trees=0., hatch=True, dens=1., flip=False, nest=True):
    X = np.arange(int(xl), int(xr) + 1).astype(float); u, v = np.clip((X - xl) / (xp - xl), 0, 1), np.clip((X - xp) / (xr - xp), 0, 1); y = np.where(X < xp, u ** p * (.90 + .10 * u), (1 - v ** r.uniform(1.5, 1.9)) ** r.uniform(1.05, 1.35)); wob = np.interp(X, np.linspace(xl, xr, 9), r.normal(size=9)) * .018; y = nd.gaussian_filter1d(np.clip(y + wob * ss(0, .3, u) * (1 - v), 0, 2), max(4, h * .045), mode='nearest') * h; F = (lambda q: xl + xr - q) if flip else (lambda q: q)
    x0, yt = int(xl), int(base - h * 1.2); w_, h_ = len(X), int(h * 1.2) + 8; YY = np.arange(h_)[:, None] + yt; top = (base - y)[None]; below = YY - top; m = np.clip(below + .5, 0, 1) * np.clip(base + 2 - YY, 0, 1); hh = (base - YY) / h; fade = ss(-.02, .20, hh) * ss(0, .22, u)[None]
    L = [(y, 0, len(X) - 1)]; g = h * r.uniform(.17, .24)
    for k in range(1, n + 1):  # 里头的山脊
        a = int((xp - xl) * min(.75, .05 + k * .10 + r.uniform(-.03, .05))); e = int((xp - xl) * (1.02 - .05 * k + r.uniform(-.05, .05)) + (xr - xp) * (.10 if k % 2 else .34)); gap = g * k * (.9 + r.uniform(-.1, .12)) * ss(0, 1, np.clip((X - xl) / (xp - xl), 0, 1)) ** .7 * (1 + .25 * v); q = y - gap + h * .012 * np.sin(X / (h * .5) + k); q = np.where(q > h * .03, q, -9); L.append((q, a, e))
    D = np.zeros((h_, w_), np.float32)
    for k, (q, a, e) in enumerate(L):
        nxt = L[k + 1][0] if k + 1 < len(L) else q - g * 2.2; dep = np.maximum(q - nxt, g * .7) * (1.0 if k < n else 1.2); b = YY - (base - q)[None]; on = np.where((np.arange(w_) >= a) & (np.arange(w_) <= e + (w_ if k == 0 else 0)), 1., 0.); on = nd.gaussian_filter1d(on, 14); d = np.exp(-np.clip(b, 0, None) / (dep[None] * .62)) * (b > -1) * on[None]; D = np.maximum(D, d)
    nz = soft(h_, w_, 70, 46, int(r.integers(1e6)), False); D = np.clip(D * (.72 + .5 * nz) * dens, 0, 1) * ss(0, .10, hh) * ss(.02, .30, u)[None]
    if flip: m, D, fade = m[:, ::-1], D[:, ::-1], fade[:, ::-1]
    W.lay(m * fade, x0, yt, pig, D)
    for k, (q, a, e) in enumerate(L):
        i = np.arange(a, min(e + 1, w_)) if k else np.arange(w_); i = i[q[i] > h * .025]
        if len(i) < 20: continue
        W.ink(np.stack([F(X[i]), base - q[i]], 1)[::4], line * (1 if k == 0 else .8), 1 if k == 0 else .9, .7 if k else .35)
        if hatch and k in (1, 2) and r.random() < .75:  # 坡上几笔短皴
            for j in range(int(len(i) * .20), int(len(i) * r.uniform(.5, .75)), int(r.integers(13, 20))): x, yy = X[i[j]], base - q[i[j]]; l = h * r.uniform(.05, .09); W.ink([(F(x), yy + 3), (F(x + l * .9), yy - l * .62)], line * .55, .75, .8)
    if trees:  # 山脊上一排小树，像眉毛
        a, b = (.50, 1.0) if r.random() < .6 else (.78, 1.25); xs = np.arange(xl + (xp - xl) * a, xp + (xr - xp) * (b - 1 + .28), h * .040 + 4)
        for x in xs:
            j = int(np.clip(x - xl, 0, w_ - 1)); tuft(W, F(x) + r.normal() * 2, base - y[j] + 2, max(8, h * .062) * r.uniform(.75, 1.3) * trees, r)
    if nest and r.random() < .55 and h > 90: s_ = r.uniform(.42, .58); cx = xl + (xp - xl) * r.uniform(.72, .95); wave(W, F(cx) - (xp - xl) * s_ if not flip else F(cx) - (xr - xp) * s_, F(cx), F(cx) + (xr - xp) * s_ * 1.2 if not flip else F(cx) + (xp - xl) * s_, base, h * s_ * r.uniform(.8, 1), pig, r, max(1, n - 1), line * .9, p, trees if r.random() < .5 else 0, hatch, dens, False, False) if not flip else None
def tuft(W, x, y, s, r, pig=BLUE):  # 一小团树：红褐的短干，青黑的叶，边上一圈圈小弧
    W.ink([(x, y), (x + r.normal() * .6, y - s * .85)], max(1.5, s * .15), .8, .2); c = (x + r.normal() * s * .12, y - s * 1.20); a = np.linspace(0, math.tau, 17)[:-1]; P = np.stack([c[0] + np.cos(a) * s * .80 * (1 + .14 * np.cos(a * 6 + x)), c[1] + np.sin(a) * s * .60 * (1 + .14 * np.cos(a * 6 + x))], 1); W.fill(closed(P, 4), pig, r.uniform(.8, 1.0), 0, 0)
    for k in range(9): a0 = r.uniform(-math.pi, .4); d = r.uniform(.25, .95); q = [(c[0] + math.cos(a0) * s * .6 * d + math.cos(t) * s * .20, c[1] + math.sin(a0) * s * .46 * d + math.sin(t) * s * .17) for t in np.linspace(a0 - 1.5, a0 + 1.5, 6)]; W.ink(q, max(1.0, s * .09), .95, .5)
