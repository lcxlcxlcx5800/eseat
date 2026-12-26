# 帘子上的刺子绣：麻叶纹，一针一针，线头略有粗细。只存白线，底色交给样式表
import cairocffi as cairo, numpy as np, math, os
from PIL import Image

S = 58
w = S * math.sqrt(3)
W = round(w * 2)
H = round(S * 3)
k = 2
r = np.random.default_rng(3)
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W * k, H * k)
c = cairo.Context(s)
c.scale(k * W / (w * 2), k * H / (S * 3))
c.set_line_cap(cairo.LINE_CAP_ROUND)


def stitch(a, b, n):
    for i in range(n):
        t0, t1 = (i + 0.17) / n, (i + 0.80) / n
        j = r.normal(0, 0.22, 2)
        p = [(a[0] + (b[0] - a[0]) * t + j[0], a[1] + (b[1] - a[1]) * t + j[1]) for t in (t0, t1)]
        c.set_source_rgba(0, 0, 0, 0.20)
        c.set_line_width(1.5)
        c.move_to(p[0][0] + 0.4, p[0][1] + 0.9)
        c.line_to(p[1][0] + 0.4, p[1][1] + 0.9)
        c.stroke()
        c.set_source_rgba(1, 1, 1, r.uniform(0.40, 0.60))
        c.set_line_width(r.uniform(1.15, 1.5))
        c.move_to(*p[0])
        c.line_to(*p[1])
        c.stroke()


seen = set()


def edge(a, b, n):
    q = tuple(sorted([(round(a[0], 1), round(a[1], 1)), (round(b[0], 1), round(b[1], 1))]))
    if q in seen:
        return
    seen.add(q)
    stitch(a, b, n)


for row in range(-1, 5):
    for col in range(-1, 5):
        x = col * w + (row % 2) * w / 2
        y = row * S * 1.5
        V = [
            (x + S * math.cos(math.pi / 6 + i * math.pi / 3), y + S * math.sin(math.pi / 6 + i * math.pi / 3))
            for i in range(6)
        ]
        for i in range(6):
            a, b = V[i], V[(i + 1) % 6]
            o = (x, y)
            g = ((o[0] + a[0] + b[0]) / 3, (o[1] + a[1] + b[1]) / 3)
            edge(o, a, 8)
            edge(a, b, 8)
            edge(g, o, 5)
            edge(g, a, 5)
            edge(g, b, 5)
a = np.ndarray((H * k, W * k, 4), np.uint8, s.get_data()).copy()
al = np.maximum(a[..., 3:], 1)
rgb = np.clip(a[..., :3].astype(np.float32) * 255 / al, 0, 255)[..., ::-1]
o = np.dstack([rgb, a[..., 3]]).astype(np.uint8)
Image.fromarray(o, "RGBA").save(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "../art/stitch.webp"),
    "WEBP",
    quality=88,
    method=6,
    alpha_quality=85,
)
print(W, H, o.shape)
