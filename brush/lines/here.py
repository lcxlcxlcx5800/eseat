# 画往哪儿放：成品进art/和js/lines/，中间结果和编译好的小工具进out/
import os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
ART = ROOT + '/art/'; MAP = ROOT + '/js/lines/'; FONT = ROOT + '/font/Zhuque.woff2'; TMP = HERE + '/out'
os.makedirs(TMP, exist_ok=True)
