# 立体尺：在三维里摆墙、摆屋顶，投到画面上，按朝向自己分出明暗，由远及近盖上去
import numpy as np, math
class Solid:
    def __init__(s, pl, yaw=0, pitch=5, light=(-.72, .45, .53), org=(0, 0)):
        s.pl = pl; y, p = math.radians(yaw), math.radians(pitch); s.Ry = np.array([[math.cos(y), 0, math.sin(y)], [0, 1, 0], [-math.sin(y), 0, math.cos(y)]]); s.Rx = np.array([[1, 0, 0], [0, math.cos(p), -math.sin(p)], [0, math.sin(p), math.cos(p)]])
        s.M = s.Rx @ s.Ry; L = np.array(light, float); s.L = L / np.linalg.norm(L); s.F = []; s.o = org
    def P(s, v): q = s.M @ np.array(v, float); return (q[0] + s.o[0], q[1] + s.o[1])
    def shade(s, n): n = s.M @ (np.array(n, float) / np.linalg.norm(n)); d = float(n @ s.L); return 0 if d > .42 else .5 if d > .10 else 1
    # 一个面。pts逆时针（从外面看）。deco(f)在它上面接着画；bias越大越靠前
    def face(s, pts, m='p', t=None, deco=None, bias=0, snow=None, k=0, two=False):
        P3 = [np.array(p, float) for p in pts]; n = np.zeros(3)
        for i in range(len(P3)): a, b = P3[i], P3[(i + 1) % len(P3)]; n += np.cross(a, b)
        nv = s.M @ n
        if nv[2] <= 1e-6 and not two: return None
        if nv[2] < 0: n = -n
        z = np.mean([(s.M @ p)[2] for p in P3]); s.F.append((z + bias, P3, m, s.shade(n) if t is None else t, deco, snow, k, n)); return n
    def draw(s):
        for z, P3, m, t, deco, snow, k, n in sorted(s.F, key=lambda f: f[0]):
            q = [s.P(p) for p in P3]; s.pl.fill(q, m, t, k)
            if snow is not None: s.pl.snow(q, snow if snow is not True else t)
            if deco: deco(Fr(s, P3, t))
        s.F = []
class Fr:  # 面上的尺子：u沿第一条边，v往上
    def __init__(s, so, P3, t): s.so, s.t = so, t; s.o = P3[0]; u = P3[1] - P3[0]; s.W = np.linalg.norm(u); s.u = u / s.W; n = np.zeros(3); [n.__iadd__(np.cross(P3[i], P3[(i + 1) % len(P3)])) for i in range(len(P3))]; n /= np.linalg.norm(n); s.n = n; s.v = np.cross(n, s.u); s.H = max(float((p - s.o) @ s.v) for p in P3)
    def at(s, u, v, d=0): return s.so.P(s.o + s.u * u + s.v * v + s.n * d)
    def q(s, u0, v0, u1, v1, d=0): return [s.at(u0, v0, d), s.at(u1, v0, d), s.at(u1, v1, d), s.at(u0, v1, d)]
    def poly(s, L, d=0): return [s.at(u, v, d) for u, v in L]
    def rect(s, u0, v0, u1, v1, m='p', t=None, k=0): s.so.pl.fill(s.q(u0, v0, u1, v1), m, s.t if t is None else t, k)
    def line(s, u0, v0, u1, v1, w=1.4, k='K', v=1): s.so.pl.line([s.at(u0, v0), s.at(u1, v1)], w, k, v)
    # 一扇窗：框、玻璃（会亮）、窗棂、两扇窗板
    def window(s, u, v, w, h, frame='p', shut=None, bars=(2, 2), fw=.12, lw=1.2, sill=True):
        pl = s.so.pl; T = s.t
        if shut:
            for a, b in ((u - w * .5 - w * .44, u - w * .5 - .02), (u + w * .5 + .02, u + w * .5 + w * .44)): pl.fill(s.q(a, v, b, v + h), shut, min(1, T)); [s.line(a + .05, v + h * f, b - .05, v + h * f, lw * .8) for f in (.3, .52, .74)]
        pl.fill(s.q(u - w / 2 - fw, v - fw, u + w / 2 + fw, v + h + fw), frame, T * .5); g = s.q(u - w / 2, v, u + w / 2, v + h); pl.fill(g, 'p', 1, 1); pl.lamp(g)
        for i in range(1, bars[0]): x = u - w / 2 + w * i / bars[0]; pl.erase([s.at(x, v), s.at(x, v + h)], lw * 1.5, 'L'); pl.erase([s.at(x, v), s.at(x, v + h)], lw * 1.5, 'K')
        for i in range(1, bars[1]): y = v + h * i / bars[1]; pl.erase([s.at(u - w / 2, y), s.at(u + w / 2, y)], lw * 1.5, 'L'); pl.erase([s.at(u - w / 2, y), s.at(u + w / 2, y)], lw * 1.5, 'K')
        if sill: s.rect(u - w / 2 - fw * 1.6, v - fw * 1.8, u + w / 2 + fw * 1.6, v - fw * .5, frame, 0)
