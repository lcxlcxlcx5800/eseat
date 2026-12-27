# 墨：一张画四层——K墨 P颜料多少 U颜料冷暖（0赭 .5石绿 1石青） A绢上盖住多少。先勾后染，云是最后留出来的白
import cairocffi as cairo, numpy as np, cv2, math
from PIL import Image
def ss(a, b, x): t = np.clip((np.asarray(x, np.float32) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(h, w, sy, sx, seed, wrap=True):  # 柔和的起伏，0~1；横向首尾相接
    r = np.random.default_rng(seed); nx = max(2, int(round(w / sx))); ny = max(2, int(h / sy) + 3); a = r.random((ny, nx)).astype(np.float32); a = np.concatenate([a[:, -2:], a, a[:, :2]], 1); b = cv2.resize(a, (int(w * (nx + 4) / nx), int(ny * sy)), interpolation=cv2.INTER_CUBIC); o = int(round(2 * w / nx)); return np.clip(b[:h, o:o + w], 0, 1)
def fbm(h, w, s, seed, n=4, ax=1.): o = 0; a = 1; t = 0
def cloudy(h, w, s, seed, n=4, ax=1.):
    o = np.zeros((h, w), np.float32); a, t = 1., 0.
    for i in range(n): o += a * noise(h, w, max(2, s / 2 ** i), max(2, s * ax / 2 ** i), seed + i * 7); t += a; a *= .5
    return o / t
def grain(h, w, seed=3):  # 绢、纸的毛：细细的，排匀了
    r = np.random.default_rng(seed); a = r.random((h, w)).astype(np.float32); b = cv2.GaussianBlur(a, (0, 0), .62) - cv2.GaussianBlur(a, (0, 0), 2.2); b += .12 * (cv2.GaussianBlur(r.random((h, w)).astype(np.float32), (0, 0), 1.7) - .5); b = (b - b.mean()) / b.std(); return np.clip(.5 + b * .29, 0, 1)
def path(P, st=3.):  # 走匀
    P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(3, int(L[-1] / st) + 1); u = np.linspace(0, L[-1], n); return np.stack([np.interp(u, L, P[:, 0]), np.interp(u, L, P[:, 1])], 1), u
def wig(u, s, r): n = int(u[-1] / s) + 4; g = r.normal(size=n); x = u / s; i = np.floor(x).astype(int); f = x - i; f = f * f * (3 - 2 * f); return g[i] * (1 - f) + g[i + 1] * f
def chaikin(P, k=1):
    P = np.asarray(P, float)
    for _ in range(k): a, b = P[:-1], P[1:]; q = np.empty((2 * len(a), 2)); q[0::2] = a * .75 + b * .25; q[1::2] = a * .25 + b * .75; P = np.concatenate([P[:1], q, P[-1:]])
    return P
class Juan:
    def __init__(s, W, H, wrap=False, seed=1): s.W, s.H, s.wrap = W, H, wrap; s.r = np.random.default_rng(seed); s.K, s.P, s.U, s.A = (np.zeros((H, W), np.float32) for _ in range(4)); s.g = grain(H, W, seed + 5); s.m = cloudy(H, W, 120, seed + 9, 4); s.m2 = np.clip(cloudy(H, W, 34, seed + 19, 3) * 1.25 - .125, 0, 1)
    def raster(s, polys, x0, y0, w, h):
        sf = cairo.ImageSurface(cairo.FORMAT_A8, max(1, w), max(1, h)); c = cairo.Context(sf); c.translate(-x0, -y0); c.set_source_rgba(0, 0, 0, 1)
        for p in polys: c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path(); c.fill()
        sf.flush(); return np.frombuffer(bytes(sf.get_data()), np.uint8).reshape(h, sf.get_stride())[:, :w].astype(np.float32) / 255
    def box(s, polys, pad=3): a = np.concatenate(polys); x0, y0 = np.floor(a.min(0)).astype(int) - pad; x1, y1 = np.ceil(a.max(0)).astype(int) + pad; y0, y1 = max(y0, -4), min(y1, s.H + 4); return int(x0), int(y0), int(x1 - x0), int(y1 - y0)
    def mask(s, polys, pad=3): x0, y0, w, h = s.box(polys, pad); return (s.raster(polys, x0, y0, w, h), x0, y0) if w > 0 and h > 0 else (np.zeros((1, 1), np.float32), 0, 0)
    def each(s, m, x0, y0):
        h, w = m.shape; a, b = max(0, y0), min(s.H, y0 + h)
        if b <= a: return
        for o in ((-s.W, 0, s.W) if s.wrap else (0,)):
            l, r = max(0, x0 + o), min(s.W, x0 + o + w)
            if r > l: yield (slice(a, b), slice(l, r)), (slice(a - y0, b - y0), slice(l - x0 - o, r - x0 - o))
    def cv(s, G, v): s.A[G] = np.maximum(s.A[G], v)
    def face(s, poly, k=0.):  # 盖上一块空白的绢，把底下的挡住
        m, x0, y0 = s.mask([np.asarray(poly, float)])
        for G, L in s.each(m, x0, y0): q = m[L]; s.K[G] = s.K[G] * (1 - q) + q * k; s.P[G] *= 1 - q; s.wipe(G, q); s.cv(G, q)
        return m, x0, y0
    def wipe(s, G, q): pass
    gr = .16
    def wash(s, m, x0, y0, k, mot=.5, gr=None):  # 染一层墨
        for G, L in s.each(m, x0, y0): g_ = s.gr if gr is None else gr; d = np.clip(m[L] * (k[L] if isinstance(k, np.ndarray) else k) * (1 - mot + 2 * mot * s.m[G]) * (1 - g_ + 2 * g_ * s.g[G]), 0, 1); s.K[G] = 1 - (1 - s.K[G]) * (1 - d)
    def tint(s, m, x0, y0, p, u, mot=.5):  # 罩一层颜料
        for G, L in s.each(m, x0, y0): d = np.clip(m[L] * (p[L] if isinstance(p, np.ndarray) else p) * (1 - mot + 2 * mot * s.m[G]), 0, 1); q = u[L] if isinstance(u, np.ndarray) else u; t = s.P[G]; n = 1 - (1 - t) * (1 - d); s.U[G] = np.where(n > 1e-4, (s.U[G] * t * (1 - d) + q * d) / np.maximum(t * (1 - d) + d, 1e-5), s.U[G]); s.P[G] = n
    def ribbon(s, P, w, taper=(.12, .3), wob=.3, st=3.):
        Q, u = path(P, st); L = u[-1]; t0, t1 = [x * L if x <= 1 else x for x in taper]; W = w * (1 + wob * wig(u, 24, s.r) * .6 + wob * wig(u, 8, s.r) * .3); W = np.clip(W, w * .35, w * 1.9) * np.clip(.18 + .82 * u / max(t0, 1e-3), 0, 1) * np.clip(.10 + .90 * (L - u) / max(t1, 1e-3), 0, 1) ** .8; d = np.gradient(Q, axis=0); d /= np.hypot(*d.T)[:, None] + 1e-6; n = np.stack([-d[:, 1], d[:, 0]], 1); a = W * (.5 + .10 * wig(u, 6, s.r)); b = W * (.5 + .10 * wig(u, 6, s.r)); return np.concatenate([Q + n * a[:, None], (Q - n * b[:, None])[::-1]])
    def ink(s, polys, k=.8, dry=.3, soft=0):
        if not polys: return
        m, x0, y0 = s.mask(polys)
        if soft: m = cv2.GaussianBlur(m, (0, 0), soft)
        for G, L in s.each(m, x0, y0): d = np.clip(m[L] * k * (.52 + .96 * s.m2[G]), 0, .97) * (ss(dry - .30, dry + .22, s.g[G]) if dry > 0 else 1.); s.K[G] = 1 - (1 - s.K[G]) * (1 - d); s.cv(G, d)
    def pen(s, P, w=3., k=.8, dry=.3, taper=(.12, .3), wob=.3): s.ink([s.ribbon(P, w, taper, wob)], k, dry)
    def halo(s, poly, rad, k=.8, dy=0.):  # 前头的石头要压上来：先把它背后那一圈化淡，前后才分得开
        P = np.asarray(poly, float); x0, y0, w, h = s.box([P], int(rad * 2.2)); q = max(1, int(rad / 7)); m = s.raster([(P - (x0, y0)) / q], 0, 0, w // q + 1, h // q + 1); m = cv2.GaussianBlur(m, (0, 0), rad / q * .62); m = cv2.resize(np.clip(m * 1.9, 0, 1), (w, h), interpolation=cv2.INTER_LINEAR)
        for G, L in s.each(m, x0, y0): t = 1 - m[L] * k * (.55 + .9 * s.m[G]).clip(0, 1); s.K[G] *= t; s.P[G] *= t
    def veil(s, m, x0, y0):  # 云：把画过的地方留回白
        for G, L in s.each(m, x0, y0): q = 1 - m[L]; s.A[G] *= q; s.K[G] = s.K[G]
    def save(s, p, q=90): o = np.stack([s.K, s.P, s.U, s.A], -1); o = (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8); o[o[..., 3] < 2] = 0; Image.fromarray(o).save(p, 'WEBP', quality=q, method=4, exact=True, alpha_quality=95)
# 折着走的崖边：长长一段直的，顿一下，横着错一步，再往下走
def cliff(p, q, r, step=60, jog=6., side=0):
    p, q = np.array(p, float), np.array(q, float); d = q - p; L = math.hypot(*d)
    if L < 6: return np.stack([p, q])
    d /= L; n = np.array([-d[1], d[0]]); k = max(1, int(round(L / step))); t = np.sort(np.clip(np.linspace(0, 1, k + 1)[1:-1] + r.normal(size=max(0, k - 1)) * .25 / k, .04, .96)); o = 0.; P = [p]
    for x in t:
        a = p + d * L * x; P.append(a + n * o); j = r.normal() * jog * (.5 + r.random()); j = abs(j) * side if side and r.random() < .7 else j; o2 = np.clip(o + j, -jog * 1.8, jog * 1.8) * (1 - x * .3); P.append(a + d * r.uniform(1.5, 5) + n * o2); o = o2
    P.append(q); return np.array(P)
