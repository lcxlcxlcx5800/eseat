#!/bin/bash
# 重画六条新线的全部素材，写进../../art/<线>/和../../js/lines/<线>.map.js。两核大约两分钟
# 需要：gcc，python3，pip install cairocffi numpy scipy pillow opencv-python-headless fonttools brotli；灯笼上的“候”用思源黑体（fonts-noto-cjk）
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
for c in terra pano oil; do gcc -O3 -march=native -ffast-math "$c.c" -o "out/$c" -lm; done
for l in china swiss norway france portugal usa; do
  mkdir -p "../../art/$l"
  python3 "${l}_hills.py" # 远山、近丘、地标
  python3 "mk$l.py"       # 屋舍、树、人、信使、车船，拼成图集
  python3 "cloth_$l.py"   # 帘子布和花边
  python3 ../acts/pack.py "$l" # 等着的人和他带的那只，拆成一片片能动的
done
python3 papers.py # 长卷的底子
