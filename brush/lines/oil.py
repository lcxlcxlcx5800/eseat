# 油画：先分色版，再一笔笔盖上去
from here import *
import numpy as np, subprocess, os, math, cv2
from hills import *; from plates import *
def oil(mat, ton, cov, dr, lamp=None, L=((13, 34, 1.3, 0), (7, 19, 1.5, 0), (4, 11, 1.6, 1)), wrap=0, out=3, seed=1):
    H, W = mat.shape; lamp = np.zeros((H, W), np.uint8) if lamp is None else lamp; m, t = mat.astype(np.float32), ton.astype(np.float32); d = np.zeros((H, W), np.float32)
    for a in (m * .5, t, lamp.astype(np.float32) / 255): d = np.maximum(d, np.abs(cv2.GaussianBlur(a, (0, 0), 1.2) - cv2.GaussianBlur(a, (0, 0), 5)))
    det = np.clip(d * 900, 0, 255).astype(np.uint8); c = (cov * 255).astype(np.uint8) if cov.max() <= 1 else cov.astype(np.uint8)
    if out: c = np.maximum(c, (cv2.dilate(c, np.ones((3, 3), np.uint8), iterations=out) > 127).astype(np.uint8))  # 轮廓外还能抹出去一点
    b = mat.astype(np.uint8).tobytes() + t.tobytes() + lamp.astype(np.uint8).tobytes() + c.tobytes() + dr.astype(np.float32).tobytes() + det.tobytes(); a = [str(x) for l in L for x in l]
    r = subprocess.run([TMP + '/oil', str(W), str(H), str(wrap), str(out), str(seed), str(len(L)), *a], input=b, capture_output=True, check=True).stdout; return np.frombuffer(r, np.uint8).reshape(H, W, 6)
def q16(a): return (np.round(a / 17.) * 17).astype(np.uint8)
class Po(Pl):  # 油画用的版：多一块“笔往哪边走”
    def __init__(s, *a, **k): super().__init__(*a, **k); s.f['D'] = cairo.ImageSurface(cairo.FORMAT_A8, s.w, s.h); s.c['D'] = cairo.Context(s.f['D']); s.c['D'].set_antialias(cairo.ANTIALIAS_NONE); s.lay = ((9, 24, 1.3, 0), (5, 14, 1.5, 0), (3, 8, 1.7, 1)); s.out_ = 2; s.seed = 1; s.way([(s.x0, s.y1 - s.h / s.S), (s.x0 + s.w / s.S, s.y1 - s.h / s.S), (s.x0 + s.w / s.S, s.y1), (s.x0, s.y1)], 0)
    def way(s, pts, ang): s._set('D', pts, max(1, round((ang % 180) / 180 * 254)) / 255)  # 度，x轴往右、y轴往上
    def out(s):
        A = {k: s.arr(k) for k in 'KTNAabLS'}; D = s.arr('D') if s.ss == 1 else np.frombuffer(s.f['D'].get_data(), np.uint8).reshape(s.h, s.f['D'].get_stride())[:, :s.w][::s.ss, ::s.ss]; mat = (A['a'] > 127) * 1 + (A['b'] > 127) * 2; t = np.maximum(A['T'] / 255., A['K'] / 255. * 1.0); o = oil(mat, t, (A['A'] > 110) * 1., -(D.astype(np.float32) / 254 * math.pi), (A['L'] > 110).astype(np.uint8) * 255, s.lay, 0, s.out_, s.seed)
        return np.stack([q16(o[..., 0]), (np.round(o[..., 1] / 8.) * 8).clip(0, 255).astype(np.uint8), (o[..., 2] >> 5) * 32 + 16, o[..., 3]], -1), np.stack([(o[..., 4] & 1) * 255, (o[..., 4] >> 1) * 255, o[..., 5], o[..., 3] * 0], -1)
def flow(a, sg=6):  # 顺着坡往下走的方向；平的地方横着走
    gx, gy = a[..., 0], a[..., 1]; nz = a[..., 2]; dx, dy = cv2.GaussianBlur(gx.astype(np.float32), (0, 0), sg), cv2.GaussianBlur((1 - gy).astype(np.float32), (0, 0), sg); return np.arctan2(np.abs(dy) + .16, dx * 1.3).astype(np.float32)
def q16_(a): return (np.round(a / 17.) * 17).astype(np.uint8)
def saveo(p, o):  # 厚薄 明暗 (料子+随机)/2 盖住
    from PIL import Image
    r = np.stack([q16(o[..., 0]), (np.round(o[..., 1] / 8.) * 8).clip(0, 255).astype(np.uint8), ((o[..., 4] > 0) * 128 + (o[..., 2] >> 5) * 16).astype(np.uint8), o[..., 3]], -1); r[r[..., 3] < 3] = 0; Image.fromarray(r).save(p, 'WEBP', lossless=True, quality=70, method=4, exact=True); print(os.path.basename(p), r.shape, os.path.getsize(p) // 1024, 'KB')
