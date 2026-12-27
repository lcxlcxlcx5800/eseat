# 法国：普罗旺斯的印花棉布（indiennes）。向日葵黄的底，一颗颗佩斯利，底边一条宽花边
from here import *
from weave import *
OUT = ART + 'france/'
Y, YD, RED, RD, BL, BD, CR, GR, GD, LV, K = '#e6ab2c', '#c98a1c', '#bf3526', '#7f1d1f', '#2c4fa3', '#1a2f6e', '#fbf0cf', '#6f8a3c', '#3c5a2c', '#8a74c4', '#2a2144'
BO = [(0, 1.0), (-.60, .80), (-.88, .28), (-.74, -.34), (-.32, -.86), (.20, -1.14), (.62, -1.08), (.80, -.80), (.62, -.62), (.44, -.74), (.29, -.60), (.42, -.24), (.72, .12), (.82, .50), (.50, .88)]
def fl(g, x, y, r, n=6, c=RED, e=RD, m=CR, a=0, w=.42): # 小花
    g.save(); g.translate(x, y); g.rotate(a)
    for i in range(n): g.save(); g.rotate(i * 2 * math.pi / n); leaf(g, r, r * w, .62); ink(g, c, max(1, r * .07), e); g.restore()
    g.arc(0, 0, r * .30, 0, 7); ink(g, m, max(1, r * .06), e); g.arc(0, 0, r * .12, 0, 7); ink(g, e); g.restore()
def lf(g, x, y, a, L, W, c=GR, e=GD): g.save(); g.translate(x, y); g.rotate(a); leaf(g, L, W); ink(g, c, max(1, L * .045), e); g.move_to(0, -L * .1); g.line_to(0, -L * .8); ink(g, None, max(.8, L * .035), '#c3cf86'); g.restore()
def boteh(g, x, y, r, fx=1, a=0, A=(RED, RD, BL, BD)): # 佩斯利：外一圈，点子，里头一枝花
    f, e, f2, e2 = A; g.save(); g.translate(x, y); g.scale(fx, 1); g.rotate(a)
    for i in range(13): # 外面一圈小芒
        t = -2.5 + i * .385; q = (math.sin(t) * r * 1.02 - r * .04, -math.cos(t) * r * .98 + r * .10) if i < 13 else (0, 0)
    path(g, [(u * r * 1.13, v * r * 1.11) for u, v in BO], True, .55); ink(g, CR, r * .05, e); path(g, [(u * r, v * r) for u, v in BO], True, .55); ink(g, f, r * .045, e)
    P = [(u * r * .80, v * r * .80 + r * .055) for u, v in BO]; n = len(P)
    for i in range(n):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]
        if 6 <= i <= 9: continue
        for t in (.0, .5): g.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r * .040, 0, 7); ink(g, CR)
    path(g, [(u * r * .60 - r * .02, v * r * .60 + r * .12) for u, v in BO], True, .55); ink(g, f2, r * .04, CR)
    g.move_to(0, r * .62); g.curve_to(-r * .04, r * .3, -r * .10, 0, r * .02, -r * .36); ink(g, None, r * .035, '#c3cf86')
    for v, s in ((.36, -1), (.30, 1), (.02, -1), (-.04, 1)): lf(g, -r * .05, r * v, s * 1.0, r * .24, r * .07)
    fl(g, -r * .05, r * .16, r * .22, 6, Y, RD, RED); fl(g, 0, -r * .38, r * .13, 5, CR, e2, Y); g.restore()
def sun(g, x, y, r, a=0): # 向日葵
    g.save(); g.translate(x, y); g.rotate(a)
    for q, (n, L, c) in enumerate(((13, 1.0, '#e39a1f'), (13, .86, '#f6c943'))):
        for i in range(n): g.save(); g.rotate((i + q * .5) * 2 * math.pi / n); leaf(g, r * L, r * .155, .6); ink(g, c, r * .035, '#8a4a12'); g.restore()
    g.arc(0, 0, r * .40, 0, 7); ink(g, '#6b3518', r * .04, '#3a1a10')
    for i in range(46): t = i * 2.39996; d = r * .36 * math.sqrt(i / 46); g.arc(math.cos(t) * d, math.sin(t) * d, r * .026, 0, 7); ink(g, '#d18a35' if i % 3 else '#f0c25c')
    g.restore()
def lav(g, x, y, L, a): # 一枝薰衣草
    g.save(); g.translate(x, y); g.rotate(a); g.move_to(0, 0); g.line_to(0, -L); ink(g, None, L * .022, GR)
    for i in range(7):
        v = -L * (.42 + i * .088); s = L * .085 * (1 - i * .07)
        for d in (-1, 0, 1): g.save(); g.translate(0, v); g.rotate(d * .85); leaf(g, s * 1.5, s * .52, .6); ink(g, LV if (i + d) % 2 else '#b3a0e2', L * .008, '#4a3488'); g.restore()
    g.restore()
def field():
    N = 528; b = Bolt(N, N, Y); g = b.g; M = N / 2
    def one(g):
        for i in range(12): # 底上的小点子，排成斜格
            for j in range(12): x, y = (i + .5 * (j % 2)) * 44, j * 44; g.arc(x, y, 3.0, 0, 7); ink(g, RED if (i + j) % 3 == 0 else BL); [(g.arc(x + dx, y + dy, 1.7, 0, 7), ink(g, YD)) for dx, dy in ((9, 0), (-9, 0), (0, 9), (0, -9))]
        for x, y, f, A in ((132, 128, 1, (RED, RD, BL, BD)), (132 + M, 128 + M, -1, (RED, RD, BL, BD)), (132 + M, 128, -1, (BL, BD, RED, RD)), (132, 128 + M, 1, (BL, BD, RED, RD))):
            for k, a in ((-1, -2.35), (1, -1.55), (-1, 2.5)): pass
            g.move_to(x, y + 58); g.curve_to(x - 8 * f, y + 84, x - 30 * f, y + 92, x - 46 * f, y + 84); ink(g, None, 3, GD); g.move_to(x, y + 58); g.curve_to(x + 6 * f, y + 82, x + 24 * f, y + 92, x + 44 * f, y + 88); ink(g, None, 3, GD)
            for dx, dy, a in ((-20, 88, 2.2), (-34, 88, -.6), (18, 88, -2.2), (32, 90, .6)): lf(g, x + dx * f, y + dy, a * f, 25, 7)
            fl(g, x - 54 * f, y + 78, 17, 6, BL if A[0] == RED else RED, BD if A[0] == RED else RD, CR, .3); fl(g, x + 53 * f, y + 84, 15, 5, LV, '#4a3488', Y); boteh(g, x, y, 62, f, .12, A)
        for x, y, c, e in ((0, 0, RED, RD), (M, M, RED, RD), (M, 0, BL, BD), (0, M, BL, BD)):
            for k in range(4): lf(g, x, y, k * math.pi / 2 + .785, 27, 7)
            fl(g, x, y, 20, 8, c, e, Y, 0, .30)
    b.rep(one); return cloth(b.arr(), 4, .12, fuzz=.05)
def band():
    W, H = 1408, 256; b = Bolt(W, H, BL, sy=False); n = 4; u = W / n; m = H / 2 + 2
    def one(g):
        for i in range(44): # 底上撒小白点
            for j in range(5): g.arc((i + .5 * (j % 2)) * 32, 56 + j * 36, 2., 0, 7); ink(g, '#5b7cc8')
        P = [(x, m + 34 * math.sin(x / u * 2 * math.pi)) for x in range(-40, W + 60, 22)]; path(g, P, False); ink(g, None, 7, GD); path(g, P, False); ink(g, None, 3.4, '#9db45a')
        for i in range(n):
            x = i * u
            for t, a, L in ((.06, .5, 46), (.12, 2.5, 44), (.40, .8, 46), (.47, -2.9, 44), (.58, 2.4, 46), (.64, .3, 42), (.90, 2.7, 46), (.96, -.2, 42)): X = x + t * u; lf(g, X, m + 34 * math.sin(t * 2 * math.pi), a, L, 12)
            for t, a in ((.02, -.35), (.05, .15)): lav(g, x + t * u, m + 8, 92, a)
            for t, a in ((.52, math.pi - .3), (.49, math.pi + .2)): lav(g, x + t * u, m - 8, 92, a)
            sun(g, x + u * .25, m - 22, 56, i * .7); boteh(g, x + u * .745, m + 18, 54, 1 if i % 2 else -1, .1, (RED, RD, Y, RD)); fl(g, x + u * .38, m + 62, 20, 6, RED, RD, Y); fl(g, x + u * .88, m - 62, 20, 6, RED, RD, Y); fl(g, x + u * .60, m - 66, 14, 5, CR, BD, Y); fl(g, x + u * .10, m + 66, 14, 5, CR, BD, Y)
        for y, s in ((0, 1), (H, -1)): # 上下各一道花边
            g.rectangle(0, min(y, y + s * 26), W, 26); ink(g, RED); g.rectangle(0, min(y + s * 26, y + s * 31), W, 5); ink(g, CR)
            for i in range(44): X = (i + .5) * 32; g.arc(X, y + s * 31, 14, 0 if s > 0 else math.pi, math.pi if s > 0 else 2 * math.pi); g.close_path(); ink(g, Y, 2, BD); g.arc(X, y + s * 36, 3.4, 0, 7); ink(g, RED); fl(g, X, y + s * 13, 9, 5, CR, RD, Y, i)
    b.rep(one); return cloth(b.arr(), 4, .12, fuzz=.05)
if __name__ == '__main__':
    a = field(); save(a, OUT + 'cloth.webp', 80); d = band(); save(d, OUT + 'band.webp', 80); w = d.shape[1]; c = np.tile(a, (2, 3, 1))[:, :w]; c = np.vstack([c[:660], d]); cv2.imwrite(TMP + '/france.png', cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2BGR))
