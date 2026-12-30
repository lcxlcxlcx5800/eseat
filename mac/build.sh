#!/bin/sh
# 编译独立版App。只要装过苹果的命令行工具（xcode-select --install），不用Xcode。
#   sh mac/build.sh            编到build/E席.app
#   sh mac/build.sh --install  编好以后放进“应用程序”并打开
set -e
cd "$(dirname "$0")/.."
OUT="${OUT:-build}"
APP="$OUT/E席.app"
VER="${VER:-$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' package.json)}"
ARCHS="${ARCHS:-$(uname -m)}"
FLAGS="${FLAGS:-}"
command -v swiftc >/dev/null || { echo "先装苹果的命令行工具：xcode-select --install"; exit 1; }
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/web" "$OUT/obj"
for A in $ARCHS; do
  echo "编译 $A"
  swiftc -O -swift-version 5 -suppress-warnings $FLAGS -target "$A-apple-macos13.0" -module-name eseat mac/src/*.swift -o "$OUT/obj/eseat-$A" \
    -framework AppKit -framework WebKit -framework Carbon -framework ServiceManagement -framework UserNotifications -framework WidgetKit -framework IOKit
done
WANT="${1:-}"
set -- $ARCHS
if [ $# -gt 1 ]; then lipo -create $(for A in "$@"; do echo "$OUT/obj/eseat-$A"; done) -output "$APP/Contents/MacOS/eseat"; else cp "$OUT/obj/eseat-$1" "$APP/Contents/MacOS/eseat"; fi
cp -R index.html js art font "$APP/Contents/Resources/web/"
cp mac/shim.js "$APP/Contents/Resources/"
cp mac/set/set.html mac/set/book.html mac/set/dark.html "$APP/Contents/Resources/web/"
cp mac/set/*.webp "$APP/Contents/Resources/web/art/"
for L in mac/set/*/; do cp "$L"*.webp "$APP/Contents/Resources/web/art/$(basename "$L")/"; done
sed "s/VERSION/$VER/g" mac/Info.plist > "$APP/Contents/Info.plist"
I="$OUT/obj/AppIcon.iconset"
rm -rf "$I"; mkdir -p "$I"
for S in 16 32 128 256 512; do
  sips -z $S $S mac/icon.png --out "$I/icon_${S}x${S}.png" >/dev/null
  sips -z $((S * 2)) $((S * 2)) mac/icon.png --out "$I/icon_${S}x${S}@2x.png" >/dev/null
done
iconutil -c icns "$I" -o "$APP/Contents/Resources/AppIcon.icns"
# 小组件是单独的一个小程序，装在应用肚子里；系统要求它待在沙盒中，只许读E席画好的那几张图
W="$APP/Contents/PlugIns/ESeatWidget.appex"
mkdir -p "$W/Contents/MacOS" "$W/Contents/Resources"
for A in $ARCHS; do
  swiftc -O -swift-version 5 -suppress-warnings -parse-as-library -application-extension -target "$A-apple-macos14.0" -module-name eseatwidget mac/widget/Widget.swift \
    -o "$OUT/obj/widget-$A" -framework WidgetKit -framework SwiftUI -Xlinker -e -Xlinker _NSExtensionMain
done
set -- $ARCHS
if [ $# -gt 1 ]; then lipo -create $(for A in "$@"; do echo "$OUT/obj/widget-$A"; done) -output "$W/Contents/MacOS/eseat-widget"; else cp "$OUT/obj/widget-$1" "$W/Contents/MacOS/eseat-widget"; fi
sed "s/VERSION/$VER/g" mac/widget/Info.plist > "$W/Contents/Info.plist"
cp mac/widget/*.jpg "$W/Contents/Resources/" 2>/dev/null || true
codesign --force --sign - --entitlements mac/widget/widget.entitlements "$W"
codesign --force --sign - "$APP"
echo "好了：${APP}（${VER}，${ARCHS}）"
if [ "${INSTALL:-}" = 1 ] || [ "$WANT" = "--install" ]; then
  D="/Applications"; [ -w "$D" ] || { D="$HOME/Applications"; mkdir -p "$D"; }
  pkill -x eseat 2>/dev/null && sleep 1.5 || true
  rm -rf "$D/E席.app"
  cp -R "$APP" "$D/"
  open "$D/E席.app"
  echo "已经放进$D"
fi
