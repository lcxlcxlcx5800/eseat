# 一支笔四种画法：同一个形状，石版/丝网平涂，木刻留刀痕，瓷砖勾边，油彩一笔笔堆，壁画退晕
import numpy as np, math
from plates import *; from kit import *
from oil import Po
from solid import Solid
L3 = (-.72, .45, .53)
def lerp(a, b, u): return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def rrect(x0, y0, x1, y1, r, n=5): r = min(r, (x1 - x0) / 2, (y1 - y0) / 2); return [(cx + r * math.cos(a), cy + r * math.sin(a)) for cx, cy, a0 in ((x1 - r, y0 + r, -math.pi / 2), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, math.pi / 2), (x0 + r, y0 + r, math.pi)) for a in np.linspace(a0, a0 + math.pi / 2, n)]
def shift(q, dx=0, dy=0, s=1, fx=1): return [(x * s * fx + dx, y * s + dy) for x, y in q]
def ribbon(P, w0, w1, wm=None):  # 一条有宽窄的带子（米）
    q = np.array(P, float); d = np.gradient(q, axis=0); l = np.hypot(*d.T)[:, None] + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1) / l; u = np.linspace(0, 1, len(q)); w = w0 * (1 - u) + w1 * u; w = w + ((wm - (w0 + w1) / 2) * np.sin(u * math.pi) if wm else 0); w = w[:, None] / 2; return (q + n * w).tolist() + (q - n * w)[::-1].tolist()
class Pen:
    kind = 'flat'; ow = 0
    def __init__(s, B, n, x0, x1, y0, y1, S): s.pl = Pl(x0, x1, y0, y1, S, 3); s.S = S; B[n] = (s.pl, x0, y1, S)
    def f(s, q, m='p', t=0, k=0, w=None, d=None):
        s.pl.fill(q, m, t, k)
        if s.ow and w != 0: s.pl.line(q + [q[0]], w or s.ow, cov=True)
    def t(s, q, t, d=None): s.pl.tone(q, t)  # 只改明暗
    def l(s, q, w=.04, k=1, m=None, t=1): s.pl.brush(q, w * s.S, w * s.S, v=k) if m is None else s.pl.brush(q, w * s.S, w * s.S, m=m, t=t)
    def lamp(s, q, v=1): s.pl.fill(q, 'p', 1, 1); s.pl.lamp(q, v)
    def glow(s, q, v=1): s.pl.lamp(q, v)  # 自己有颜色，夜里再亮
    def snow(s, q, t=0): s.pl.snow(q, t)
    def ch(s, c, x, y, h, m='p', font=SANS):  # 印字：从底下那层里挖出来
        if m == 'p': [glyph(s.pl, c, x, y, h, font, k, 0) for k in 'KTabL']
        else: glyph(s.pl, c, x, y, h, font, 'K')
class Wood(Pen):  # 木刻：暗面排刀
    def f(s, q, m='p', t=0, k=0, w=None, d=None): s.pl.fill(q, m, t, k); (s.pl.line(q + [q[0]], 1.8, cov=True) if w is None else None)
class Tile(Pen): ow = 1.9
class Paint(Pen):
    kind = 'oil'
    def __init__(s, B, n, x0, x1, y0, y1, S, lay=None): s.pl = Po(x0, x1, y0, y1, S, 1); [c.set_antialias(cairo.ANTIALIAS_NONE) for c in s.pl.c.values()]; s.pl.lay = lay or ((4.2, 11, 1.4, 0), (2.8, 7, 1.6, 0), (1.9, 4.6, 2, 1)); s.S = S; s.pl.seed = len(B) * 5 + 1; B[n] = (s.pl, x0, y1, S)
    def _w(s, q, d):
        if d is None: p = np.array(q); c = p - p.mean(0); u, _, vt = np.linalg.svd(c, full_matrices=False); d = math.degrees(math.atan2(vt[0][1], vt[0][0]))
        s.pl.way(q, d)
    def f(s, q, m='p', t=0, k=0, w=None, d=None): s.pl.fill(q, m, max(t, k)); s._w(q, d)
    def t(s, q, t, d=None): s.pl.tone(q, t); s._w(q, d) if d is not None else None
    def l(s, q, w=.04, k=1, m='p', t=1): r = ribbon(q, w, w); s.f(r, m or 'p', t)
    def lamp(s, q, v=1): s.pl.fill(q, 'p', 1); s.pl.lamp(q, v); s._w(q, 0)
    def snow(s, q, t=0): pass
    def ch(s, c, x, y, h, m='p', font=SANS): [glyph(s.pl, c, x, y, h, font, k, 0) for k in 'KTabL']
def snowcap(p, q, h=.05, t=0): top = q; p.snow([(x, y - .012) for x, y in top] + [(x, y + h * (1 if 0 < i < len(top) - 1 else .3)) for i, (x, y) in reversed(list(enumerate(top)))], t)
