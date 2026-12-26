#!/bin/sh
# 打安装包：Apple芯片和Intel都能跑的一份，压成zip（给install.sh用）和dmg（给手动装的人用）
#   sh mac/pack.sh        出在build/dist
set -e
cd "$(dirname "$0")/.."
OUT=build ARCHS="arm64 x86_64" FLAGS="" sh mac/build.sh
D=build/dist
rm -rf "$D"; mkdir -p "$D"
codesign --verify --deep --strict "build/E席.app"
ditto -c -k --keepParent "build/E席.app" "$D/eseat.zip"
python3 -m venv build/venv && build/venv/bin/pip -q install dmgbuild
build/venv/bin/dmgbuild -s mac/dmg.py "E席" "$D/eseat.dmg"
(cd "$D" && shasum -a 256 eseat.zip eseat.dmg > SHA256SUMS && cat SHA256SUMS && ls -la)
