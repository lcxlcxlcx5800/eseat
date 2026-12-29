# 平涂、木刻、花砖、油彩那几条线的纸偶：还用原来的笔，照原来的坐标画，另外记下关节在哪儿
import os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + "/../lines")
from roles import *

BOX = (-1.5, 2.3, -0.12, 2.6)


class Set:
    def __init__(s, pen, S=250, box=BOX, ow=None):
        s.pen, s.S, s.box, s.ow, s.P = pen, S, box, ow, {}

    # 开一片：n名字，(x, y)关节
    def __call__(s, n, x=0, y=0, box=None):
        B = {}
        p = s.pen(B, n, *(box or s.box), s.S)
        if s.ow:
            p.ow = s.ow
        s.P[n] = (p.pl, x, y)
        return p
