# 葡萄牙：米尼奥的恋人手帕。白麻布，十字绣，一针一个小叉；底边绣着一路顺风，再钩一圈花边
from here import *
from weave import *
OUT = ART + 'portugal/'
R = random.Random(3); S = 10
COL = {'b': '#23479c', 'l': '#7ea3da', 'r': '#c22f2e', 'y': '#e7ad2f', 'g': '#3d7f4d'}
def linen(w, h): b = Bolt(w, h, '#f6f1e4'); a = b.arr(); n = noise(h, w, 12, 5)[..., None]; a = a.astype(np.float32); a[..., :3] *= .965 + .05 * n; return cloth(np.clip(a, 0, 255).astype(np.uint8), 3, .16, fuzz=.09, seed=4)
def sew(M, ly=True): # M：每格一个颜色字母，点是空着
    h, w = len(M), len(M[0]); base = linen(w * S, h * S).astype(np.float32); b = Bolt(w * S, h * S, None, sy=ly); g = b.g; cells = [(i, j, M[j][i], R.uniform(.92, 1.06), [R.uniform(-.5, .5) for _ in range(8)]) for j in range(h) for i in range(w) if M[j][i] in COL]
    def one(g):
        for i, j, c, k, q in cells: # 影子
            x, y = i * S + 1, j * S + 1.6; g.move_to(x + 1, y + 1); g.line_to(x + S - 1, y + S - 1); g.move_to(x + S - 1, y + 1); g.line_to(x + 1, y + S - 1)
        g.set_line_cap(C.LINE_CAP_ROUND); g.set_line_width(4.2); g.set_source_rgba(.16, .12, .10, .30); g.stroke()
        for i, j, c, k, q in cells:
            x, y = i * S, j * S; v = hx(COL[c])[:3]
            for n, (a, d) in enumerate((((.9, .9), (S - .9, S - .9)), ((S - .9, .9), (.9, S - .9)))):
                p = [x + a[0] + q[n * 4], y + a[1] + q[n * 4 + 1], x + d[0] + q[n * 4 + 2], y + d[1] + q[n * 4 + 3]]; z = k * (.80 if n == 0 else 1.0)
                for wd, m in ((3.9, .66), (3.0, 1.), (1.1, 1.34)): g.move_to(*p[:2]); g.line_to(*p[2:]); g.set_line_width(wd); g.set_source_rgba(*(min(1, t * z * m) for t in v)); g.stroke()
    b.rep(one); q = b.arr().astype(np.float32); al = q[..., 3:] / 255; base[..., :3] = base[..., :3] * (1 - al) + q[..., :3]; return np.clip(base, 0, 255).astype(np.uint8)
def grid(w, h): return [['.'] * w for _ in range(h)]
def put(M, P, x, y, fl=False, sub={}):
    for j, l in enumerate(P):
        for i, q in enumerate(l[::-1] if fl else l):
            if q != '.' : M[(y + j) % len(M)][(x + i) % len(M[0])] = sub.get(q, q)
HEART = """..rrrr...rrrr..
.rrrrrr.rrrrrr.
rrrrrrrrrrrrrrr
rrrrrrryrrrrrrr
rrrrrryyyrrrrrr
rrrrryylyyrrrrr
rrrrrryyyrrrrrr
.rrrrrryrrrrrr.
..rrrrrgrrrrr..
...rrrggrrrr...
....rrrggrr....
.....rrgrr.....
......rrr......
.......r.......""".split('\n')
POT = """....b.....b....
...bbb...bbb...
..bbybb.bbybb..
...bbb...bbb...
....g.bbb.g....
.gg.gbbbbbg.gg.
..ggbbbybbbgg..
...ggbbbbbgg...
.....gbbbg.....
......ggg......
......ggg......""".split('\n')
BIRD = """.......bbb....
......bbbbb...
......bybbbyy.
.b....bbbbb...
.bb..bbbbbb...
..bblllbbbbb..
bbbllylllbbb..
.bblllylllbb..
...bblllbbb...
.....bbbbb....
......y.y.....
.....yy.yy....""".split('\n')
TWIG = """...r...
..rrr..
.rryrr.
..rrr..
...g...
.g.g.g.
.gg.gg.
..ggg..
...g...
...g...
..ggg..
.g.g.g.
...g...""".split('\n')
STAR = """..b..
.bbb.
bbybb
.bbb.
..b..""".split('\n')
F = {'B': 'bbbb. b...b b...b bbbb. b...b b...b bbbb.', 'O': '.bbb. b...b b...b b...b b...b b...b .bbb.', 'A': '..b.. .b.b. b...b b...b bbbbb b...b b...b', 'V': 'b...b b...b b...b b...b b...b .b.b. ..b..', 'I': 'bbb .b. .b. .b. .b. .b. bbb', 'G': '.bbb. b...b b.... b.bbb b...b b...b .bbb.', 'E': 'bbbbb b.... b.... bbbb. b.... b.... bbbbb', 'M': 'b...b bb.bb b.b.b b.b.b b...b b...b b...b'}
def field():
    N = 60; M = grid(N, N); h = N // 2
    for x, y, s in ((7, 13, {}), (7 + h, 13 + h, {'r': 'b', 'y': 'l'})): put(M, HEART, x, y, sub={k: v for k, v in s.items() if k == 'r'}); put(M, POT, x, y - 11, sub={'b': 'b', 'y': 'y'} if not s else {'b': 'r', 'y': 'y'})
    for x, y in ((h, 7), (0, 7 + h)): put(M, BIRD, x - 3, y + 2); put(M, BIRD, x + 17, y + 2, True); put(M, TWIG, x + 11, y - 1, sub={} if y < h else {'r': 'b'})
    for x, y in ((h + 12, 18 + 5), (12, 18 + 5 + h)): put(M, STAR, x, y, sub={'b': 'g'} if y < h else {'b': 'g'})
    return sew(M)
def band():
    W, H = 148, 25; M = grid(W, H)
    for x in range(W):
        M[0][x] = 'b'; M[H - 1][x] = 'b'
        if x % 4 < 1: M[2][x] = M[H - 3][x] = 'r'; 
        if x % 4 in (1, 3): M[3][x] = M[H - 4][x] = 'r'
        if x % 4 == 2: M[4][x] = M[H - 5][x] = 'r'; M[2][x] = M[H - 3][x] = 'y'
    x = 3; put(M, BIRD, x, 7); x += 17
    def word(t, x):
        for c in t: P = F[c].split(); put(M, P, x, 9); x += len(P[0]) + 1
        return x - 1
    x = word('BOA', x) + 3; put(M, [l for l in HEART], x, 6); x += 18; x = word('VIAGEM', x) + 3; put(M, BIRD, x, 7, True); x += 17; put(M, TWIG, x, 6); x += 9; put(M, [l for l in HEART], x, 6, sub={'r': 'b'}); x += 17; put(M, TWIG, x, 6, sub={'r': 'b'}); print('绣到', x + 7, '共', W)
    return sew(M, False)
def lace(): # 钩针花边：一个个小扇子，边上一圈小圈
    u, n, H = 132, 4, 104; b = Bolt(u * n, H, None, sy=False); g = b.g
    def strokes(g):
        for i in range(n):
            x = (i + .5) * u; y = 10
            for r in (24, 42, 62): g.new_sub_path(); g.arc(x, y, r, .06, math.pi - .06)
            for k in range(11): a = math.pi * (k + .5) / 11; g.move_to(x + math.cos(a) * 24, y + math.sin(a) * 24); g.line_to(x + math.cos(a) * 62, y + math.sin(a) * 62)
            for k in range(9): a = math.pi * (k + .5) / 9; g.new_sub_path(); g.arc(x + math.cos(a) * 70, y + math.sin(a) * 70, 7.4, 0, 6.3)
            for k in range(5): a = math.pi * (k + .5) / 5; g.move_to(x, y); g.line_to(x + math.cos(a) * 24, y + math.sin(a) * 24)
            g.new_sub_path(); g.arc(x - u / 2, y + 12, 8, 0, 6.3)
        g.move_to(-20, 5); g.line_to(u * n + 20, 5); g.move_to(-20, 13); g.line_to(u * n + 20, 13)
        for i in range(n * 11): g.move_to(i * 12, 5); g.line_to(i * 12, 13)
    def one(g):
        g.set_line_cap(C.LINE_CAP_ROUND)
        for dx, dy, w, c in ((1.4, 2.4, 6.2, (.08, .10, .22, .30)), (0, 0, 5.4, hx('#cfc8b4')), (0, 0, 3.9, hx('#fbf7ec')), (-.4, -.5, 1.3, hx('#ffffff'))): g.save(); g.translate(dx, dy); strokes(g); g.restore(); g.set_line_width(w); g.set_source_rgba(*c); g.stroke()
    b.rep(one); a = b.arr().astype(np.float32); al = np.maximum(a[..., 3:], 1) / 255; a[..., :3] = a[..., :3] / al; return np.clip(a, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    a = field(); save(a, OUT + 'cloth.webp', 82); d = band(); save(d, OUT + 'band.webp', 82); l = lace(); save(l, OUT + 'lace.webp', 88); w = d.shape[1]; c = np.tile(a, (2, 3, 1))[:, :w]; c = np.vstack([c[:740], d]); q = np.full((130, w, 3), 90, np.uint8); L = np.tile(l, (1, 3, 1))[:, :w]; z = L[..., 3:] / 255; q[:104] = q[:104] * (1 - z) + L[..., :3] * z; c = np.vstack([c[..., :3], q]); cv2.imwrite(TMP + '/portugal.png', cv2.cvtColor(c, cv2.COLOR_RGB2BGR))
