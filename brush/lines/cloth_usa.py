# 美国：拼布百衲被。俄亥俄之星和雁阵，一块块旧印花布拼起来，手缝的针脚压过去
from here import *
from weave import *
OUT = ART + 'usa/'
R = random.Random(12)
PAL = {'cream': '#efe1c0', 'red': '#b5442c', 'navy': '#27415f', 'teal': '#3b7d80', 'gold': '#dca13f', 'rust': '#c96f3a', 'sage': '#8a9a6b'}
def fabric(name, kind, N=256): # 一块旧印花布，边长N，四边接得上
    c = PAL[name]; b = Bolt(N, N, c); g = b.g; lt, dk = [tuple(min(1, v * k + (1 - k) * t) for v in hx(c)[:3]) + (1,) for k, t in ((.62, 1.0), (.70, .05))]; cr = hx('#f3e7c9')
    def one(g):
        if kind == 'dot': [(g.arc(x + (16 if (y // 32) % 2 else 0), y + 16, 4.6, 0, 7), ink(g, cr if name != 'cream' else hx('#b5442c', .85))) for x in range(16, N, 32) for y in range(0, N, 32)]
        if kind == 'pin': [(g.rectangle(x, 0, 3.2, N), ink(g, lt if name != 'cream' else hx('#27415f', .6))) for x in range(8, N, 16)]
        if kind == 'sprig':
            for i, (x, y) in enumerate([(x + (32 if (y // 64) % 2 else 0), y + 32) for x in range(32, N, 64) for y in range(0, N, 64)]):
                g.save(); g.translate(x, y); g.rotate(i * 1.3)
                for k in range(5): g.save(); g.rotate(k * 1.2566); leaf(g, 12, 6, .6); ink(g, cr if name != 'cream' else hx('#3b7d80')); g.restore()
                g.arc(0, 0, 3.4, 0, 7); ink(g, hx('#dca13f') if name != 'gold' else hx('#b5442c'))
                for k in (-1, 1): g.save(); g.translate(0, 0); g.rotate(2.2 * k); g.translate(0, -12); leaf(g, 13, 4); ink(g, lt if name != 'cream' else hx('#8a9a6b')); g.restore()
                g.restore()
        if kind == 'check': [(g.rectangle(x, 0, 16, N), ink(g, tuple(dk[:3]) + (.42,))) for x in range(0, N, 32)]; [(g.rectangle(0, y, N, 16), ink(g, tuple(dk[:3]) + (.42,))) for y in range(0, N, 32)]
        if kind == 'leafy': [(g.save(), g.translate(x + (20 if (y // 40) % 2 else 0), y + 20), g.rotate(.8 if (x // 40 + y // 40) % 2 else -.8), leaf(g, 19, 6), ink(g, lt if name != 'cream' else hx('#b5442c', .8)), g.restore()) for x in range(20, N, 40) for y in range(0, N, 40)]
    b.rep(one); a = cv2.resize(b.arr(), (N * 5 // 8, N * 5 // 8), interpolation=cv2.INTER_AREA); a = np.tile(a, (8, 8, 1))[:1280, :1280]; return cloth(a, 4, .13, fuzz=.05, seed=len(name))
F = {k: fabric(*k) for k in [('cream', 'sprig'), ('cream', 'pin'), ('red', 'dot'), ('red', 'sprig'), ('navy', 'dot'), ('navy', 'pin'), ('navy', 'sprig'), ('teal', 'leafy'), ('teal', 'pin'), ('gold', 'sprig'), ('gold', 'check'), ('rust', 'check'), ('rust', 'dot'), ('sage', 'leafy'), ('cream', 'leafy')]}
class Quilt:
    """拼布：每片布先贴上，再算鼓起来的样子（缝线那里凹下去），最后手缝一圈针脚"""
    def __init__(s, w, h, sy=True): s.w, s.h, s.sy = w, h, sy; s.img = np.zeros((h, w, 3), np.float32); s.d = np.full((h, w), 40., np.float32); s.st = []
    def patch(s, P, f, off=None):
        m = np.zeros((s.h, s.w), np.uint8); q = np.zeros((s.h, s.w), np.float32)
        for i in (-1, 0, 1):
            for j in ((-1, 0, 1) if s.sy else (0,)): cv2.fillPoly(m, [np.int32([[(x + i * s.w) * 16, (y + j * s.h) * 16] for x, y in P])], 255, cv2.LINE_8, 4)
        ox, oy = R.randrange(160), R.randrange(160); t = F[f][oy:oy + s.h, ox:ox + s.w]
        k = R.uniform(.95, 1.05); s.img[m > 0] = t[..., :3].astype(np.float32)[m > 0] * k; w = np.pad(m, 40, mode='wrap'); s.d[m > 0] = np.minimum(40, cv2.distanceTransform(w, cv2.DIST_L2, 5)[40:-40, 40:-40])[m > 0]; s.st.append(P)
    def done(s, inset=8):
        h = 1 - np.exp(-s.d / 7.); H = np.pad(cv2.GaussianBlur(h, (0, 0), 2.), 8, mode='wrap'); gx, gy = (cv2.Sobel(H, cv2.CV_32F, *d, ksize=3)[8:-8, 8:-8] for d in ((1, 0), (0, 1))); L = np.clip(1.0 + (gx * .5 + gy * .8) * .42, .74, 1.2); a = s.img * (.74 + .28 * h)[..., None] * L[..., None]
        b = Bolt(s.w, s.h, None, sy=s.sy); g = b.g
        def one(g):
            for P in s.st:
                n = len(P); A = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)) / 2; sg = 1 if A > 0 else -1; E = []
                for i in range(n):
                    (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0); E.append(((x0 - (y1 - y0) / l * inset * sg, y0 + (x1 - x0) / l * inset * sg), ((x1 - x0) / l, (y1 - y0) / l)))
                Q = []
                for i in range(n):
                    (p, u), (q, v) = E[i - 1], E[i]; c = u[0] * v[1] - u[1] * v[0]
                    if abs(c) < 1e-6: Q.append(q); continue
                    t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / c; Q.append((p[0] + u[0] * t, p[1] + u[1] * t))
                for dx, dy, c, w in ((.9, 1.2, (0, 0, 0, .34), 2.2), (0, 0, hx('#fff7e4'), 1.9)): g.save(); g.translate(dx, dy); poly(g, Q); g.set_dash([5.4, 5.4]); g.set_line_cap(C.LINE_CAP_ROUND); g.set_line_width(w); g.set_source_rgba(*c); g.stroke(); g.restore()
        b.rep(one); q = b.arr().astype(np.float32); al = q[..., 3:] / 255; a = a * (1 - al) + q[..., :3]; return np.clip(a, 0, 255).astype(np.uint8)
def star(q, x, y, u, pts, core, sq, tri): # 俄亥俄之星：九宫格，四边是四拼三角
    for i in range(3):
        for j in range(3):
            X, Y = x + i * u, y + j * u; c = (X + u / 2, Y + u / 2); A = [(X, Y), (X + u, Y), (X + u, Y + u), (X, Y + u)]
            if (i + j) % 2 == 0: q.patch(A, core if (i, j) == (1, 1) else sq)
            else:
                for k in range(4): q.patch([A[k], A[(k + 1) % 4], c], pts if (k % 2) == (1 if j != 1 else 0) else tri)
def field():
    u, s = 84, 36; B = u * 3 + s; q = Quilt(B * 2, B * 2)
    for i, j, p, c, sq, t in ((0, 0, ('red', 'dot'), ('gold', 'sprig'), ('cream', 'sprig'), ('cream', 'pin')), (1, 0, ('navy', 'dot'), ('rust', 'dot'), ('cream', 'leafy'), ('cream', 'sprig')), (0, 1, ('teal', 'leafy'), ('red', 'sprig'), ('cream', 'sprig'), ('cream', 'leafy')), (1, 1, ('rust', 'check'), ('navy', 'sprig'), ('cream', 'pin'), ('cream', 'sprig'))): star(q, i * B + s, j * B + s, u, p, c, sq, t)
    for i in range(2):
        for j in range(2): x, y = i * B, j * B; q.patch([(x, y), (x + s, y), (x + s, y + s), (x, y + s)], ('gold', 'check')); q.patch([(x + s, y), (x + B, y), (x + B, y + s), (x + s, y + s)], ('navy', 'pin')); q.patch([(x, y + s), (x + s, y + s), (x + s, y + B), (x, y + B)], ('navy', 'pin'))
    return q.done()
def geese(): # 雁阵：一只接一只的三角，朝着一个方向飞
    u, H, e = 72, 144, 22; n = 12; q = Quilt(u * n, H + e * 2, False); K = [('red', 'dot'), ('teal', 'leafy'), ('gold', 'sprig'), ('navy', 'sprig'), ('rust', 'check'), ('sage', 'leafy')]; w = u * n
    for i in range(n): x = i * u; q.patch([(x, e + H / 2), (x + u, e), (x + u, e + H)], K[i % 6]); q.patch([(x, e), (x + u, e), (x, e + H / 2)], ('cream', 'sprig' if i % 2 else 'pin')); q.patch([(x, e + H / 2), (x + u, e + H), (x, e + H)], ('cream', 'pin' if i % 2 else 'leafy'))
    for y in (0, H + e): q.patch([(-4, y), (w + 4, y), (w + 4, y + e), (-4, y + e)], ('navy', 'pin'))
    return q.done(8)
if __name__ == '__main__':
    a = field(); save(a, OUT + 'cloth.webp', 82); d = geese(); save(d, OUT + 'band.webp', 82); w = d.shape[1]; c = np.tile(a, (2, 3, 1))[:, :w]; c = np.vstack([c[:620], d]); cv2.imwrite(TMP + '/usa.png', cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2BGR))
