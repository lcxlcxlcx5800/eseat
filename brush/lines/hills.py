# 三层山变成印版：K岩（深版） T明暗 B远近或林子 A盖住
import numpy as np, cv2, math
from scipy import ndimage as nd
from ridges import *
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): v = np.array(v, float); return v / np.linalg.norm(v)
# 每个像素落在哪个多边形格子里，格子各有一个随机数；横竖比例可调，出来是一块块有棱角的碎片
def cells(h, w, sx, sy, seed, wx=None, wy=None, per=None):
    r = np.random.default_rng(seed); nx = int(round(w / sx)); sx = w / nx; ny = int(h / sy) + 3; jx, jy, val = r.random((ny, nx)), r.random((ny, nx)), r.random((ny, nx))
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32); X = X if wx is None else X + wx; Y = Y if wy is None else Y + wy; gx, gy = X / sx, Y / sy + 1; ix, iy = np.floor(gx).astype(int), np.floor(gy).astype(int); best = np.full((h, w), 9e9, np.float32); v = np.zeros((h, w), np.float32); sec = best.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cy = ix + a, np.clip(iy + b, 0, ny - 1); d = (cx + jx[cy, cx % nx] - gx) ** 2 + (iy + b + jy[cy, cx % nx] - gy) ** 2; m = d < best; sec = np.where(m, best, np.minimum(sec, d)); best = np.where(m, d, best); v = np.where(m, val[cy, cx % nx], v)
    return v, np.sqrt(sec) - np.sqrt(best)
def soft(h, w, sx, sy, seed):  # 首尾相接的柔和起伏 0..1
    r = np.random.default_rng(seed); nx = max(2, int(round(w / sx))); ny = max(2, int(h / sy) + 3); a = r.random((ny, nx)).astype(np.float32); a = np.concatenate([a[:, -2:], a, a[:, :2]], 1); b = cv2.resize(a, (int(w * (nx + 4) / nx), int(ny * sy)), interpolation=cv2.INTER_CUBIC); o = int(round(2 * w / nx)); return np.clip(b[:h, o:o + w], 0, 1)
def tidy(m, r=2):  # 去掉碎点，边缘利落
    m = m.astype(np.uint8) * 255; k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r * 2 + 1,) * 2); m = cv2.morphologyEx(np.pad(m, ((0, 0), (32, 32)), 'wrap'), cv2.MORPH_OPEN, k); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k); return m[:, 32:-32] > 127
def soften(m, s=.7): return nd.gaussian_filter(m.astype(np.float32), s, mode='wrap')
def shade(a, L): return (a[..., :3] @ unit(L)).astype(np.float32)
# 明暗分三块：亮、半、暗；块和块的交界是利落的，块里留一点渐变给砂目
def three(s, a=.46, b=.02, w=.05, grad=.16):
    t = .5 * ss(a + w, a - w, s) + .5 * ss(b + w, b - w, s); g = np.where(s > a, ss(1.0, a, s) * grad, np.where(s > b, ss(a, b, s) * grad, 0)); return np.clip(t + g * (1 - np.abs(t * 2 - 1) * .4), 0, 1)
def save(p, K, T, B, A):
    from PIL import Image
    o = np.stack([np.clip(v, 0, 1) for v in (K, T, B, A)], -1); o = (o * 255 + .5).astype(np.uint8); m = o[..., 3] < 3; o[m] = 0; i = nd.distance_transform_edt(m, return_distances=False, return_indices=True) if m.any() else None
    if i is not None: o[..., :3] = o[i[0], i[1]][..., :3]
    Image.fromarray(o).save(p, 'WEBP', lossless=True, quality=70, method=4, exact=True); import os; print(os.path.basename(p), o.shape, os.path.getsize(p) // 1024, 'KB')
