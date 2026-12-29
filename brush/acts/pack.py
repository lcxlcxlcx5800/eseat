# 把一条线的纸偶拼成一小张图集：art/<线>/act.webp，位置写进js/acts/<线>.map.js。
# python3 pack.py fuji   用法和别的图集一样：[u,v,宽,高(图集比例), 宽,高(米), 中心x, 底y]，后两个从关节量起
import importlib.util, json, math, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = HERE + "/../../"
sys.path[:0] = [HERE, HERE + "/..", HERE + "/../lines"]


def shelf(L, W, pad=6):
    L.sort(key=lambda q: -q["a"].shape[0])
    X, Y, row = pad, pad, 0
    for q in L:
        h, w = q["a"].shape[:2]
        if X + w + pad > W:
            X, Y, row = pad, Y + row + pad, 0
        q["X"], q["Y"] = X, Y
        X += w + pad
        row = max(row, h)
    return (Y + row + pad + 63) // 64 * 64


def crop(n, a, x, x0, y1, S):
    m = a[..., 3] > 5 if x is None else np.maximum(a[..., 3], x[..., 3]) > 6
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    t, b, l, r = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1
    return dict(n=n, a=a[t:b, l:r], x=None if x is None else x[t:b, l:r], x0=x0 + l / S, y0=y1 - b / S, S=S)


def bleed(o):  # 没盖住的地方填上旁边的颜色，缩小了边上才不串色
    from scipy import ndimage as nd

    a = o[..., 3] > 0
    i = nd.distance_transform_edt(~a, return_distances=False, return_indices=True)
    r = o.copy()
    r[..., 1:3] = o[i[0], i[1]][..., 1:3]
    return r


def main(line):
    # 照文件名取：lines/里也有同名的
    f = importlib.util.spec_from_file_location("act_" + line, f"{HERE}/{line}.py")
    M = importlib.util.module_from_spec(f)
    f.loader.exec_module(M)
    L = []
    if hasattr(M, "parts"):  # 平涂那几条线：每片记着自己的关节
        for n, (p, x, y) in M.parts().items():
            o, z = p.out()
            L.append(crop(n, o, z, p.x0 - x, p.y1 - y, p.S / p.ss))
    else:
        for n, f in M.PARTS.items():
            p = f()
            L.append(crop(n, p.arr(), None, p.x0, p.y1, p.S))
    two = L[0]["x"] is not None
    area = sum((q["a"].shape[0] + 6) * (q["a"].shape[1] + 6) for q in L)
    W = max(256, min(2048, (int(math.sqrt(area) * 1.15) + 63) // 64 * 64), (max(q["a"].shape[1] for q in L) + 12 + 63) // 64 * 64)
    H = shelf(L, W)
    A = np.zeros((H, W, 4), np.uint8)
    Z = np.zeros((H * 2, W, 3), np.uint8)
    out = {}
    for q in L:
        h, w = q["a"].shape[:2]
        X, Y = q["X"], q["Y"]
        o = q["a"].copy()
        if two:
            x = q["x"]
            o[..., 3] = np.maximum(o[..., 3], x[..., 3])
            Z[Y : Y + h, X : X + w] = x[..., :3]
            Z[Y + H : Y + H + h, X : X + w] = np.stack([x[..., 3], q["a"][..., 3], x[..., 3] * 0], -1)
        A[Y : Y + h, X : X + w] = o
        out[q["n"]] = [round(v, 5) for v in (X / W, Y / H, w / W, h / H, w / q["S"], h / q["S"], q["x0"] + w / q["S"] / 2, q["y0"])]
    d = ROOT + "art/" + ("" if line == "fuji" else line + "/")
    if two:
        kw = dict(quality=90, method=6, alpha_quality=95) if line == "china" else dict(lossless=True, quality=80, method=4)  # 水墨满是渐变，照原来那样存成有损的
        for n, a in (("act", A), ("actx", Z)):
            Image.fromarray(a).save(f"{d}{n}.webp", "WEBP", exact=True, **kw)
    else:
        Image.fromarray(bleed(A)).save(d + "act.webp", "WEBP", quality=92, method=6, exact=True, alpha_quality=95)
    os.makedirs(ROOT + "js/acts", exist_ok=True)
    open(ROOT + f"js/acts/{line}.map.js", "w").write(
        "// 由brush/acts/pack.py生成：[u,v,宽,高(图集比例), 宽,高(米), 中心x, 底y]，后两个从关节量起\nexport default {\n"
        + "".join(f"  {k}: {json.dumps(v)},\n" for k, v in out.items())
        + "};\n"
    )
    print(line, A.shape, len(L), "片", [os.path.getsize(d + f) // 1024 for f in ("act.webp", "actx.webp") if os.path.exists(d + f)], "KB")


if __name__ == "__main__":
    for l in sys.argv[1:]:
        main(l)
