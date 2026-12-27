# 山脊骨架：主脊一串峰和垭口，每座峰往前后放出支脊，支脊再分小脊
from here import *
import numpy as np, subprocess, math, os
class Sk:
    def __init__(s, seed): s.R = np.random.default_rng(seed); s.L = []; s.n = 0
    def seg(s, a, b, kl, kr=None, id=None):
        if id is None: s.n += 1; id = s.n
        s.L.append([*a, *b, kl, kr or kl, id])
    # 一条往下走的脊：从p起，朝ang，长len，收到h1；折几折；两边再长小脊
    def spur(s, p, ang, ln, h1, k, lev=0, bend=.35, n=5, prof=1.0, sub=(.62, .55), subk=1.12):
        R = s.R; pts = [p]; x, z, h0 = p; a = ang; s.n += 1; me = s.n
        for i in range(1, n + 1):
            a = ang + bend * R.uniform(-1, 1) * (1 if i % 2 else -.6); st = ln / n * R.uniform(.75, 1.25); x += math.cos(a) * st; z += math.sin(a) * st
            t = i / n; h = h1 + (h0 - h1) * (1 - t) ** prof * R.uniform(.96, 1.04); pts.append((x, z, max(h, 0)))
        for a_, b_ in zip(pts, pts[1:]): s.seg(a_, b_, k * R.uniform(.92, 1.1), k * R.uniform(.92, 1.1), me)
        if lev > 0:
            side = R.choice([-1, 1])
            for i in range(1, n):
                q = pts[i]; side = -side
                if q[2] < .08 * h0: continue
                l2 = ln * sub[0] * (q[2] / h0) * R.uniform(.6, 1.05)
                s.spur(q, ang + side * R.uniform(.75, 1.25), l2, q[2] * .05, k * subk, lev - 1, bend, max(2, n - 2), prof, sub, subk)
        return pts
    # 主脊：xs处的峰高hs，之间是垭口。周期LX，首尾相接
    def crest(s, V, LX, k, jag=.5, lev=2, front=(2, 3), spread=1.0, reach=1.25, sub=(.62, .55), subk=1.12, horn=1.0, prof=.95, q=4, jit=.03):
        R = s.R; m = len(V); s.n += 1; me = s.n; P = []
        for i in range(m):
            x, z, h = V[i]; x2, z2, h2 = V[(i + 1) % m]
            if i == m - 1: x2 += LX
            pts = [(x, z, h)]; up_ = h > h2  # 离峰顶越近越陡，角峰才尖
            for j in range(1, q):
                t = j / q; w = (1 - t) ** horn if up_ else t ** horn; hh = (h2 + (h - h2) * w) if up_ else (h + (h2 - h) * w); pts.append((x + (x2 - x) * t, z + (z2 - z) * t + R.uniform(-1, 1) * jag * (x2 - x) * .12, hh * R.uniform(1 - jit, 1 + jit)))
            pts.append((x2, z2, h2))
            for a, b in zip(pts, pts[1:]): s.seg(a, b, k * R.uniform(.95, 1.1), k * R.uniform(.95, 1.1), me)
            P.append(pts)
        for i in range(m):
            x, z, h = V[i]; up = h > V[i - 1][2] and h > V[(i + 1) % m][2]
            cnt = R.integers(front[0], front[1] + 1) if up else 1
            for c in range(cnt):
                a = -math.pi / 2 + (((c + .5) / cnt - .5) * spread * 1.9 if cnt > 1 else 0) + R.uniform(-.22, .22)
                s.spur((x, z, h), a, h / k * reach * R.uniform(.85, 1.15), 0, k, lev, n=6 if up else 4, prof=prof, sub=sub, subk=subk)
            if up: s.spur((x, z, h), math.pi / 2 + R.uniform(-.4, .4), h / k, 0, k, 0, n=3)
    def arr(s): return np.array(s.L, np.float32)
def look(sk, LX, LZ, W, D, IW, IH, eye, dist, ppm, out, rnd=0, nz=0, seed=1):
    subprocess.run([TMP + '/terra', *map(str, (LX, LZ, W, D, IW, IH, eye, dist, ppm, out, rnd, nz, seed))], input=sk.arr().tobytes(), check=True)
    a = np.fromfile(out + '.f32', np.float32).reshape(IH, IW, 8); os.remove(out + '.f32'); return a
def zoneid(a): return a[..., 4].astype(np.int32)
