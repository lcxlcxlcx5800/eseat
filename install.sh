#!/bin/sh
# 一行装好E席：取最新的安装包，放进“应用程序”，打开。
#   curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
# 再跑一次就是更新。后面加上 -s -- 和这几个词，还能：
#   --setup   装好，往Claude Code的设置里加上E席的那条钩子，打开，再从头查一遍
#   --check   只查，什么都不动
#   --remove  卸载
set -eu
NAME="E席.app"
REPO=https://github.com/lcxlcxlcx5800/eseat
FROM="${ESEAT_FROM:-$REPO/releases/latest/download}" FORCE="${ESEAT_FROM:-}"
D="$HOME/Library/Application Support/eseat"
CC="$HOME/.claude/settings.json"
CX="${CODEX_HOME:-$HOME/.codex}"
say() { printf '%s\n' "$*"; }
die() { say "$*" >&2; exit 1; }

# 装在哪儿，是哪一版，最新是哪一版
app() { for d in /Applications "$HOME/Applications"; do [ ! -d "$d/$NAME" ] || { printf '%s' "$d/$NAME"; return 0; }; done; return 1; }
ver() { defaults read "$1/Contents/Info" CFBundleShortVersionString 2>/dev/null || true; }
newest() {
  [ -z "$FORCE" ] || return 0
  curl -sSLo /dev/null -m 20 -w '%{url_effective}' "$REPO/releases/latest" 2>/dev/null | sed -n 's|.*/tag/v||p' || true
}

# 开着的话先请它退出；三秒还不走，再硬关
stop() {
  pkill -x eseat 2>/dev/null || return 0
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -x eseat >/dev/null || return 0; sleep 0.3; done
  pkill -9 -x eseat 2>/dev/null || true
}

# Claude Code的设置里，加上（on）或撤走（off）E席的那一条钩子，别的原样留着。读不懂就不动，动之前留个底。
# 和应用里的那个开关是同一回事，写进去的也是同一行；找不着ask.sh的时候，那一行什么也不做
LINE='f="$HOME/Library/Application Support/eseat/ask.sh"; [ ! -f "$f" ] || exec sh "$f"'
hook() (
  umask 077
  f="$(readlink -f "$CC" 2>/dev/null || printf '%s' "$CC")"
  t="$f.eseat"
  n="$D/claude-settings.new"
  mkdir -p "$D"
  if [ -e "$f" ]; then cp -p "$f" "$t" && cp "$f" "$D/claude-settings.bak"; else : >"$t"; fi
  if osascript -l JavaScript - "$1" "$t" "$LINE" >"$n" 2>/dev/null <<'JS'
function run([want, file, command]) {
  ObjC.import('Foundation')
  const raw = $.NSString.stringWithContentsOfFileEncodingError(file, 4, null).js || '',
    o = raw.trim() ? JSON.parse(raw) : {},
    mine = (h) => /eseat\/ask\.sh/.test((h && h.command) || '')
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('读不懂')
  const had = o.hooks && o.hooks.PermissionRequest,
    L = (Array.isArray(had) ? had : [])
      .map((g) => (g && Array.isArray(g.hooks) ? Object.assign({}, g, { hooks: g.hooks.filter((h) => !mine(h)) }) : g))
      .filter((g) => !(g && Array.isArray(g.hooks)) || g.hooks.length)
  if (want === 'on') L.push({ matcher: '', hooks: [{ type: 'command', command, timeout: 86400 }] })
  if (L.length) o.hooks = Object.assign({}, o.hooks, { PermissionRequest: L })
  else if (o.hooks) {
    delete o.hooks.PermissionRequest
    if (!Object.keys(o.hooks).length) delete o.hooks
  }
  return JSON.stringify(o, null, (/^\s*\{\s*\n([ \t]+)/.exec(raw) || [])[1] || 2)
}
JS
  then [ -s "$n" ] && cat "$n" >"$t" && mv -f "$t" "$f" && rm -f "$n" && exit 0; fi
  rm -f "$t" "$n"
  exit 1
)
hooked() { [ -f "$CC" ] && grep -q 'eseat/ask\.sh' "$CC"; }
unhook() {
  rm -f "$D/ask.sh"
  hooked || return 0
  if hook off; then say "Claude Code设置里的那条钩子也撤走了。"
  else say "Claude Code设置里还留着一条钩子（${CC}里带eseat/ask.sh的那一行），它已经不起作用，想删就手动删掉。"; fi
}

remove() {
  stop
  unhook
  for d in /Applications "$HOME/Applications"; do
    if [ -d "$d/$NAME" ]; then rm -rf "${d:?}/$NAME"; say "已经从${d}删掉。"; fi
  done
  say "画卷还留在 ~/Library/Application Support/eseat，不想要了就把那个文件夹也删掉。"
}

# 网一晃就断的，隔一秒再试，一共四回
get() { curl -L --retry 3 --retry-delay 1 --retry-all-errors "$@"; }
# 取安装包，对校验值
fetch() {
  say "正在取安装包……"
  get -f --progress-bar "$FROM/eseat.zip" -o "$T/eseat.zip" || die "取了四回，每回都断在半路。看看网络，再跑一遍就好。"
  get -fsS "$FROM/SHA256SUMS" -o "$T/SHA256SUMS" || die "校验值取了四回都没取到，先不装。看看网络，再跑一遍就好。"
  (cd "$T" && grep ' eseat.zip$' SHA256SUMS | shasum -a 256 -c - >/dev/null) || die "安装包和校验值对不上，先不装。"
  ditto -x -k "$T/eseat.zip" "$T"
}

# Releases里没有安装包，就取源码当场编一份；只要苹果的命令行工具
build() {
  xcode-select -p >/dev/null 2>&1 || die "Releases里还没有安装包。先装苹果的命令行工具（xcode-select --install），再跑一遍，会当场编一份。"
  say "Releases里还没有安装包，就在这台Mac上编一份，要一两分钟……"
  get -fsS "$REPO/archive/refs/heads/main.tar.gz" -o "$T/src.tgz" && tar -xzf "$T/src.tgz" -C "$T" || die "没取到源码，看看网络。"
  sh "$T/eseat-main/mac/build.sh" >"$T/log" 2>&1 || { tail -n 20 "$T/log" >&2; die "没编成，上面是它最后说的话。"; }
  mv "$T/eseat-main/build/$NAME" "$T/$NAME"
}

put() {
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || die "要macOS 13或更新的系统；小组件要14以上。"
  TO=/Applications
  [ -w "$TO" ] || { TO="$HOME/Applications"; mkdir -p "$TO"; }
  T="$(mktemp -d)"
  trap 'rm -rf "$T"' EXIT INT TERM
  case "$FROM" in
    file:*) has=200 ;;
    *) has="$(get -s -r 0-0 -o "$T/eseat.zip" -w '%{http_code}' "$FROM/eseat.zip")" || true ;; # 只取一个字节，看它在不在；重试要能清空，不能写到/dev/null
  esac
  case "$has" in
    20?) fetch ;;
    404) build ;;
    *) die "连不上GitHub（${has}），看看网络再来一遍。" ;;
  esac
  [ -d "$T/$NAME" ] || die "里头没有${NAME}。"
  stop
  rm -rf "${TO:?}/$NAME"
  mv "$T/$NAME" "$TO/$NAME"
}
install() {
  put
  [ "${ESEAT_NOOPEN:-}" = 1 ] || open "$TO/$NAME"
  say "装好了：$TO/${NAME}。点程序坞里的图标，屏幕左上角就是它的菜单：放在哪儿、声音、设置都在那儿。"
}

# ── 从头查一遍 ──每样一行：✓好了，✗要修，·说一声就行
BAD=0
good() { say "  ✓ $*"; }
note() { say "  · $*"; }
bad() { say "  ✗ $*"; BAD=$((BAD + 1)); }
logs() { find "$1" -name "$2" -type f 2>/dev/null | wc -l | tr -d ' '; }
hearing() { on="$(cat "$D/ask/on" 2>/dev/null)" && [ -n "$on" ] && kill -0 "$on" 2>/dev/null; }
since() { [ "$(printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | head -n 1)" = "$1" ]; }
check() {
  say "E席自查"
  A="$(app)" || { bad "没装。跑一遍 --setup 就装上"; return 1; }
  v="$(ver "$A")" new="${NEW-$(newest)}"
  if [ -z "$new" ] || [ "$v" = "$new" ]; then good "装好了：${v}，在${A}"
  elif since "$v" "$new"; then bad "装的是${v}，最新是${new}。跑一遍 --setup 就更新"
  else good "装好了：${v}，在${A}"; fi
  if pgrep -x eseat >/dev/null; then up=1; good "正开着"; else up=''; bad "没开着。跑 open \"$A\"；开了又没了，就请用户说说看见了什么"; fi
  # Claude Code
  if [ ! -d "$HOME/.claude" ]; then note "Claude Code：这台Mac上没用过。以后用了，再跑一遍 --setup"
  elif ! hooked; then
    if [ "${1:-}" = setup ]; then bad "Claude Code：钩子没加上，${CC}读不懂，多半是写了注释、少了逗号。给用户看看，改好了再跑一遍 --setup"
    else note "Claude Code：看得见$(logs "$HOME/.claude/projects" '*.jsonl')份会话记录；没加钩子，它停下来问你，得回它那边答。想在立轴上答，跑一遍 --setup"; fi
  elif grep -q '"disableAllHooks"[[:space:]]*:[[:space:]]*true' "$CC"; then bad "Claude Code：钩子加了，可${CC}里写着disableAllHooks，全关着。问过用户再改"
  elif [ -z "$up" ]; then note "Claude Code：钩子加好了，E席开着的时候，就能在立轴上答"
  elif [ -f "$D/ask.sh" ] && hearing; then good "Claude Code：看得见$(logs "$HOME/.claude/projects" '*.jsonl')份会话记录；它停下来问你，在立轴上就能答"
  else bad "Claude Code：钩子加了，E席还没在听。退出E席再打开，过十秒再查"; fi
  # Codex
  if [ ! -d "$CX" ]; then note "Codex：这台Mac上没用过。以后用了，不用另外设置"
  else
    c="$( (codex --version || zsh -lc 'codex --version') 2>/dev/null | sed -n 's/.*[^0-9.]\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\).*/\1/p' | head -n 1)" || true
    n="$(logs "$CX/sessions" 'rollout-*.jsonl*')"
    if ! since 1.7.0 "$v"; then note "Codex：看得见${n}份会话记录；E席1.7.0以后的，才能在立轴上答它"
    elif [ -z "$c" ]; then note "Codex：看得见${n}份会话记录；没找到codex命令，看不出是哪一版，0.157以后的能在立轴上答"
    elif since 0.157.0 "$c"; then good "Codex：看得见${n}份会话记录；是${c}，它停下来问你，在立轴上就能答，不用设置"
    else note "Codex：看得见${n}份会话记录；${c}旧了，0.157以后的才能在立轴上答。用户愿意，就把它更新了"; fi
  fi
  # Antigravity
  n="$(for d in "$HOME"/.gemini/antigravity*; do [ ! -d "$d" ] || logs "$d" 'transcript.jsonl'; done | awk '{ n += $1 } END { print n + 0 }')"
  if [ "$n" = 0 ]; then note "Antigravity：这台Mac上没用过。以后用了，不用另外设置"
  else note "Antigravity：看得见${n}份会话记录；它停下来问你，还得回它那边答"; fi
  if [ "$BAD" = 0 ]; then say "都好了。"; else say "有${BAD}处要修，照上面✗后面写的做，再跑一遍 --check。"; return 1; fi
}

setup() {
  NEW="$(newest)" fresh='' A="$(app || true)"
  if [ -n "$A" ] && [ -n "$NEW" ] && since "$NEW" "$(ver "$A")"; then say "装着的$(ver "$A")就是最新的。"
  elif [ -n "$A" ] && [ -z "$NEW$FORCE" ]; then say "没连上GitHub，不知道有没有新版，先用装着的$(ver "$A")。"
  else put; A="$TO/$NAME" fresh=1; fi
  if [ -d "$HOME/.claude" ] && ! hooked; then
    if hook on; then fresh=1; say "往${CC}里加了一条钩子，别的没动。"; fi
  fi
  # 钩子要用的那一小段，是E席打开的时候写好的
  if [ -n "$fresh" ] || ! pgrep -x eseat >/dev/null || { hooked && [ ! -f "$D/ask.sh" ]; }; then stop; open "$A"; fi
  for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
    if pgrep -x eseat >/dev/null && { ! hooked || { [ -f "$D/ask.sh" ] && hearing; }; }; then break; fi
    sleep 1.5
  done
  check setup || return 1
  say "还有两样要自己点：头一回发通知，系统会问，点“允许”；想要小组件，在桌面空白处点右键，选“编辑小组件”，搜“E席”。"
}

# 放在最后一行才动手：下载到一半断了，就什么也不会做
main() {
  [ "$(uname -s)" = Darwin ] || die "E席只装在Mac上。"
  case "${1:-}" in
    '') install ;;
    --setup) setup ;;
    --check) check ;;
    --remove) remove ;;
    *) die "不认得${1}。能用的有 --setup、--check、--remove；什么都不加就是装上、更新。" ;;
  esac
}
main "$@"
