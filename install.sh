#!/bin/sh
# 一行装好E席：取最新的安装包，放进“应用程序”，打开。
#   curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
# 再跑一次就是更新。卸载在后面加 -s -- --remove
set -eu
NAME="E席.app"
FROM="${ESEAT_FROM:-https://github.com/lcxlcxlcx5800/eseat/releases/latest/download}"
say() { printf '%s\n' "$*"; }
die() { say "$*" >&2; exit 1; }

# 开着的话先请它退出；三秒还不走，再硬关
stop() {
  pkill -x eseat 2>/dev/null || return 0
  for _ in 1 2 3 4 5 6 7 8 9 10; do pgrep -x eseat >/dev/null || return 0; sleep 0.3; done
  pkill -9 -x eseat 2>/dev/null || true
}

remove() {
  stop
  for d in /Applications "$HOME/Applications"; do
    if [ -d "$d/$NAME" ]; then rm -rf "${d:?}/$NAME"; say "已经从${d}删掉。"; fi
  done
  say "画卷还留在 ~/Library/Application Support/eseat，不想要了就把那个文件夹也删掉。"
}

install() {
  [ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || die "要macOS 13或更新的系统；小组件要14以上。"
  TO=/Applications
  [ -w "$TO" ] || { TO="$HOME/Applications"; mkdir -p "$TO"; }
  T="$(mktemp -d)"
  trap 'rm -rf "$T"' EXIT INT TERM
  say "正在取安装包……"
  curl -fL --progress-bar "$FROM/eseat.zip" -o "$T/eseat.zip" ||
    die "没取到。看看网络，或者去 https://github.com/lcxlcxlcx5800/eseat/releases 手动下载。"
  curl -fsSL "$FROM/SHA256SUMS" -o "$T/SHA256SUMS" || die "没取到校验值，先不装。"
  (cd "$T" && grep ' eseat.zip$' SHA256SUMS | shasum -a 256 -c - >/dev/null) || die "安装包和校验值对不上，先不装。"
  ditto -x -k "$T/eseat.zip" "$T"
  [ -d "$T/$NAME" ] || die "安装包里没有${NAME}。"
  stop
  rm -rf "${TO:?}/$NAME"
  mv "$T/$NAME" "$TO/$NAME"
  [ "${ESEAT_NOOPEN:-}" = 1 ] || open "$TO/$NAME"
  say "装好了：$TO/${NAME}。菜单栏里那块小玻璃就是它，点开可以换放法、设成登录时打开。"
}

# 放在最后一行才动手：下载到一半断了，就什么也不会做
main() {
  [ "$(uname -s)" = Darwin ] || die "E席只装在Mac上。"
  if [ "${1:-}" = "--remove" ]; then remove; else install; fi
}
main "$@"
