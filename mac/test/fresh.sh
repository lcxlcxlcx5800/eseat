#!/bin/sh
# 在一台没装过的Mac上，照README的那一行装一遍，看它起没起来，再卸掉
#   sh mac/test/fresh.sh            装Releases里最新的
#   sh mac/test/fresh.sh build/dist 装刚打好的这一份
# 只在GitHub的Mac上跑：装完会再卸掉
[ -n "${GITHUB_ACTIONS:-}" ] || { echo "这一段只在GitHub的Mac上跑，它会把装好的E席卸掉"; exit 1; }
set -eu
cd "$(dirname "$0")/../.."
APP="/Applications/E席.app"
WANT="$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' package.json)"
LINE="$(grep -m1 -o 'curl -fsSL [^ ]*/install.sh | sh' README.md)"
if [ -n "${1:-}" ]; then ESEAT_FROM="file://$(cd "$1" && pwd)" sh install.sh; else echo "$LINE"; sh -c "$LINE"; fi
sleep 6
pgrep -x eseat >/dev/null || { echo "没有跑起来"; exit 1; }
if [ -n "${SHOT:-}" ]; then sleep 8; screencapture -x "$SHOT"; fi
GOT="$(defaults read "$APP/Contents/Info" CFBundleShortVersionString)"
[ "$GOT" = "$WANT" ] || { echo "装上的是${GOT}，该是$WANT"; exit 1; }
codesign --verify --deep --strict "$APP"
lipo -archs "$APP/Contents/MacOS/eseat"
xattr -p com.apple.quarantine "$APP" 2>/dev/null && { echo "带着隔离标记，第一次打开会被拦"; exit 1; }
echo "装好、打开了：E席 $GOT"
# 设置里加过钩子的，卸的时候一起撤走，别人的一条不少
mkdir -p "$HOME/.claude"
cat >"$HOME/.claude/settings.json" <<'JSON'
{
    "model": "opus",
    "hooks": {
        "PermissionRequest": [
            { "matcher": "Bash", "hooks": [{ "type": "command", "command": "echo 别人的" }] },
            { "matcher": "", "hooks": [{ "type": "command", "command": "f=\"$HOME/Library/Application Support/eseat/ask.sh\"; [ ! -f \"$f\" ] || exec sh \"$f\"", "timeout": 86400 }] }
        ]
    }
}
JSON
sh install.sh --remove
if grep -q eseat "$HOME/.claude/settings.json" || ! grep -q 别人的 "$HOME/.claude/settings.json"; then echo "钩子没撤对"; cat "$HOME/.claude/settings.json"; exit 1; fi
rm "$HOME/.claude/settings.json"
[ ! -d "$APP" ] && ! pgrep -x eseat >/dev/null || { echo "没卸干净"; exit 1; }
echo "也卸干净了"
