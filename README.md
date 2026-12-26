<p align="center"><img src="readme/window.webp" width="100%" alt="E席的车窗。雪夜里亮着灯的村子向后退去；鼠标移上来，玻璃起雾，浮出金字“重构登录页，走了四十七分钟，正在改LoginForm.tsx”；车进隧道，窗上映出计时、台灯和一只睡着的猫；出隧道天亮，富士山从泥金变成金笺，再变成水墨；鼠标指到天上，三只鹤衔着名签飞近，点一下“换一版图标”，就换到那趟车；入夜，车停在小站，有人撑着红伞在等；最后往下一拽流苏，靛青帘子落下来，挂着一张“请勿打扰”"></p>

<h1><picture><source media="(prefers-color-scheme: dark)" srcset="readme/title-dark.svg"><img src="readme/title-light.svg" alt="E席"></picture></h1>

每个Claude Code、Codex、Antigravity会话都是一趟车。它在做什么，窗外就是什么风景；它停下来等你，车就停在一座小站。

E席是Mac上的一扇车窗：放在桌面一角，挂在屏幕顶上，或者铺满整张桌面。窗外的画由这台Mac上正在跑的会话实时画出来，天色和季节跟着当地时间走。

[放在哪儿](#where)　[怎么用](#use)　[装到自己的Mac上](#install)　[仓库里有什么](#inside)

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="papers"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/papers-dark.svg"><img src="readme/papers-light.svg" alt="一扇窗，四种纸"></picture></h3>

<img src="readme/screen.webp" width="100%" alt="一架四曲屏风，同一片雪野和富士山画在四种纸上：夜里磁青泥金，将明未明是黛紫，破晓金笺上一轮红日，白天水墨">

<table>
<tr>
<td width="25%" valign="top"><b>夜里</b><br>磁青纸，泥金。金线会随你的鼠标反光。</td>
<td width="25%" valign="top"><b>将明未明</b><br>黛紫。只有二十来分钟。</td>
<td width="25%" valign="top"><b>破晓、入暮</b><br>金笺，墨线。一轮红日，一枚银月。</td>
<td width="25%" valign="top"><b>白天</b><br>宣纸，水墨。春天点花，夏天青绿，秋天赭石。</td>
</tr>
</table>

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="ten"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/ten-dark.svg"><img src="readme/ten-light.svg" alt="沿途十景"></picture></h3>

<table>
<tr>
<td width="50%" valign="top"><img src="readme/edit.webp" alt="雪夜，一村人家亮着灯"><br><b>雪野添灯</b><br>每改一个文件，路边多亮起一户人家；白天是一缕炊烟。</td>
<td width="50%" valign="top"><img src="readme/tunnel.webp" alt="隧道里，窗上映出三分二十三秒、一盏台灯、一杯茶和一只睡着的猫"><br><b>长隧照影</b><br>命令跑得久，车就进隧道。玻璃成了镜子，映着命令和秒数，跑完才出来。</td>
</tr>
<tr>
<td valign="top"><img src="readme/rain.webp" alt="夏夜的雨打在车窗上"><br><b>车窗骤雨</b><br>出错就下雨，顺上一阵子才放晴。</td>
<td valign="top"><img src="readme/sea.webp" alt="青绿山水间的海湾，几片帆，一座鸟居"><br><b>远海归帆</b><br>它去查网页，窗外就开到了海边。</td>
</tr>
<tr>
<td valign="top"><img src="readme/commit.webp" alt="夏夜村子上空的三束花火"><br><b>夏夜花火</b><br>提交代码，夜里放一束花火，白天惊起一群鸟。</td>
<td valign="top"><img src="readme/meet.webp" alt="紫色的暮色里，对岸开过一列亮着灯的小车"><br><b>暮野来车</b><br>派出子agent，远处开过一列亮着灯的小车。</td>
</tr>
<tr>
<td valign="top"><img src="readme/fuji.webp" alt="金笺上的富士山，左边红日，右边银月"><br><b>朝雪富士</b><br>一口气跑满40分钟，山自己会出来。</td>
<td valign="top"><img src="readme/crane.webp" alt="水墨雪原上，一只鹤衔着名签飞近窗边，签上写着“给接口补测试”，盖着“到”字朱印"><br><b>孤鹤叩窗</b><br>远处的鹤是别的会话。哪一只有事，就衔着名签飞到窗边。</td>
</tr>
<tr>
<td valign="top"><img src="readme/arrive.webp" alt="雪夜小站，黑漆描金的站牌写着“重构登录页”，有人撑红伞站在灯下"><br><b>雪站候人</b><br>跑完了，停在以它命名的小站，有人撑着伞等你。</td>
<td valign="top"><img src="readme/ask.webp" alt="春夜路边一盏红灯笼，上面写着“候”"><br><b>红灯问路</b><br>有事要你定，车就停在一盏红灯笼前。</td>
</tr>
</table>

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="where"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/where-dark.svg"><img src="readme/where-light.svg" alt="放在哪儿"></picture></h3>

<table>
<tr>
<td width="50%" valign="top"><img src="readme/form-pane.webp" alt="夜里的Mac桌面，编辑器和终端开着，右下角一扇亮着雪村的车窗"><br><b>车窗</b><br>角落里一扇窗。捏住窗边的光，拖到哪里都行。</td>
<td width="50%" valign="top"><img src="readme/form-tags.webp" alt="编辑器开着全屏，顶上垂下几张名签，其中一张展开成立轴：雪夜小站，下面纸上写着“补了31个测试，有两个接口的返回和文档对不上，按哪边改？”"><br><b>名签</b><br>挂在屏幕顶上，全屏写代码也看得见。没事只露一截流苏，哪一趟要你处理，哪张签才垂下来。停上去展开一幅立轴，点一下，就在纸上写回话。流苏往下拽是勿扰，往旁边拖是挪地方。</td>
</tr>
<tr>
<td valign="top"><img src="readme/form-desk.webp" alt="整张桌面是金笺上的富士山、红日和一村雪屋，菜单栏下挂着一张名签"><br><b>桌面</b><br>整张桌面都是窗外，垫在图标底下。窗口盖住多少，就少画多少。顶上照样挂签。</td>
<td valign="top"><img src="readme/form-widget.webp" alt="四个桌面小组件：红灯笼写着“候”，雪原，垂着四张名签的山村，和一幅写着留言的立轴"><br><b>小组件</b><br>桌面或者通知中心里的一幅画。发车、到站、问你，画面跟着换。点哪张签，就去哪一趟。</td>
</tr>
</table>

前三种在菜单栏那块小玻璃里换，在窗上、签上点右键也行。小组件在桌面空白处点右键，选“编辑小组件”，搜“E席”。

⌥⇧E在哪儿都管用：车窗收起或唤出，名签直接展开最该看的那一幅。

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="use"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/use-dark.svg"><img src="readme/use-light.svg" alt="怎么用"></picture></h3>

<table>
<tr>
<td width="50%" valign="top"><img src="readme/hover.webp" alt="雪夜，玻璃上一团雾，浮出金字：重构登录页，走了四十七分钟，正在改LoginForm.tsx"><br><b>凑近</b><br>玻璃在手边起雾，雾里浮出字：它是谁，走了多久，正在做什么。移开就散。</td>
<td width="50%" valign="top"><img src="readme/cranes.webp" alt="金笺天色里三只鹤排成一行，各衔一张名签：给接口补测试，审一遍改动，换一版图标。雾里写着：Antigravity，走了五分钟，正在改home.svg"><br><b>指到天上，换一趟车</b><br>别的会话是远处的鹤。鼠标指到天上，它们就衔着名签飞近；指住哪只，雾里写出它在做什么；点它，车窗就换过去。两指上下滑也行。<br>签头一个字是来历：克是Claude Code，典是Codex，浮是Antigravity。签尾盖了朱印的，在等你。</td>
</tr>
<tr>
<td valign="top"><img src="readme/write.webp" alt="白天，整面玻璃蒙上雾，墨字写着：按文档那边改，改完跑一遍全部测试"><br><b>写一句</b><br>直接打字，像用手指写在窗上。回车寄给Orca里的那个会话，车接着开。认不准是哪个终端就不寄，把字抄到剪贴板。</td>
<td valign="top"><img src="readme/back.webp" alt="夏天的青绿山水，往回拖到十点四十分，雾里写着：改了checkout.test.ts"><br><b>往回拖</b><br>两指横划，风景倒着走。改过的文件、跑过的命令、出过的错，按先后一处处回来。</td>
</tr>
<tr>
<td valign="top"><img src="readme/shade.webp" alt="秋天的田野，顶上的靛青帘子拉下来一截，金线绣着麻叶纹，底下垂着红流苏"><br><b>拉下帘子</b><br>勿扰。顶上垂着一截流苏，往下一拽，帘子就放下来：画面停住，铃声和通知也不响。</td>
<td valign="top"><img src="readme/rest.webp" alt="帘子全放下来，正中挂着一张签：请勿打扰，底下一行小字：点一下，帘子收上去"><br><b>收起帘子</b><br>放下以后，帘上挂着“请勿打扰”。点一下就收上去，车接着开。</td>
</tr>
</table>

**点一下玻璃**，在这一站下车，直接跳到Orca或终端里的那个会话。Antigravity桌面版没法指定会话，只把它的窗口叫到前面。

**点朱印**，车窗展开成一幅横卷。这一趟的事都在画里，左边是它自己的题跋。以前的每一趟也都留着，能存成图。

<img src="readme/scroll.webp" width="100%" alt="一幅磁青横卷，右边题名“重构登录页”，中间是雪夜的富士、村子、海湾和撑红伞的人，左边是金字题跋">

另外有几处不写字，看惯了就懂：

- **月亮是上下文**。满月是刚开始，越细剩得越少，压缩完又圆了。
- **远处的鹤是别的会话**。几只在飞，就是几个在跑。
- **朱印上的字是它的状态**：行、隧、到、问、停、闲。
- **每个项目有自己的到站旋律**，听熟了不用抬头。

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="install"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/install-dark.svg"><img src="readme/install-light.svg" alt="装到自己的Mac上"></picture></h3>

不需要Claude，也不用编译。三种装法，挑一种。

**敲一行。** 取最新的安装包，对过校验值，放进“应用程序”，打开。再跑一遍就是更新。

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
```

**下载安装包。** 到[Releases](https://github.com/lcxlcxlcx5800/eseat/releases/latest)取`eseat.dmg`，打开，把E席拖进“应用程序”。它没有经过苹果公证，第一次打开会被拦下来：去“系统设置 → 隐私与安全性”，拉到最下面，点“仍要打开”；macOS 14和更早的，右键点它，选“打开”。只有第一次要这样。

**交给agent。** Codex、Antigravity、Claude Code，或者别的，都行。对它说：

```text
把E席装到这台Mac上，照这里说的做：https://github.com/lcxlcxlcx5800/eseat/blob/main/AGENTS.md
```

要macOS 13或更新的系统，小组件要14以上；在15、26、27上试过。Apple芯片和Intel都能跑。以前从Claude里装过E席的，把那一扇退掉，不然两扇一起响铃。

<details>
<summary>自己编译</summary>
<br>

装过苹果的命令行工具就行（`xcode-select --install`），不用Xcode：

```sh
git clone https://github.com/lcxlcxlcx5800/eseat
cd eseat
sh mac/build.sh --install
```

</details>

<details>
<summary>装在Claude里</summary>
<br>

E席同时也是一个[Claude Artifact](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them)，可以装进Mac版Claude。这样装有车窗和名签，没有整张桌面和小组件。读会话日志要用到完整权限，这个权限只给自己名下的Artifact，所以先照着仓库做一份自己的：

1. 把这个仓库交给Claude，对它说：

   > 把index.html和js、art、font、prints四个文件夹原样做成一个Artifact，声明desktop和downloads两项能力。

2. 在Mac版Claude里打开做好的Artifact，点“或者，装进Mac版Claude”。
3. 打开E席，点一下玻璃，允许它读会话日志。

</details>

<details>
<summary>先不装，看看演示</summary>
<br>

```sh
git clone https://github.com/lcxlcxlcx5800/eseat
cd eseat
npm start        # 只要有Node；没有就用python3 -m http.server 8790
```

然后打开`http://localhost:8790`。窗外是一趟演示列车，车窗、名签、桌面都能在网页上当场换。

</details>

<details>
<summary>卸载</summary>
<br>

把E席从“应用程序”拖进废纸篓，或者：

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --remove
```

画卷留在`~/Library/Application Support/eseat`，不想要了就把这个文件夹也删掉。

</details>
<br>

**只读，不联网。** 它读这台Mac上的`~/.claude/projects`、`~/.codex/sessions`和`~/.gemini/antigravity*`，不改设置，不装hooks。它自己只写两处：`~/Library/Application Support/eseat`里的画卷记录、到站旋律和小组件的画，和你点“存成图”时的`~/Pictures/E席`。

**接进快捷指令。** `eseat://shade/down`落帘，`eseat://shade/up`收帘，`eseat://session/会话号`翻到那一趟。在快捷指令里用“打开URL”，就能让它跟着专注模式一起安静。

**有一处看不出来。** 弹窗里等你批准的那一下，日志里不写，窗外会一直像在跑。

<br>
<picture><img src="readme/rule.svg" width="100%" height="6" alt=""></picture>
<h3 id="inside"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/inside-dark.svg"><img src="readme/inside-light.svg" alt="仓库里有什么"></picture></h3>

没有框架，没有打包。山是C程序顺着坡一笔笔排出来的线，屋舍是用尺子画的界画，树、鹤和撑伞的人是Python画的，颜色和金光在着色器里现上。

| 文件 | 做什么 |
| :-- | :-- |
| `index.html` | 页面和样式。装好以后只剩窗、签和画 |
| `js/scene.js` | 窗外的世界：村子、林子、海、车站、天气，按里程生成，往回拖还是原样 |
| `js/shaders.js`、`js/palette.js` | 四种纸，泥金和水墨，四季的颜色 |
| `js/glass.js`、`js/pane.js` | 哈气、手写的字、雨珠、隧道里的倒影，和玻璃上的全部手势 |
| `js/halo.js` | 窗里漏到桌面上的那圈光 |
| `js/conductor.js` | 列车长：会话里发生什么，窗外就发生什么 |
| `js/slips.js`、`js/tags.js` | 名签：纸、红绳、竖写的名字、朱印，和挂在屏幕顶上的那一排 |
| `js/hang.js`、`js/scroll.js` | 点开签的立轴，和一趟一幅的横卷 |
| `js/sessions.js`、`js/helper.js` | 读Claude Code、Codex和Antigravity的日志，认出每个会话在做什么 |
| `js/desk.js` | 窗口、权限、菜单栏、快捷键，跳到Orca或终端 |
| `js/words.js` | 窗上所有的话 |
| `js/press.js` | 给小组件印画 |
| `mac/` | 独立的Mac应用：窗口、菜单栏、快捷键、整张桌面、小组件。Swift写的，画面还是上面那些 |
| `install.sh`、`AGENTS.md` | 一行安装，和给agent看的说明 |
| `brush/` | 画图的程序。`npm run brush`从零重画全部素材 |
| `test/` | `npm install && npx playwright install chromium && npm test`，用假日志和模拟的Mac窗口跑完整流程；真机上的那一套在`mac/test/` |

代码和画都是[MIT许可证](LICENSE)，可以随便用、随便改，留着许可证就行。窗上的字除外：用的是[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)，SIL OFL 1.1，许可证在[font/OFL.txt](font/OFL.txt)。
