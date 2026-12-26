#!/bin/sh
# 把build/dist里的安装包挂到Releases上；由Actions里的release来叫
#   sh mac/release.sh v1.1.0
set -eu
cd "$(dirname "$0")/.."
TAG="$1" V="${1#v}" NOTES=build/notes.md
# CHANGELOG.md里这一版的那一段
awk -v v="$V" '/^## / { on = ($2 == v); next } on' CHANGELOG.md > "$NOTES"
grep -q . "$NOTES" || { echo "CHANGELOG.md里没有写$V"; exit 1; }
gh release view "$TAG" >/dev/null 2>&1 || gh release create "$TAG" --draft --title "E席 $V" --notes-file "$NOTES"
gh release upload "$TAG" build/dist/eseat.dmg build/dist/eseat.zip build/dist/SHA256SUMS --clobber
# 在网页上发布时没写说明的，替他补上；写了的不动
[ -n "$(gh release view "$TAG" --json body --jq .body)" ] || gh release edit "$TAG" --title "E席 $V" --notes-file "$NOTES"
gh release edit "$TAG" --draft=false --latest
