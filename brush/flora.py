# 树、草、岛：一笔一笔画出来的线稿。通道 R=线 G=底色深浅 B=叶/花 A=覆盖
import cairocffi as cairo, numpy as np, math, os, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out/k/")
os.makedirs(OUT, exist_ok=True)
TAU = math.tau


class Art:
    def __init__(s, x0, x1, y0, y1, S):
        s.x0, s.y1, s.S = x0, y1, S
        s.w = int(round((x1 - x0) * S))
        s.h = int(round((y1 - y0) * S))
        s.f = {k: cairo.ImageSurface(cairo.FORMAT_A8, s.w, s.h) for k in "LTBA"}
        s.c = {k: cairo.Context(v) for k, v in s.f.items()}
        for c in s.c.values():
            c.set_line_cap(cairo.LINE_CAP_ROUND)
            c.set_line_join(cairo.LINE_JOIN_ROUND)

    def P(s, p):
        return ((p[0] - s.x0) * s.S, (s.y1 - p[1]) * s.S)

    def path(s, k, pts, close=True):
        c = s.c[k]
        c.new_path()
        q = [s.P(p) for p in pts]
        c.move_to(*q[0])
        [c.line_to(*p) for p in q[1:]]
        if close:
            c.close_path()
        return c

    def fill(s, pts, tone, leaf=0, a=1):  # 盖住身后的线，再铺一层底色
        for k, v in (("L", 0), ("T", tone), ("B", leaf), ("A", 1)):
            c = s.path(k, pts)
            c.save()
            c.set_operator(cairo.OPERATOR_DEST_OUT)
            c.set_source_rgba(0, 0, 0, a if k != "A" else 0)
            c.fill_preserve()
            c.restore()
            c.set_source_rgba(0, 0, 0, v * a)
            c.fill()

    def grad(s, pts, y0, t0, y1, t1):  # 竖向渐变的底色
        c = s.path("T", pts)
        c.save()
        c.set_operator(cairo.OPERATOR_DEST_OUT)
        c.set_source_rgba(0, 0, 0, 1)
        c.fill_preserve()
        c.restore()
        g = cairo.LinearGradient(0, s.P((0, y0))[1], 0, s.P((0, y1))[1])
        g.add_color_stop_rgba(0, 0, 0, 0, t0)
        g.add_color_stop_rgba(1, 0, 0, 0, t1)
        c.set_source(g)
        c.fill()

    def brush(s, pts, w0, w1=None, wm=None, k="L", ink=1.0):  # 有粗细的一笔：w0起 wm中 w1收（像素）
        w1 = w0 if w1 is None else w1
        q = np.array([s.P(p) for p in pts], float)
        n = len(q)
        if n < 2:
            return
        d = np.gradient(q, axis=0)
        l = np.hypot(d[:, 0], d[:, 1]) + 1e-6
        nx, ny = -d[:, 1] / l, d[:, 0] / l
        t = np.linspace(0, 1, n)
        w = (
            (w0 * (1 - t) + w1 * t)
            if wm is None
            else np.where(t < 0.5, w0 + (wm - w0) * np.sin(t * math.pi), w1 + (wm - w1) * np.sin(t * math.pi))
        )
        w = np.maximum(w, 0.25) * 0.5
        for kk in (k, "A") if k != "A" else ("A",):
            c = s.c[kk]
            c.new_path()
            c.move_to(q[0, 0] + nx[0] * w[0], q[0, 1] + ny[0] * w[0])
            [c.line_to(q[i, 0] + nx[i] * w[i], q[i, 1] + ny[i] * w[i]) for i in range(1, n)]
            [c.line_to(q[i, 0] - nx[i] * w[i], q[i, 1] - ny[i] * w[i]) for i in range(n - 1, -1, -1)]
            c.close_path()
            c.set_source_rgba(0, 0, 0, ink)
            c.fill()

    def dot(s, x, y, rx, ry=None, a=0, k="B", v=1, line=0):
        ry = ry or rx
        X, Y = s.P((x, y))
        for kk, vv in ((k, v), ("A", 1)):
            c = s.c[kk]
            c.save()
            c.translate(X, Y)
            c.rotate(-a)
            c.scale(rx * s.S, ry * s.S)
            c.new_path()
            c.arc(0, 0, 1, 0, TAU)
            c.restore()
            c.set_source_rgba(0, 0, 0, vv)
            c.fill()
        if line:
            c = s.c["L"]
            c.save()
            c.translate(X, Y)
            c.rotate(-a)
            c.scale(rx * s.S, ry * s.S)
            c.new_path()
            c.arc(0, 0, 1, 0, TAU)
            c.restore()
            c.set_line_width(line)
            c.set_source_rgba(0, 0, 0, 1)
            c.stroke()

    def arr(s):
        o = np.zeros((s.h, s.w, 4), np.uint8)
        for i, k in enumerate("LTBA"):
            b = np.frombuffer(s.f[k].get_data(), np.uint8).reshape(s.h, s.f[k].get_stride())[:, : s.w]
            o[..., i] = b
        o[..., 3] = np.maximum(o[..., 3], o[..., 0])
        return o

    def save(s, n):
        a = s.arr()
        open(OUT + n + ".pam", "wb").write(
            b"P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n" % (s.w, s.h) + a.tobytes()
        )
        return a


def curve(p, n=16):  # 三次/二次贝塞尔
    p = np.array(p, float)
    t = np.linspace(0, 1, n)[:, None]
    return (
        (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t * t * p[2]
        if len(p) == 3
        else (1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t**3 * p[3]
    )


# ── 杉：一层压一层的枝，枝梢往下垂；雪天枝上留白 ──
def cedar(name, seed, H, W, snow, S=24):
    r = np.random.default_rng(seed)
    a = Art(-W * 0.62, W * 0.62, -0.3, H + 0.5, S)
    N = int(H * 0.62) + 2
    tr = lambda y: 0.10 + 0.020 * (H - y)
    a.fill([(-tr(0), -0.2), (tr(0), -0.2), (tr(H * 0.5), H * 0.5), (-tr(H * 0.5), H * 0.5)], 0.12)
    a.brush([(-tr(0), -0.2), (-tr(0) * 0.9, H * 0.2)], 1.7, 1.2)
    a.brush([(tr(0), -0.2), (tr(0) * 0.9, H * 0.2)], 2.2, 1.6)
    for i in range(N):  # 由下往上，上面的盖住下面的
        u = (i + 0.35) / N
        y = 0.9 + (H - 1.2) * u**0.94
        hw = W * 0.5 * (1 - u) ** 0.80 * (1 if i % 2 else 0.86) * r.uniform(0.86, 1.10) + 0.10
        th = (H / N) * (1.62 - 0.40 * u)
        for sd in ((-1, 1) if r.random() < 0.5 else (1, -1)):
            w = hw * r.uniform(0.84, 1.10)
            dr = w * r.uniform(0.30, 0.44) + 0.10
            tip = np.array([sd * w, y - dr])
            top = curve([(0, y + th * 0.46), (sd * w * 0.42, y + th * 0.20 - dr * 0.10), tip], 14)
            m = max(5, int(w * 3.0))
            fr = []
            for q in range(m + 1):  # 枝下沿一簇簇下垂的针
                t = 1 - q / m
                bx = sd * w * t
                by = y - dr * t**1.5 - th * (0.26 + 0.18 * r.random()) * (1 - 0.55 * t)
                fr += [(bx + sd * 0.05, by + th * 0.17), (bx - sd * w / m * 0.36, by - th * 0.10 * r.uniform(0.5, 1.4))]
            poly = list(map(tuple, top)) + fr
            a.fill(poly, 0.93 if snow else 0.34)
            if snow:
                a.grad(poly, y + th * 0.3, 0.98, y - dr - th * 0.2, 0.42)
            else:
                a.grad(poly, y + th * 0.4, 0.50, y - dr - th * 0.2, 0.16)
            a.brush(top[::1], 0.7, 1.0, 1.35 if sd > 0 else 1.0, ink=0.95 if sd > 0 else 0.8)
            nn = int(w * (12 if snow else 15)) + 4
            for q in range(nn):
                t = r.random() ** 0.8
                v = r.random()
                bx = sd * w * t
                y0 = y - dr * t**1.5
                yy = (
                    y0 + th * (0.10 - 0.50 * v) * (1 - 0.45 * t)
                    if not snow
                    else y0 - th * (0.12 + 0.36 * v) * (1 - 0.5 * t)
                )
                L = th * r.uniform(0.17, 0.34) * (1.12 - 0.4 * t)
                an = -math.pi / 2 + sd * r.uniform(0.10, 0.62) * (0.4 + t)
                if snow and r.random() < 0.12:
                    yy += th * 0.26
                a.brush(
                    curve(
                        [
                            (bx, yy),
                            (bx + math.cos(an) * L * 0.5 + sd * 0.03, yy + math.sin(an) * L * 0.45),
                            (bx + math.cos(an) * L, yy + math.sin(an) * L),
                        ],
                        6,
                    ),
                    1.25,
                    0.45,
                    ink=0.95 if (sd > 0 or r.random() < 0.7) else 0.7,
                )
    a.brush([(0, H - 0.7), (r.uniform(-0.05, 0.05), H + 0.30)], 1.6, 0.6)
    return a.save(name)


# ── 松：曲干鳞皮，针叶成扇，一片片像云 ──
def pine(name, seed, snow, S=32):
    r = np.random.default_rng(seed)
    fl = 1 if seed % 2 else -1
    H = r.uniform(8.0, 10.0)
    a = Art(-7.4, 7.4, -0.3, 11.2, S)
    k = [
        (0, 0),
        (fl * r.uniform(0.5, 1.1), H * 0.24),
        (fl * r.uniform(-1.3, -0.5), H * 0.52),
        (fl * r.uniform(0.2, 0.9), H * 0.82),
    ]
    T = np.vstack(
        [
            curve([k[0], (k[0][0] * 0.5 + k[1][0] * 0.9, H * 0.10), k[1]], 10),
            curve([k[1], (k[1][0] * 1.1, H * 0.38), k[2]], 12)[1:],
            curve([k[2], (k[2][0] * 1.05, H * 0.68), k[3]], 12)[1:],
        ]
    )
    n = len(T)
    wd = np.linspace(0.40, 0.09, n)
    d = np.gradient(T, axis=0)
    l = np.hypot(d[:, 0], d[:, 1])
    N = np.stack([-d[:, 1] / l, d[:, 0] / l], 1)
    pads = []
    for i in range(7):
        u = 0.36 + 0.64 * (i + 0.4) / 7
        j = int(u * (n - 1))
        sd = fl * (1 if i % 2 else -1)
        L = (1 - u) * 4.0 + 1.1 + r.uniform(-0.3, 0.5)
        p0 = T[j]
        p2 = p0 + np.array([sd * L, r.uniform(-0.15, 0.75)])
        p1 = p0 + np.array([sd * L * 0.5, r.uniform(0.25, 0.75)])
        pads.append((curve([p0, p1, p2], 12), L))
    pads.append((np.array([T[-2], T[-1] + [0, 0.35]]), 1.4))

    def fan(x, y, R, ph):
        m = 11
        A0 = math.pi * 0.5
        sp = 1.32
        arc = [
            (x + math.cos(A0 + sp * (q / 12 * 2 - 1)) * R * 1.0, y + math.sin(A0 + sp * (q / 12 * 2 - 1)) * R * 0.92)
            for q in range(13)
        ]
        a.fill([(x, y - R * 0.10)] + arc, 0.86 if snow else 0.30)
        if snow:
            a.grad([(x, y - R * 0.1)] + arc, y + R, 1.0, y - R * 0.1, 0.50)
        for q in range(m):
            an = A0 + sp * (q / (m - 1) * 2 - 1) + r.uniform(-0.05, 0.05)
            R2 = R * r.uniform(0.86, 1.10)
            s0 = 0.62 if snow and abs(q - m / 2) < 4 and r.random() < 0.55 else 0.06
            a.brush(
                [
                    (x + math.cos(an) * R * s0, y + math.sin(an) * R * s0 * 0.92),
                    (x + math.cos(an) * R2, y + math.sin(an) * R2 * 0.92),
                ],
                1.25,
                0.5,
            )

    a.fill([tuple(p) for p in T + N * wd[:, None]] + [tuple(p) for p in (T - N * wd[:, None])[::-1]], 0.22)
    a.brush(T + N * wd[:, None], 1.6, 0.9, 2.0)
    a.brush(T - N * wd[:, None], 2.0, 1.0, 2.6)
    for i in range(70):  # 松鳞
        j = r.integers(0, int(n * 0.8))
        q = r.uniform(-0.7, 0.7)
        p = T[j] + N[j] * wd[j] * q
        R = 0.09 * r.uniform(0.6, 1.2)
        a.brush(
            [(p[0] + math.cos(t) * R, p[1] + math.sin(t) * R * 1.25) for t in np.linspace(3.5, 6.0, 7)],
            0.9,
            0.5,
            1.1,
            ink=0.8,
        )
    order = sorted(pads, key=lambda p: p[0][-1][1])
    for C, L in order:
        if len(C) > 3:
            a.brush(C, 3.2, 1.2, 2.6)
            a.brush([(p[0], p[1] + 0.06) for p in C], 1.0, 0.6, ink=0.6)
        e = C[-1]
        w = 0.75 + L * 0.36
        rows = 3
        for row in range(rows):
            m = int((5 + L * 1.4) * (1 - 0.24 * row))
            for q in range(m):
                f = (q + 0.5) / m * 2 - 1
                fan(
                    e[0] - (0.32 * w) * np.sign(e[0] - C[0][0]) + f * w * (1 - 0.20 * row),
                    e[1] + 0.02 + row * 0.23 + (1 - f * f) * 0.26 + r.uniform(-0.05, 0.05),
                    r.uniform(0.36, 0.48),
                    0,
                )
    return a.save(name)


# ── 枯树：蟹爪枝 ──
def bare(name, seed, S=32, leaf=0, season="g"):
    r = np.random.default_rng(seed)
    a = Art(-7.6, 7.6, -0.3, 11.8, S)
    tips = []
    seg = []

    def grow(x, y, an, L, w, lv):
        n = max(5, int(L * 4))
        P = [(x, y)]
        b = r.uniform(-0.22, 0.22)
        for i in range(n):
            an += b / n * 2 + r.uniform(-0.10, 0.10) + (0.02 * math.cos(an) * (1 if lv > 1 else 0))
            x += math.cos(an) * L / n
            y += math.sin(an) * L / n
            P.append((x, y))
        w2 = w * 0.62
        seg.append((P, w, w2, lv))
        if lv >= 6 or L < 0.34:
            tips.append((x, y, an))
            return
        k = 2 if r.random() < 0.70 else 3
        for i in range(k):
            sp = r.uniform(0.28, 0.62) * (1 if (i % 2) == 0 else -1) * (1.0 if lv else 0.8)
            grow(
                x,
                y,
                an + sp + (0.0 if k < 3 or i < 2 else r.uniform(-0.2, 0.2)),
                L * r.uniform(0.62, 0.86),
                w2 * r.uniform(0.8, 1),
                lv + 1,
            )
        if lv in (1, 2, 3):
            j = r.integers(n // 2, n)
            grow(P[j][0], P[j][1], an + r.choice([-1, 1]) * r.uniform(0.6, 1.1), L * 0.5, w2 * 0.7, lv + 2)

    grow(0, 0, math.pi / 2 + r.uniform(-0.12, 0.12), 2.9, 8.5, 0)
    for P, w, w2, lv in seg:
        if w > 3.4:
            q = np.array(P)
            d = np.gradient(q, axis=0)
            l = np.hypot(d[:, 0], d[:, 1])
            N = np.stack([-d[:, 1] / l, d[:, 0] / l], 1)
            ww = np.linspace(w, w2, len(P))[:, None] / S * 0.5
            a.fill([tuple(p) for p in q + N * ww] + [tuple(p) for p in (q - N * ww)[::-1]], 0.18)
            a.brush(q + N * ww, 1.3, 1.0)
            a.brush(q - N * ww, 1.9, 1.4)
            for i in range(int(len(P) * 1.6)):
                j = r.integers(0, len(P) - 1)
                f = r.uniform(-0.6, 0.6)
                p = q[j] + N[j] * ww[j] * f
                dd = d[j] / l[j] * r.uniform(0.12, 0.34)
                a.brush([tuple(p), tuple(p + dd)], 0.9, 0.4, ink=0.7)
        else:
            a.brush(P, max(0.9, w), max(0.55, w2))
    if leaf:
        for x, y, an in tips + [(P[-1][0], P[-1][1], 0) for P, w, w2, lv in seg if lv >= 4]:
            for i in range(leaf):
                R = r.uniform(0.050, 0.098)
                X = x + r.normal(0, 0.30)
                Y = y + r.normal(0, 0.24)
                a.dot(X, Y, R, R * r.uniform(0.55, 0.95), r.uniform(0, 3.1), "B", r.uniform(0.72, 1))
    return a.save(name)


def willow(name, seed, S=32):
    r = np.random.default_rng(seed)
    a = Art(-6.4, 6.4, -0.3, 10.6, S)
    T = curve([(0, 0), (0.5, 2.2), (-0.35, 3.6), (0.25, 5.6)], 18)
    for P in (
        T,
        curve([T[9], (1.3, 5.0), (2.6, 6.6)], 10),
        curve([T[11], (-1.4, 5.2), (-2.9, 6.4)], 10),
        curve([T[14], (0.6, 6.6), (0.5, 8.0)], 10),
        curve([T[13], (-0.8, 6.4), (-1.5, 7.6)], 10),
    ):
        q = np.array(P)
        d = np.gradient(q, axis=0)
        l = np.hypot(d[:, 0], d[:, 1])
        N = np.stack([-d[:, 1] / l, d[:, 0] / l], 1)
        ww = np.linspace(0.21 if P is T else 0.10, 0.05, len(q))[:, None]
        a.fill([tuple(p) for p in q + N * ww] + [tuple(p) for p in (q - N * ww)[::-1]], 0.2)
        a.brush(q + N * ww, 1.2, 0.8)
        a.brush(q - N * ww, 1.7, 1.0)
    for i in range(210):
        t = r.random()
        an = math.pi * (0.02 + 0.96 * t)
        R = r.uniform(0.5, 1)
        x0 = 0.1 + math.cos(an) * 3.3 * R
        y0 = 6.2 + math.sin(an) * 2.0 * R
        L = r.uniform(2.4, 5.4) * (0.62 + 0.38 * abs(math.cos(an)))
        ox = math.copysign(r.uniform(0.5, 1.7), x0)
        C = curve(
            [
                (x0 - ox * 0.3, y0 - 0.3),
                (x0 + ox * 0.45, y0 + 0.62),
                (x0 + ox * 0.72, y0 - L * 0.45),
                (x0 + ox * 0.70 + r.uniform(-0.2, 0.2), y0 - L),
            ],
            16,
        )
        a.brush(C, 0.75, 0.45, 0.95, ink=0.85)
        for q in range(4, 16, 2):
            p = C[q]
            a.dot(p[0] + r.choice([-1, 1]) * 0.05, p[1] - 0.05, 0.10, 0.030, r.uniform(1.1, 1.9), "B", 0.9)
    return a.save(name)


def grass(name, seed, tall, snow, S=90):
    r = np.random.default_rng(seed)
    a = Art(-1.9, 1.9, -0.05, 2.3, S)
    for i in range(34 if tall else 26):
        x = r.normal(0, 0.62 if tall else 0.7)
        L = r.uniform(0.7, 1.9 if tall else 1.05)
        b = r.uniform(-0.55, 0.75) * L * 0.5
        C = curve([(x, 0), (x + b * 0.15, L * 0.62), (x + b, L)], 14)
        a.brush(C, 1.9, 0.5, 1.7)
        if tall and r.random() < 0.5:  # 芦花
            e = C[-1]
            for q in range(16):
                t = q / 16
                p = C[int(13 - t * 4)]
                an = r.uniform(-0.2, 0.9) + (0.0 if b > 0 else 2.2)
                a.brush(
                    curve(
                        [
                            p,
                            (p[0] + math.copysign(0.07, b), p[1] - 0.01),
                            (p[0] + math.copysign(0.13, b) * (1 - t * 0.4), p[1] - 0.07),
                        ],
                        5,
                    ),
                    1.0,
                    0.35,
                    ink=0.85,
                )
    return a.save(name)


def isle(name, seed, W, S=20):
    r = np.random.default_rng(seed)
    a = Art(-W - 2, W + 2, -0.4, 13, S)
    xs = np.linspace(-W, W, 60)
    prof = [
        (x, (1 - abs(x / W) ** 2.2) * (2.6 + 1.5 * math.sin(x * 0.5 + seed)) * (0.8 + 0.3 * r.random() * 0.4))
        for x in xs
    ]
    a.fill([(-W, -0.3)] + prof + [(W, -0.3)], 0.42)
    a.brush(prof, 1.0, 1.2, 1.9)
    for i in range(90):
        x = r.uniform(-W * 0.92, W * 0.92)
        y = np.interp(x, xs, [p[1] for p in prof]) * r.uniform(0.15, 0.95)
        L = r.uniform(0.4, 1.1)
        a.brush([(x, y), (x + r.uniform(-0.12, 0.12) + 0.10 * np.sign(x), max(0, y - L))], 1.1, 0.5, ink=0.85)
    for i in range(5):
        x = r.uniform(-W * 0.55, W * 0.55)
        y = np.interp(x, xs, [p[1] for p in prof]) - 0.2
        h = r.uniform(3.2, 6.0)
        b = r.uniform(-1.2, 1.2)
        C = curve([(x, y), (x + b * 0.1, y + h * 0.6), (x + b, y + h)], 10)
        a.brush(C, 2.4, 1.2)
        for q in range(4):
            u = 0.55 + 0.45 * (q + 0.6) / 4
            p = C[min(9, int(u * 9))]
            w = (1.25 - u) * 2.1 + 0.5
            sd = 1 if q % 2 else -1
            cx = p[0] + sd * w * 0.45
            pts = [(cx + math.cos(t) * w * 0.75, p[1] + 0.1 + math.sin(t) * w * 0.26) for t in np.linspace(0, TAU, 20)]
            a.fill(pts, 0.30)
        # 顶上的叶片用短竖线
        for q in range(4):
            u = 0.55 + 0.45 * (q + 0.6) / 4
            p = C[min(9, int(u * 9))]
            w = (1.25 - u) * 2.1 + 0.5
            sd = 1 if q % 2 else -1
            cx = p[0] + sd * w * 0.45
            for j in range(int(w * 13)):
                t = r.uniform(-1, 1)
                X = cx + t * w * 0.75
                Y = p[1] + 0.1 + w * 0.26 * math.sqrt(1 - t * t) * r.uniform(-0.5, 1)
                a.brush([(X, Y - 0.16), (X + t * 0.08, Y + 0.16)], 1.0, 0.5, ink=0.9)
    return a.save(name)


def grove(name, seed, snow, S=15):
    from PIL import Image

    r = np.random.default_rng(seed)
    W = 44
    a = Art(-W / 2 - 1, W / 2 + 1, -0.3, 22, S)
    T = []
    for row in range(3):
        n = [15, 14, 10][row]
        for i in range(n):
            u = (i + r.random()) / n * 2 - 1
            T.append(
                (row, u * (W * 0.46 - row * 2), (1 - 0.30 * abs(u) ** 1.7) * r.uniform(0.62, 1.0) * (1 - 0.06 * row))
            )
    for row, x, s in T:
        H = 19 * s
        w = H * r.uniform(0.13, 0.18)
        y0 = 0.2 - (row - 2) * 0.25
        N = int(H * 0.62) + 3
        for i in range(N):
            u = (i + 0.3) / N
            y = y0 + 0.6 + (H - 0.8) * u
            hw = w * (1 - u) ** 0.8 * r.uniform(0.85, 1.12) + 0.06
            th = H / N * 1.5
            fr = [
                (-hw, y - hw * 0.40 - th * 0.1),
                (-hw * 0.55, y - th * 0.52),
                (-hw * 0.2, y - th * 0.36),
                (hw * 0.2, y - th * 0.5),
                (hw * 0.6, y - th * 0.40),
                (hw, y - hw * 0.40 - th * 0.1),
            ]
            pl = [(x, y + th * 0.5)] + [(x + q[0], q[1]) for q in fr]
            a.fill(pl, (0.86 if snow else 0.30) - 0.10 * (2 - row))
            if snow:
                a.grad(pl, y + th * 0.3, 0.95 - 0.1 * (2 - row), y - th * 0.5, 0.45)
            for q in range(3 if row == 2 else 2):
                f = r.uniform(-0.9, 1)
                X = x + f * hw
                Y = y - abs(f) * hw * 0.38 - th * r.uniform(0.05, 0.34)
                a.brush([(X, Y), (X + f * 0.12, Y - th * 0.34)], 1.15, 0.5, ink=[0.62, 0.8, 1][row])
            a.brush([(x + hw * 0.1, y + th * 0.34), (x + hw * 0.98, y - hw * 0.36)], 0.7, 1.05, ink=[0.6, 0.8, 1][row])
            a.brush(
                [(x - hw * 0.1, y + th * 0.34), (x - hw * 0.98, y - hw * 0.36)], 0.5, 0.75, ink=[0.5, 0.65, 0.8][row]
            )
    return a.save(name)


if __name__ == "__main__":
    for sn, t in ((1, "w"), (0, "g")):
        for i, (H, W) in enumerate([(16, 6.4), (18.5, 7.2), (20.5, 8.2), (22.5, 9.2), (24.6, 9.0)]):
            cedar(f"ced{i+1}_{t}", i * 7 + 3, H, W, sn)
        for i in range(4):
            pine(f"pine{i+1}_{t}", i * 5 + 2, sn)
        for i in range(3):
            bare(f"bare{i+1}_{t}", i * 11 + 5)
        grass(f"grs1_{t}", 4, 1, sn)
        grass(f"grs2_{t}", 9, 0, sn)
        isle(f"isle1_{t}", 3, 15)
        isle(f"isle2_{t}", 8, 10)
        for i in range(3):
            grove(f"grove{i+1}_{t}", i * 7 + 3, sn)
    for i in range(3):
        bare(f"leaf{i+1}_g", i * 13 + 7, leaf=9)
    willow("leaf4_g", 6)
