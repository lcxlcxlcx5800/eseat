# 中国：唐锦。联珠圈里开宝相花，颜色一层一层叠晕；边子是敦煌窟里的“一整二破”团花
from here import *
from weave import *
OUT = ART + 'china/'
WH, INK, GOLD, GD = '#f3e8cf', '#2c1c18', '#d8ab4f', '#7d5420'
RED = ['#f3e8cf', '#e9b795', '#cf6a49', '#a93a27', '#6f1f1a']; GRN = ['#f3e8cf', '#b9d6b4', '#6fb091', '#2f7d68', '#174a44']; BLU = ['#f3e8cf', '#a9c9dc', '#5b93bd', '#27598f', '#152f5c']; OCH = ['#f3e8cf', '#efd08a', '#d8ab4f', '#a87328', '#5f3a15']
def petal(L, W, kind=0): # 从原点朝上的一瓣。0如意云头 1莲瓣 2三裂
    if kind == 1: H = [(-W * .52, -L * .24), (-W * .98, -L * .58), (-W * .50, -L * .86)]
    elif kind == 2: H = [(-W * .42, -L * .16), (-W * .74, -L * .36), (-W * 1.04, -L * .62), (-W * .66, -L * .80), (-W * .40, -L * .78), (-W * .30, -L * .92)]
    else: H = [(-W * .36, -L * .14), (-W * .80, -L * .40), (-W * 1.02, -L * .68), (-W * .78, -L * .90), (-W * .40, -L * .90), (-W * .22, -L * .82)]
    return [(0, 0)] + H + [(0, -L)] + [(-x, y) for x, y in H[::-1]]
def yun(g, L, W, C5, kind=0, steps=(1, .90, .72, .52, .30), line=INK, lw=2.2): # 叠晕：一层套一层，越往里越深
    for i, k in enumerate(steps):
        P = petal(L * k, W * k, kind); y = -L * (1 - k) * .42; path(g, [(a, b + y) for a, b in P], True, .8 if kind != 1 else .7); ink(g, C5[i], lw if i == 0 else 0, line)
def ring(g, r0, r1, c, e=None, w=2): g.new_sub_path(); g.arc(0, 0, r0, 0, 2 * math.pi); g.close_path(); g.new_sub_path(); g.arc_negative(0, 0, r1, 2 * math.pi, 0); g.close_path(); g.set_fill_rule(C.FILL_RULE_EVEN_ODD); ink(g, c, w if e else 0, e); g.set_fill_rule(C.FILL_RULE_WINDING)
def disc(g, r, c, w=0, e=None): g.new_sub_path(); g.arc(0, 0, r, 0, 2 * math.pi); g.close_path(); ink(g, c, w, e)
def around(g, n, f, a0=0):
    for i in range(n): g.save(); g.rotate(a0 + i * 2 * math.pi / n); f(i); g.restore()
def pearls(g, r, n, s, a0=0):
    around(g, n, lambda i: (g.translate(0, -r), disc(g, s, WH, s * .16, INK), g.translate(-s * .22, -s * .24), disc(g, s * .30, '#ffffff')), a0)
def bloom(g, R, A=RED, B=GRN, D=BLU, n=8): # 宝相花
    around(g, n, lambda i: yun(g, R * .98, R * .335, B, 0), math.pi / n)
    around(g, n, lambda i: yun(g, R * .80, R * .265, A, 2), 0)
    around(g, n, lambda i: yun(g, R * .56, R * .165, D, 1), math.pi / n)
    disc(g, R * .30, GOLD, R * .012, GD); around(g, n, lambda i: yun(g, R * .29, R * .095, OCH, 1), 0); disc(g, R * .125, A[3], R * .012, INK); disc(g, R * .085, GOLD, R * .008, GD); around(g, 6, lambda i: (g.translate(0, -R * .05), disc(g, R * .013, INK)))
def shi(g, R): # 圈外的十样花：四瓣大的，四瓣小的
    around(g, 4, lambda i: yun(g, R * .98, R * .36, BLU, 0)); around(g, 4, lambda i: yun(g, R * .72, R * .26, OCH, 2), math.pi / 4); around(g, 4, lambda i: yun(g, R * .50, R * .19, GRN, 1)); disc(g, R * .19, RED[3], R * .02, INK); disc(g, R * .12, GOLD, R * .014, GD)
def field():
    N = 640; b = Bolt(N, N, '#8c2b22'); g = b.g; M = N / 2; R = 214
    def round_(g, x, y, k):
        g.save(); g.translate(x, y); disc(g, R + 9, GOLD, 3, INK); disc(g, R, '#2b5c8f' if k else '#2f7d68', 3, INK); pearls(g, R - 21, 28, 15.5); ring(g, R - 41, R - 48, GOLD, INK, 2); disc(g, R - 48, '#1d3a66' if k else '#5f1d1a', 2.4, INK); g.rotate(math.pi / 8 * 0)
        bloom(g, R - 54, *((RED, GRN, BLU) if k else (BLU, OCH, RED))); g.restore()
    def one(g):
        for i in range(16):
            for j in range(16): x, y = (i + .5 * (j % 2)) * 40, j * 40; g.save(); g.translate(x, y); g.rotate(.785); g.rectangle(-4, -4, 8, 8); ink(g, '#a8412e'); g.restore()
        round_(g, 0, 0, True); round_(g, M, M, False)
        for x, y in ((M, 0), (0, M)): g.save(); g.translate(x, y); shi(g, 104); g.restore()
    b.rep(one); a = b.arr(); return old(cloth(a, 4, .15, twill=1, fuzz=.06), 3)
def old(a, s): # 旧了：深一块浅一块，磨白的线头
    h, w = a.shape[:2]; n = noise(h, w, 8, s) * .6 + noise(h, w, 21, s + 1) * .4; f = noise(h, w, 128, s + 2); f = (f > .80) * (n > .5); q = a.astype(np.float32); q[..., :3] *= (.90 + .20 * n)[..., None]; q[..., :3] = q[..., :3] * (1 - .16 * f[..., None]) + np.float32([226, 205, 170]) * .16 * f[..., None]; return np.clip(q, 0, 255).astype(np.uint8)
def band():
    n, u, H = 6, 232, 268; W = n * u; b = Bolt(W, H, '#1f3f6b', sy=False); m = H / 2; e = 40
    def one(g):
        g.save(); g.rectangle(-u, e, W + 2 * u, H - 2 * e); g.clip()
        for i in range(n):
            for y, q in ((e, 1), (H - e, 1)): g.save(); g.translate(i * u, y); disc(g, 88, GOLD, 2.4, INK); disc(g, 84, '#7a251e', 2, INK); bloom(g, 80, BLU, OCH, GRN); g.restore()
            for dy in (-1, 1): g.save(); g.translate(i * u, m); g.rotate(math.pi / 2 * dy); g.restore()
            g.save(); g.translate((i + .5) * u, m); disc(g, 92, GOLD, 2.4, INK); disc(g, 88, '#1b5a50' if i % 2 else '#7a251e', 2, INK); bloom(g, 84, *((RED, BLU, OCH) if i % 2 else (GRN, RED, BLU))); g.restore()
        g.restore()
        for y0 in (0, H - e): # 上下两道联珠
            g.rectangle(0, y0, W, e); ink(g, '#8c2b22'); g.rectangle(0, y0 + 3, W, 4); g.rectangle(0, y0 + e - 7, W, 4); ink(g, GOLD)
            for i in range(n * 8): g.save(); g.translate((i + .5) * u / 8, y0 + e / 2); disc(g, 9.6, WH, 1.6, INK); g.translate(-2, -2.4); disc(g, 3, '#ffffff'); g.restore()
            for y in (y0, y0 + e): g.rectangle(0, y - 1.4, W, 2.8); ink(g, INK)
    b.rep(one); return old(cloth(b.arr(), 4, .15, twill=1, fuzz=.06), 7)
if __name__ == '__main__':
    a = field(); save(a, OUT + 'cloth.webp', 82); d = band(); save(d, OUT + 'band.webp', 82); w = d.shape[1]; c = np.tile(a, (2, 3, 1))[:, :w]; c = np.vstack([c[:700], d]); cv2.imwrite(TMP + '/china.png', cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2BGR))
