# 中国：竹帘。细细的竹篾一根一根编起来，帘脚那一截上画着山水——卷起来露一道山，放下来还是一道山
from here import *
from china import *
OUT = ART + 'china/'
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def slats(W, H, seed=5, p=9.0):  # 一根根竹篾：中间亮，缝里暗，隔很远有个节；两根线来回编
    r = np.random.default_rng(seed); n = int(round(H / p)); p = H / n; y = (np.arange(H) + .5) / p; i = np.floor(y).astype(int) % n; f = y - np.floor(y); tone = np.clip(r.normal(size=n), -1.8, 1.8) * .034; warm = r.normal(size=n) * .012; x = np.arange(W)
    v = np.clip(np.sin(f * math.pi), 0, 1) ** .55; a = np.zeros((H, W, 3), np.float32); base = hx('#d2c4a3'); a[:] = base; gr = noise(H, W, 3, 150, seed + 1) - .5; a *= (1 + tone[i][:, None] + gr * .10)[..., None]; a[..., 0] *= 1 + warm[i][:, None]; a[..., 2] *= 1 - warm[i][:, None] * 1.4
    a *= (.52 + .56 * v)[:, None, None]
    for j in range(n):  # 竹节
        k = int(r.integers(0, W)); q = np.exp(-((((x - k + W / 2) % W) - W / 2) / 2.4) ** 2) * .17 + np.exp(-((((x - k - 5 + W / 2) % W) - W / 2) / 5) ** 2) * .07; s = slice(int(j * p), int((j + 1) * p)); a[s] *= (1 - q)[None, :, None]
    for c in np.arange(80, W, 160):  # 编线：左一针右一针
        for sg in (-1, 1): z = c + sg * 3.2 * np.where((i % 2) == 0, 1, -1); d = np.abs(x[None] - z[:, None]); m = np.clip(1.9 - d, 0, 1) * (.72 + .28 * np.sin(f * math.pi))[:, None]; a = a * (1 - m[..., None] * .85) + hx('#5c6f73') * (.75 + .4 * v[:, None, None]) * m[..., None] * .85
        d = np.abs(x - c); a *= (1 - .10 * np.exp(-(d / 7) ** 2))[None, :, None]
    return np.clip(a, 0, 1), v
def field(): a, _ = slats(640, 639); return a
def band():  # 帘脚：山水画在竹篾上，颜色吃进去，缝还在；上边化开，接着素帘子
    W, H = 1920, 378; J = Juan(W, H, True, 21); r = J.r
    yuan(J, H - 70, [(200, 170, 300, 260, 1.5), (720, 235, 260, 330, 1.45), (1230, 160, 280, 260, 1.5), (1640, 220, 260, 280, 1.5)], .16, .62, .95, 31, 90, 1.6); yuan(J, H - 52, [(20, 120, 260, 260, 1.4), (480, 150, 250, 260, 1.5), (980, 130, 260, 260, 1.4), (1440, 145, 260, 260, 1.5)], .24, .72, .88, 32, 74, 1.6)
    def group(x, s, spec):
        for dx, w, h, sd, tl, hue in spec: q = peak(J, x + dx * s, H - 34, w * s, h * s, sd, .28, r.normal() * 6, tl, .94, r.uniform(.08, .2), .92, 2.6, .54, 1., 0, 20, int(r.integers(3, 7)), 15, hue=hue, foot=.5); pine(J, *on(q, 'side' if r.random() < .6 else 'top', .12), 60 * s * r.uniform(.8, 1.2), r, sd, .92) if r.random() < .7 else None
    group(690, .56, ((-128, 100, 400, 1, .80, .9), (126, 92, 380, 1, .84, .9), (0, 138, 500, 1, .70, 1.), (-222, 150, 280, -1, .52, .5), (196, 146, 264, 1, .54, .5), (62, 132, 226, 1, .60, .3))); group(1560, .48, ((-150, 88, 430, 1, .80, .95), (-56, 116, 330, 1, .60, .7), (124, 78, 312, 1, .84, .8), (204, 126, 190, 1, .46, .4)))
    for xl, xp, xr, h, hue in ((-60, 260, 640, 86, .42), (560, 980, 1330, 78, .46), (1180, 1500, 1980, 90, .42)): T, X, Y = po(J, xl, xp, xr, H - 26, h, r, .9, hue, 0, .95, 2.8); [shu(J, X[t], Y[t] + 3, r.uniform(26, 44), r, .95, .45, .6) for t in r.integers(int(len(X) * .12), int(len(X) * .88), 9)]
    yy = np.arange(H)[:, None]; f = cloudy(H, W, 130, 9, 4, 3.4); J.veil(ss(H - 74, H - 18, yy + (f - .5) * 70) * .96, 0, 0)
    a, v = slats(W, H, 8, 9.0); U = J.U[..., None]; pg = np.where(U < .5, hx('#b98c55') + (hx('#4c8d79') - hx('#b98c55')) * U * 2, hx('#4c8d79') + (hx('#2f6c9c') - hx('#4c8d79')) * (U * 2 - 1)); c = np.ones((H, W, 3), np.float32) * hx('#f0e6cc'); c = c + (pg - c) * J.P[..., None] * .92; c = c + (hx('#20282b') - c) * J.K[..., None] * .95; A = J.A[..., None] * .90; tone = (a / hx('#d2c4a3')).mean(2, keepdims=True); o = a * (1 - A) + np.clip(c * tone * 1.04, 0, 1) * A
    al = ss(0, 60, yy) * np.ones((1, W)); return np.clip(o, 0, 1), al
if __name__ == '__main__':
    sv = lambda a, f, q=84: (Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(OUT + f, 'WEBP', quality=q, method=6), print(f, a.shape, os.path.getsize(OUT + f) // 1024, 'KB')); a = field(); b, al = band(); sv(a, 'cloth.webp'); sv(np.concatenate([b, al[..., None]], 2), 'band.webp'); k = np.tile(a, (1, 3, 1)); t = k.copy(); h = b.shape[0]; q = t[-h:] * (1 - al[..., None]) + b * al[..., None]; t[-h:] = q; Image.fromarray((t * 255).astype(np.uint8)).save(TMP + '/china.jpg', quality=90)
