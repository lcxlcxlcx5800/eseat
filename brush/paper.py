# 横卷用的三种纸：磁青、金笺、宣纸。都能平铺
import cairocffi as cairo, numpy as np, math, os
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../art/")
N = 560


def make(name, base, fib, fleck, nf, q, leaf=0, seed=8):
    r = np.random.default_rng(seed)
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, N, N)
    c = cairo.Context(s)
    c.set_source_rgb(*base)
    c.paint()
    c.set_line_cap(cairo.LINE_CAP_ROUND)

    def wrap(f, x, y, m):
        for dx in (-N, 0, N):
            for dy in (-N, 0, N):
                if -m < x + dx < N + m and -m < y + dy < N + m:
                    f(x + dx, y + dy)

    if leaf:
        S = N / 4
        for j in range(4):
            for i in range(4):
                x = (i + 0.5 * (j % 2)) * S
                y = j * S
                k = r.uniform(-0.045, 0.045)

                def f(X, Y):
                    c.rectangle(X, Y, S, S)
                    (
                        c.set_source_rgba(1, 0.96, 0.80, max(0, k) * 2.2)
                        if k > 0
                        else c.set_source_rgba(0.45, 0.28, 0.06, -k * 2.2)
                    )
                    c.fill()
                    c.set_source_rgba(1, 0.96, 0.78, 0.34)
                    c.rectangle(X, Y, 3, S)
                    c.fill()
                    c.rectangle(X, Y, S, 2.4)
                    c.fill()

                wrap(f, x, y, S)
    for i in range(1300):
        x, y = r.random(2) * N
        a = r.random() * math.pi * 2
        L = r.uniform(8, 46)
        k = r.uniform(-1.1, 1.1)
        d = r.random() < 0.5
        al = r.uniform(0.05, 0.15)
        w = r.uniform(0.35, 0.95)

        def f(X, Y):
            c.set_source_rgba(*(fib[0] if d else fib[1]), al if d else al * 1.3)
            c.set_line_width(w)
            c.move_to(X, Y)
            c.curve_to(
                X + math.cos(a) * L * 0.35,
                Y + math.sin(a) * L * 0.35,
                X + math.cos(a + k) * L * 0.7,
                Y + math.sin(a + k) * L * 0.7,
                X + math.cos(a + k * 1.4) * L,
                Y + math.sin(a + k * 1.4) * L,
            )
            c.stroke()

        wrap(f, x, y, 50)
    for i in range(nf):
        x, y = r.random(2) * N
        z = r.uniform(0.6, 2.1) * (1.5 if r.random() < 0.12 else 1)
        n = r.integers(4, 6)
        P = [
            (
                math.cos(j / n * 6.283 + r.random() * 0.6) * z * r.uniform(0.6, 1.25),
                math.sin(j / n * 6.283 + r.random() * 0.6) * z * r.uniform(0.6, 1.25),
            )
            for j in range(n)
        ]
        g = r.uniform(0.40, 0.95)

        def f(X, Y):
            c.set_source_rgba(*fleck, g)
            c.move_to(X + P[0][0], Y + P[0][1])
            [c.line_to(X + p[0], Y + p[1]) for p in P[1:]]
            c.close_path()
            c.fill()

        wrap(f, x, y, 6)
    a = np.ndarray((N, N, 4), np.uint8, s.get_data())[..., :3][..., ::-1].astype(np.float32)
    K = np.hypot(*np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N))
    m = np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * np.exp(-((K / 6) ** 2))))
    m /= np.abs(m).max()
    a = np.clip(a * (1 + m[..., None] * 0.075) + r.standard_normal((N, N))[..., None] * 1.2, 0, 255).astype(np.uint8)
    Image.fromarray(a).save(OUT + name + ".webp", "WEBP", quality=q, method=6)
    print(name, os.path.getsize(OUT + name + ".webp") // 1024, "KB")


make("p_night", (0.066, 0.128, 0.262), ((0.02, 0.05, 0.13), (0.30, 0.42, 0.62)), (0.90, 0.72, 0.42), 150, 86)
make("p_gold", (0.878, 0.735, 0.455), ((0.62, 0.42, 0.16), (1, 0.95, 0.78)), (1, 0.93, 0.70), 60, 86, leaf=1, seed=5)
make("p_day", (0.944, 0.928, 0.888), ((0.60, 0.56, 0.46), (1, 1, 0.98)), (0.80, 0.64, 0.32), 26, 86, seed=3)
