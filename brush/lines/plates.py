# 分版：一样东西拆成几块印版。K墨线/深版 T明暗(0亮 .5半 1暗) N雪的明暗 A盖住 | a b料子(00纸 10甲 01乙 11丙) L灯 S雪
import cairocffi as cairo, numpy as np, math, zlib
TAU = math.tau
MAT = {'p': (0, 0), 'a': (1, 0), 'b': (0, 1), 'c': (1, 1)}
OUT_OP, OVER = cairo.OPERATOR_DEST_OUT, cairo.OPERATOR_OVER
class Pl:
    def __init__(s, x0, x1, y0, y1, S, ss=1):
        s.x0, s.y1, s.S, s.ss = x0, y1, S * ss, ss; s.w = int(math.ceil((x1 - x0) * S)) * ss; s.h = int(math.ceil((y1 - y0) * S)) * ss
        s.f = {k: cairo.ImageSurface(cairo.FORMAT_A8, s.w, s.h) for k in 'KTNAabLS'}; s.c = {k: cairo.Context(v) for k, v in s.f.items()}
        for c in s.c.values():
            c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
            if ss > 1: c.set_antialias(cairo.ANTIALIAS_NONE)  # 放大几倍硬边画，再缩回来：两块相邻的颜色之间不会露白线
    def P(s, p): return ((p[0] - s.x0) * s.S, (s.y1 - p[1]) * s.S)
    def _path(s, c, pts, close=True):
        c.new_path(); c.move_to(*s.P(pts[0])); [c.line_to(*s.P(p)) for p in pts[1:]]
        if close: c.close_path()
    def _set(s, k, pts, v):
        c = s.c[k]; s._path(c, pts); c.set_operator(OUT_OP); c.set_source_rgba(0, 0, 0, 1); c.fill_preserve(); c.set_operator(OVER)
        if hasattr(v, 'set_extend') or isinstance(v, cairo.Pattern): c.set_source(v); c.fill()
        elif v > 0: c.set_source_rgba(0, 0, 0, v); c.fill()
        else: c.new_path()
    # 一块实底，盖住身后的东西
    def fill(s, pts, m='p', t=0, k=0, snow=None):
        a, b = MAT[m]
        for q, v in (('K', k), ('T', t), ('a', a), ('b', b), ('L', 0), ('S', 0), ('N', 0), ('A', 1)): s._set(q, pts, v)
    # 从p0到p1的明暗渐变（着色器会把它变成砂目）
    def grad(s, pts, p0, t0, p1, t1, k='T'):
        g = cairo.LinearGradient(*s.P(p0), *s.P(p1)); g.add_color_stop_rgba(0, 0, 0, 0, t0); g.add_color_stop_rgba(1, 0, 0, 0, t1); s._set(k, pts, g)
    def tone(s, pts, t): s._set('T', pts, t)
    def key(s, pts, v=1, cov=True):
        s._set('K', pts, v)
        if cov: s._set('A', pts, 1)
    def mat(s, pts, m, t=None):
        a, b = MAT[m]; s._set('a', pts, a); s._set('b', pts, b); s._set('K', pts, 0)
        if t is not None: s._set('T', pts, t)
    def lamp(s, pts, v=1): s._set('L', pts, v)
    # 雪：冬天才显，可以高出底下的东西
    def snow(s, pts, t=0): s._set('S', pts, 1); s._set('N', pts, t)
    def snowgrad(s, pts, p0, t0, p1, t1): s._set('S', pts, 1); s.grad(pts, p0, t0, p1, t1, 'N')
    def line(s, pts, w, k='K', v=1, cov=False, close=False):
        for q in ((k, 'A') if cov else (k,)): c = s.c[q]; s._path(c, pts, close); c.set_line_width(w * s.ss); c.set_source_rgba(0, 0, 0, v if q == k else 1); c.stroke()
    def erase(s, pts, w, k='K'): c = s.c[k]; s._path(c, pts, False); c.set_operator(OUT_OP); c.set_line_width(w * s.ss); c.set_source_rgba(0, 0, 0, 1); c.stroke(); c.set_operator(OVER)
    # 有粗细的一笔（像素）
    def brush(s, pts, w0, w1, k='K', v=1, cov=True, wm=None, m=None, t=None):
        q = np.array(pts, float); d = np.gradient(q, axis=0); l = np.hypot(d[:, 0], d[:, 1]) + 1e-9; n = np.stack([-d[:, 1] / l, d[:, 0] / l], 1); u = np.linspace(0, 1, len(q))
        w = (w0 * (1 - u) + w1 * u) if wm is None else np.where(u < .5, w0 + (wm - w0) * np.sin(u * math.pi), w1 + (wm - w1) * np.sin(u * math.pi)); w = np.maximum(w, .2)[:, None] * .5 * s.ss / s.S
        o = np.concatenate([q + n * w, (q - n * w)[::-1]]).tolist()
        if m is not None: s.fill(o, m, t or 0)
        else: s.key(o, v, cov) if k == 'K' else s._set(k, o, v)
    def arr(s, k):
        b = np.frombuffer(s.f[k].get_data(), np.uint8).reshape(s.h, s.f[k].get_stride())[:, :s.w]
        if s.ss > 1: b = b.reshape(s.h // s.ss, s.ss, s.w // s.ss, s.ss).mean((1, 3)).round().astype(np.uint8)
        return b
    def out(s):
        A = {k: s.arr(k) for k in 'KTNAabLS'}; return np.stack([A['K'], A['T'], A['N'], A['A']], -1), np.stack([A['a'], A['b'], A['L'], A['S']], -1)
# ── 形状 ──
def circ(x, y, r, n=40, ry=None, a0=0, a1=TAU): ry = ry or r; return [(x + math.cos(a0 + (a1 - a0) * i / n) * r, y + math.sin(a0 + (a1 - a0) * i / n) * ry) for i in range(n + (a1 - a0 < TAU - 1e-6))]
def bez(p, n=16):  # 一串三次贝塞尔：[p0, c1, c2, p1, c1, c2, p2 ...]
    o = [p[0]]
    for i in range(0, len(p) - 3, 3):
        a, b, c, d = map(np.array, p[i:i + 4])
        for k in range(1, n + 1): t = k / n; o.append(tuple((a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3).tolist()))
    return o
def smooth(pts, close=True, n=8, k=.5):  # 过点的圆滑曲线
    p = [np.array(q, float) for q in pts]; m = len(p); o = []
    for i in range(m if close else m - 1):
        a, b, c, d = p[(i - 1) % m] if close or i else p[0], p[i], p[(i + 1) % m], p[(i + 2) % m] if close or i + 2 < m else p[-1]
        t1, t2 = (c - a) * k, (d - b) * k
        for j in range(n): t = j / n; h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, -2 * t ** 3 + 3 * t * t, t ** 3 - t * t]; o.append(tuple((b * h[0] + t1 * h[1] + c * h[2] + t2 * h[3]).tolist()))
    if not close: o.append(tuple(p[-1].tolist()))
    return o
def rough(pts, amp, step, R, close=True):  # 边上一点手工的不齐
    o = []; m = len(pts)
    for i in range(m if close else m - 1):
        a, b = np.array(pts[i], float), np.array(pts[(i + 1) % m], float); l = np.hypot(*(b - a)); n = max(1, int(l / step)); d = (b - a) / (l + 1e-9); q = np.array([-d[1], d[0]])
        for j in range(n): t = j / n; o.append(tuple((a + (b - a) * t + q * R.normal() * amp * (0 if j == 0 else 1)).tolist()))
    if not close: o.append(tuple(pts[-1]))
    return o
