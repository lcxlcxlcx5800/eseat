# 拼图集：两张，一份位置表。atlas：墨线 明暗 雪的明暗 盖住（连雪）；aux不透明，上半张 甲 乙 灯，下半张 雪 盖住（不连雪）
import numpy as np, os, json
from PIL import Image
from scipy import ndimage as nd
def bleed(o, keep):  # 没盖住的地方填上旁边的值，缩小了看边上才不会串色
    m = o[..., keep] > 0; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); r = o.copy()
    for k in range(4):
        if k != keep: r[..., k] = np.where(m, o[..., k], o[..., k][i[0], i[1]] if False else 0)
    return r
def pack(B, out, js, W=4096, pad=6, lossless=True, q=92, fmt=None):
    L = []
    for n, (pl, x0, y1, S) in B.items():
        o, x = pl.out() if hasattr(pl, 'out') else pl; m = np.maximum(o[..., 3], x[..., 3]) > 6; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; t, b, l, r = ys[0], ys[-1] + 1, xs[0], xs[-1] + 1; L.append((n, o[t:b, l:r], x[t:b, l:r], S, x0 + l / S, y1 - b / S))
    L.sort(key=lambda q: -q[1].shape[0]); P, X, Y, row = [], pad, pad, 0
    for it in L:
        h, w = it[1].shape[:2]
        if X + w + pad > W: X = pad; Y += row + pad; row = 0
        P.append((it, X, Y)); X += w + pad; row = max(row, h)
    H = (Y + row + pad + 63) // 64 * 64; A, Z, M = np.zeros((H, W, 4), np.uint8), np.zeros((H * 2, W, 4), np.uint8), {}; Z[..., 3] = 255
    for (n, o, x, S, x0, y0), X, Y in P:
        h, w = o.shape[:2]; f = lambda v: v.astype(np.float32) / 255; U = np.maximum(o[..., 3], x[..., 3]); q = o.copy(); q[..., 3] = U; A[Y:Y + h, X:X + w] = q
        Z[Y:Y + h, X:X + w] = np.stack([x[..., 0], x[..., 1], x[..., 2], np.full((h, w), 255, np.uint8)], -1); Z[Y + H:Y + H + h, X:X + w] = np.stack([x[..., 3], o[..., 3], x[..., 3] * 0, np.full((h, w), 255, np.uint8)], -1)
        M[n] = [round(v, 5) for v in (X / W, Y / H, w / W, h / H, w / S, h / S, x0 + w / S / 2, y0)]
    kw = dict(lossless=True, quality=80, method=4, exact=True) if lossless else dict(quality=q, method=6, exact=True, alpha_quality=95)
    for n, a in (('atlas', A), ('aux', Z)): Image.fromarray(a if n == 'atlas' or not lossless else a[..., :3]).save(f'{out}{n}.webp', 'WEBP', **kw); print(n, a.shape, os.path.getsize(f'{out}{n}.webp') // 1024, 'KB')
    open(js, 'w').write('// 由brush画出来的图集：[u,v,宽,高(图集比例), 宽,高(米), 中心x, 底y]\nexport default ' + json.dumps(M, separators=(',', ':')) + ';\n')
