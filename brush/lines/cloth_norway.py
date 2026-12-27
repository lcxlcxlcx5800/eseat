# 挪威：塞尔布毛衣。一针一针织出来的八角星，底边一圈驯鹿和杉树
from here import *
from weave import *
OUT = ART + 'norway/'
R = random.Random(9); W, H = 24, 21 # 一针多大
COL = {'n': '#1f2f55', 'w': '#f3ecd9', 'r': '#b3282e', 'd': '#152140'}
def shade(c, k): r, g, b, _ = hx(c); return tuple(min(1, max(0, v * k)) for v in (r, g, b)) + (1,)
def stitch(g, x, y, c): # 一针：两股毛线拧成的V
    k = R.uniform(.93, 1.06); hh = H * 1.5
    for d in (-1, 1):
        g.save(); g.translate(x + W / 2, y + H * 1.12); g.scale(d, 1)
        g.move_to(.4, 0); g.curve_to(W * .10, -hh * .34, W * .06, -hh * .62, W * .20, -hh * .92); g.curve_to(W * .30, -hh * 1.04, W * .52, -hh * .98, W * .50, -hh * .80); g.curve_to(W * .48, -hh * .52, W * .40, -hh * .26, .4, 0); g.close_path()
        q = C.LinearGradient(0, -hh * .5, W * .5, -hh * .3); q.add_color_stop_rgba(0, *shade(c, .60 * k)); q.add_color_stop_rgba(.42, *shade(c, 1.10 * k)); q.add_color_stop_rgba(.7, *shade(c, 1.02 * k)); q.add_color_stop_rgba(1, *shade(c, .56 * k)); g.set_source(q); g.fill_preserve(); g.set_source_rgba(*shade(c, .40)[:3], .8); g.set_line_width(1.1); g.stroke_preserve(); g.clip()
        for i in range(5): t = -hh * (.14 + i * .19) + R.uniform(-1, 1); g.move_to(0, t + 5); g.curve_to(W * .2, t + 2, W * .3, t - 3, W * .56, t - 9); g.set_source_rgba(*shade(c, .72)[:3], .55); g.set_line_width(1.2); g.stroke()
        for i in range(3): g.move_to(R.uniform(0, W * .5), -R.uniform(0, hh)); g.rel_line_to(R.uniform(-4, 4), R.uniform(-6, 6)); g.set_source_rgba(*shade(c, 1.35)[:3], .35); g.set_line_width(.8); g.stroke()
        g.restore()
def knit(M): # M：一行行的字母，上下左右都接
    h, w = len(M), len(M[0]); b = Bolt(w * W, h * H, COL['d'], sx=False, sy=False)
    for j in range(h):
        for i in range(w): b.g.rectangle(i * W, j * H, W + .5, H + .5); b.g.set_source_rgba(*shade(COL[M[j][i]], .42)); b.g.fill()
    for j in range(-2, h + 2):
        for i in range(w): stitch(b.g, i * W, j * H, COL[M[j % h][i]])
    a = b.arr(); n = noise(a.shape[0], a.shape[1], 18, 3)[..., None]; a = a.astype(np.float32); a[..., :3] *= .94 + .12 * n; return np.clip(a, 0, 255).astype(np.uint8)
def star(M, cx, cy, n, m, c, gap=1): # 八角星：八片叶子，每片一边直一边斜
    for u in range(n):
        for v in range(m):
            for a, b in ((u + gap, u + v + gap), ):
                for x, y in ((a, b), (b, a)):
                    if x == y and v == 0 and False: continue
                    for sx in (-1, 1):
                        for sy in (-1, 1): M[(cy + sy * y) % len(M)][(cx + sx * x) % len(M[0])] = c
def field():
    N = 28; M = [['n'] * N for _ in range(N)]; c = N // 2
    for y in range(N):
        for x in range(N):
            dx, dy = abs((x - c + N // 2) % N - N // 2), abs((y - c + N // 2) % N - N // 2); ex, ey = N // 2 - dx, N // 2 - dy
            if (dx + dy) == 14 and ex + ey > 5: M[y][x] = 'w'
            if (dx + dy) == 12 and dx and dy and dx % 2 == 0: M[y][x] = 'w'
            if ex + ey <= 3: M[y][x] = 'r'
            if ex + ey == 0 or (ex + ey == 5 and False): M[y][x] = 'w'
    star(M, c, c, 4, 5, 'w'); 
    for k in range(1, 5): # 叶子中间让出一道缝
        for sx in (-1, 1):
            for sy in (-1, 1): M[c + sy * k][c + sx * k] = 'n'
    M[c][c] = 'r'; return M
DEER = """.#.#...#..........
.#.#..##..........
.##..##...........
..##.#............
...###............
..####............
.#####............
######............
....###...........
....####........#.
....#############.
.....###########..
.....###########..
.....##.....####..
.....#.#.....#.##.
.....#..#....#..#.
.....#..#....#..#.""".split('\n')
TREE = """....#....
...###...
....#....
...###...
..#####..
....#....
..#####..
.#######.
....#....
.#######.
#########
....#....
....#....""".split('\n')
def border():
    w = 66; M = []; row = lambda s: M.append((list(s) * w)[:w]); row('w'); row('nw'); row('w'); row('r'); body = [['r'] * w for _ in range(19)]
    def stamp(P, x, y, c, fl=False):
        for j, l in enumerate(P):
            for i, q in enumerate(l[::-1] if fl else l):
                if q == '#': body[y + j][(x + i) % w] = c
    stamp(DEER, 1, 1, 'w'); stamp(TREE, 22, 5, 'n'); stamp(DEER, 34, 1, 'w', True); stamp(TREE, 55, 5, 'n')
    for x, y in ((26, 2), (59, 2), (12, 4), (40, 4)): body[y][x % w] = 'w'; [body[y + b].__setitem__((x + a) % w, 'w') for a, b in ((-1, 0), (1, 0), (0, -1), (0, 1))]
    M += body; row('r'); row('w'); row('wn'); row('w'); return M
if __name__ == '__main__':
    half = lambda a: cv2.resize(a, None, fx=.7, fy=.7, interpolation=cv2.INTER_AREA); a = half(knit(field())); save(a, OUT + 'cloth.webp', 80); d = half(knit(border())); save(d, OUT + 'band.webp', 78); w = d.shape[1]; c = np.tile(a, (2, 4, 1))[:, :w]; c = np.vstack([c[:430], d]); cv2.imwrite(TMP + '/norway.png', cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2BGR))
