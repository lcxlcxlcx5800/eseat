# 给agent看的说明

E席是一个Mac应用：每个Claude Code、Codex、Antigravity会话都是一趟车，窗外的风景就是它在做的事。用什么agent都能照这一页装好，不需要Claude。

## 装

先看系统：`sw_vers -productVersion`要13以上（小组件要14以上）。不是Mac就停下来，告诉用户装不了。

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
```

它从Releases取最新的安装包，对过校验值，放进“应用程序”，然后打开。Releases里没有，就取源码当场编一份，要装过苹果的命令行工具（`xcode-select --install`），一两分钟。不用管理员密码，不改任何设置。再跑一遍就是更新。

你在沙盒里，连不上网或者写不了“应用程序”，就把这一行交给用户，请他在终端里敲。

装完核对这两件事，再告诉用户：

```sh
pgrep -x eseat                                          # 有进程号，就是开着
defaults read /Applications/E席.app/Contents/Info CFBundleShortVersionString
```

用户想自己编译，或者改了代码想装上看看，就从源码装，不用Xcode：

```sh
git clone https://github.com/lcxlcxlcx5800/eseat && cd eseat && sh mac/build.sh --install
```

## 告诉用户

- 点程序坞里的图标，屏幕左上角就是它的菜单：“放在哪儿”里换车窗、名签、桌面，“E席 → 设置…”（⌘,）里也能换。在程序坞图标、车窗、签上点右键，或者点菜单栏右边那块小玻璃，都有同样的几项。
- 车窗抓住就能拖。
- 小组件：在桌面空白处点右键，选“编辑小组件”，搜“E席”。
- 它只读`~/.claude/projects`、`~/.codex/sessions`和`~/.gemini/antigravity*`，不联网，不装hooks。
- 以前从Claude里装过E席的，把那一扇退掉，不然两扇一起响铃。

## 命令行里能做的

```sh
open -g "eseat://shade/down"          # 落帘，请勿打扰
open -g "eseat://shade/up"            # 收帘
open "eseat://session/<会话的uuid>"   # 看某一个会话
```

## 卸

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --remove
```

画卷留在`~/Library/Application Support/eseat`，问过用户再删。

## 改代码的时候

- 画面、会话、交互都在`index.html`和`js/`，没有框架，没有打包。`mac/`只管窗口、菜单栏、快捷键和读写，`mac/shim.js`把它们接到页面上。
- `npm start`开演示页，`sh mac/build.sh`编译应用，`npm test`跑全套测试（先`npm install && npx playwright install chromium`）。
- `mac/test/`里的脚本只在GitHub的Mac上跑（Actions里手动开mac那一项），别在用户的电脑上跑：它们会接管鼠标键盘，往家目录写假日志，结束叫claude和codex的进程。
- 发新版：改`package.json`里的版本号，在`CHANGELOG.md`顶上加一段，推上`main`，再到[Releases](https://github.com/lcxlcxlcx5800/eseat/releases/new)新建一个`v版本号`的标签，点发布。安装包由Actions编好挂上去，再照那一行命令真的装一遍。
- 注释和界面文字都用中文，中文和英文、数字之间不加空格。
