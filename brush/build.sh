#!/bin/bash
# 从零重画全部素材，两核大约五分钟。画完写进../art/和../js/atlasmap.js
# 需要：gcc，python3，pip install cairocffi numpy scipy pillow opencv-python-headless fonttools brotli；灯笼上的字直接读font里那套，要pillow能认woff2（13可以）
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/g out/k
JOBS=$(getconf _NPROCESSORS_ONLN)

for c in ridge hatch kiwa; do gcc -O3 -march=native -ffast-math "$c.c" -o "out/$c" -lm; done

# 远山、近丘、富士：ridge先长出山脊和坡面，hatch再顺着坡往下一笔笔排线
DUMPH=out/g/far.h  out/ridge 3072 440 380 18 12 0.061  0.90 1.50 0.075 0.026 out/g/_.pam 0
DUMPH=out/g/hill.h out/ridge 3072 400 260 31 16 0.0225 0.60 1.50 0.12  0.014 out/g/_.pam 0
DUMPH=out/g/fuji.h out/ridge 1024 760 440  7  1 0.262  0.60 1.40 0.035 0.008 out/g/_.pam 1
out/hatch out/g/far.h  out/g/far.pam  560 2 1.22 0.075 24 6.4 2.6 5
out/hatch out/g/hill.h out/g/hill.pam 400 2 1.45 0.12  32 9.5 2.1 9 6500 18.0
out/hatch out/g/fuji.h out/g/fuji.pam 720 3 0.74 0.035 24 6.6 2.9 3

# 屋舍、鸟居、渔船、灯塔、小火车、小山：用尺子画的界画，雪天(w)和平时(g)各一套
# 名字 种类 朝向 变体 每米像素 x0 x1 y0 y1 俯角 线宽
while read -r name kind turn var px x0 x1 y0 y1 tilt pen; do
  for s in w g; do
    [ $s = w ] && snow=1 || snow=0
    [ "$name" = boat ] && snow=0
    echo "out/kiwa $kind $snow $turn $var $px $x0 $x1 $y0 $y1 $tilt out/k/${name}_$s.pam $pen"
  done
done <<'LIST' | xargs -P "$JOBS" -I{} sh -c "{}"
ga 0 30 3 33 -14 14 -.1 14.6 5 2.1
gb 0 -34 7 33 -14 14 -.1 14.6 5 2.1
gc 0 62 1 33 -14 14 -.1 14.6 5 2.1
gd 1 -24 5 33 -12.5 12.5 -.1 13 5 2.1
ge 1 48 9 33 -12.5 12.5 -.1 13 5 2.1
ma 2 22 4 33 -12.5 12.5 -.1 9.6 5 2.1
mb 2 -30 8 33 -12.5 12.5 -.1 9.6 5 2.1
torii 4 14 1 38 -6.6 6.6 -.1 9.2 3 2.2
boat 8 12 1 44 -4.2 4.2 -.02 4.4 3 2.0
light 9 -14 1 28 -3 6 -.02 15 3 1.9
mound 13 14 1 18 -26 26 -.05 12.5 4 1.7
car 10 4 1 34 -9.8 9.8 -.02 4.3 4 1.9
LIST

python3 flora.py   # 杉、松、枯枝、花树、柳、草、小岛
python3 figures.py # 撑伞的人、路灯、电杆、帆、长椅、鹤、红灯笼
python3 cloth.py   # 帘子上的刺子绣
python3 paper.py   # 横卷用的三种纸
python3 pack.py    # 拼成图集
python3 acts/pack.py fuji # 等着的人，拆成一片片能动的

lines/build.sh     # 另外六条线，各有一套画法
