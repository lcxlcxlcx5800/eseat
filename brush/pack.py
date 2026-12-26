# 线稿拼图集。R线 G底色 B灯或花叶 A覆盖
import json, os
from pam import load
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
D = HERE + "/out/k/"
OUT = HERE + "/../art/"
G = {
    **{k: (33, -14, 14.6) for k in ("ga", "gb", "gc")},
    **{k: (33, -12.5, 13) for k in ("gd", "ge")},
    **{k: (33, -12.5, 9.6) for k in ("ma", "mb")},
    "torii": (38, -6.6, 9.2),
    "boat": (44, -4.2, 4.4),
    "light": (28, -3, 15),
    "mound": (18, -26, 12.5),
    "car": (34, -9.8, 4.3),
    "sig": (110, -1.50, 6.5),
    "lan": (170, -0.60, 1.86),
    "lamp": (130, -1.15, 4.0),
    "person": (170, -1.0, 2.36),
    "pole": (46, -0.75, 14.2),
    "bench": (100, -1.05, 1.05),
    "sail": (36, -4.6, 8.0),
    "isle1": (20, -17, 13),
    "isle2": (20, -12, 13),
    "grs1": (90, -1.9, 2.3),
    "grs2": (90, -1.9, 2.3),
    "leaf4": (32, -6.4, 10.6),
    **{f"pine{i}": (32, -7.4, 11.2) for i in range(1, 5)},
    **{f"bare{i}": (32, -7.6, 11.8) for i in range(1, 4)},
    **{f"leaf{i}": (32, -7.6, 11.8) for i in range(1, 4)},
    **{f"grove{i}": (15, -23, 22) for i in range(1, 4)},
    **{f"crane{i}": (100, -1.72, 1.45) for i in range(10)},
}
for i, (H, W) in enumerate([(16, 6.4), (18.5, 7.2), (20.5, 8.2), (22.5, 9.2), (24.6, 9.0)]):
    G[f"ced{i+1}"] = (24, -W * 0.62, H + 0.5)


def crop(n, a, S, x0, y1):
    m = a[..., 3] > 5
    ys = np.where(m.any(1))[0]
    xs = np.where(m.any(0))[0]
    t, b, l, r = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
    return dict(n=n, a=a[t:b, l:r], S=S, x=x0 + l / S, y=y1 - b / S)


def sheet(s, W=4096, H=2560):
    L = []
    for k, (S, x0, y1) in G.items():
        p = f"{D}{k}.pam" if k.startswith("crane") else f"{D}{k}_{s}.pam"
        if os.path.exists(p):
            L.append(crop(k, load(p), S, x0, y1))
    if s == "w":
        L.append(crop("personc", load(D + "person_g.pam"), *G["person"]))
    L.sort(key=lambda x: -x["a"].shape[0])
    o = np.zeros((H, W, 4), np.uint8)
    X = Y = 4
    row = 0
    m = {}
    for x in L:
        h, w = x["a"].shape[:2]
        if X + w + 4 > W:
            X = 4
            Y += row + 7
            row = 0
        if Y + h + 4 > H:
            raise SystemExit(f'装不下 {x["n"]} {s} {Y}')
        o[Y : Y + h, X : X + w] = x["a"]
        m[x["n"]] = [
            round(v, 5) for v in (X / W, Y / H, w / W, h / H, w / x["S"], h / x["S"], x["x"] + w / x["S"] / 2, x["y"])
        ]
        X += w + 7
        row = max(row, h)
    print(s, "占用高度", Y + row, "个数", len(L))
    return o, m


def bleed(o):
    from scipy import ndimage as nd

    a = o[..., 3] > 0
    i = nd.distance_transform_edt(~a, return_distances=False, return_indices=True)
    r = o.copy()
    r[..., 1:3] = o[i[0], i[1]][..., 1:3]
    return r


def save(a, p, q=90):
    Image.fromarray(a).save(p, "WEBP", quality=q, method=6, exact=True, alpha_quality=95)
    print(os.path.basename(p), a.shape, os.path.getsize(p) // 1024, "KB")


if __name__ == "__main__":
    maps = {}
    for s in "wg":
        o, m = sheet(s)
        maps[s] = m
        save(bleed(o), OUT + f"atlas_{s}.webp")
    for n in ("far", "hill", "fuji"):
        a = load(f"{HERE}/out/g/{n}.pam").copy()
        maps[n] = [a.shape[1], a.shape[0]]
        save(bleed(a), OUT + n + ".webp", 84)
    open(HERE + "/../js/atlasmap.js", "w").write(
        "// 由brush/pack.py生成：[u,v,宽,高(图集比例), 宽,高(米), 中心x, 底y]\nexport default "
        + json.dumps(maps, separators=(",", ":"))
        + ";\n"
    )
