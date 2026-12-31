# 给agent看的说明

E席是一个Mac应用：每个Claude Code、Codex、Antigravity会话都是一趟车，窗外的风景就是它在做的事。用什么agent都能照这一页做，不需要Claude。

## 一键设置

用户请你把E席装好、接好，跑这一行：

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --setup
```

它依次做四件事，一两分钟：

1. 从Releases取最新的安装包，对过校验值，放进“应用程序”。装着的已经是最新，就跳过。不用管理员密码。
2. 往`~/.claude/settings.json`里加一条PermissionRequest钩子。加了它，Claude Code停下来问选哪个、等批准的时候，用户在E席的立轴上就能答；Claude Code自己窗口里的框照常在，哪边先答算哪边的。别的设置原样留着，原来那份留底在`~/Library/Application Support/eseat/claude-settings.bak`。没用过Claude Code，就跳过。
3. 打开E席。
4. 从头查一遍，一样一行：`✓`好了，`·`告诉用户一声就行，`✗`要修，后面写着怎么修。没有`✗`，退出码就是0。

动手以前，先看三样：

- 只有Mac能装，要macOS 13以上（小组件要14以上）。不是，就停下来告诉用户。
- 第2件要用户同意。他给你的话里写了同意，就直接跑；没写，先问；不同意，就用下面“只装，或者更新”那一行。
- 它要连GitHub，要写“应用程序”和家目录。你在沙盒里，就申请到沙盒外面跑；批不下来，把这一行交给用户，请他在终端里敲。

有`✗`，照它后面写的做，再只查一遍，直到没有为止。同一项修了两回还不过，就停下，把那一行原样告诉用户：

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --check
```

最后用几句话告诉用户：

- 装的是哪一版；Claude Code、Codex、Antigravity，停下来问他的时候，哪几个能在立轴上答，照自查那几行说。
- 还要他自己点的：头一回发通知，系统会问，点“允许”；想要小组件，在桌面空白处点右键，选“编辑小组件”，搜“E席”。
- 他说过想放在哪儿、走哪条线，就替他换好，见“命令行里能做的”。没说，就告诉他点程序坞里的图标，屏幕左上角的菜单里都能换。

## 只装，或者更新

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
```

不碰Claude Code的设置。Releases里没有安装包，就取源码当场编一份，要装过苹果的命令行工具（`xcode-select --install`）。

用户想自己编译，或者改了代码想装上看看，就从源码装，不用Xcode：

```sh
git clone https://github.com/lcxlcxlcx5800/eseat && cd eseat && sh mac/build.sh --install
```

## 用户可能会问的

- 换放法、换线：点程序坞里的图标，屏幕左上角就是它的菜单，“放在哪儿”里换车窗、名签、桌面，“走哪条线”里换日本、中国、瑞士、挪威、法国、葡萄牙、美国；“E席 → 设置…”（⌘,）里也都有。在程序坞图标、车窗、签上点右键，或者点菜单栏右边那块小玻璃，都有同样的几项。每条线都有四季，平时跟着日子走，在同一处也能留在某一季。车窗抓住就能拖。
- 它读什么：`~/.claude/projects`、`~/.codex/sessions`和`~/.gemini/antigravity*`里的会话记录，只读，不联网。
- 车票：哪趟车到站，窗角和立轴上就插一张，点开能翻面，背面是这一程改了什么、提交了什么。攒在票夹里（菜单“会话”里的“票夹…”），按日子、按项目翻，能存成图。每张是`~/Library/Application Support/eseat/tickets`里的一个JSON加一张JPG，最多留八百张。设置里能关。
- 在立轴上答：设置最底下，Claude Code和Codex各有一个开关。Claude Code那个，开就是加上面那条钩子，关就是撤走。Codex不用装什么，E席连的是它自己在这台Mac上开的app-server，两边同时收到那一问，要0.157以后的。Antigravity还没有给别的程序留口子，得回它那边答。
- 以前从Claude里装过E席的，把那一扇退掉，不然两扇一起响铃。

## 命令行里能做的

```sh
open -g "eseat://form/tags"           # 换放法：pane车窗，tags名签，desk桌面
open -g "eseat://line/norway"         # 换一条线：fuji china swiss norway france portugal usa
open -g "eseat://season/spring"       # 留在哪一季：spring summer autumn winter；auto是跟着日子走
open -g "eseat://shade/down"          # 落帘，请勿打扰
open -g "eseat://shade/up"            # 收帘
open "eseat://session/<会话的uuid>"   # 看某一个会话
open "eseat://book"                   # 打开票夹
```

## 卸

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --remove
```

那条钩子会一起撤走。画卷留在`~/Library/Application Support/eseat`，问过用户再删。

## 文件一览

没有框架，没有打包。画都是程序画的：日本的山是C程序顺着坡一笔笔排出来的线；石版的砂目、木刻的刀痕、一笔笔油彩、干墨勾的山石、一针针毛衣，各有一套画法。颜色和光在着色器里现上，声音也是现算的，没有录音。

| 文件 | 做什么 |
| :-- | :-- |
| `index.html` | 页面和样式。装好以后只剩窗、签和画 |
| `js/scene.js` | 窗外的世界：村子、林子、海、车站、天气，按里程生成，往回拖还是原样 |
| `js/plates.js`、`js/near.js` | 制版：素材照整张桌面画，窗有多大、这样东西离得多近，就留多细，在显卡里压好，原图随手放掉 |
| `js/strain.js` | 看机器画不画得动：真走不动了才降一档清晰度，缓过来就还原 |
| `js/shaders.js`、`js/palette.js`、`js/weather.js` | 四种纸，泥金和水墨，四季的颜色；哪天下雪、哪天有雾 |
| `js/lines/` | 另外六条线：各自的天、山、水、隧道、车站，沿途怎么摆；`screen.js`是挑线路的屏风，`year.js`、`sights.js`是网页上能点的四季和十景 |
| `js/kits/` | 各条线的行头：名签、立轴、帘子、坠子、印章、说的话 |
| `js/act.js`、`js/acts/` | 站台上等着的人：身子、头、胳膊、腿一片一片，绕着关节转，像纸偶。一条线一出戏，瑞士有两出 |
| `js/cars.js`、`js/tones.js`、`js/audio.js` | 车轨声和到站旋律。钢轨多长、车多长、轮子隔多远，每条线照自己的算，过缝的节奏就不一样；旋律一条线一样乐器 |
| `js/cloud.js`、`js/type.js` | 云和云上的题字：怎么伸进来、怎么聚成字、怎么散、怎么寄走；全部的字用哪一套 |
| `js/pane.js`、`js/glass.js` | 窗上的全部手势，和玻璃上的雨珠、隧道里的倒影 |
| `js/halo.js` | 窗里漏到桌面上的那圈光 |
| `js/lookout.js` | 放哨：显卡断过一回，平铺的画布会全空，它看见了就叫各处重画 |
| `js/conductor.js` | 列车长：会话里发生什么，窗外就发生什么 |
| `js/slips.js`、`js/tags.js` | 名签：纸、红绳、竖写的名字、朱印，和挂在屏幕顶上的那一排 |
| `js/hang.js`、`js/prose.js`、`js/poem.js` | 点开签的立轴，往下拉开的全文，停下来题在天上的诗 |
| `js/scroll.js`、`js/lake.js` | 一趟一幅的横卷；走了好几轮的，站高了看的那一片湖 |
| `js/ticket.js`、`js/tickets/`、`js/card.js` | 车票：一条线一种，正反两面怎么画；拿在手里怎么翻、怎么迎光、怎么剪 |
| `js/till.js`、`js/book.js`、`js/darkroom.js` | 票房：到站开票，存在哪儿，从前的怎么补；票夹那扇窗；没留影的，照当时的样子现冲一张，在`mac/set/dark.html`那扇看不见的窗里冲 |
| `js/ask.js`、`js/pick.js` | 它问、你答：挂在Claude Code上的那段钩子，纸上的选项和“准”“不准” |
| `js/codex.js` | 连着Codex自己的app-server：它问什么，纸上就摆什么，答好了递回去 |
| `js/ring.js`、`js/ink.js` | 圈选的那一笔：笔锋、飞白、刻痕、网点，每条线一支笔 |
| `js/sessions.js`、`js/helper.js`、`js/stubs.js` | 读Claude Code、Codex和Antigravity的日志，认出每个会话在做什么；跑过的每一趟压成一张存根，展开横卷时才取出来 |
| `js/desk.js` | 窗口、权限、菜单栏、快捷键，跳到Orca或终端 |
| `js/words.js` | 窗上所有的话 |
| `js/press.js` | 给小组件印画 |
| `mac/` | 独立的Mac应用：窗口、菜单栏、快捷键、整张桌面、小组件。Swift写的，画面还是上面那些 |
| `install.sh`、`AGENTS.md` | 一行安装、一键设置、自查，和给agent看的说明 |
| `brush/` | 画图的程序。`npm run brush`从零重画全部素材，六条新线的在`brush/lines/`，等着的人在`brush/acts/`；`brush/near.mjs`量每样东西离窗最近时有多大 |
| `test/` | `npm install && npx playwright install chromium && npm test`，用假日志和模拟的Mac窗口跑完整流程；真机上的那一套在`mac/test/` |

## 改代码的时候

- 画面、会话、交互都在`index.html`和`js/`。`mac/`只管窗口、菜单栏、快捷键和读写，`mac/shim.js`把它们接到页面上。
- 画布画完要读回来的（存图、小组件、印章、取金粉），一律`getContext('2d', { willReadFrequently: true })`，从窗外取画用`scene.photo()`，别拿WebGL画布直接往别的画布上画，也别用OffscreenCanvas：macOS 27的WebKit里，那样读回来是空的。
- 每条线六样东西：`js/lines/<线>.js`是画法（着色器、配色、沿途怎么摆），`js/kits/<线>.js`是行头（名签、立轴、帘子、坠子、印章、说的话），`js/acts/<线>.js`是站台上等着的那个人怎么演，`js/tickets/<线>.js`是车票的正反两面，`js/cars.js`里有它坐的什么车、钢轨多长，`art/<线>/`是素材，由`brush/lines/`画出来。日本那条是底子，写在`js/scene.js`、`js/shaders.js`里。再加一条线，照着写这六样，配上屏风里的那幅`art/cards/<线>.webp`、设置里的四幅小画`mac/set/<线>/`，和车票上备用的三张画`art/tickets/<线>-{night,gold,day}.webp`，在`js/lines/index.js`（`paper`是它的票用什么颜色的纸）和`js/lines/screen.js`里登记；`npm test`会把它从头走一遍。
- 等着的人是另一套：身子、头、胳膊、腿各画一片，绕着关节转，像纸偶。`js/act.js`是台子（转头、够东西、走路、藏进车里），`js/acts/<线>.js`是一出戏，`brush/acts/<线>.py`画那几片，`python3 brush/acts/pack.py <线>`拼成`art/<线>/act.webp`和`js/acts/<线>.map.js`。单位都是米，从两脚中间量起。一出戏写这几样：`near`离窗多近（照这个定留多细），`wide`半边身子多宽，`long`最多演几秒，`after`车开了还跟着演几秒，`walk(g, c)`动身`g`秒走出去几米，`pose(c)`照着`c.k`（看着你几成）和`c.g`（动身几秒，还没动身是-1）一片片往上放。`scene.near`是你凑近了没有；回了话先叫`scene.board()`，他上了车，车才开。`scene.plain`、`scene.flat`是横卷和小组件，那里还用图集里原来站着的那一张，所以两张要画得一样。画只在停站时取来，车开远了就还；改完跑`node test/act.mjs`。
- 素材不直接进显卡：`js/plates.js`照画布的大小和这一季要什么，印成一副紧凑的版。留多细看`js/near.js`，所以加了东西、挪了远近，要跑一遍`node brush/near.mjs`重量，不然近处会糊。着色器里凡是拿图集坐标当尺子的，要换算成米或者像素，因为版的大小会变。
- 走了好几轮的横卷：只走一轮的，照旧由`js/scroll.js`的`paint()`摆；两轮起交给`js/lake.js`，轮数越多，`scene.rise()`把眼睛抬得越高。湖岸是一张小图（`uLk`，存的是离岸多远），人家、林子、船、码头都照着它放，着色器里也照它分水和岸；`uLq.x`是零，就和没有湖一样，窗外和一轮的横卷一个点都不能变。每条线湖边有什么、站台换成什么码头，写在`js/lines/<线>.js`的`lake`里。近岸的人家比在窗外近得多，另有一张表`LAKE`（在`js/near.js`里，也是`node brush/near.mjs`量的），只在展开的时候多留细一点。卷起来，眼睛、月亮、多留的都要还回去。改完跑`node test/lake.mjs`，后头写一条线的名字就只跑那一条。
- 没人看的时候，`park()`把画全还给显卡，只留着编好的着色器，醒来的那扇接过去用。所以在`Scene`里新开了贴图、帧缓冲，`quit()`里也要还掉，`test/rest.mjs`会数。不在屏幕上的网页，没有人等它，系统会让它干到一半睡过去：要它做事，就像`Press.swift`那样等它回话。
- 显卡会断：睡醒、显卡重启、系统把WebKit的GPU进程收走，都会。一断，三样东西一起没：窗外那幅的WebGL上下文，这一页里所有平铺画布上的画，正在读回来的像素。窗外由`js/app.js`的`redo()`重起，没成就隔久一点再试，连着两回不成，就请本机把那个坏掉的进程收掉（`Page.revive()`），系统会另起一个；断了又不报信的，`js/scene.js`的`stuck()`看得出来。平铺的画布空了没人通知，`js/lookout.js`隔两秒看一眼：**新加一块长期摆着的画布，要在那儿登记怎么重画**。断着的时候`photo()`、`shoot()`给的是空，别当画存下来。试车里“画画的进程没了”就是真的把它杀掉。GitHub的Mac是虚拟机，显卡时不时自己挂，画面空了先看系统日志里有没有`GPU hang`
- 车票：账是`js/sessions.js`里一程一程记的（`fare()`），`js/till.js`到站时开票、存盘、补从前的，`js/ticket.js`管排字和材质，拿在手里的那张是`js/card.js`，票夹是`js/book.js`，应用里外都用它。留影走`scene.shoot([x, y, w, h], n)`：另开一块帧缓冲按票上要的大小重画那一方，不从屏幕上裁，所以车窗多小，画都是清楚的。票上备用的三张画，是没有WebGL、或者还没轮到暗房（`js/darkroom.js`）时顶着用的。用完的画布一律当场`width = 0`，别等回收。改完跑`npm test`。
- 票夹翻得顺，靠这几样，改的时候别破：图挂上就走，不等`img.decode()`，等的时候图要是收走了，苹果的网页引擎永远不回话，后面的票就全堵着；滚得飞快的不画，先露一张空白的纸，慢下来再印；没留影的旧票送到`mac/set/dark.html`那扇看不见的窗里补画，`Press.swift`管它开和关，没活八秒就走；又到了一站，没变过的那几份接着用，不重画。翻面不用`backface-visibility`：高清屏上停稳以后，它会把正面的反字压到背面上，所以转到侧面的那一下自己换一面露出来。试车的机器是一倍屏，又开着“减弱动态效果”，这些毛病都看不出来，`mac/test/plan.mjs`里另接一块高清屏、开着动画翻一遍。放回去的路上，票要和票夹一起滚：那层罩子从钉在窗上换成搁在页面里（`.sui`），不能只靠一帧帧追，苹果的引擎滚动是另走一路的，追着总慢一拍；网页上罩子比票夹还大，搁不进去，才用追的。收尾也别用`animate()`，它要现搭图层，放稳的那一下会停三四十毫秒。
- 立轴上的全文：日志里的长话只留头尾，拉开的时候由`js/helper.js`的`last`去日志里取回整段（Perl、Python两份要一起改），`js/prose.js`把Markdown排成节点，全走文本节点，不碰`innerHTML`。
- 在立轴上直接答：`js/ask.js`是问和答的逻辑，还有那段钩子（`HOOK`，纯sh）；钩子把一问放进`~/Library/Application Support/eseat/ask`，`js/helper.js`里的小助手一直捏着它的管子，页面写好回执由小助手递过去，所以E席一退钩子就自己走。同时开着两份E席，信只归后来的那份（信箱里的`on`写着是谁）。规矩有三条，改的时候别破：没人看着的会话、子代理来问的，钩子必须立刻退出，不然那边会一直卡着；回执只对着某一封信，投信以前的动静一概不算；要批准的东西原样摆出来，看不见的字符也露出来，没看到底不给盖。`js/pick.js`画在纸上，`js/pane.js`画在云上，圈是`js/ring.js`一笔一笔画的，每条线的笔写在`js/kits/`的`brush`里。
- Codex那边走的是`js/codex.js`：连上它自己的app-server（`~/.codex/app-server-control`里的插座，WebSocket，一帧一条JSON），中间那根线是一小段Perl，没有就用Python，两份要一起改。只接它眼下开着的会话，没开着的不碰；它问什么就原样摆出来，认不全的（`kind: 'see'`）只说它在等，不给在这儿答；没有它的车在跑，四十秒后收线。协议用`codex app-server generate-ts`看，`test/codex-fake.mjs`演的就是那几样。没接上的时候那根线马上就退，这头第一句话可能还没写进去：往一根没人接的管子里写，系统默认把写的一方也收走，应用就没了，连崩溃记录都不留。`mac/src/Shell.swift`里开子进程时先说好不要（`F_SETNOSIGPIPE`），新开管子也得照做。
- `install.sh`里也有一份加钩子、撤钩子，和`js/ask.js`的`hook()`写出来的一字不差，`test/install.mjs`会比。设置页和README里那封给agent的信也是同一段，改了一处，另一处跟着改。
- `npm start`开演示页，`sh mac/build.sh`编译应用，`npm test`跑全套测试（先`npm install && npx playwright install chromium`）。
- `mac/test/`里的脚本只在GitHub的Mac上跑（Actions里手动开mac那一项），别在用户的电脑上跑：它们会接管鼠标键盘，往家目录写假日志，结束叫claude和codex的进程。
- 发新版：改`package.json`里的版本号，在`CHANGELOG.md`顶上加一段，推上`main`，再到[Releases](https://github.com/lcxlcxlcx5800/eseat/releases/new)新建一个`v版本号`的标签，点发布。安装包由Actions编好挂上去，再照那一行命令真的装一遍。
- 注释和界面文字都用中文，中文和英文、数字之间不加空格。
