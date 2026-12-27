# 长卷的底子：每条线三张，夜里、金色时刻、白天
from here import *
from weave import *
import sys
N = 560; A = ART
def base(c): return np.full((N, N, 3), [int(c[i:i+2], 16) for i in (1, 3, 5)], np.float32)
def mixc(a, c, m): return a * (1 - m[..., None]) + np.float32([int(c[i:i+2], 16) for i in (1, 3, 5)]) * m[..., None]
def fbm(n, s, o=4): t = np.zeros((N, N), np.float32); w = 0; [t.__iadd__(noise(N, N, n * 2 ** i, s + i) * .5 ** i) for i in range(o)]; return t / sum(.5 ** i for i in range(o))
def out(a, line, m, q=74): save(np.clip(a, 0, 255).astype(np.uint8), f'{A}{line}/p_{m}.webp', q)
def swiss(m, c, lo, hi): # 石版：石头上的砂目
    g = np.random.default_rng(1).random((N, N)).astype(np.float32); g = cv2.GaussianBlur(np.pad(g, 6, mode='wrap'), (0, 0), .8)[6:-6, 6:-6]; g = (g - g.mean()) / g.std(); b = fbm(3, 5); a = base(c); a = mixc(a, lo, np.clip((g - .5) * 2.4, 0, 1) * (.10 + .34 * b)); return mixc(a, hi, np.clip((-g - .7) * 2.4, 0, 1) * (.10 + .26 * (1 - b)))
def norway(m, c, lo, hi): # 木板：一道道木纹，两三个节疤
    Y, X = np.mgrid[0:N, 0:N].astype(np.float32); u = Y + 26 * (fbm(2, 11, 3) - .5); eye = np.zeros((N, N), np.float32); er = np.zeros((N, N), np.float32)
    for kx, ky, r in ((150, 170, 17), (430, 410, 13)):
        dx, dy = ((c - k + N / 2) % N - N / 2 for c, k in ((X, kx), (u, ky))); d = np.abs(dy); rr = r * np.exp(-(dx / 34) ** 2); t = np.where(d < rr, 0, d - rr * np.exp(-(d - rr) / 46)); u = u - dy + np.sign(dy) * t; q = np.hypot(dx / 1.9, dy); m = np.clip((r * .92 - q) / 3, 0, 1); eye = np.maximum(eye, m); er = np.where(m > 0, q, er)
    w = u * 2 * np.pi / N; v = .5 + .5 * np.sin(w * 28 + 5 * np.sin(w * 3) + 3 * np.sin(w * 7 + 1)); v = v * (1 - eye) + eye * (.62 + .38 * np.sin(er * 1.5)); f = cv2.resize(np.random.default_rng(4).random((N, 28)).astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC); a = base(c); a = mixc(a, lo, np.clip(v ** 5, 0, 1) * .34 + .10 * np.clip((f - .72) * 4, 0, 1)); return mixc(a, hi, np.clip((1 - v) ** 6, 0, 1) * .16)
def usa(m, c, lo, hi): # 丝网：一层平涂，细细的网眼
    Y, X = np.mgrid[0:N, 0:N]; h = ((X % 4 == 0) | (Y % 4 == 0)).astype(np.float32); b = fbm(4, 21); g = np.random.default_rng(2).random((N, N)).astype(np.float32); a = base(c); a = mixc(a, lo, h * .055 + .12 * np.clip((b - .5) * 3, 0, 1)); return mixc(a, hi, (g > .994).astype(np.float32) * .5 + .10 * np.clip((.45 - b) * 4, 0, 1))
def france(m, c, lo, hi): # 油画布：刮刀抹过，一笔压一笔
    r = random.Random(8); b = Bolt(N, N, c); g = b.g; L = []
    for i in range(1500): L.append((r.random() * N, r.random() * N, r.uniform(26, 58), r.uniform(7, 13), r.random(), r.uniform(-1, 1)))
    ht = np.zeros((N, N), np.float32); F = fbm(2, 31, 2) * 5
    for x, y, l, w, k, q in L:
        a = F[int(y), int(x)] + q * .25; col = [v * (1 - .55 * k) + t * .55 * k for v, t in zip(hx(c)[:3], hx(lo if q < 0 else hi)[:3])]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if not (-60 < x + ox < N + 60 and -60 < y + oy < N + 60): continue
                g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.set_line_cap(C.LINE_CAP_ROUND)
                for j in range(5): z = .90 + .20 * ((j * 37 + int(k * 97)) % 10) / 10; g.move_to(-l / 2 + (j * 13 % 5), (j - 2) * w / 5); g.line_to(l / 2 - (j * 7 % 6), (j - 2) * w / 5); g.set_line_width(w / 4); g.set_source_rgba(*(min(1, v * z) for v in col), .8); g.stroke()
                g.restore()
    a = b.arr()[..., :3].astype(np.float32); q = np.pad(a.mean(2), 4, mode='wrap'); gy = cv2.Sobel(q, cv2.CV_32F, 0, 1)[4:-4, 4:-4]; Y, X = np.mgrid[0:N, 0:N]; cv = np.sin(X * np.pi / 2.) * np.sin(Y * np.pi / 2.); return a * .42 + base(c) * .58 + np.clip(gy, -40, 40)[..., None] * .16 + cv[..., None] * 1.4
def china(m, c, lo, hi): # 泥墙：抹过的泥，麦草，细裂纹，掉色
    b, d, n = fbm(3, 41), fbm(6, 51), fbm(40, 61, 2); a = base(c); a = mixc(a, lo, np.clip((b - .48) * 2.6, 0, .55) * .6 + .16 * np.clip((n - .55) * 4, 0, 1)); a = mixc(a, hi, np.clip((d - .60) * 6, 0, 1) * np.clip((n - .35) * 3, 0, 1) * .30); r = random.Random(6); q = Bolt(N, N, None); g = q.g
    def one(g):
        r.seed(6)
        for i in range(150): x, y, t, l = r.random() * N, r.random() * N, r.random() * 3.14, r.uniform(6, 20); g.move_to(x, y); g.rel_line_to(math.cos(t) * l, math.sin(t) * l); g.set_line_width(r.uniform(.7, 1.6)); g.set_source_rgba(*hx(hi if i % 3 else lo, .42)); g.stroke()
        for i in range(9):
            x, y, t = r.random() * N, r.random() * N, r.random() * 6.28; g.move_to(x, y)
            for j in range(r.randint(8, 20)): t += r.uniform(-.7, .7); x += math.cos(t) * 9; y += math.sin(t) * 9; g.line_to(x, y)
            g.set_line_width(.9); g.set_source_rgba(*hx(lo, .8)); g.stroke()
    q.rep(one); z = q.arr().astype(np.float32); al = z[..., 3:] / 255; return a * (1 - al) + z[..., :3]
def portugal(m, c, lo, hi): # 瓷砖：四块一列，釉色深深浅浅，冰裂
    T = 140; Y, X = np.mgrid[0:N, 0:N]; r = np.random.default_rng(3).random((4, 4))[Y // T, X // T].astype(np.float32); u, v = X % T, Y % T; e = np.minimum(np.minimum(u, T - 1 - u), np.minimum(v, T - 1 - v)).astype(np.float32); a = base(c); a = mixc(a, lo, .10 * r + .08 * fbm(5, 71)); a = mixc(a, hi, np.clip(1 - np.hypot(u - 30, v - 26) / 60, 0, 1) * .22); r2 = np.random.default_rng(9); p = r2.random((210, 2)).astype(np.float32) * N; d1 = np.full((N, N), 1e6, np.float32); d2 = d1.copy()
    for x, y in p:
        dx = np.abs(X - x); dy = np.abs(Y - y); d = np.minimum(dx, N - dx) ** 2 + np.minimum(dy, N - dy) ** 2; nd1 = np.minimum(d1, d); d2 = np.minimum(d2, np.maximum(d1, d)); d1 = nd1
    a = mixc(a, lo, np.clip(1.2 - (np.sqrt(d2) - np.sqrt(d1)), 0, 1) * .16); a = mixc(a, hi, np.clip(1 - np.abs(e - 4) / 2, 0, 1) * .5); return mixc(a, lo, np.clip(2.2 - e, 0, 1) * .8)
P = {'swiss': (swiss, ('#17306a', '#0b1a44', '#3f68ab'), ('#f6dba6', '#e2946a', '#fff3d4'), ('#f8f0dc', '#9fc0d6', '#fffdf4')), 'norway': (norway, ('#1c2f4a', '#0d1828', '#3d5f80'), ('#e3aa78', '#9c5230', '#f6d3a4'), ('#ead9b8', '#b58d5c', '#faf0d8')), 'usa': (usa, ('#1c3a58', '#0f2338', '#3b6b86'), ('#efbf6c', '#d98436', '#fbe3ac'), ('#f1e4c3', '#d9b987', '#fffaf0')), 'france': (france, ('#26387c', '#152050', '#5577c4'), ('#ecbf55', '#d98a2c', '#fae79c'), ('#ece7cf', '#b9c9c4', '#fffbe8')), 'china': (china, ('#22426b', '#13263f', '#4f7fa8'), ('#b8623c', '#7d3423', '#e0a070'), ('#d3b083', '#a57a4e', '#f1dcb4')), 'portugal': (portugal, ('#234a9e', '#122a68', '#6f97dd'), ('#f7e4ac', '#d69a2c', '#fffbe6'), ('#f5f4ee', '#7f9fd0', '#ffffff'))}
if __name__ == '__main__':
    R = []
    for k, (f, *cs) in P.items():
        row = []
        for m, c in zip(('night', 'gold', 'day'), cs): a = f(m, *c); out(a, k, m); row.append(np.clip(a, 0, 255).astype(np.uint8)[:300, :440])
        R.append(np.hstack(row))
    cv2.imwrite(TMP + '/papers.jpg', cv2.cvtColor(np.vstack(R), cv2.COLOR_RGB2BGR), [1, 88])
