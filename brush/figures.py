# 人、灯、电杆、船、长椅、鹤
from flora import *


def smooth(P, n=10):  # 过点的光滑曲线
    P = np.array(P, float)
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    o = []
    for i in range(1, len(Q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
            o.append(
                0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)
            )
    o.append(P[-1])
    return np.array(o)


def person(name, snow, S=170):
    a = Art(-1.0, 1.0, -0.04, 2.36, S)
    LW = 2.5
    # 腿和靴子
    for x, d in ((-0.085, -0.02), (0.060, 0.01)):
        a.fill([(x - 0.040, 0.40), (x + 0.040, 0.40), (x + 0.034, 0.09), (x - 0.034, 0.09)], 0.16)
        a.brush([(x - 0.040, 0.40), (x - 0.034, 0.09)], LW * 0.8)
        a.brush([(x + 0.040, 0.40), (x + 0.034, 0.09)], LW * 0.9)
        B = smooth(
            [
                (x + 0.044, 0.15),
                (x + 0.040, 0.02),
                (x - 0.03, 0.0),
                (x - 0.125, 0.004),
                (x - 0.135, 0.036),
                (x - 0.06, 0.085),
                (x - 0.044, 0.15),
            ],
            6,
        )
        a.fill([tuple(p) for p in B], 0.10)
        a.brush(B, LW * 0.8, LW * 0.8, LW)
    # 箱子：左手提着
    q = [(-0.50, 0.43), (-0.17, 0.40), (-0.185, 0.62), (-0.51, 0.65)]
    a.fill(q, 0.34)
    a.brush(q + [q[0]], LW * 0.8)
    [a.brush([(x, 0.425 - (x + 0.5) * 0.09), (x - 0.012, 0.645 - (x + 0.5) * 0.09)], LW * 0.6) for x in (-0.42, -0.25)]
    a.brush(curve([(-0.40, 0.64), (-0.34, 0.735), (-0.28, 0.63)], 8), LW * 0.8)
    # 长外套
    L = smooth(
        [
            (-0.060, 1.44),
            (-0.150, 1.375),
            (-0.190, 1.22),
            (-0.185, 1.02),
            (-0.215, 0.78),
            (-0.275, 0.52),
            (-0.315, 0.345),
        ],
        8,
    )
    R = smooth(
        [(0.075, 1.44), (0.165, 1.37), (0.205, 1.20), (0.185, 1.02), (0.215, 0.80), (0.275, 0.54), (0.320, 0.33)], 8
    )
    H = curve([L[-1], (-0.02, 0.255), R[-1]], 16)
    coat = [tuple(p) for p in L] + [tuple(p) for p in H] + [tuple(p) for p in R[::-1]]
    a.fill(coat, 0.24)
    a.grad(coat, 1.45, 0.34, 0.30, 0.13)
    for P in (
        [(-0.02, 1.00), (-0.045, 0.70), (-0.10, 0.33)],
        [(0.045, 1.0), (0.075, 0.72), (0.115, 0.32)],
        [(0.105, 0.98), (0.150, 0.72), (0.215, 0.35)],
        [(-0.100, 0.98), (-0.140, 0.72), (-0.205, 0.36)],
        [(0.012, 1.40), (0.004, 1.20), (0.010, 1.05)],
    ):
        a.brush(smooth(P, 8), LW * 0.35, LW * 0.5, LW * 0.8, ink=0.8)
    a.brush(curve([(-0.186, 1.045), (0, 1.000), (0.186, 1.045)], 12), LW * 0.8)
    a.brush(curve([(-0.187, 0.985), (0, 0.940), (0.187, 0.985)], 12), LW * 0.8)
    a.brush(L, LW * 0.7, LW, LW * 1.1)
    a.brush(R, LW * 0.8, LW * 1.1, LW * 1.25)
    a.brush(H, LW * 0.9)
    # 左臂垂着提箱子，右臂举伞
    A = [
        (-0.150, 1.36),
        (-0.215, 1.24),
        (-0.285, 1.02),
        (-0.350, 0.78),
        (-0.300, 0.745),
        (-0.225, 0.96),
        (-0.165, 1.12),
    ]
    A = smooth(A + [A[0]], 6)
    a.fill([tuple(p) for p in A], 0.28)
    a.brush(A, LW * 0.8, LW * 0.8, LW)
    a.dot(-0.330, 0.752, 0.030, 0.034, 0, "T", 0.8, LW * 0.6)
    A = smooth(
        [(0.150, 1.36), (0.235, 1.27), (0.262, 1.14), (0.215, 1.06), (0.130, 1.13), (0.095, 1.22), (0.150, 1.36)], 6
    )
    a.fill([tuple(p) for p in A], 0.28)
    a.brush(A, LW * 0.8, LW * 0.8, LW)
    # 伞：斜搭在肩上，看见整个伞面。伞面走B通道(朱红)
    cx, cy, rx, ry, hx, hy = 0.045, 1.700, 0.690, 0.430, 0.085, 1.862
    n = 28
    rim = []
    for i in range(n):
        t0, t1 = i / n * TAU, (i + 1) / n * TAU
        for q in range(5):
            t = t0 + (t1 - t0) * q / 5
            k = 1 - 0.030 * math.sin(q / 5 * math.pi)
            rim.append((cx + math.cos(t) * rx * k, cy + math.sin(t) * ry * k - 0.03 * math.cos(t)))
    a.fill(rim, 0.62, leaf=1)
    a.grad(rim, cy + ry, 0.95, cy - ry, 0.30)
    if snow:  # 伞顶上积的雪
        S1 = [
            (cx + math.cos(t) * rx * 0.90, cy + math.sin(t) * ry * 0.90 - 0.03 * math.cos(t))
            for t in np.linspace(math.pi * 0.10, math.pi * 0.90, 22)
        ]
        S2 = [
            (
                hx + math.cos(t) * rx * 0.34 + 0.02 * math.sin(t * 7),
                hy - 0.015 + math.sin(t) * ry * 0.10 + 0.018 * math.sin(t * 9 + 1),
            )
            for t in np.linspace(math.pi * 0.96, math.pi * 0.04, 22)
        ]
        sn = S1 + S2
        a.fill(sn, 1.0, leaf=0)
        a.brush(S2, LW * 0.5, LW * 0.5, LW * 0.8, ink=0.8)
    for i in range(n):
        p = rim[i * 5]
        f = 0.10
        b = ((p[0] - hx) * 0.5 + hx + (p[1] - hy) * 0.03, (p[1] - hy) * 0.5 + hy + 0.030)
        C = curve([(hx + (p[0] - hx) * f, hy + (p[1] - hy) * f), b, p], 10)
        a.brush(C, LW * 0.42, LW * 0.62, ink=0.9)
    for k in (0.30, 0.80):
        a.brush(
            [(hx + (x - hx) * k, hy + (y - hy) * k + 0.018 * (1 - k)) for x, y in rim]
            + [(hx + (rim[0][0] - hx) * k, hy + (rim[0][1] - hy) * k + 0.018 * (1 - k))],
            LW * 0.42,
            ink=0.8,
        )
    a.brush(rim + [rim[0]], LW * 0.95)
    a.dot(hx, hy, 0.050, 0.034, 0, "T", 0.2, LW * 0.7)
    a.brush([(hx, hy + 0.01), (hx + 0.018, hy + 0.085)], LW * 1.6, LW * 1.0)
    a.brush([(0.118, 1.265), (0.095, 1.13)], LW * 1.0)
    a.dot(0.112, 1.215, 0.030, 0.036, 0, "T", 0.8, LW * 0.6)
    return a.save(name)


def lamp(name, snow, S=130):
    a = Art(-1.15, 0.45, -0.03, 4.0, S)
    LW = 2.3
    a.fill([(-0.045, 0), (0.045, 0), (0.030, 3.55), (-0.030, 3.55)], 0.16)
    a.brush([(-0.045, 0), (-0.030, 3.55)], LW * 0.9)
    a.brush([(0.045, 0), (0.030, 3.55)], LW * 1.2)
    q = [(-0.12, 0), (0.12, 0), (0.085, 0.34), (0.055, 0.42), (-0.055, 0.42), (-0.085, 0.34)]
    a.fill(q, 0.16)
    a.brush(q[:1] + q[2:] + [q[1]], 0.1)
    a.brush([(-0.12, 0), (-0.085, 0.34), (-0.055, 0.42), (0.055, 0.42), (0.085, 0.34), (0.12, 0)], LW)
    [a.brush([(-0.05, y), (0.05, y)], LW * 0.8) for y in (1.1, 1.16, 3.30)]
    a.brush(curve([(0, 3.55), (0.0, 3.70), (0.0, 3.80)], 6), LW * 1.6, LW * 0.6)
    a.dot(0, 3.80, 0.035, k="T", v=0.3, line=LW * 0.7)
    C = smooth([(-0.02, 3.34), (-0.10, 3.62), (-0.34, 3.72), (-0.58, 3.62), (-0.62, 3.50)], 10)
    a.brush(C, LW * 1.2)
    a.brush(
        smooth([(-0.02, 3.18), (-0.16, 3.34), (-0.30, 3.52), (-0.24, 3.60), (-0.18, 3.53), (-0.22, 3.47)], 9),
        LW * 0.9,
        LW * 0.5,
    )
    x, y = -0.62, 3.44
    D = (
        [(x - 0.045, y + 0.06), (x + 0.045, y + 0.06), (x + 0.075, y - 0.02)]
        + [tuple(p) for p in curve([(x + 0.075, y - 0.02), (x + 0.22, y - 0.08), (x + 0.31, y - 0.22)], 8)]
        + [(x - 0.31, y - 0.22)]
        + [tuple(p) for p in curve([(x - 0.31, y - 0.22), (x - 0.22, y - 0.08), (x - 0.075, y - 0.02)], 8)]
    )
    a.dot(x, y - 0.245, 0.085, 0.085, 0, "B", 1)
    a.dot(x, y - 0.245, 0.085, 0.085, 0, "T", 1)
    a.fill(D, 0.20)
    a.brush(D + [D[0]], LW)
    if snow:
        Q = (
            [tuple(p) for p in curve([(x - 0.24, y - 0.09), (x - 0.12, y + 0.12), (x, y + 0.13)], 8)]
            + [tuple(p) for p in curve([(x, y + 0.13), (x + 0.13, y + 0.12), (x + 0.24, y - 0.09)], 8)]
            + [tuple(p) for p in curve([(x + 0.24, y - 0.09), (x, y + 0.04), (x - 0.24, y - 0.09)], 8)]
        )
        a.fill(Q, 1)
        a.brush(Q + [Q[0]], LW * 0.6)
    return a.save(name)


def pole(name, snow, S=46):  # 电杆：铁路边一根根往后跑的那种
    a = Art(-0.75, 0.75, -1.0, 14.2, S)
    LW = 2.0
    a.fill([(-0.10, -1), (0.10, -1), (0.062, 14), (-0.062, 14)], 0.18)
    a.brush([(-0.10, -1), (-0.062, 14)], LW * 0.8)
    a.brush([(0.10, -1), (0.062, 14)], LW * 1.1)
    for y, w in ((13.35, 0.46), (12.55, 0.38)):
        q = [(-w, y - 0.07), (w, y - 0.07), (w, y + 0.07), (-w, y + 0.07)]
        a.fill(q, 0.2)
        a.brush(q + [q[0]], LW * 0.75)
        a.brush([(-w * 0.52, y - 0.07), (-0.09, y - 0.62)], LW * 0.7)
        a.brush([(w * 0.52, y - 0.07), (0.09, y - 0.62)], LW * 0.7)
        for x in (-w * 0.86, w * 0.86):
            a.fill(
                [
                    (x - 0.05, y + 0.07),
                    (x + 0.05, y + 0.07),
                    (x + 0.065, y + 0.20),
                    (x + 0.04, y + 0.30),
                    (x - 0.04, y + 0.30),
                    (x - 0.065, y + 0.20),
                ],
                0.9,
            )
            a.brush(
                [
                    (x - 0.05, y + 0.07),
                    (x - 0.065, y + 0.20),
                    (x - 0.04, y + 0.30),
                    (x + 0.04, y + 0.30),
                    (x + 0.065, y + 0.20),
                    (x + 0.05, y + 0.07),
                ],
                LW * 0.7,
            )
        if snow:
            a.fill([(-w, y + 0.07), (w, y + 0.07), (w * 0.96, y + 0.13), (-w * 0.96, y + 0.13)], 1)
    for i in range(9):
        y = 4 + i * 0.62
        s = 1 if i % 2 else -1
        a.brush([(s * 0.10, y), (s * 0.24, y + 0.02)], LW * 0.9)
    return a.save(name)


def sail(name, S=36):
    a = Art(-4.6, 4.6, -0.35, 8.0, S)
    LW = 1.7
    H = smooth([(-3.6, 1.02), (-3.0, 0.18), (-1.4, -0.18), (1.4, -0.18), (2.9, 0.12), (3.9, 1.25)], 8)
    hull = [tuple(p) for p in H] + [tuple(p) for p in curve([(3.9, 1.25), (0, 0.42), (-3.6, 1.02)], 14)]
    a.fill(hull, 0.22)
    a.brush(hull + [hull[0]], LW)
    a.brush(curve([(-3.35, 0.72), (0, 0.16), (3.5, 0.86)], 12), LW * 0.6)
    a.brush([(0.25, 0.4), (0.18, 7.6)], LW * 1.5, LW * 0.9)
    L = smooth([(-1.75, 1.35), (-2.05, 3.2), (-1.75, 5.2), (-0.65, 7.0)], 8)
    R = smooth([(1.75, 1.5), (1.75, 3.4), (1.55, 5.4), (1.05, 7.15)], 8)
    s = [tuple(p) for p in L] + [tuple(p) for p in R[::-1]]
    a.fill(s, 0.80)
    a.brush(L, LW)
    a.brush(R, LW * 1.2)
    m = len(L)
    for i in range(7):
        j = int(i * (m - 1) / 6)
        a.brush(
            curve([L[j], ((L[j][0] + R[j][0]) / 2, (L[j][1] + R[j][1]) / 2 - 0.12), R[j]], 8),
            LW * (1.0 if i in (0, 6) else 0.75),
        )
    q = [(-3.0, 0.86), (-1.5, 0.60), (-1.55, 1.35), (-2.9, 1.52)]
    a.fill(q, 0.2)
    a.brush(q + [q[0]], LW * 0.8)
    a.dot(-2.25, 1.08, 0.17, 0.20, 0, "B", 1, LW * 0.6)
    a.brush([(-3.4, 1.0), (-4.2, 0.1)], LW * 0.8)
    return a.save(name)


def bench(name, snow, S=100):
    a = Art(-1.05, 1.05, -0.02, 1.05, S)
    LW = 2.0
    for x in (-0.80, 0.80):
        a.brush([(x, 0.0), (x, 0.46)], LW * 1.3)
        a.brush([(x - 0.10, 0.0), (x - 0.02, 0.46)], LW)
        a.brush([(x, 0.44), (x + 0.03, 0.94)], LW * 1.2)
    for y, h, t in ((0.44, 0.05, 0.2), (0.66, 0.09, 0.24), (0.83, 0.09, 0.24)):
        q = [(-0.95, y), (0.95, y), (0.95, y + h), (-0.95, y + h)]
        a.fill(q, t)
        a.brush(q + [q[0]], LW * 0.8)
    if snow:
        Q = [(-0.93, 0.49)] + [(x, 0.565 + 0.02 * math.sin(x * 7)) for x in np.linspace(-0.9, 0.9, 14)] + [(0.93, 0.49)]
        a.fill(Q, 1)
        a.brush(Q, LW * 0.7)
        Q = (
            [(-0.94, 0.92)]
            + [(x, 0.965 + 0.012 * math.sin(x * 9)) for x in np.linspace(-0.9, 0.9, 14)]
            + [(0.94, 0.92)]
        )
        a.fill(Q, 1)
        a.brush(Q, LW * 0.6)
    return a.save(name)


def crane(i, S=100):
    a = Art(-1.72, 1.72, -1.3, 1.45, S)
    LW = 1.9
    th = i / 10 * TAU
    u = 0.26 + 0.74 * math.cos(th)
    tip = 0.20 + 0.98 * math.cos(th - 0.55)

    def wing(x0, sc, tone, far):
        R = curve(
            [(x0 - 0.20, 0.05), (x0 - 0.08, 0.58 * u + 0.07), (x0 + 0.34 * sc, u * 1.08), (x0 + 1.02 * sc, tip)], 26
        )
        B = curve(
            [
                (x0 + 1.02 * sc, tip),
                (x0 + 0.70 * sc, u * 0.66 - 0.06),
                (x0 + 0.42 * sc, 0.30 * u - 0.13),
                (x0 + 0.24, -0.05),
            ],
            26,
        )
        P = [tuple(p) for p in R] + [tuple(p) for p in B]
        a.fill(P, tone)
        m = 26
        k = int(m * 0.60)
        Q = [tuple(p) for p in R[k:]] + [tuple(p) for p in B[: m - k + 1]]
        a.fill(Q, 0.02)
        for j in range(2, 24):  # 翎毛
            q = R[j]
            p = B[m - 1 - j] if j < k else B[max(0, int((m - 1 - j) * 1.0))]
            f = 0.18 if j < k else 0.10
            s = (q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f)
            e = (q[0] + (p[0] - q[0]) * (0.97 if j % 2 else 0.86), q[1] + (p[1] - q[1]) * (0.97 if j % 2 else 0.86))
            mid = ((s[0] + e[0]) / 2 + 0.05 * sc, (s[1] + e[1]) / 2)
            a.brush(curve([s, mid, e], 7), LW * 0.30, LW * 0.50, ink=0.62 if j < k else 0.95)
        a.brush(R, LW * 0.8, LW * 0.7, LW * 1.25)
        a.brush(B, LW * 0.7, LW * 0.7, LW * 0.9)

    wing(0.13, 1.12, 0.80, 1)
    [
        a.brush(smooth([(0.40, -0.03 + d), (0.80, -0.075 + d), (1.22, -0.10 + d * 1.4)], 7), LW * 1.1, LW * 0.7)
        for d in (0.0, -0.035)
    ]
    T = smooth([(0.26, 0.075), (0.48, 0.060), (0.70, -0.050), (0.50, -0.110), (0.28, -0.085)], 7)
    a.fill([tuple(p) for p in T], 0.02)
    [
        a.brush(curve([(0.34, 0.03 - j * 0.03), (0.50, 0.02 - j * 0.03), (0.66, -0.045 - j * 0.012)], 6), LW * 0.5)
        for j in range(4)
    ]
    a.brush(T, LW * 0.8)
    E = [(math.cos(t) * 0.44 + 0.04, math.sin(t) * 0.135 - 0.004) for t in np.linspace(0, TAU, 40)]
    a.fill(E, 1)
    a.brush(E + [E[0]], LW * 0.9)
    N = curve([(-0.28, 0.02), (-0.62, 0.125), (-0.90, 0.015), (-1.18, 0.075)], 22)
    d = np.gradient(N, axis=0)
    l = np.hypot(d[:, 0], d[:, 1])
    nn = np.stack([-d[:, 1] / l, d[:, 0] / l], 1)
    w = np.linspace(0.085, 0.026, 22)[:, None]
    a.fill([tuple(p) for p in N + nn * w] + [tuple(p) for p in (N - nn * w)[::-1]], 1)
    K = slice(9, 21)
    a.fill([tuple(p) for p in (N + nn * w)[K]] + [tuple(p) for p in (N - nn * w)[K][::-1]], 0.03)
    a.brush(N + nn * w, LW * 0.8)
    a.brush(N - nn * w, LW * 0.9)
    h = [(math.cos(t) * 0.072 - 1.205, math.sin(t) * 0.054 + 0.084) for t in np.linspace(0, TAU, 20)]
    a.fill(h, 1)
    a.brush(h + [h[0]], LW * 0.75)
    a.fill([(-1.245, 0.128), (-1.205, 0.142), (-1.165, 0.130), (-1.20, 0.104)], 0.6, leaf=1)
    a.fill([(-1.262, 0.100), (-1.50, 0.050), (-1.262, 0.060)], 0.30)
    a.brush([(-1.262, 0.100), (-1.50, 0.050), (-1.262, 0.060)], LW * 0.7)
    wing(-0.02, 1.0, 1, 0)
    return a.save(f"crane{i}")


SONG = next(
    (
        f
        for f in (
            ("/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc", 2),
            ("/System/Library/Fonts/Supplemental/Songti.ttc", 0),
        )
        if os.path.exists(f[0])
    ),
    None,
)  # 灯笼上那个字用的宋体


def glyph(a, ch, x, y, size, k="L", sx=1.0):  # 把一个字印在某处：x,y是字心
    from PIL import Image, ImageDraw, ImageFont

    f = ImageFont.truetype(SONG[0], int(size * a.S), index=SONG[1])
    X, Y = a.P((x, y))
    im = Image.new("L", (a.w, a.h), 0)
    d = ImageDraw.Draw(im)
    d.text((X, Y), ch, font=f, fill=255, anchor="mm")
    if sx != 1:
        im = im.transform((a.w, a.h), Image.AFFINE, (1 / sx, 0, X - X / sx, 0, 1, 0), Image.BICUBIC)
    m = np.array(im)
    b = np.frombuffer(a.f[k].get_data(), np.uint8).reshape(a.h, a.f[k].get_stride())
    b = b.copy()
    b[:, : a.w] = np.maximum(b[:, : a.w], m)
    s = cairo.ImageSurface.create_for_data(bytearray(b.tobytes()), cairo.FORMAT_A8, a.w, a.h, a.f[k].get_stride())
    a.f[k] = s
    a.c[k] = cairo.Context(s)


def post(name, snow, S=110):  # 路口的灯架：一根柱，一道横木，一顶小瓦檐
    a = Art(-1.50, 0.80, -0.02, 6.5, S)
    LW = 2.4
    w = 0.062
    a.fill([(-w, 0), (w, 0), (w * 0.86, 6.02), (-w * 0.86, 6.02)], 0.16)
    a.brush([(-w, 0), (-w * 0.86, 6.0)], LW * 0.8)
    a.brush([(w, 0), (w * 0.86, 6.0)], LW * 1.25)
    for x, y0, y1 in ((-0.018, 0.3, 2.6), (0.022, 1.2, 3.4), (-0.006, 3.0, 4.7), (0.026, 4.2, 5.4)):
        a.brush([(x, y0), (x + 0.006, (y0 + y1) / 2), (x - 0.004, y1)], LW * 0.3, LW * 0.3, LW * 0.6, ink=0.75)
    for y in (3.92, 4.02):
        a.brush([(-w * 1.25, y), (w * 1.25, y)], LW * 0.9)
    B = [(-1.22, 5.40), (0.36, 5.40), (0.36, 5.52), (-1.22, 5.52)]
    a.fill(B, 0.18)
    a.brush(B + [B[0]], LW * 0.9)
    a.brush([(-1.18, 5.455), (0.32, 5.455)], LW * 0.35, ink=0.7)
    C = smooth([(-w * 0.8, 4.62), (-0.16, 4.98), (-0.40, 5.26), (-0.66, 5.39)], 10)
    C2 = smooth([(-w * 0.8, 4.78), (-0.13, 5.06), (-0.34, 5.28), (-0.54, 5.39)], 10)
    a.fill([tuple(p) for p in C] + [tuple(p) for p in C2[::-1]], 0.18)
    a.brush(C, LW)
    a.brush(C2, LW * 0.7)
    # 瓦檐：两头翘一点
    E = [tuple(p) for p in curve([(-1.42, 5.70), (-1.10, 5.60), (-0.42, 5.585)], 10)] + [
        tuple(p) for p in curve([(-0.42, 5.585), (0.30, 5.60), (0.58, 5.70)], 10)
    ][1:]
    R = [(0.40, 5.98), (0.30, 6.12), (-1.14, 6.12), (-1.24, 5.98)]
    P = E + [(0.50, 5.80)] + R + [(-1.34, 5.80)]
    a.fill(P, 0.30)
    a.grad(P, 6.12, 0.40, 5.58, 0.16)
    n = 17
    for i in range(1, n):
        u = i / n
        x0 = -1.40 + 1.96 * u
        x1 = -1.18 + 1.52 * u
        y0 = 5.60 + 0.10 * abs(2 * u - 1) ** 2.4
        a.brush([(x1, 6.08), ((x0 + x1) / 2 + 0.004 * (2 * u - 1), 5.85), (x0, y0)], LW * 0.42, LW * 0.62, ink=0.9)
    a.brush(E, LW * 1.15)
    a.brush([(x, y + 0.045) for x, y in E], LW * 0.45, ink=0.8)
    a.brush([E[-1], (0.50, 5.80), (0.40, 5.98), (0.30, 6.12)], LW * 0.9)
    a.brush([E[0], (-1.34, 5.80), (-1.24, 5.98), (-1.14, 6.12)], LW * 0.9)
    G = [(-1.20, 6.10), (0.36, 6.10), (0.32, 6.20), (-1.16, 6.20)]
    a.fill(G, 0.2)
    a.brush(G + [G[0]], LW * 0.9)
    if snow:
        xs = np.linspace(-1.36, 0.52, 34)
        lo = [
            (x, 5.72 + 0.10 * abs((x + 0.42) / 0.94) ** 2.4 + 0.022 * math.sin(x * 9) + 0.014 * math.sin(x * 23))
            for x in xs
        ]
        hi = (
            [(-1.22, 6.20)]
            + [(x, 6.27 + 0.03 * math.sin((x + 1.2) * 4)) for x in np.linspace(-1.12, 0.28, 14)]
            + [(0.38, 6.20)]
        )
        Q = lo + hi[::-1]
        a.fill(Q, 1.0)
        a.grad(Q, 6.3, 1.0, 5.7, 0.86)
        a.brush(lo, LW * 0.7)
        a.brush(hi, LW * 0.8)
        a.brush([lo[0], hi[0]], LW * 0.7)
        a.brush([lo[-1], hi[-1]], LW * 0.8)
        q = [(-1.21, 5.52), (0.35, 5.52), (0.33, 5.565), (-1.19, 5.565)]
        a.fill(q, 1)
    return a.save(name)


def lantern(name, snow, S=170):  # 红灯：真的是一盏红灯笼
    a = Art(-0.60, 0.60, -0.02, 1.86, S)
    LW = 2.6
    cy = 0.98
    hh = 0.50
    wx = lambda v: 0.215 + 0.225 * (1 - abs(v) ** 2.5)
    V = np.linspace(-1, 1, 41)
    L = [(-wx(v), cy + hh * v) for v in V]
    R = [(wx(v), cy + hh * v) for v in V]
    body = L + R[::-1]
    a.brush([(0, 1.52), (0, 1.86)], LW * 0.9)
    a.dot(0, 1.80, 0.022, k="T", v=0.2, line=LW * 0.7)
    a.fill(body, 0.55, leaf=1)
    X, Y = a.P((0, cy - 0.02))
    c = a.path("T", body)
    c.save()
    c.set_operator(cairo.OPERATOR_DEST_OUT)
    c.set_source_rgba(0, 0, 0, 1)
    c.fill_preserve()
    c.restore()
    g = cairo.RadialGradient(X, Y, 0, X, Y, 0.60 * S)
    [g.add_color_stop_rgba(p, 0, 0, 0, t) for p, t in ((0, 1.0), (0.35, 0.86), (0.75, 0.44), (1, 0.18))]
    c.set_source(g)
    c.fill()
    for i in range(1, 14):
        v = -1 + 2 * i / 14
        x = wx(v)
        y = cy + hh * v
        a.brush(curve([(-x, y), (0, y - 0.030 * (1 - 0.2 * v)), (x, y)], 18), LW * 0.55, LW * 0.55, LW * 0.40, ink=0.92)
    for u in (-0.80, 0.80):
        a.brush([(wx(v) * u, cy + hh * v - 0.018 * (1 - u * u)) for v in V], LW * 0.35, ink=0.45)
    glyph(a, "候", 0, cy - 0.015, 0.50, sx=0.94)
    a.brush(L, LW * 0.9)
    a.brush(R, LW * 1.25)
    for y0, y1 in ((cy + hh - 0.012, cy + hh + 0.085), (cy - hh - 0.085, cy - hh + 0.012)):
        q = [(-0.222, y0), (0.222, y0), (0.214, y1), (-0.214, y1)]
        a.fill(q, 0.12)
        a.brush(q + [q[0]], LW * 0.9)
        a.brush([(-0.205, (y0 + y1) / 2), (0.205, (y0 + y1) / 2)], LW * 0.5)
    a.brush(curve([(-0.12, cy + hh + 0.085), (0, cy + hh + 0.21), (0.12, cy + hh + 0.085)], 10), LW * 0.8)
    a.dot(0, cy - hh - 0.112, 0.030, k="T", v=0.4, line=LW * 0.7)
    for i in range(9):
        x = -0.040 + i * 0.010
        a.brush(
            curve(
                [(x * 0.5, cy - hh - 0.135), (x * 0.9, cy - hh - 0.24), (x * 1.25, cy - hh - 0.40 + 0.012 * (i % 3))], 8
            ),
            LW * 0.55,
            LW * 0.4,
            ink=0.95,
        )
    a.fill(
        [(-0.022, cy - hh - 0.135), (0.022, cy - hh - 0.135), (0.05, cy - hh - 0.39), (-0.05, cy - hh - 0.39)],
        0.5,
        leaf=1,
        a=0.0,
    )
    if snow:
        q = [
            tuple(p) for p in curve([(-0.215, cy + hh + 0.080), (-0.10, cy + hh + 0.150), (0, cy + hh + 0.135)], 8)
        ] + [tuple(p) for p in curve([(0, cy + hh + 0.135), (0.12, cy + hh + 0.145), (0.215, cy + hh + 0.080)], 8)]
        a.fill(q, 1)
        a.brush(q, LW * 0.6)
    return a.save(name)


if __name__ == "__main__":
    for s, t in ((1, "w"), (0, "g")):
        person(f"person_{t}", s)
        lamp(f"lamp_{t}", s)
        pole(f"pole_{t}", s)
        bench(f"bench_{t}", s)
        post(f"sig_{t}", s)
        lantern(f"lan_{t}", s)
    sail("sail_w")
    sail("sail_g")
    [crane(i) for i in range(10)]
