# 敦煌线的房子：净土变里的殿和阁——石绿的瓦、红柱、白墙、绿窗棂，台基一格青一格绿
from china import *
def roof(W, cx, y, w, tw, rise, up, pig=GREEN, lw=2., n=17, ridge=True, jewel=True):
    L = spline([(cx - w, y - up), (cx - w * .84, y - up * .24), (cx - w * .45, y), (cx, y + 1), (cx + w * .45, y), (cx + w * .84, y - up * .24), (cx + w, y - up)], 8); q = [(1., up), (.86, up + rise * .06), (.62 + .38 * tw / w, up * .7 + rise * .36), (max(tw / w + .06, .10), rise * .74), (tw / w, rise)]; U = spline([(cx + a * w, y - b) for a, b in q] + [(cx - a * w, y - b) for a, b in q[::-1]], 7)
    W.fill(np.concatenate([L, U]), pig, .95, rise * .30, lw)
    for u in np.linspace(-1, 1, n)[1:-1]: x1 = cx + u * w * .93; y1 = y - up * abs(u) ** 5 * .9; W.ink(spline([(cx + u * tw, y - rise + 1), (cx + u * (tw + (w - tw) * .40), y - rise * .52), (x1, y1 - 1)], 7), lw * .5, .62, .1)
    for sg in (-1, 1): W.ink(spline([(cx + sg * tw, y - rise), (cx + sg * (tw + (w - tw) * .36), y - rise * .50), (cx + sg * w * .80, y - up * .55 - rise * .04), (cx + sg * w, y - up)], 8), lw * 1.5, .95, .15)
    W.ink(L, lw * 1.7, 1, .06); [W.fill([(x + math.cos(a) * lw * 1.1, yy + 1 + math.sin(a) * lw * 1.1) for a in np.linspace(0, math.tau, 7)[:-1]], WHITE, .4, 0, lw * .3) for x, yy in L[2:-2:3]] if lw > 1.6 else None
    if ridge:
        t = max(3., rise * .10); W.fill([(cx - tw - t, y - rise + t * .5), (cx + tw + t, y - rise + t * .5), (cx + tw + t * .6, y - rise - t), (cx - tw - t * .6, y - rise - t)], BLUE, .8, 0, lw)
        for sg in (-1, 1): W.fill(closed([(cx + sg * a * t, y - rise - b * t) for a, b in ((0, 0),)] + [(cx + sg * (tw + a * t), y - rise - b * t) for a, b in ((.6, -.6), (2.0, .2), (2.3, 1.8), (1.7, 3.2), (.2, 4.0), (.6, 2.9), (.0, 2.2), (-.7, 1.0))][:], 4) if False else closed([(cx + sg * (tw + a * t), y - rise - b * t) for a, b in ((.4, -.6), (2.0, .2), (2.3, 1.8), (1.7, 3.2), (.2, 4.0), (.6, 2.9), (.0, 2.2), (-.7, 1.0))], 4), BLUE, .95, 0, lw)
        if jewel: W.fill(closed([(cx - t * 1.3, y - rise - t), (cx - t * 1.5, y - rise - t * 2.2), (cx, y - rise - t * 4.6), (cx + t * 1.5, y - rise - t * 2.2), (cx + t * 1.3, y - rise - t)], 5), GOLD, .75, 0, lw)
def storey(W, cx, y, w, h, n, lw=2., door=True, open_=False, lampf=.5, r=None):  # 一层：柱、墙、窗、门，檐下一排斗拱；y是脚下
    r = r or np.random.default_rng(4); b = h * .22; W.fill([(cx - w, y), (cx + w, y), (cx + w, y - h), (cx - w, y - h)], WHITE, .35, h * .3, lw); xs = np.linspace(cx - w, cx + w, n + 1); cw = w / n * .22; y1 = y - h + b
    for i in range(n):
        a, c = xs[i] + cw, xs[i + 1] - cw; mid = i == n // 2 and door
        if open_: W.fill([(a, y), (c, y), (c, y1 + 2), (a, y1 + 2)], LAMP, .8, 0, 0); W.fill(closed([(a, y1 + 1), (a, y1 + h * .26), ((a * 2 + c) / 3, y1 + h * .10), ((a + c) / 2, y1 + h * .14), ((a + c * 2) / 3, y1 + h * .10), (c, y1 + h * .26), (c, y1 + 1)], 4), RED if i % 2 else BLUE, .8, 0, lw * .6); continue
        if mid:
            W.fill([(a, y), (c, y), (c, y1 + 4), (a, y1 + 4)], LAMP, .8, 0, lw * .6); m = (a + c) / 2; g = (c - a) * .20
            for p, q in ((a, a + g), (c - g, c)): W.fill([(p, y), (q, y), (q, y1 + 4), (p, y1 + 4)], RED, .85, 0, lw * .6)
        else:
            u, v = y - h * .20, y1 + h * .08; W.fill([(a + 2, u), (c - 2, u), (c - 2, v), (a + 2, v)], LAMP if r.random() < lampf else GREEN, .8, 0, lw * .7); [W.ink([(q, u), (q, v)], lw * .55, .85, .05) for q in np.linspace(a + 2, c - 2, max(4, int((c - a) / (lw * 3.2))))[1:-1]]
    W.fill([(cx - w - cw, y1), (cx + w + cw, y1), (cx + w + cw, y1 - b * .30), (cx - w - cw, y1 - b * .30)], RED, .9, 0, lw * .7)
    for q in xs: W.fill([(q - cw, y), (q + cw, y), (q + cw * .9, y1), (q - cw * .9, y1)], RED, .95, 0, lw * .7)
    for i, q in enumerate(np.linspace(cx - w, cx + w, 2 * n + 1)):  # 柱头上是斗拱，柱间是人字
        t = y1 - b * .30
        if i % 2 == 0: W.fill([(q - cw * .8, t), (q + cw * .8, t), (q + cw * 2.0, t - b * .34), (q + cw * 1.2, t - b * .34), (q + cw * 2.6, t - b * .70), (q - cw * 2.6, t - b * .70), (q - cw * 1.2, t - b * .34), (q - cw * 2.0, t - b * .34)], RED if i % 4 else GREEN, .85, 0, lw * .6)
        else: W.ink(spline([(q - cw * 2.0, t), (q - cw * .7, t - b * .28), (q, t - b * .60), (q + cw * .7, t - b * .28), (q + cw * 2.0, t)], 4), lw * 1.2, .8, .1)
def rail(W, cx, y, w, h, n, lw=2.):  # 红栏杆
    for q in np.linspace(cx - w, cx + w, n + 1): W.fill([(q - h * .07, y), (q + h * .07, y), (q + h * .07, y - h * 1.12), (q - h * .07, y - h * 1.12)], RED, .95, 0, lw * .5)
    xs = np.linspace(cx - w, cx + w, n + 1); [(W.fill([(a + h * .1, y - h * .16), (b - h * .1, y - h * .16), (b - h * .1, y - h * .62), (a + h * .1, y - h * .62)], (WHITE, GREEN, WHITE, BLUE)[i % 4], .5, 0, lw * .5), W.ink([(a + h * .1, y - h * .16), ((a + b) / 2, y - h * .62), (b - h * .1, y - h * .16)], lw * .6, .8, .1)) for i, (a, b) in enumerate(zip(xs[:-1], xs[1:]))]
    for f in (.08, .66, .96): W.fill([(cx - w, y - h * f), (cx + w, y - h * f), (cx + w, y - h * f - h * .10), (cx - w, y - h * f - h * .10)], RED, .9, 0, lw * .5)
def plinth(W, cx, y, w, h, n, lw=2., step=.18):  # 台基：上下两道白边，当中一格格花砖
    W.fill([(cx - w, y), (cx + w, y), (cx + w, y - h), (cx - w, y - h)], WHITE, .6, 0, lw); xs = np.linspace(cx - w + 3, cx + w - 3, n + 1)
    for i, (a, b) in enumerate(zip(xs[:-1], xs[1:])): W.fill([(a + 1, y - h * .22), (b - 1, y - h * .22), (b - 1, y - h * .74), (a + 1, y - h * .74)], (GREEN, RED, BLUE, OLIVE)[i % 4], .75, 0, lw * .6); m = (a + b) / 2; q = h * .15; W.fill([(m - q, y - h * .48), (m, y - h * .48 - q), (m + q, y - h * .48), (m, y - h * .48 + q)], WHITE, .3, 0, lw * .4)
    if step: s = w * step; W.fill([(cx - s * 1.25, y + h * .10), (cx + s * 1.25, y + h * .10), (cx + s, y - h), (cx - s, y - h)], WHITE, .75, 0, lw); [W.ink([(cx - s * (1.25 - .25 * t), y + h * .10 - h * 1.1 * t), (cx + s * (1.25 - .25 * t), y + h * .10 - h * 1.1 * t)], lw * .6, .8, .05) for t in np.linspace(.15, .85, 4)]
def halls():
    S = 26; r = np.random.default_rng(8)
    W = new('dian', 560, 400, S, -560 / 2 / S, 392 / S, 61); c, y = 280, 390; plinth(W, c, y, 196, 24, 14); y -= 24; rail(W, c - 128, y, 62, 17, 4); rail(W, c + 128, y, 62, 17, 4); storey(W, c, y, 156, 78, 7, r=r); y -= 78; roof(W, c, y, 226, 128, 44, 22, n=31); y -= 40; storey(W, c, y, 112, 46, 5, r=r, lampf=.6); y -= 46; roof(W, c, y, 190, 84, 74, 24, n=27)
    W = new('ting', 270, 330, S, -135 / S, 322 / S, 62); c, y = 135, 320; plinth(W, c, y, 92, 22, 7); y -= 22; storey(W, c, y, 62, 70, 3, open_=True, r=r); rail(W, c - 48, y, 22, 17, 2); rail(W, c + 48, y, 22, 17, 2); y -= 70; roof(W, c, y, 108, 9, 92, 20, n=15, ridge=False); W.fill(closed([(c - 10, y - 88), (c - 12, y - 100), (c, y - 126), (c + 12, y - 100), (c + 10, y - 88)], 6), GOLD, .8, 0, 2)
    W = new('lou', 330, 520, S, -165 / S, 512 / S, 63); c, y = 165, 510; plinth(W, c, y, 118, 26, 9); y -= 26
    for i, (w, h, e, rs) in enumerate(((86, 74, 138, 30), (72, 62, 122, 28), (58, 54, 104, 72))):
        if i: rail(W, c, y + 1, w + 12, 16, 7 - i); y -= 6
        storey(W, c, y, w, h, 5 if i < 2 else 3, r=r, lampf=.6); y -= h; roof(W, c, y, e, 46 if i == 2 else w * .86, rs, 18, GREEN if i != 1 else BLUE, n=21 - 2 * i, ridge=i == 2, jewel=True); y -= rs - 6
    # 白塔：覆钵、相轮、垂下来的铁链上挂着铃
    W = new('ta', 200, 420, S, -100 / S, 412 / S, 64); c, y = 100, 410
    for w, h, p in ((84, 16, GREEN), (72, 15, RED), (60, 15, BLUE)): W.fill([(c - w, y), (c + w, y), (c + w, y - h), (c - w, y - h)], WHITE, .6, 0, 2); xs = np.linspace(c - w + 3, c + w - 3, 9); [W.fill([(a + 1, y - 4), (b - 1, y - 4), (b - 1, y - h + 4), (a + 1, y - h + 4)], p, .75, 0, 1) for a, b in zip(xs[:-1], xs[1:])]; y -= h
    W.fill(closed([(c - 48, y), (c - 58, y - 44), (c - 46, y - 92), (c, y - 112), (c + 46, y - 92), (c + 58, y - 44), (c + 48, y)], 8), WHITE, .55, 30, 2.4); [W.ink(spline([(c - 55 + 3 * i, y - 26 - i * 26), (c, y - 20 - i * 28), (c + 55 - 3 * i, y - 26 - i * 26)], 8), 1.6, .7, .1) for i in range(2)]; W.fill(closed([(c - 15, y - 4), (c - 15, y - 40), (c, y - 58), (c + 15, y - 40), (c + 15, y - 4)], 4), RED, .9, 0, 2); W.fill(closed([(c - 9, y - 3), (c - 9, y - 36), (c, y - 48), (c + 9, y - 36), (c + 9, y - 3)], 4), LAMP, .9, 0, 1.4); y -= 110
    W.fill([(c - 17, y + 4), (c + 17, y + 4), (c + 22, y - 14), (c - 22, y - 14)], GOLD, .7, 0, 2); y -= 14
    for i in range(9): w = 17 - i * 1.4; W.fill(closed([(c - w, y - 3), (c - w, y - 9), (c, y - 11), (c + w, y - 9), (c + w, y - 3), (c, y - 1)], 4), (RED, GOLD)[i % 2], .85, 0, 1.5); y -= 11
    W.fill(closed([(c - 26, y + 2), (c, y - 14), (c + 26, y + 2), (c, y - 3)], 5), GREEN, .9, 0, 1.8); W.fill(closed([(c - 7, y - 12), (c - 8, y - 22), (c, y - 40), (c + 8, y - 22), (c + 7, y - 12)], 5), GOLD, .8, 0, 1.8)
    for sg in (-1, 1): q = spline([(c + sg * 24, y + 3), (c + sg * 44, y + 74), (c + sg * 70, y + 214)], 12); W.ink(q, 1.4, .8, .1); [W.fill(closed([(x - 3, yy), (x - 5, yy + 9), (x + 5, yy + 9), (x + 3, yy)], 4), GOLD, .8, 0, 1.2) for x, yy in q[4::5]]
    # 烽燧：夯土一层层，顶上一间小屋，夜里点着火
    W = new('feng', 220, 330, S, -110 / S, 322 / S, 65); c, y = 110, 322; m, x0, y0 = W.poly([(c - 88, y), (c + 88, y), (c + 60, y - 180), (c - 60, y - 180)]); hh, ww = m.shape; g = np.arange(hh)[:, None] / 22.; W.lay(m, x0, y0, GOLD, np.clip(.35 + .30 * (g % 1.) + .25 * soft(hh, ww, 30, 12, 5, False), .1, 1) * np.ones((1, ww))); W.ink([(c - 88, y), (c - 60, y - 180), (c + 60, y - 180), (c + 88, y)], 2.6, 1, .05); [W.ink([(c - 88 + 28 * t + r.uniform(0, 30), y - 180 * t), (c + 88 - 28 * t - r.uniform(0, 30), y - 180 * t + r.normal() * 1.5)], 1.6, .6, .3) for t in np.linspace(.12, .9, 8)]
    [W.fill([(c - 66 + i * 22, y - 180), (c - 50 + i * 22, y - 180), (c - 50 + i * 22, y - 195), (c - 66 + i * 22, y - 195)], GOLD, .6, 0, 1.8) for i in range(6)]; storey(W, c, y - 182, 30, 42, 3, open_=True, r=r); roof(W, c, y - 224, 54, 16, 34, 12, n=9); W.fill([(c - 58, y - 194), (c - 48, y - 194), (c - 46, y - 214), (c - 60, y - 214)], RED, .95, 0, 1.6); F = ((0, 0), (-9, 12), (-6, 26), (3, 42), (7, 28), (14, 34), (15, 14), (9, 0)); W.fill(closed([(c - 58 + a, y - 212 - b) for a, b in F], 5), RED, .75, 0, 1.6); W.fill(closed([(c - 55.5 + a * .55, y - 213 - b * .62) for a, b in F], 5), LAMP, .9, 0, 0)
    # 城：一段白墙，城门楼
    W = new('cheng', 720, 300, S, -360 / S, 292 / S, 66); c, y = 360, 292; W.fill([(c - 340, y), (c + 340, y), (c + 332, y - 92), (c - 332, y - 92)], WHITE, .55, 40, 2.4); [W.ink([(c - 336, y - t), (c + 336, y - t)], 1.3, .45, .02) for t in range(12, 90, 12)]; [W.ink([(x + (j % 2) * 9, y - 12 * j), (x + (j % 2) * 9, y - 12 * j - 12)], 1.1, .4, .05) for j in range(1, 7) for x in range(c - 330, c + 330, 20)]; [W.fill([(x, y - 92), (x + 13, y - 92), (x + 13, y - 106), (x, y - 106)], WHITE, .5, 0, 1.8) for x in range(c - 332, c + 322, 22)]
    for x in (c - 306, c + 306): W.fill([(x - 34, y), (x + 34, y), (x + 30, y - 112), (x - 30, y - 112)], WHITE, .4, 30, 2.4); storey(W, x, y - 112, 24, 36, 3, r=r); roof(W, x, y - 148, 46, 18, 32, 10, n=9)
    W.fill([(c - 92, y), (c + 92, y), (c + 84, y - 116), (c - 84, y - 116)], WHITE, .4, 40, 2.6); W.fill(closed([(c - 24, y), (c - 24, y - 50), (c, y - 74), (c + 24, y - 50), (c + 24, y)], 5), LAMP, .8, 0, 2.2); W.fill([(c - 24, y), (c - 12, y), (c - 12, y - 58), (c - 24, y - 48)], RED, .9, 0, 1.6); W.fill([(c + 24, y), (c + 12, y), (c + 12, y - 58), (c + 24, y - 48)], RED, .9, 0, 1.6); rail(W, c, y - 116, 86, 15, 10); storey(W, c, y - 118, 66, 50, 5, r=r, lampf=.6); roof(W, c, y - 168, 104, 52, 56, 18, n=21)
if __name__ == '__main__': halls()
