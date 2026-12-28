#!/bin/bash
# 小组件认不认：装进应用程序，从系统的小组件库里真的拖两个到桌面上，再看会话有事的时候它换不换画
# 只在GitHub的Mac上跑：它会往真的家目录里写假日志，还会结束叫claude和codex的进程
[ -n "${GITHUB_ACTIONS:-}" ] || { echo "这一段只在GitHub的Mac上跑，别在自己的电脑上试"; exit 1; }
APP="/Applications/E席.app"
OUT="build/shots"
HAND="build/hand"
PICS="$HOME/Library/Application Support/eseat/widget"
CS=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support
mkdir -p "$OUT"
shot() { screencapture -x "$OUT/$1.png"; }
stamp() { stat -f %m "$PICS/now.json" 2>/dev/null; }
# 等到now.json换了一份：等几次，每次几秒
fresh() {
  local was="$1" i
  for i in $(seq 1 "$2"); do [ "$(stamp)" != "$was" ] && echo "等了$((i * $3))秒" && return; sleep "$3"; done
  echo "✗ 等了$((i * $3))秒，没等到"
}

echo "── 装上"
pkill -x eseat; pkill -x neighbour; sleep 1
rm -rf "$APP"; cp -R "build/E席.app" "$APP"
"$CS/lsregister" -f "$APP"
rm -f "$PICS/now.json"

# 小组件只认真的家目录，假日志就放在那里；再摆几个“还开着”的进程
python3 test/fixtures.py "$HOME" > /tmp/live.txt
mkdir -p /tmp/wbin; cp /bin/sleep /tmp/wbin/claude; cp /bin/sleep /tmp/wbin/codex
sudo mkdir -p /Users/me/Projects/{web,api,docs-site}; sudo chmod -R 777 /Users/me
for x in claude:web claude:web claude:api claude:api codex:api claude:docs-site; do
  (cd "/Users/me/Projects/${x#*:}"; "/tmp/wbin/${x%:*}" 999 &)
done
open -g "$APP"

# 虚拟机里通知中心是关着的，叫起来才有小组件
launchctl enable "gui/$UID/com.apple.notificationcenterui.agent" 2>/dev/null
launchctl bootstrap "gui/$UID" /System/Library/LaunchAgents/com.apple.notificationcenterui.plist 2>/dev/null
sleep 6
pgrep -q NotificationCenter || { open /System/Library/CoreServices/NotificationCenter.app; sleep 5; }

echo "── 登记"
pluginkit -m -v -p com.apple.widgetkit-extension 2>&1 | grep -i eseat || echo 没有登记

echo "── 从小组件库里拖一小一中两个到桌面上"
# 右键，编辑小组件。26以后桌面左上角本来就摆着几个，在日历上点；更早的桌面是空的，菜单也长一些
if [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 26 ]; then AT="90 130" EDIT="150 176"; else AT="90 230" EDIT="150 317"; fi
for _ in 1 2 3 4; do # 通知中心刚叫起来的时候，头一两下可能没反应
  $HAND right $AT; sleep 1; $HAND click $EDIT; sleep 6
  $HAND press notificationcenter "=E席" && break
  $HAND key 53; sleep 2
done
sleep 3; shot 21-小组件库
$HAND drag 496 378 480 120; sleep 2
$HAND drag 751 378 760 120; sleep 2
$HAND press notificationcenter widget-add-sheet-done; sleep 2
$HAND move 60 700; sleep 1; shot 22-刚摆上
$HAND list notificationcenter 500 | grep "E席" | awk '!a[$0]++' | head -8

echo "── 等它印画"
fresh "" 20 4
ls -la "$PICS"; cut -c1-600 "$PICS/now.json"; echo
sleep 8; shot 23-换上画

echo "── 来一件事：在跑的那趟到站了"
WAS="$(stamp)"
python3 mac/test/arrive.py "$(tail -1 /tmp/live.txt)"
fresh "$WAS" 20 3
sleep 8; shot 24-到站后

echo "── 换到挪威，小组件也换一幅画"
WAS="$(stamp)"
open -g eseat://line/norway
fresh "$WAS" 20 3
sleep 8; shot 24b-挪威

echo "── 点一下小组件"
$HAND click 470 130; sleep 3; shot 25-点开

# 画得太慢的虚拟机，等不到E席印好；放一套现成的画进去，至少看小组件读不读得到
if [ ! -f "$PICS/now.json" ]; then
  echo "── 没等到画，换一套现成的"
  for k in small medium large; do cp "mac/widget/demo-$k.jpg" "$PICS/off-$k.jpg"; done
  echo '{"at":0,"arts":{"small":{"img":"off-small.jpg"},"medium":{"img":"off-medium.jpg"},"large":{"img":"off-large.jpg"}}}' > "$PICS/off.json"
fi

echo "── 退出"
osascript -e 'quit app id "io.github.lcxlcxlcx5800.eseat"' 2>/dev/null || pkill -x eseat
sleep 6; shot 26-退出后
pkill -x claude; pkill -x codex; true
