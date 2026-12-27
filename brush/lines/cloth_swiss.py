# 瑞士：雪绒花布。山里人穿的那种蓝布衫：细条，雪绒花，几朵小红花
from here import *
from weave import *
OUT = ART + 'swiss/'
R = random.Random(5)
def edel(g, x, y, r, a0=0): # 一朵雪绒花：两层毛茸茸的苞片，中间一簇小黄球
    g.save(); g.translate(x, y); g.rotate(a0)
    for ring, (n, L, W, off) in enumerate(((7, 1.0, .19, 0), (6, .74, .17, .3))):
        for i in range(n):
            q = R.uniform(.86, 1.08); g.save(); g.rotate(i * 2 * math.pi / n + off + R.uniform(-.09, .09)); leaf(g, r * L * q, r * W, .46); ink(g, '#fffdf4' if ring else '#eef2f3', r * .020, '#27518c')
            g.move_to(0, -r * .2); g.curve_to(r * .02, -r * .4, -r * .02, -r * .55, 0, -r * L * q * .82); ink(g, None, r * .022, '#9db7d3')
            for k in (-1, 1): g.move_to(k * r * .05, -r * .28); g.curve_to(k * r * .08, -r * .42, k * r * .06, -r * .52, k * r * .02, -r * L * q * .66); ink(g, None, r * .014, '#bccfe0')
            g.restore()
    for i in range(7):
        a = i * 2 * math.pi / 6; d = 0 if i == 6 else r * .155; g.arc(math.cos(a) * d, math.sin(a) * d, r * .088, 0, 7); ink(g, '#f2b632', r * .018, '#8a5a12'); g.arc(math.cos(a) * d - r * .02, math.sin(a) * d - r * .025, r * .03, 0, 7); ink(g, '#fce7a0')
    g.restore()
def rose(g, x, y, r, a=0): # 高山杜鹃：三朵小红铃
    g.save(); g.translate(x, y); g.rotate(a)
    for k in (-1, 0, 1):
        g.save(); g.rotate(k * .78); g.move_to(0, 0); g.line_to(0, -r * .62); ink(g, None, r * .07, '#2f6b43'); g.translate(0, -r * .62)
        g.move_to(-r * .13, 0); g.curve_to(-r * .30, -r * .22, -r * .26, -r * .42, -r * .36, -r * .56); g.line_to(-r * .15, -r * .47); g.line_to(0, -r * .62); g.line_to(r * .15, -r * .47); g.line_to(r * .36, -r * .56); g.curve_to(r * .26, -r * .42, r * .30, -r * .22, r * .13, 0); g.close_path(); ink(g, '#d62f36', r * .035, '#7c1626')
        g.move_to(-r * .08, -r * .12); g.curve_to(-r * .14, -r * .26, -r * .12, -r * .34, -r * .15, -r * .42); ink(g, None, r * .045, '#f28a80'); g.restore()
    for k in (-1, 1): g.save(); g.rotate(k * 1.75); leaf(g, r * .72, r * .17); ink(g, '#3f8a55', r * .03, '#1c4a35'); g.move_to(0, 0); g.line_to(0, -r * .55); ink(g, None, r * .025, '#8cc08a'); g.restore()
    g.restore()
def stem(g, pts, r): path(g, pts, False); ink(g, None, r * .055, '#2f6b43')
def sprig(g, x, y, fl):
    g.save(); g.translate(x, y); g.scale(fl, 1); r = 92
    for P in ([(0, 40), (7, 110), (0, 196)], [(-84, 92), (-60, 140), (0, 176)], [(86, 78), (62, 134), (2, 168)]): path(g, P, False); ink(g, None, 5.6, '#1d5240'); path(g, P, False); ink(g, None, 2.6, '#5b9a68')
    for px, py, a, L, W in ((-3, 176, -2.05, 74, 12), (4, 172, 2.0, 78, 12), (5, 120, -.98, 62, 10), (6, 126, 1.02, 60, 10), (-44, 150, -1.7, 44, 8), (48, 146, 1.75, 44, 8), (0, 192, 3.5, 40, 8), (0, 192, 2.75, 36, 7)): g.save(); g.translate(px, py); g.rotate(a); leaf(g, L, W); ink(g, '#4f9161', 2.2, '#173f36'); g.move_to(0, -2); g.line_to(0, -L * .82); ink(g, None, 1.5, '#a9d0a0'); g.restore()
    rose(g, -84, 104, 66, -.62); rose(g, 86, 90, 66, .60); edel(g, 0, 0, r, .1 * fl); g.restore()
def swiss():
    N = 576; b = Bolt(N, N, '#2f5f9e'); g = b.g
    for i in range(24): # 细条：深一道，浅一道，中间一道白点线
        x = (i + .5) * N / 24
        if i % 3 == 0: g.rectangle(x - 7, 0, 14, N); ink(g, '#285390')
        elif i % 3 == 1: [(g.rectangle(x - 1.3, j * 18 + 4, 2.6, 9), ink(g, hx('#cfdff0', .62))) for j in range(32)]
    def one(g):
        sprig(g, 144, 128, 1); sprig(g, 144 + N / 2, 128 + N / 2, -1)
        for x, y in ((144 + N / 2, 128 - 62), (144, 128 + N / 2 - 62), (306, 250), (306 - N / 2, 250 + N / 2)):
            for i in range(5): g.save(); g.translate(x, y); g.rotate(i * 1.2566 + .2); leaf(g, 19, 9, .55); ink(g, '#fffdf4', 1.6, '#1f4781'); g.restore()
            g.arc(x, y, 4.4, 0, 7); ink(g, '#f2b632', 1, '#8a5a12')
    R.seed(5); st = R.getstate()
    for i in (-1, 0, 1):
        for j in (-1, 0, 1): R.setstate(st); g.save(); g.translate(i * N, j * N); one(g); g.restore()
    return cloth(b.arr(), 4, .15, fuzz=.06)
# 剪纸：赶牛上山。黑纸剪的牛、牧人、杉树、木屋，白的地方是剪掉的
K, P_ = '#17191f', '#fbf6e6'
def cow(g, x, y, s, fl=1, spots=0, crown=True, step=0):
    g.save(); g.translate(x, y); g.scale(s * fl, s)
    for L in ([(30, -30), (33, -18), (27 + step, -8), (27 + step, 0), (34 + step, 0), (36 + step, -9), (41, -20), (42, -30)], [(-30, -34), (-34 - step, -18), (-41 - step, -8), (-45 - step, -1), (-38 - step, 0), (-33 - step, -8), (-26, -18), (-22, -30)]): path(g, L, True, .35); ink(g, K)
    path(g, [(-63, -41), (-71, -45), (-70, -52), (-63, -60), (-57, -69), (-47, -68), (-36, -69), (-24, -71), (0, -67), (22, -67), (36, -70), (47, -66), (51, -58), (51, -44), (47, -31), (49, -18), (47, -8), (48, 0), (41, 0), (41, -10), (40, -18), (36, -29), (31, -31), (29, -24), (22, -23), (18, -30), (0, -28), (-14, -30), (-18, -22), (-18, -8), (-17, 0), (-24, 0), (-25, -10), (-27, -24), (-33, -33), (-40, -40), (-50, -43), (-57, -39)], True, .42); ink(g, K)
    path(g, [(50, -61), (57, -52), (57, -36), (54, -24), (58, -17), (54, -13), (50, -19), (52, -36), (51, -50)], True, .5); ink(g, K)
    for d in (0, 5): g.move_to(-55 + d, -67); g.curve_to(-60 + d, -72, -61 + d, -78, -57 + d, -82); ink(g, None, 2.6, K)
    path(g, [(-50, -66), (-42, -72), (-38, -67), (-46, -63)], True, .5); ink(g, K)
    for q in ([[(-14, -64), (2, -61), (4, -48), (-8, -42), (-18, -50)], [(20, -62), (34, -62), (36, -50), (26, -44), (18, -52)]], [[(-20, -62), (-8, -58), (-10, -46), (-22, -46)], [(4, -44), (18, -46), (24, -36), (10, -32)], [(30, -62), (44, -58), (40, -46), (30, -50)]], [[(-4, -62), (24, -61), (28, -44), (10, -36), (-10, -44)]])[spots % 3]: path(g, q, True, .6); ink(g, P_)
    g.arc(-61, -55, 1.5, 0, 7); ink(g, P_)
    g.move_to(-46, -64); g.curve_to(-44, -56, -42, -48, -37, -42); ink(g, None, 4.4, P_); g.move_to(-46, -64); g.curve_to(-44, -56, -42, -48, -37, -42); ink(g, None, 2.0, '#c22a30')
    poly(g, [(-43, -41), (-35, -41), (-32, -29), (-46, -29)]); ink(g, P_, 5, P_); poly(g, [(-43, -41), (-35, -41), (-32, -29), (-46, -29)]); ink(g, '#d99a1e', 1.6, K); g.arc(-39, -27, 2, 0, 7); ink(g, K)
    if crown:
        for i, (a, b, r) in enumerate(((-61, -72, 5), (-55, -77, 6), (-48, -76, 5.4), (-58, -83, 5), (-51, -85, 4.6))): g.arc(a, b, r, 0, 7); ink(g, '#c22a30' if i % 2 == 0 else P_, 1.6, K)
    g.restore()
def fir(g, x, y, h, w, n=5):
    g.rectangle(x - 1.8, y - h * .12, 3.6, h * .12 + 1); ink(g, K)
    for i in range(n):
        t = i / n; b = y - h * (.08 + t * .78); ww = w * (1 - t * .86); hh = h * .30 * (1 - t * .25); P = [(x, b - hh)]; m = 5
        for j in range(m + 1): u = -1 + 2 * j / m; P += [(x + u * ww, b + abs(u) * 3.4), (x + (u + 1 / m) * ww, b - 5.5)] if j < m else [(x + ww, b + 3.4)]
        poly(g, P); ink(g, K)
        if i < n - 1: g.move_to(x, b - hh * .42); g.line_to(x - ww * .34, b - 7); g.move_to(x, b - hh * .42); g.line_to(x + ww * .34, b - 7); ink(g, None, 1.5, P_)
def man(g, x, y, s, fl=1, kid=False):
    g.save(); g.translate(x, y); g.scale(s * fl, s)
    path(g, [(-9, -44), (0, -48), (9, -44), (13, -26), (10, -20), (7, 0), (1, 0), (0, -16), (-4, 0), (-10, 0), (-9, -20), (-12, -26)], True, .3); ink(g, K); g.arc(0, -54, 6.4, 0, 7); ink(g, K); path(g, [(-13, -57), (-7, -59), (-6, -67), (6, -67), (7, -59), (13, -57), (0, -55)], True, .3); ink(g, K); g.move_to(6, -66); g.curve_to(9, -74, 14, -76, 16, -74); ink(g, None, 1.8, '#c22a30')
    g.move_to(-9, -40); g.line_to(-20, -32); ink(g, None, 4.6, K); g.move_to(-21, -52); g.line_to(-23, 0); ink(g, None, 2.2, K); poly(g, [(-7, -42), (7, -42), (8, -28), (-8, -28)]); ink(g, P_); g.move_to(-4, -42); g.line_to(-4, -28); g.move_to(4, -42); g.line_to(4, -28); ink(g, None, 2.4, '#c22a30')
    g.restore()
def hut(g, x, y, s):
    g.save(); g.translate(x, y); g.scale(s, s); poly(g, [(-40, 0), (-40, -34), (40, -34), (40, 0)]); ink(g, K); poly(g, [(-54, -30), (0, -66), (54, -30), (50, -24), (0, -57), (-50, -24)]); ink(g, K); poly(g, [(-40, -34), (0, -60), (40, -34)]); ink(g, K); g.rectangle(18, -64, 8, 16); ink(g, K)
    for a in (-26, 0, 26): g.rectangle(a - 6, -26, 12, 12); ink(g, '#f6c95a'); g.move_to(a, -26); g.line_to(a, -14); g.move_to(a - 6, -20); g.line_to(a + 6, -20); ink(g, None, 1.6, K)
    heart(g, 0, -43, 5.4); ink(g, '#c22a30'); [(g.move_to(-38, b), g.line_to(38, b)) for b in (-9, -30)]; ink(g, None, 1.3, P_)
    g.restore()
def band():
    W, H, y = 1536, 176, 136; b = Bolt(W, H, P_, sy=False)
    def one(g):
        path(g, [(0, y)] + [(i * W / 24, y - 2 + 2.4 * math.sin(i * math.pi / 2)) for i in range(1, 24)] + [(W, y), (W, y + 9), (0, y + 9)], True, .2); g.rectangle(0, y, W, 8); ink(g, K)
        for i in range(48): # 底下一圈花边：小半圆里剪一颗心
            x = (i + .5) * W / 48; g.arc(x, y + 7, 15.6, 0, math.pi); g.close_path(); ink(g, K); heart(g, x, y + 13, 5.2); ink(g, P_)
        for x in range(12, W, 24): # 草
            h = 7 + (x * 7919 % 9); g.move_to(x, y); g.line_to(x - 2.6, y - h); g.move_to(x + 4, y); g.line_to(x + 6, y - h * .7); ink(g, None, 1.6, K)
        cow(g, 172, y, 1.28, 1, 0); cow(g, 392, y, 1.18, 1, 1, False, 3); man(g, 68, y, 1.5); 
        fir(g, 500, y, 122, 34); fir(g, 548, y, 92, 27); hut(g, 654, y, 1.42); fir(g, 752, y, 106, 30); man(g, 818, y, 1.36); cow(g, 920, y, 1.24, 1, 2); cow(g, 1130, y, 1.06, 1, 0, False, 4)
        for i in range(5): x = 1216 + i * 22; g.rectangle(x - 2, y - 32, 4, 32); ink(g, K)
        for q in (-26, -14): g.rectangle(1208, y + q, 104, 3.2); ink(g, K)
        fir(g, 1360, y, 124, 36); fir(g, 1412, y, 84, 26); fir(g, 1462, y, 104, 30); fir(g, 1506, y, 62, 20, 4)
        for x, q, r in ((282, 34, 7), (296, 42, 5), (1022, 30, 7), (1036, 39, 5), (600, 36, 6)): g.move_to(x - r * 1.7, q - r * .7); g.curve_to(x - r * .8, q - r * 1.2, x - r * .2, q - r * .4, x, q); g.curve_to(x + r * .2, q - r * .4, x + r * .8, q - r * 1.2, x + r * 1.7, q - r * .7); ink(g, None, 2.2, K)
        for q in (5, 170): g.rectangle(0, q - 2.6, W, 5.2); ink(g, '#c22a30')
    b.rep(one); return cloth(b.arr(), 4, .09, fuzz=.03)
if __name__ == '__main__':
    a = swiss(); save(a, OUT + 'cloth.webp', 84); d = band(); save(d, OUT + 'band.webp', 86); c = np.tile(a, (2, 3, 1))[:, :1536]; c = np.vstack([c[:700], d]); cv2.imwrite(TMP + '/swiss.png', cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2BGR))
