import numpy as np


def load(p):
    b = open(p, "rb").read()
    i = b.index(b"ENDHDR\n") + 7
    h = dict(l.split(b" ", 1) for l in b[:i].split(b"\n") if b" " in l)
    w, hh = int(h[b"WIDTH"]), int(h[b"HEIGHT"])
    return np.frombuffer(b, np.uint8, w * hh * 4, i).reshape(hh, w, 4)
