from here import *
from hills import *; import sys, os
OUT = ART + 'swiss/'; os.makedirs(OUT, exist_ok=True)
Lt = (-.78, .36, -.52)
# 岩肋：从山脊、山坡上垂下来的一条条尖楔子，顺着坡往下，越往下越细；背光的面多，迎光的面少
def ribs(a, s, ppm, n, seed, wmax=20, lmax=150, hmin=40, light=.35):
    IH, IW = s.shape; R = np.random.default_rng(seed); K = np.zeros((IH, IW), np.uint8); M = a[..., 3] > 0; nx, ny, nz, h, id_, d = [a[..., i] for i in range(6)]; ys, xs = np.where(M & (h > hmin * .8)); 
    dx, dy = nx * ny, nx * nx + nz * nz; l = np.hypot(dx, dy) + 1e-6; dx, dy = dx / l, dy / l
    for i in R.permutation(len(ys))[:n * 14]:
        if n <= 0: break
        y, x = int(ys[i]), int(xs[i]); st = 1 - ny[y, x]; sh = s[y, x]; p = .06 + .55 * (d[y, x] < 9) + .30 * float(ss(.30, .55, st)); p *= light + (1 - light) * float(ss(.45, -.1, sh)); p *= float(ss(hmin, hmin * 1.9, h[y, x]))
        if R.random() > p: continue
        n -= 1; L = lmax * R.uniform(.25, 1) * (.6 + .6 * float(ss(.4, -.2, sh))); w = wmax * R.uniform(.35, 1) * (.7 + .5 * float(ss(.4, -.2, sh))); q = [(x, y)]; X, Y = float(x), float(y); i0 = id_[y, x]
        for k in range(26):
            yi, xi = int(Y), int(X) % IW
            if not (0 <= yi < IH) or not M[yi, xi]: break
            if id_[yi, xi] != i0 and k > 2: break
            X += dx[yi, xi] * L / 24 + R.normal() * .5; Y += max(.35, dy[yi, xi]) * L / 24; q.append((X, Y))
        if len(q) < 6: continue
        q = np.array(q); m = max(5, min(11, int(L / 11))); q = q[np.linspace(0, len(q) - 1, m).astype(int)]; t = np.linspace(0, 1, m); e = np.clip(t * 5, .25, 1) * (1 - t) ** .8; T = np.gradient(q, axis=0); T /= np.hypot(T[:, 0], T[:, 1])[:, None] + 1e-6; N = np.stack([-T[:, 1], T[:, 0]], 1)
        l, r_ = (w * .5 * e * R.uniform(.25, 1.5, m))[:, None], (w * .5 * e * R.uniform(.25, 1.5, m))[:, None]; sh_ = R.uniform(-.3, .3, m)[:, None]; poly = np.concatenate([q + N * l + T * sh_ * w, (q - N * r_ - T * sh_ * w)[::-1]])
        for o in (-IW, 0, IW): cv2.fillPoly(K, [np.round((poly + [o, 0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return K.astype(np.float32) / 255
def far():
    IW, IH = 6144, 872; LX = 1560.; ppm = IW / LX; sk = Sk(31); R = sk.R
    back = [(0, .70), (.045, .46), (.085, .60), (.12, .40), (.175, .96), (.225, .52), (.262, .68), (.30, .44), (.345, .56), (.395, .84), (.44, .48), (.485, .62), (.525, .42), (.585, 1.0), (.635, .58), (.67, .74), (.71, .46), (.76, .66), (.80, .44), (.85, .90), (.90, .50), (.94, .60), (.97, .43)]
    sk.crest([(x * LX + R.uniform(-6, 6), 430 + R.uniform(-45, 45), h * 226) for x, h in back], LX, 1.9, jag=1.0, lev=2, front=(2, 3), sub=(.56, .5), subk=1.1, horn=1.45, prof=1.25, q=5, jit=.05)
    fr = [(i / 13 + R.uniform(-.015, .015), R.uniform(.62, 1) if i % 2 else R.uniform(.34, .5)) for i in range(13)]
    sk.crest([(x * LX, 170 + R.uniform(-40, 30), h * 98) for x, h in fr], LX, 1.3, jag=1.0, lev=2, front=(2, 3), sub=(.6, .5), subk=1.1, horn=1.25, prof=1.1, q=5, jit=.06)
    a = look(sk, LX, 560, 6144, 900, IW, IH, 22, 3000, ppm, TMP + '/sf')
    s, M, h, id_, d, z = shade(a, Lt), a[..., 3] > 0, a[..., 3], a[..., 4].astype(int), a[..., 5], a[..., 6]
    T = three(s, .36, -.02, .03, .12); K = np.maximum(ribs(a, s, ppm, 460, 5, 36, 200, 26, .16), ribs(a, s, ppm, 900, 6, 15, 90, 20, .26)); K = K * ss(.3, 1.2, d) * M
    save(OUT + 'far.webp', K, T, ss(330, 480, z), soften(M, .6)); return K, T, M
def near():
    IW, IH = 6144, 404; LX = 900.; ppm = IW / LX; sk = Sk(9); R = sk.R; m = 13
    sk.crest([(i * LX / m + R.uniform(-22, 22), 150 + R.uniform(-30, 30), (44 if i % 2 else 24) * R.uniform(.7, 1.15)) for i in range(m)], LX, .55, lev=2, front=(2, 2), sub=(.7, .55), subk=1.05)
    a = look(sk, LX, 260, 4096, 520, IW, IH, 10, 900, ppm, TMP + '/sn', rnd=14)
    s, M, h, z = shade(a, Lt), a[..., 3] > .5, a[..., 3], a[..., 6]; T = three(s, .30, -.06, .06, .3); K = np.zeros((IH, IW), np.float32); F = K.copy(); A = M.astype(np.float32)
    # 坡上的云杉：一棵棵小剪影，成片地长，留出几条雪道
    import cairocffi as cairo
    sf = {k: cairo.ImageSurface(cairo.FORMAT_A8, IW, IH) for k in 'KFA'}; c = {k: cairo.Context(v) for k, v in sf.items()}; r = np.random.default_rng(4); dens = soft(IH, IW, 300, 90, 8) * .6 + soft(IH, IW, 90, 40, 9) * .4; pts = []
    for _ in range(26000):
        x, y = r.integers(0, IW), r.integers(40, IH - 6)
        if M[y, x] and dens[y, x] > .50 and r.random() < .5: pts.append((x, y))
    top = np.where(M.any(0), M.argmax(0), IH)
    for x in range(0, IW, 5):
        if dens[min(IH - 1, top[x] + 14), x] > .47 and r.random() < .8: pts.append((x, top[x] + r.uniform(2, 10)))
    for x, y in sorted(pts, key=lambda q: q[1]):
        zz = 1.0; H = r.uniform(15, 27) * zz; w = H * r.uniform(.15, .20)
        for dx in (-IW, 0, IW):
            if not -20 < x + dx < IW + 20: continue
            X = x + dx
            for sg in (-1, 1):
                p = [(X, y - H)]
                for i in range(4): t = (i + 1) / 4; p += [(X + sg * w * t, y - H + H * t), (X + sg * w * t * .55, y - H + H * t - H * .05)]
                p.append((X, y))
                for k in 'FA' if sg < 0 else 'FKA': c[k].move_to(*p[0]); [c[k].line_to(*q) for q in p[1:]]; c[k].close_path(); c[k].set_source_rgba(0, 0, 0, 1); c[k].fill()
                if sg < 0: c['K'].move_to(*p[0]); [c['K'].line_to(*q) for q in p[1:]]; c['K'].close_path(); c['K'].set_operator(cairo.OPERATOR_DEST_OUT); c['K'].fill(); c['K'].set_operator(cairo.OPERATOR_OVER)
    g = {k: np.frombuffer(v.get_data(), np.uint8).reshape(IH, v.get_stride())[:, :IW].astype(np.float32) / 255 for k, v in sf.items()}
    save(OUT + 'hill.webp', g['K'], T * (1 - g['F']) + .5 * g['F'], g['F'], np.maximum(soften(M, .7), g['A']))
def horn():
    # 马特洪峰：东壁在左，迎着日出；北壁在右，背光；中间一条回恩利山脊朝人伸过来
    IW, IH = 3072, 1230; W = 1000.; ppm = IW / W; sk = Sk(3); R = sk.R; X = 480
    def rid(P, ks, id=None):
        sk.n += 1
        for (a, b), k in zip(zip(P, P[1:]), ks): sk.seg((X + a[0], 420 + a[1], a[2]), (X + b[0], 420 + b[1], b[2]), k[0], k[1], sk.n)
    rid([(-15, 0, 356), (4, -2, 349)], [(3.6, 3.6)])
    rid([(-11, 0, 354), (-3, -18, 300), (-15, -44, 250), (-34, -84, 202), (-55, -128, 157), (-54, -176, 104), (-98, -230, 84), (-126, -300, 34), (-170, -360, 16)], [(3.0, 3.0), (2.6, 2.7), (2.1, 2.3), (1.7, 2.0), (1.4, 1.7), (1.1, 1.3), (.9, 1.1), (.8, .9)])
    rid([(4, -2, 349), (30, 0, 330), (62, 2, 304), (82, 3, 275), (84, 4, 252), (120, 2, 216), (141, 0, 186), (170, -6, 178), (228, -12, 143), (290, -18, 104), (345, -22, 78), (430, -26, 40)], [(3.4, 3), (3.4, 3), (3.6, 3.2), (3.4, 3), (2.6, 2.3), (2.3, 2), (1.9, 1.7), (1.6, 1.4), (1.3, 1.2), (1.1, 1.05), (1, .95)])
    rid([(-15, 0, 356), (-31, 4, 326), (-40, 6, 288), (-55, 7, 280), (-76, 8, 266), (-81, 8, 238), (-99, 9, 212), (-112, 10, 178), (-150, 13, 146), (-197, 16, 104), (-262, 20, 66), (-350, 24, 26)], [(3, 3.4), (3.2, 3.6), (3, 3.4), (2.8, 3.2), (2.8, 3.2), (2.3, 2.7), (2.1, 2.5), (1.8, 2.1), (1.45, 1.7), (1.2, 1.35), (1, 1.1)])
    # 壁上的岩肋
    for x0, z0, h0, x1, z1, h1, k in [(-38, -6, 290, -70, -74, 150, 2.4), (-74, -4, 250, -118, -66, 110, 2.1), (-100, -2, 204, -166, -70, 70, 1.8), (24, -12, 322, 34, -80, 178, 2.8), (56, -8, 300, 74, -90, 142, 2.6), (88, -6, 246, 122, -90, 108, 2.2), (140, -10, 184, 180, -96, 72, 1.7), (-150, -4, 142, -214, -90, 36, 1.5), (228, -20, 138, 262, -110, 42, 1.5)]: sk.spur((X + x0, 420 + z0, h0), math.atan2(z1 - z0, x1 - x0), math.hypot(x1 - x0, z1 - z0), h1, k, 1, .22, 5, 1.0, (.42, .4), 1.1)
    # 脚下的冰川台地和前山
    for x0, h0, x1, h1, z in [(-470, 26, -250, 58, -40), (-250, 58, -120, 40, -120), (250, 46, 430, 74, -30), (430, 74, 520, 40, -60), (60, 60, 210, 44, -190), (210, 44, 330, 62, -150)]: sk.n += 1; sk.seg((X + x0, 420 + z, h0), (X + x1, 420 + z - 10, h1), .8, .8, sk.n); [sk.spur((X + x0 + (x1 - x0) * u, 420 + z, h0 + (h1 - h0) * u), -math.pi / 2 + R.uniform(-.6, .6), 70, 0, .8, 1) for u in (.2, .55, .9)]
    a = look(sk, 4000, 760, 9000, 760, int(4000 * ppm), IH, 20, 3200, ppm, TMP + '/sm')[:, :IW]
    s, M, h, id_, d = shade(a, (-.86, .30, -.42)), a[..., 3] > 0, a[..., 3], a[..., 4].astype(int), a[..., 5]; st = 1 - a[..., 1]; T = three(s, .34, .02, .05, .22)
    K = np.maximum(ribs(a, s, ppm, 90, 15, 58, 300, 70, .3), ribs(a, s, ppm, 330, 16, 22, 130, 60, .4)); K = K * ss(.3, 1.2, d) * M
    Y, XX = np.mgrid[0:IH, 0:IW]; ed = ss(0, 340, XX) * ss(IW, IW - 380, XX); A = soften(M, .6) * ed; save(OUT + 'fuji.webp', K, T, np.zeros_like(K), A); return K, T, M
if __name__ == '__main__': w = sys.argv[1:] or ['far', 'near', 'horn']; [globals()[k]() for k in w]
