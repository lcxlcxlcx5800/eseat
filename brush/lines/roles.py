# 每条线都要有的角色：路灯、长椅、挂“候”的柱子和灯、等车的人、电杆、火车、信使、湖海上的东西、一座小山
from pens import *
R = np.random.default_rng(77)
sm = lambda P, n=7, c=True: smooth(P, close=c, n=n)
# ── 通用件 ──
def lampost(mk, st='box', m='a', snow=True):
    p = mk('lamp', -1.2, .4, -.05, 4.05, 170); p.f([(-.045, 0), (.045, 0), (.032, 3.72), (-.032, 3.72)], m, 1, .5); p.f([(-.045, 0), (-.012, 0), (-.012, 3.7), (-.032, 3.72)], m, .5, w=0); p.f([(-.13, -.03), (.13, -.03), (.085, .40), (-.085, .40)], m, 1, .5); p.f(circ(0, 3.78, .055, 12), m, 1, .4)
    if st == 'goose': p.l(bez([(0, 3.30), (-.02, 3.95), (-.60, 4.02), (-.62, 3.48)], 18), .045, .8); p.f(bez([(-.92, 3.26), (-.86, 3.44), (-.74, 3.48), (-.62, 3.50), (-.50, 3.48), (-.38, 3.44), (-.32, 3.26), (-.5, 3.24), (-.74, 3.24), (-.92, 3.26)], 7), 'a', .0); p.f([(-.92, 3.27), (-.32, 3.27), (-.36, 3.20), (-.88, 3.20)], 'a', 1, w=0); p.lamp(circ(-.62, 3.17, .095, 16))
    elif st == 'box':
        p.l([(0, 3.46), (-.62, 3.52)], .04, .8); p.l(bez([(0, 3.12), (-.10, 3.30), (-.26, 3.42), (-.40, 3.48)], 10), .03, .8); p.f([(-.80, 3.38), (-.44, 3.38), (-.55, 3.50), (-.69, 3.50)], m, 1, .5); g = [(-.76, 3.36), (-.48, 3.36), (-.53, 3.02), (-.71, 3.02)]; p.lamp(g); [p.l(q, .018, .9) for q in ([(-.76, 3.36), (-.71, 3.02)], [(-.48, 3.36), (-.53, 3.02)], [(-.62, 3.36), (-.62, 3.02)])]; p.f([(-.73, 3.03), (-.51, 3.03), (-.56, 2.95), (-.68, 2.95)], m, 1, .5)
        if snow: p.snow([(-.82, 3.39), (-.42, 3.39), (-.53, 3.56), (-.71, 3.56)], 0)
    elif st == 'iron':
        p.l(bez([(0, 3.05), (-.30, 3.02), (-.30, 3.62), (-.62, 3.60)], 18), .035, .9); p.l([(-.16 + .10 * (1 - t) * math.cos(-1 + t * 7), 3.34 + .10 * (1 - t) * math.sin(-1 + t * 7)) for t in np.linspace(0, .8, 22)], .022, .9); p.l([(-.62, 3.60), (-.62, 3.50)], .03); p.f([(-.80, 3.36), (-.44, 3.36), (-.52, 3.48), (-.62, 3.54), (-.72, 3.48)], 'b', 1, .4); g = [(-.77, 3.36), (-.47, 3.36), (-.54, 3.02), (-.70, 3.02)]; p.lamp(g); [p.l(q, .016, .9) for q in ([(-.77, 3.36), (-.70, 3.02)], [(-.47, 3.36), (-.54, 3.02)], [(-.62, 3.36), (-.62, 3.02)])]; p.f([(-.72, 3.03), (-.52, 3.03), (-.62, 2.92)], 'b', 1, .4)
    if snow: p.snow(circ(0, 3.83, .06, 10, .035), 0)
    return p
def bench(mk, m='c', iron='a', snow=True):
    p = mk('bench', -1.0, 1.0, -.04, 1.05, 130)
    for x in (-.78, .78): p.l([(x - .05, 0), (x, .42), (x + .02, .95)], .035, .9); p.l([(x + .12, 0), (x + .06, .44)], .035, .9)
    for y0, y1, t in ((.84, .95, 0), (.66, .77, .5), (.42, .50, 0)): p.f(rect(-.95, y0, .95, y1), m, t, w=.8)
    if snow: p.snow(sm([(-.96, .94), (-.4, .95), (.3, .94), (.96, .94), (.92, 1.02), (.3, 1.0), (-.3, 1.03), (-.92, 1.01)], 4), 0); p.snow(sm([(-.96, .49), (.96, .49), (.90, .57), (.2, .55), (-.4, .58), (-.92, .55)], 4), 0)
def pole(mk, m='c', st='two', snow=True):
    p = mk('pole', -1.25, 1.25, 0, 15.1, 34); p.f([(-.13, 0), (.13, 0), (.085, 14.6), (-.085, 14.6)], m, 1, .4 if m != 'p' else 0); p.f([(-.13, 0), (-.04, 0), (-.03, 14.6), (-.085, 14.6)], m, .5, w=0)
    for y in (13.70, 12.88):
        w = 1.05; p.f(rect(-w, y - .10, w, y + .03), m, 1, .4); [p.f([(x - .06, y + .03), (x + .06, y + .03), (x + .04, y + .22), (x - .04, y + .22)], 'b' if st != 'p' else 'p', 0, w=.6) for x in (-.9, -.45, .45, .9)]; p.l([(-.6, y - .06), (0, y - .52)], .05, .8); p.l([(.6, y - .06), (0, y - .52)], .05, .8)
        if snow: p.snow(rect(-w, y + .02, w, y + .10), 0)
    return p
# 一节车厢：lo下半身 hi上半身 st腰线
def car(mk, lo='a', hi='a', st='p', roof='p', style='plain', tl=0, th=0):
    p = mk('car', -9.35, 9.35, -.05, 4.85 if style == 'dome' else 4.35, 34); L = 9.15; ends = .30 if style != 'stream' else .10
    [p.f(circ(x, .42, .40, 16), 'p', 1, .8, w=.6) for x in (-7.4, -5.6, 5.6, 7.4)]; p.f(rect(-8.3, .28, -4.7, .70), 'p', 1, .7, w=.6); p.f(rect(4.7, .28, 8.3, .70), 'p', 1, .7, w=.6); p.f(rect(-3.6, .34, 3.4, .72), 'p', 1, .5, w=.6)
    body = rrect(-L, .66, L, 3.62, ends); p.f(body, hi, th); p.f(rect(-L + .02, .68, L - .02, 1.66), lo, tl, w=0); p.f(rect(-L + .02, .68, L - .02, .92), lo, min(1, tl + .5), w=0)
    if style == 'stream':
        for i in range(9): p.f(rect(-L + .05, .78 + i * .105, L - .05, .82 + i * .105), 'p', .5 if i % 2 else 1, w=0)
        for y in (3.20, 3.34, 3.48): p.f(rect(-L + .05, y, L - .05, y + .04), 'p', .5, w=0)
        p.f(rect(-L, 1.70, L, 1.80), 'a', 0, w=0)
    elif style == 'dome':
        for i in range(7): p.f(rect(-L + .05, .98 + i * .10, L - .05, 1.02 + i * .10), 'p', .5, w=0)
        for y in (3.16, 3.28, 3.40): p.f(rect(-L + .05, y, L - .05, y + .035), 'p', .5, w=0)
        p.f(rect(-L, 1.70, L, 1.80), 'a', 0, w=0)
    elif st: p.f(rect(-L, 1.64, L, 1.78), st, 0, w=0); (p.f(rect(-L, 3.22, L, 3.30), st, 0, w=0) if style == 'swiss' else None)
    rf = [(-L - .05, 3.55), (L + .05, 3.55), (L - .25, 3.96), (-L + .25, 3.96)]; p.f(rf, roof, .5 if roof == 'p' else 1); p.f(rect(-L - .05, 3.52, L + .05, 3.62), roof, 1, w=0)
    n = 11; xs = np.linspace(-7.6, 7.6, n)
    for i, x in enumerate(xs):
        if i in (0, n - 1): d = rrect(x - .42, .78, x + .42, 3.05, .08); p.f(d, lo if style != 'stream' else 'p', min(1, tl + .5)); p.lamp(rrect(x - .26, 1.95, x + .26, 2.85, .08)); continue
        g = rrect(x - .58, 1.95, x + .58, 2.96, .12 if style != 'stream' else .06); p.lamp(g); p.f([(x - .10, 2.9), (x + .06, 2.9), (x - .22, 2.0), (x - .38, 2.0)], 'p', .5, w=0) if False else None
        if style == 'swiss' and 1 < i < n - 2: p.lamp(rrect(x - .58, 3.36, x + .58, 3.80, .1))
    if style == 'dome': d = sm([(-3.6, 3.9), (-3.2, 4.52), (-1.2, 4.72), (1.2, 4.72), (3.2, 4.52), (3.6, 3.9)], 5, False); p.lamp(d); [p.l([(x, 3.9), (x * .97, 4.70)], .07, .9) for x in np.linspace(-2.6, 2.6, 7)]; p.f(rect(-3.8, 3.84, 3.8, 3.98), 'p', .5, w=0)
    p.snow([(-L + .1, 3.90), (L - .1, 3.90), (L - .5, 4.10), (0, 4.13), (-L + .5, 4.09)], 0); return p
def hump(mk, m='b', t=0, S=16, snow=True, extra=None):  # 一座小山：隧道从它底下穿过去
    p = mk('mound', -24.5, 24.5, -.2, 12, S); top = sm([(-24, 0), (-22.6, 2.4), (-18, 4.4), (-12, 6.6), (-6, 10.0), (0, 11.2), (6, 10.6), (12, 8.0), (18, 5.2), (23, 2.6), (24, 0)], 8, False); p.f(top, m, t); r_ = [q for q in top if q[0] > 3]; s = r_ + bez([r_[-1], (12, 0), (7, 0), (4.6, 0), (2.6, 3.0), (5.0, 6.0), r_[0]], 12); p.f(s, m, min(1, t + .5), w=0)
    if extra: extra(p, top)
    if snow: q = [(x, y - .1) for x, y in top[4:-4]]; p.snow(q + [(x + .8, y - 1.4 - 1.3 * abs(math.sin(x * .9))) for x, y in q[::-1]], 0)
    return p
def shade_side(q, x):  # 形状右半边（粗略）
    return [(max(a, x), b) for a, b in q]
def frames(mk, name, draw, ext=(-1.9, 1.9, -1.4, 1.5), S=100, n=10):
    for i in range(n): p = mk(f'{name}{i}', *ext, S); draw(p, i / n)
def flutter(P, amp, ph, k=2.0): return [(x, y + amp * (i / (len(P) - 1)) * math.sin(ph + i * k / len(P) * 6.28)) for i, (x, y) in enumerate(P)]
# 会扇翅膀的鸟：头朝左。c各部分颜色
def wingbird(p, ph, c, neck_, tail_, body=(.44, .135), W=1.0, sc=(1.12, 1.0), rim=None, tip=None, k=.6, chord=1.0, t0=0, feather=True):
    th = ph * math.tau; u = .26 + .74 * math.cos(th); tp = .20 + .98 * math.cos(th - .55)
    def wing(x0, s, t):
        s *= W; A = bez([(x0 - .20, .05), (x0 - .08, .58 * u + .07), (x0 + .34 * s, u * 1.08 * W), (x0 + 1.02 * s, tp * W)], 20); C = bez([(x0 + 1.02 * s, tp * W), (x0 + .70 * s * chord, (u * .66 - .06 * chord) * W), (x0 + .42 * s * chord, .30 * u - .13 * chord), (x0 + .24 * chord, -.05)], 20); p.f(A + C, c, t); m = int(20 * k)
        if rim: q = [lerp(a, b, .42) for a, b in zip(A[2:m + 2], C[::-1][2:m + 2])]; p.f(A[2:m + 2] + q[::-1], rim, t, w=.5)
        if tip: p.f(A[m:] + C[:20 - m + 1], tip[0], tip[1], w=.5)
        if feather: [p.l([lerp(A[j], C[20 - j], .18), lerp(A[j], C[20 - j], .92)], .012, .75) for j in range(4, 19, 3)]
    wing(.13, sc[0], min(1, t0 + .5)); tail_(p, ph); b = [(math.cos(a) * body[0] + .04, math.sin(a) * body[1] - .004) for a in np.linspace(0, TAU, 30)[:-1]]; p.f(b, c, t0); p.f([(x, y) for x, y in b if y < -.02], c, min(1, t0 + .5), w=0); neck_(p, ph); wing(-.02, sc[1], t0)
def longneck(P, w0, w1, c, t=0):
    def f(p, ph): N = bez(P, 18); p.f(ribbon(N, w0 * 2, w1 * 2), c, t); return N
    return f
def flock(mk, c='p', t=1, k=1):  # 远远一群鸟
    frames(mk, 'flk', lambda p, ph: wingbird(p, ph, c, longneck([(-.3, .02), (-.5, .04), (-.6, .06), (-.72, .05)], .08, .05, c, t), lambda p, ph: p.f([(.35, .04), (.35, -.05), (.75, -.02), (.75, .05)], c, t), t0=t, feather=False), S=46)
def alias(B, **k): [B.__setitem__(a, B[b]) for a, b in k.items() if b in B]
