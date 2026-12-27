# 料子：帘子和立轴用的布。先用cairo画花样，再织成线
import cairocffi as C, numpy as np, math, cv2, random
def hx(s, a=1): s = s.lstrip('#'); return tuple(int(s[i:i+2], 16) / 255 for i in (0, 2, 4)) + (a,)
class Bolt:
    """一块能左右上下接起来的布。画什么都自动在九个位置各画一遍，边上就接得住"""
    def __init__(s, w, h, bg=None, sx=True, sy=True):
        s.w, s.h = w, h; s.S = C.ImageSurface(C.FORMAT_ARGB32, w, h); s.g = C.Context(s.S); s.sx, s.sy = sx, sy
        if bg: s.g.set_source_rgba(*hx(bg)); s.g.paint()
    def rep(s, f):
        for i in ((-1, 0, 1) if s.sx else (0,)):
            for j in ((-1, 0, 1) if s.sy else (0,)): s.g.save(); s.g.translate(i * s.w, j * s.h); f(s.g); s.g.restore()
    def arr(s): a = np.ndarray((s.h, s.w, 4), np.uint8, s.S.get_data()).copy(); return a[..., [2, 1, 0, 3]]
def path(g, pts, close=True, k=.5):
    """光滑曲线，过每个点"""
    P = [tuple(p) for p in pts]; n = len(P); g.move_to(*P[0])
    for i in range(n if close else n - 1):
        a, b, c, d = (P[(i + j) % n] if close else P[max(0, min(n - 1, i + j))] for j in (-1, 0, 1, 2))
        g.curve_to(b[0] + (c[0] - a[0]) * k / 3, b[1] + (c[1] - a[1]) * k / 3, c[0] - (d[0] - b[0]) * k / 3, c[1] - (d[1] - b[1]) * k / 3, *c)
    if close: g.close_path()
def poly(g, pts): g.move_to(*pts[0]); [g.line_to(*p) for p in pts[1:]]; g.close_path()
def ink(g, f=None, w=0, c=None, keep=False):
    if f: g.set_source_rgba(*(f if isinstance(f, tuple) else hx(f))); g.fill_preserve()
    if w: g.set_source_rgba(*(c if isinstance(c, tuple) else hx(c))); g.set_line_width(w); g.set_line_join(C.LINE_JOIN_ROUND); g.set_line_cap(C.LINE_CAP_ROUND); g.stroke_preserve()
    if not keep: g.new_path()
def leaf(g, L, W, b=.42, tip=1): # 从原点朝上的一片叶子（y向下为正，所以朝-y）
    g.move_to(0, 0); g.curve_to(-W, -L * b * .4, -W * .9, -L * (b + .3), 0, -L); g.curve_to(W * .9, -L * (b + .3), W, -L * b * .4, 0, 0); g.close_path()
def noise(h, w, n, seed=0, wrap=True): # 可接的柔噪声，n是一个周期里几格
    r = np.random.default_rng(seed); a = r.random((max(1, round(n * h / w)), n)).astype(np.float32); a = np.pad(a, 2, mode='wrap'); k = w / n; b = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); o = round(2 * k); return b[o:o + h, o:o + w]
def cloth(a, step=4, amp=.10, twill=0, fuzz=.05, seed=1): # 织纹：step像素一根线
    h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); x, y = X / step, Y / step
    if twill: o = ((np.floor(x) * 1 + np.floor(y) * twill) % 4) < 2
    else: o = (np.floor(x) + np.floor(y)) % 2 < 1
    v = np.where(o, np.sin((x % 1) * np.pi) * (.6 + .4 * np.sin((y % 1) * np.pi)), np.sin((y % 1) * np.pi) * (.6 + .4 * np.sin((x % 1) * np.pi)) * .86)
    r = np.random.default_rng(seed); tx, ty = r.random(int(w / step) + 1)[np.minimum(x.astype(int), int(w / step))], r.random(int(h / step) + 1)[np.minimum(y.astype(int), int(h / step))]
    m = 1 - amp + amp * 1.5 * v + fuzz * (np.where(o, tx, ty) - .5) * 2; out = a.astype(np.float32).copy(); out[..., :3] *= m[..., None]; return np.clip(out, 0, 255).astype(np.uint8)
def save(a, f, q=88):
    from PIL import Image
    Image.fromarray(a if a.shape[2] == 4 and (a[..., 3] < 255).any() else a[..., :3]).save(f, quality=q, method=6); import os; print(f.split('/')[-2] + '/' + f.split('/')[-1], a.shape[1], a.shape[0], os.path.getsize(f) // 1024, 'KB')
def show(a, f, nx=3, ny=2, z=.5): # 接起来看看
    b = np.tile(a[..., :3], (ny, nx, 1)); cv2.imwrite(f, cv2.cvtColor(cv2.resize(b, None, fx=z, fy=z, interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2BGR))
def heart(g, x, y, r, rot=0): # 一颗心，中心在x,y
    g.save(); g.translate(x, y); g.rotate(rot); g.move_to(0, r * .95); g.curve_to(-r * .55, r * .45, -r * 1.02, r * .10, -r * 1.0, -r * .32); g.curve_to(-r * .97, -r * .86, -r * .28, -r * .96, 0, -r * .42); g.curve_to(r * .28, -r * .96, r * .97, -r * .86, r * 1.0, -r * .32); g.curve_to(r * 1.02, r * .10, r * .55, r * .45, 0, r * .95); g.close_path(); g.restore()
