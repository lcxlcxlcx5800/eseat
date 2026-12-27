# 几条线都用得上的：排刀、写字、会扇翅膀的鸟、电杆、火车
from here import *
import math, numpy as np, os
from plates import *
from PIL import Image, ImageDraw, ImageFont
def clip(pl, pts, ks='K'):
    for k in ks: c = pl.c[k]; c.save(); pl._path(c, pts); c.clip()
def unclip(pl, ks='K'):
    for k in ks: pl.c[k].restore()
# 在一块形状里排刀：ang刀的方向（度），sp间距（米），w0起刀w1收刀（像素），gap断开的机会；er=True是在黑上刻白
def hatch(pl, pts, ang, sp, w0, w1, seed=1, er=False, gap=.25, jit=.18, ln=None, v=1, grow=None):
    r = np.random.default_rng(seed); q = np.array(pts); c = q.mean(0); R_ = np.hypot(*(q - c).T).max() + .01; a = math.radians(ang); d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); clip(pl, pts); u = -R_
    while u < R_:
        uu = u + r.normal() * sp * jit; L = ln or R_ * 2; t = -R_ + r.uniform(0, L) - L
        while t < R_:
            l = L * r.uniform(.6, 1.25)
            if r.random() > gap:
                k = 9; T = np.linspace(0, 1, k); wob = np.cumsum(r.normal(size=k)) * sp * .06; g = 1 if grow is None else max(0, grow(c + n * uu + d * (t + l / 2))); wd = (w0 * (1 - T) + w1 * T) * np.clip(np.sin(np.clip(T * 1.02, 0, 1) * math.pi) ** .5 + .05, 0, 1) * g / pl.S * pl.ss * .5
                P = c + n * (uu + wob)[:, None] + d * (t + l * T)[:, None]; o = np.concatenate([P + n * wd[:, None], (P - n * wd[:, None])[::-1]]).tolist(); cx = pl.c['K']; pl._path(cx, o)
                if er: cx.set_operator(OUT_OP)
                cx.set_source_rgba(0, 0, 0, v); cx.fill(); cx.set_operator(OVER)
            t += l + sp * r.uniform(.3, 1.5)
        u += sp
    unclip(pl)
def glyph(pl, ch, x, y, h, font, k='K', v=1, idx=0, wght=None):  # 把字印在某块版上，x,y是字心，h字高（米）
    px = int(h * pl.S); f = ImageFont.truetype(font, px, index=idx)
    if wght:
        try: f.set_variation_by_axes([wght])
        except Exception: pass
    b = f.getbbox(ch); im = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8), 0); ImageDraw.Draw(im).text((4 - b[0], 4 - b[1]), ch, 255, font=f); a = (np.asarray(im) > 127).astype(np.uint8) * 255; hh, w = a.shape; st = cairo.ImageSurface.format_stride_for_width(cairo.FORMAT_A8, w); buf = np.zeros((hh, st), np.uint8); buf[:, :w] = a; sf = cairo.ImageSurface.create_for_data(bytearray(buf.tobytes()), cairo.FORMAT_A8, w, hh, st); X, Y = pl.P((x, y)); c = pl.c[k]; c.save()
    if v == 0: c.set_operator(OUT_OP)
    c.set_source_rgba(0, 0, 0, max(v, .001) if v else 1); c.mask_surface(sf, int(X - w / 2), int(Y - hh / 2)); c.restore()
SANS = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; ZQ = FONT
# 会扇翅膀的鸟。P：各部分的料子和样子。头朝左飞
def bird(i, P, S=100, n=10):
    pl = Pl(-1.9, 1.9, -1.35, 1.5, S, 3); th = i / n * TAU; u = .26 + .74 * math.cos(th); tip = .20 + .98 * math.cos(th - .55); W = P.get('wing', 1.0); m = P['m']; ln = P.get('line', 1.3)
    def wing(x0, sc, t, near):
        sc *= W; Rr = bez([(x0 - .20, .05), (x0 - .08, .58 * u + .07), (x0 + .34 * sc, u * 1.08 * W), (x0 + 1.02 * sc, tip * W)], 24); B = bez([(x0 + 1.02 * sc, tip * W), (x0 + .70 * sc, (u * .66 - .06) * W), (x0 + .42 * sc, .30 * u - .13), (x0 + .24, -.05)], 24); pl.fill(Rr + B, m.get('wing', m['body']), t); k = int(24 * P.get('black', .6))
        if P.get('black'): pl.fill(Rr[k:] + B[:24 - k + 1], m.get('tip', 'p'), 1, P.get('tipk', 1))
        if P.get('coral'): q = [((a[0] * .55 + b[0] * .45), (a[1] * .55 + b[1] * .45)) for a, b in zip(Rr[4:k + 2], B[::-1][4:k + 2])]; pl.fill(Rr[4:k + 2] + q[::-1], m['coral'], t)
        for j in range(3, 23, P.get('step', 2)):
            q, p = Rr[j], B[24 - j]; f0 = .22 if j < k else .10; s_ = (q[0] + (p[0] - q[0]) * f0, q[1] + (p[1] - q[1]) * f0); e = (q[0] + (p[0] - q[0]) * .92, q[1] + (p[1] - q[1]) * .92)
            if P.get('feather'): pl.brush([s_, ((s_[0] + e[0]) / 2 + .04 * sc, (s_[1] + e[1]) / 2), e], ln * .8, ln * 2.0, v=1, cov=False) if j < k else pl.erase([s_, e], ln * 1.2)
        if P.get('edge'): pl.brush(Rr, ln, ln * 1.2, wm=ln * 1.7); pl.brush(B, ln, ln, wm=ln * 1.3)
    wing(.13, 1.12, P.get('far', .7), 0); P['tail'](pl, i / n); body = [(math.cos(t) * P.get('bw', .44) + .04, math.sin(t) * P.get('bh', .135) - .004) for t in np.linspace(0, TAU, 40)[:-1]]; pl.fill(body, m['body'], .25); pl.grad(body, (0, .06), 0, (0, -.14), .85); P['neck'](pl, i / n); wing(-.02, 1.0, 0, 1); return pl
def neck(P, w0, w1, m, t0=0, t1=.5):  # 一条长脖子
    def f(pl, ph):
        N = np.array(bez(P, 20)); d = np.gradient(N, axis=0); l = np.hypot(d[:, 0], d[:, 1]); nn = np.stack([-d[:, 1] / l, d[:, 0] / l], 1); w = np.linspace(w0, w1, len(N))[:, None]; o = [tuple(p) for p in N + nn * w] + [tuple(p) for p in (N - nn * w)[::-1]]; pl.fill(o, m, t0); lo = [tuple(p) for p in N] + [tuple(p) for p in (N + nn * w * -1)[::-1]]; pl.tone(lo, t1); return N
    return f
# 树冠：一团一团的叶子，一小片一小片点上去。C：[(x, y, 半径)]；sz叶片大小（米）；光从左上来，背光的先点、亮的后点
def leaves(pl, C, m, sz=.42, seed=1, den=1.0, asp=.52, droop=0, lit=(-.55, .75), tones=(1, .5, 0), core=.86, snow=0, spread=1.0, mix=None):
    r = np.random.default_rng(seed); lx, ly = lit
    def leaf(x, y, s, a, t, mm): c, d = math.cos(a), math.sin(a); L = [(-1, 0), (-.45, asp * .85), (.25, asp), (1, 0), (.25, -asp), (-.45, -asp * .85)]; pl.fill([(x + (u * c - v * d) * s, y + (u * d + v * c) * s) for u, v in L], mm, t)
    for x, y, q in sorted(C, key=lambda c: -c[1]):
        pl.fill(circ(x, y, q * core, 22, q * core * .86), m, tones[0])
        for t, k, off, n in ((tones[0], 1.04, 0, 34), (tones[1], .84, .20, 26), (tones[2], .56, .42, 16)):
            for i in range(int(n * den * (q / sz / 3.2) ** 1.5) + 3):
                a = r.uniform(0, TAU); rad = (r.uniform(.78, 1.0) if t == tones[0] else math.sqrt(r.random())) * k * spread; px, py = x + lx * off * q + math.cos(a) * rad * q, y + ly * off * q + math.sin(a) * rad * q * .86; leaf(px, py, sz * r.uniform(.6, 1.1), (r.uniform(0, TAU) if droop < .5 else -math.pi / 2 + r.normal() * .5), t, m if mix is None or r.random() > mix[1] else mix[0])
        if snow:
            for i in range(int(12 * snow * (q / sz / 3.2) ** 1.2) + 2): a = r.uniform(.15, math.pi - .15); px, py = x + math.cos(a) * q * .72 - .1 * q, y + math.sin(a) * q * .66; w = sz * r.uniform(.7, 1.3); pl.snow([(px - w, py), (px - w * .4, py + w * .42), (px + w * .5, py + w * .38), (px + w, py), (px, py - w * .2)], 0)
def mound(r, n, W, H, y0, q0, q1, top=.8):  # 几团叶子摆成一个大圆冠：底下宽、上头收
    C = []
    for i in range(n): t = (i + .5) / n; a = ((i * .618 + r.uniform(-.09, .09) + .2) % 1) * 2 - 1; w = W * .5 * math.sqrt(max(.04, 1 - ((t - .32) / .78) ** 2)); q = W * r.uniform(q0, q1) * (1.08 - .35 * t); C.append((a * max(0, w - q * .7), y0 + (H - y0 - q) * t * 1.0 + q * .2, q))
    return C
