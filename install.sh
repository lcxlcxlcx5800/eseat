#!/bin/sh
# 一行装好E席：取最新的安装包，放进“应用程序”，打开。
#   curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
# 再跑一次就是更新。卸载在后面加 -s -- --remove
set -eu
NAME="E席.app"
REPO=https://github.com/lcxlcxlcx5800/eseat
FROM="${ESEAT_FROM:-$REPO/releases/latest/download}"
say() { printf '%s\n' "$*"; }
die() { say "$*" >&2; exit 1; }

# 开着的话先请它退出；三秒还不走，再硬关
stop() {
  pkill -x eseat 2>/dev/null || return 0
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -x eseat >/dev/null || return 0; sleep 0.3; done
  pkill -9 -x eseat 2>/dev/null || true
}

# 在Claude Code的设置里加过钩子的，一起撤走，别的原样留着。撤不掉也不碍事：没了ask.sh，那一行什么也不做
unhook() {
  rm -f "$HOME/Library/Application Support/eseat/ask.sh"
  f="$HOME/.claude/settings.json"
  { [ -f "$f" ] && grep -q 'eseat/ask\.sh' "$f"; } || return 0
  if /usr/bin/osascript -l JavaScript - "$f" >/dev/null 2>&1 <<'JS'
function run(argv) {
  ObjC.import('Foundation')
  const f = $(argv[0]).stringByResolvingSymlinksInPath,
    raw = $.NSString.stringWithContentsOfFileEncodingError(f, 4, null).js,
    o = JSON.parse(raw),
    mine = (h) => /eseat\/ask\.sh/.test((h && h.command) || '')
  let L = o.hooks.PermissionRequest
  L = L.map((g) => (Array.isArray(g.hooks) ? Object.assign({}, g, { hooks: g.hooks.filter((h) => !mine(h)) }) : g))
  L = L.filter((g) => !Array.isArray(g.hooks) || g.hooks.length)
  if (L.length) o.hooks.PermissionRequest = L
  else delete o.hooks.PermissionRequest
  if (!Object.keys(o.hooks).length) delete o.hooks
  const pad = (/^\s*\{\s*\n([ \t]+)/.exec(raw) || [])[1] || 2
  if (!$(JSON.stringify(o, null, pad) + '\n').writeToFileAtomicallyEncodingError(f, false, 4, null)) throw new Error('写不进')
}
JS
  then say "Claude Code设置里的那条钩子也撤走了。"
  else say "Claude Code设置里还留着一条钩子（$f里带eseat/ask.sh的那一行），它已经不起作用，想删就手动删掉。"; fi
}

remove() {
  stop
  unhook
  for d in /Applications "$HOME/Applications"; do
    if [ -d "$d/$NAME" ]; then rm -rf "${d:?}/$NAME"; say "已经从${d}删掉。"; fi
  done
  say "画卷还留在 ~/Library/Application Support/eseat，不想要了就把那个文件夹也删掉。"
}

# 取安装包，对校验值
fetch() {
  say "正在取安装包……"
  curl -fL --progress-bar "$FROM/eseat.zip" -o "$T/eseat.zip" || die "取到一半断了，再跑一遍就好。"
  curl -fsSL "$FROM/SHA256SUMS" -o "$T/SHA256SUMS" || die "没取到校验值，先不装。"
  (cd "$T" && grep ' eseat.zip$' SHA256SUMS | shasum -a 256 -c - >/dev/null) || die "安装包和校验值对不上，先不装。"
  ditto -x -k "$T/eseat.zip" "$T"
}

# Releases里没有安装包，就取源码当场编一份；只要苹果的命令行工具
build() {
  xcode-select -p >/dev/null 2>&1 || die "Releases里还没有安装包。先装苹果的命令行工具（xcode-select --install），再跑一遍，会当场编一份。"
  say "Releases里还没有安装包，就在这台Mac上编一份，要一两分钟……"
  curl -fsSL "$REPO/archive/refs/heads/main.tar.gz" -o "$T/src.tgz" && tar -xzf "$T/src.tgz" -C "$T" || die "没取到源码，看看网络。"
  sh "$T/eseat-main/mac/build.sh" >"$T/log" 2>&1 || { tail -n 20 "$T/log" >&2; die "没编成，上面是它最后说的话。"; }
  mv "$T/eseat-main/build/$NAME" "$T/$NAME"
}

install() {
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || die "要macOS 13或更新的系统；小组件要14以上。"
  TO=/Applications
  [ -w "$TO" ] || { TO="$HOME/Applications"; mkdir -p "$TO"; }
  T="$(mktemp -d)"
  trap 'rm -rf "$T"' EXIT INT TERM
  case "$FROM" in
    file:*) has=200 ;;
    *) has="$(curl -sL -r 0-0 -o /dev/null -w '%{http_code}' "$FROM/eseat.zip")" || true ;; # 只取一个字节，看它在不在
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
  [ "${ESEAT_NOOPEN:-}" = 1 ] || open "$TO/$NAME"
  say "装好了：$TO/${NAME}。点程序坞里的图标，屏幕左上角就是它的菜单：放在哪儿、声音、设置都在那儿。"
}

# 放在最后一行才动手：下载到一半断了，就什么也不会做
main() {
  [ "$(uname -s)" = Darwin ] || die "E席只装在Mac上。"
  if [ "${1:-}" = "--remove" ]; then remove; else install; fi
}
main "$@"
