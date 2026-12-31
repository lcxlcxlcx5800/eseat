<p align="center"><img src="readme/ride.webp" width="100%" alt="同一扇车窗，七条线。日本的雪夜，中国的春天，瑞士、法国、葡萄牙、美国、挪威，钻过一条条隧道，最后又回到日本"></p>

<h1><picture><source media="(prefers-color-scheme: dark)" srcset="readme/title-dark.svg"><img src="readme/title-light.svg" alt="E席"></picture></h1>

每个Claude Code、Codex、Antigravity会话都是一趟车。它在做什么，窗外就是什么风景；它停下来等你，车就停在一座小站。

- **瞄一眼就知道。** 几趟在跑，哪趟跑完了，哪趟在等你，不用一个个切终端。
- **不切回去也能答。** 它问你选哪个，在纸上圈一条；要跑命令，盖一个“准”。
- **跑完有本账。** 到站给一张车票，背面是改了哪些文件、测试过没过、提交了什么。

在Mac的终端里敲这一行就装好。不需要Claude，也不用编译；macOS 13以上，Apple芯片和Intel都行。

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh
```

[下载安装包](https://github.com/lcxlcxlcx5800/eseat/releases/latest)　[让agent替你装](#install)　[怎么用](#use)　[放在哪儿](#where)　[车票](#ticket)　[沿途十景](#ten)　[走哪条线](#line)　[更新记录](CHANGELOG.md)

<br>

<img src="readme/window.webp" width="100%" alt="E席的车窗。鼠标移上来，云从画边伸进来，题着“重构登录页，走了四十七分钟，正在改LoginForm.tsx”；车进隧道，窗上映出计时；指到天上，三只鹤衔着名签飞近，点一下，换到另一趟；入夜，车停在小站，有人撑着红伞在等；在云上写一句寄出去，她上了车，车才开；最后往下一拽流苏，帘子落下来，挂着“请勿打扰”">

<br>
<h3 id="use"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/use-dark.svg"><img src="readme/use-light.svg" alt="怎么用"></picture></h3>

<table>
<tr>
<td width="50%" valign="top"><img src="readme/hover.webp" alt="瑞士的草场上，一朵云从右边伸进来，题着：重构登录页，走了四十七分钟，正在改LoginForm.tsx"><br><b>凑近</b><br>云伸进来，题着它是谁、走了多久、正在做什么。</td>
<td width="50%" valign="top"><img src="readme/cranes.webp" alt="中国，三条鱼灯各衔一锭徽墨做的名签：给接口补测试，审一遍改动，换一版图标"><br><b>指到天上，换一趟车</b><br>天上飞的是别的会话，点哪只就换到哪趟。两指上下滑也行。</td>
</tr>
<tr>
<td valign="top"><img src="readme/write.webp" alt="葡萄牙，花砖上画着一道云，云上写着：按文档那边改，改完跑一遍全部测试"><br><b>写一句</b><br>直接打字，回车寄给那个会话，车接着开。寄不到的，替你抄到剪贴板。</td>
<td valign="top"><img src="readme/back.webp" alt="法国的薰衣草田，往回拖到十六点零八分，云上写着：改了checkout.test.ts"><br><b>往回拖</b><br>两指横划，风景倒着走，改过的文件、跑过的命令、出过的错一处处回来。用鼠标的，按住⇧滚滚轮。</td>
</tr>
<tr>
<td valign="top"><img src="readme/pick.webp" alt="日本，雪夜的小站亮着一盏写着“候”的红灯笼。云上题着：第三方登录的按钮，放在哪儿？下面三条，第二条圈上了一笔朱红"><br><b>它问你，就圈一条</b><br>点一条，寄过去，车接着开。也可以按数字键，或者自己写一句。</td>
<td valign="top"><img src="readme/nod.webp" alt="中国，竹帘裱的立轴，框里是原样的命令，上面斜斜盖着一方朱砂印“准”"><br><b>等你点头，就盖“准”</b><br>命令和改动原样摆着，看到底了才盖得下去。盖“不准”，可以写上怎么改。</td>
</tr>
<tr>
<td valign="top"><img src="readme/shade.webp" alt="挪威，冬天的峡湾，顶上的毛线帘子拉下来一截，红底织着驯鹿和杉树"><br><b>拉下帘子</b><br>顶上的坠子往下一拽，请勿打扰：画停住，铃声和通知也不响。</td>
<td valign="top"><img src="readme/rest.webp" alt="美国，百衲被做的帘子全放下来，正中挂着一张行李牌：请勿打扰"><br><b>收起帘子</b><br>点一下挂着的牌子，车接着开。</td>
</tr>
</table>

点一下玻璃，跳到那个会话的终端。点右下角那方印，展开这一趟的横卷；以前的每一趟也都留着，能存成图。

<img src="readme/scroll.webp" width="100%" alt="日本，一幅磁青横卷，右边题名“重构登录页”，中间是雪夜的富士、村子、海湾和撑红伞的人，左边是金字题跋">

来回走了好几轮的，画不会变长，是你站得更高：走过的路摊成一片湖，刚做完的村子在眼前，先前的在对岸亮着灯。

<img src="readme/scroll-lake.webp" width="100%" alt="日本，走了九轮的横卷，右边题名“重做结账页”：雪夜里的一片湖，近岸三户亮着灯的人家，对岸一排灯火映在水里，天上半个月亮、三束花火，左边码头上站着撑红伞的人">

有几处不写字，看惯了就懂：

- **月亮是上下文。** 越细剩得越少，压缩完又圆了。
- **天上几只在飞**，就是几个在跑。
- **云围上来**，是停站久了；你一回话，它就散开。
- **印上的字是状态**：行、隧、到、问、停、闲。
- **签头的字是来历**：克是Claude Code，典是Codex，浮是Antigravity。
- **到站的旋律一个项目一句**，听熟了不用抬头。

<br>
<h3 id="where"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/where-dark.svg"><img src="readme/where-light.svg" alt="放在哪儿"></picture></h3>

同一趟车，四种放法，随时能换。最上面那扇是车窗，另外三种：

<h4><img src="readme/slip-tags.svg" alt="名签"></h4>

<img src="readme/tags.webp" width="100%" alt="全屏开着编辑器，屏幕顶上挂着一幅立轴：画里雪夜小站，画下一张洒金纸，写着“有两个接口的返回和文档对不上，按哪边改？”和三条选项。点第一条，朱笔绕成一个圈，盖上“寄”，立轴卷上去，顶上只剩一小截红流苏。过一会儿，一张名签垂下来，停上去，另一幅立轴展开：要跑一条命令。盖下一方“准”，立轴又卷了上去">

挂在屏幕顶上，全屏写代码的时候也在。平时只露一小截流苏；哪一趟跑完了、有事问你，哪张签才垂下来。停在签上，展开一幅立轴，上面是窗外，下面是它留的话，点一下就能写回话。

话长了，在纸上往下拨，立轴接着往下放，列表、表格、代码都照原样。

<img src="readme/read.webp" width="100%" alt="全屏开着编辑器，屏幕顶上挂着一幅竹帘裱的立轴，纸上只摆得下头几行，底下写着“往下还有”。在纸上往下拨，底下的轴接着往下放，整段话摆开：小标题、列表、表格、一段代码；看完点“卷回去”，立轴又收成原来那么长">

<h4><img src="readme/slip-desk.svg" alt="桌面"></h4>

<img src="readme/desk.webp" width="100%" alt="整张桌面是金笺上的富士山、红日和一村雪屋，图标浮在上面。天色转成黛紫，入夜，山成了泥金勾的，村里亮起灯；天又亮了，变成水墨">

整张桌面都是窗外，垫在图标底下，顶上照样挂签。窗口盖住多少，就少画多少。接了几块屏幕，可以都画。

<h4><img src="readme/slip-widget.svg" alt="小组件"></h4>

<img src="readme/widget.webp" width="100%" alt="桌面上大、中、小三个小组件，画着雪站和红伞、红灯笼、金笺上的雪山，写着各自留的话，盖着“到”“问”“行”">

发车、到站、问你的时候，画自己换。在桌面空白处点右键，选“编辑小组件”，搜“E席”。要macOS 14以上。

<h4><img src="readme/slip-how.svg" alt="怎么换"></h4>

<img src="readme/where.webp" width="100%" alt="屏幕左上角是E席的菜单，“走哪条线”开着，选中“挪威 奥福滕线”。前面是设置窗口：上面一架七曲屏风，下面四幅小画是车窗、名签、桌面、小组件，再下面一枚枚月亮是开关">

点程序坞里的E席，屏幕左上角就是它的菜单。⌘1、⌘2、⌘3换车窗、名签、桌面，⌘,是设置。车窗抓住玻璃就能拖，⌥⇧E收起来，再按一下又出来。

<br>
<h3 id="ticket"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/ticket-dark.svg"><img src="readme/ticket-light.svg" alt="车票"></picture></h3>

哪趟车到站，窗角就插上一张。画是到站那一刻窗外的样子，背面是这一程的账。

<img src="readme/ticket.webp" width="100%" alt="瑞士，夏天的正午，吹长号的老人带着狗站在小站上。窗角升起一张车票，点一下拿到眼前：左边是这一站的画，右边红底白字写着“冰川快车”，到站时刻12:40，重构登录页。斜一斜，光从纸上滑过去；翻过来，背面记着七个文件各改了几行、跑了四条命令、测试两回、提交了一笔，盖着一颗红心，写着“成”。票插回去，在云上回一句“一起删掉吧”，字化成一串红点顺着电线走了，票被剪了一个口，收了下去；老人扛起长号，牵着狗上车">

点一下拿到眼前，再点翻面：你说了什么，改了哪几个文件、各加几行删几行，测试过没过，提交的是哪几笔。回了它，剪一个口，收进票夹。

<img src="readme/tickets.webp" width="100%" alt="九张票。前七张是正面，一条线一张：日本是深蓝的硬券，中国是笺纸，瑞士把到站时刻12:40放到最大，挪威是一块木符，法国是抹了颜料的画布，葡萄牙是青花砖，美国带着存根。末两张是背面，记着文件名、加减几行、命令、测试和提交，盖着“成”">

七条线七种票，上头的记号都数得出来：日本那根线上，一个点是改了一回文件；挪威底边几道刻痕，葡萄牙河上几条船，是改了几个文件；瑞士那道山，是这一趟忙闲的起伏。

<picture><source media="(prefers-color-scheme: dark)" srcset="readme/album-dark.webp"><img src="readme/album-light.webp" width="100%" alt="票夹，一扇铺着绒布的窗。左边竖着写日子，每一天顶上一条细线，哪一段在跑就落一笔；线下摆着当天的票，同一趟车到了几回的，用回形针别成一摞"></picture>

票夹在菜单“会话”里，按日子翻，或者按项目翻。头一回打开，先把最近一个月跑过的补成票。能存成图，也能抄下接着跑那一趟的命令。

<br>
<h3 id="ten"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/ten-dark.svg"><img src="readme/ten-light.svg" alt="沿途十景"></picture></h3>

会话里发生什么，窗外就发生什么。一景七格，从左到右是日本、中国、瑞士、挪威、法国、葡萄牙、美国。

<img src="prints/edit.webp" width="100%" alt="七格夜景，路边的人家都亮着灯，一格比一格多">

**沿路添灯**　每改一个文件，路边多亮起一户人家。

<img src="prints/tunnel.webp" width="100%" alt="七段隧道壁上映着同一片倒影：上面是“构建生产包”，下面是“12:47”，后两格是一盏台灯和一只睡着的猫">

**长隧照影**　命令跑得久，车就进隧道，玻璃上映着命令和秒数，跑完才出来。

<img src="prints/rain.webp" width="100%" alt="七格雨景，从左边的大雨，一格一格停到右边的晴天">

**车窗骤雨**　出错就下雨，顺上一阵子才放晴。

<img src="prints/sea.webp" width="100%" alt="七格落日下的水，各有各的船">

**临水归帆**　它去查网页，窗外就开到水边。

<img src="prints/commit.webp" width="100%" alt="七格夜空：花火，游上天的鱼灯，烟花，极光，升起来的纸灯">

**满天灯火**　提交代码，夜里满天都亮，白天惊起一群鸟。

<img src="prints/meet.webp" width="100%" alt="暮色里，一列亮着灯的车从七格里连着开过去，一格一节车厢">

**暮野来车**　派出子agent，远处开过一列亮着灯的车。

<img src="prints/fuji.webp" width="100%" alt="七格冬天的清晨，各有一座名山">

**云开见山**　一口气跑满40分钟，平时看不见的那座山会自己出来。

<img src="prints/crane.webp" width="100%" alt="七格春天的白天，各有一位信使带着名签飞近：鹤，鱼灯，热气球，天鹅，火烈鸟，陶燕子，红色双翼机">

**信使叩窗**　别的会话有事，就带着名签飞到窗边。

<img src="prints/arrive.webp" width="100%" alt="七座夜里的小站，各有人在路灯下等">

**小站候人**　跑完了，停在以它命名的小站，有人在灯下等你。

<img src="prints/ask.webp" width="100%" alt="暮色里七盏写着“候”的灯">

**红灯问路**　有事要你定，车就停在一盏写着“候”的灯前。

<br>
<h3 id="line"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/line-dark.svg"><img src="readme/line-light.svg" alt="走哪条线"></picture></h3>

换一条线，车就钻进隧道，出来已经是另一个国家。

<img src="readme/fold.webp" width="100%" alt="一架七曲屏风，每一曲是一条线，各挂着当地的名签：富士山下、合福高铁、冰川快车、奥福滕线、普罗旺斯、杜罗河线、加州微风号">

画法、名签、立轴、帘子、印章，天上送信的，站台上等你的人，到站的旋律，都换成当地的。在菜单“走哪条线”里挑；开着“每天换一国”，明天打开就是下一条。

<table>
<tr>
<td width="50%" valign="top"><img src="readme/slip-japan.svg" alt="日本·富士山下"><br><br><img src="readme/line-japan.webp" alt="日本：雪夜的村子，金笺上的富士山和红日，靛青布裱的立轴，漆黑的隧道"><br>泥金和水墨。金线会随着鼠标反光。</td>
<td width="50%" valign="top"><img src="readme/slip-china.svg" alt="中国·合福高铁"><br><br><img src="readme/line-china.webp" alt="中国：油菜花开到江边，雪夜里的黄山和大鱼灯，竹帘裱的立轴，歙砚做的隧道壁"><br>新安画派的山水，几笔干墨勾出山，天和水都空着。立轴用的是宣纸，名签是一锭徽墨。</td>
</tr>
<tr>
<td valign="top"><img src="readme/slip-swiss.svg" alt="瑞士·冰川快车"><br><br><img src="readme/line-swiss.webp" alt="瑞士：秋天的湖和热气球，冬天早晨的马特洪峰，雪绒花布裱的立轴，水晶洞"><br>石版旅行海报。早晨太阳先照亮马特洪峰，山谷还是青的。</td>
<td valign="top"><img src="readme/slip-norway.svg" alt="挪威·奥福滕线"><br><br><img src="readme/line-norway.webp" alt="挪威：极光底下的峡湾和天鹅，秋天的斯泰廷山，毛衣裱的立轴，刻着岩画的隧道"><br>木刻，极光也是一刀一刀刻出来的。隧道的壁上是岩画。</td>
</tr>
<tr>
<td valign="top"><img src="readme/slip-france.svg" alt="法国·普罗旺斯"><br><br><img src="readme/line-france.webp" alt="法国：杏花和火烈鸟，转着圈的星夜和薰衣草田，印花布裱的立轴，史前岩洞"><br>厚涂油画，夜里的星会转。远处是塞尚在火车上望见的圣维克多山。</td>
<td valign="top"><img src="readme/slip-portugal.svg" alt="葡萄牙·杜罗河线"><br><br><img src="readme/line-portugal.webp" alt="葡萄牙：花砖拼成的河谷和陶燕子，只用蓝色的冬夜，十字绣裱的立轴"><br>手绘花砖。换季换的是釉：春天锰紫，夏天铜绿，秋天锑黄，冬天只用一种蓝。</td>
</tr>
<tr>
<td valign="top"><img src="readme/slip-usa.svg" alt="美国·加州微风号"><br><br><img src="readme/line-usa.webp" alt="美国：开满野花的荒原和双翼机，落日前的红岩拱门，百衲被裱的立轴"><br>丝网海报，学的是1938到1941年那批国家公园海报。</td>
<td valign="top"><img src="readme/screen.webp" alt="四幅挂轴并排，拼成一整座富士山和山脚的雪村：夜里是磁青泥金，将明未明是黛紫，破晓入暮是金笺和红日，白天是水墨，飞过三只鹤"><br><b>日本那条一天换四种纸</b><br>夜里磁青泥金，将明未明是黛紫，破晓和入暮用金笺，白天是水墨。</td>
</tr>
</table>

连圈选的那支笔、盖的那方印，也各是各的：

<img src="readme/pens.webp" width="100%" alt="七幅小立轴并排，每条线一幅。上面一个数字，用那条线自己的笔圈上；下面盖着那条线自己的印“准”">

<br>
<h3 id="year"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/year-dark.svg"><img src="readme/year-light.svg" alt="四季"></picture></h3>

<img src="readme/year.webp" width="100%" alt="七扇长窗叠成一张，一条线一扇，每扇四格是春夏秋冬；从上往下是破晓、上午、正午、午后、傍晚、入暮、夜里">

横着走是一年，竖着走是一天。平时跟着这台Mac上的日子走，也可以一直留在哪一季。

<br>
<h3 id="wait"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/wait-dark.svg"><img src="readme/wait-light.svg" alt="等你的人"></picture></h3>

<img src="readme/wait.webp" width="100%" alt="八扇长窗，从左上角顺时针转一圈是一天。鼠标从窗前走过去，等着的人一个个回过头来；盖上“寄”，他收拾好东西上车，车才开。背雪板的滑雪人，骑水牛的牧童，吹长号的老人，举着画的画家，拎皮箱的人和狗，采葡萄的姑娘和花公鸡，提马灯的人和驯鹿，撑红伞的人">

跑完了，总有人在小站等你。鼠标凑近，他回头看你；回了他，他收拾好东西，先上车，车才开。

凑近车窗，还听得见车轨声。一节钢轨多长、一节车多长、轮子隔多远，每条线照自己的现算，没有录音。轨上的缺口是缝，上头一笔是一根轴过缝：

<picture><source media="(prefers-color-scheme: dark)" srcset="readme/rails-dark.svg"><img src="readme/rails-light.svg" width="100%" alt="七条线的车轨声，一行一条。日本两声重的，前后各答两声轻的；中国没有缝，过一孔桥轻轻起伏一下；瑞士又碎又密，爬坡咬着齿轨；挪威三副轮子挨着过，再静好一会儿；法国像马小跑；葡萄牙一声重，一声轻；美国左一下，右一下"></picture>

<br>
<h3 id="install"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/install-dark.svg"><img src="readme/install-light.svg" alt="装到自己的Mac上"></picture></h3>

**敲一行。** 就是最上面那句。再跑一遍就是更新。

**下载安装包。** 取[eseat.dmg](https://github.com/lcxlcxlcx5800/eseat/releases/latest)，把E席拖进“应用程序”。它没有经过苹果公证，第一次打开会被拦下来：去“系统设置 → 隐私与安全性”，拉到最下面，点“仍要打开”；macOS 14和更早的，右键点它，选“打开”。

**交给agent。** 抄下这封信，贴给哪个agent都行。它替你装好，接上在立轴上答要用的那条钩子，再从头查一遍。

<picture><source media="(prefers-color-scheme: dark)" srcset="readme/letter-dark.webp"><img src="readme/letter-light.webp" width="100%" alt="一封写在朱丝栏信纸上的短信，右上角贴着一枚邮票，画的是夜里的富士山，盖着红色的邮戳"></picture>

```text
帮我在这台Mac上装好、接好E席，照下面这页做。我同意往Claude Code的设置里加它那条钩子。
自查没过的修好，最后告诉我还有什么要自己点。
https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/AGENTS.md
```

自己敲也行，做的是同一件事。把`--setup`换成`--check`，就只查，什么都不动；查过还是不对，[说一声](https://github.com/lcxlcxlcx5800/eseat/issues)。

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --setup
```

三家各接到哪一步：

| | Claude Code | Codex | Antigravity |
| :-- | :-- | :-- | :-- |
| 看它在做什么 | ✓ | ✓ | ✓ |
| 点一下，跳到它那儿 | ✓ | ✓ | 桌面版只能叫到前面 |
| 等你批准时，车停下来 | 加一条钩子 | ✓ | 还看不出来 |
| 在立轴上选、盖“准” | 加一条钩子 | ✓ | 还不行，回它那边答 |
| 写一句，直接寄到 | 开在[Orca](https://github.com/stablyai/orca)里的 | 停着的都行 | 开在Orca里的 |
| 另外 | 头一回点，会先问你加不加 | 要0.157以后的 | |

**只读，不联网。** 会话记录只读不改，不往外传。它自己写的都在`~/Library/Application Support/eseat`，存的图在`~/Pictures/E席`。只有你点了“加上”，或者跑过`--setup`，它才往`~/.claude/settings.json`里添一条[PermissionRequest钩子](https://code.claude.com/docs/en/hooks)，关掉就撤走；Codex那边一处都不动。

**占多少内存。** 名签平时一百多兆，车窗两百兆上下，整张桌面三百多兆，看不见的时候再放掉一些。

<details>
<summary>接进快捷指令</summary>
<br>

用“打开URL”，就能让它跟着专注模式一起安静：

| 链接 | 做什么 |
| :-- | :-- |
| `eseat://shade/down`、`eseat://shade/up` | 落帘，收帘 |
| `eseat://form/tags` | 换放法：`pane`车窗，`tags`名签，`desk`桌面 |
| `eseat://line/norway` | 换一条线：`fuji` `china` `swiss` `norway` `france` `portugal` `usa` |
| `eseat://season/spring` | 留在哪一季：`spring` `summer` `autumn` `winter`，`auto`是跟着日子走 |
| `eseat://session/会话号` | 翻到那一趟 |
| `eseat://book` | 打开票夹 |

</details>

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

E席同时也是一个[Claude Artifact](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them)，可以装进Mac版Claude，有车窗和名签，没有整张桌面和小组件。读会话日志的权限只给自己名下的Artifact，所以先照着仓库做一份自己的：

1. 把这个仓库交给Claude，对它说：

   > 把index.html和js、art、font、prints四个文件夹原样做成一个Artifact，声明desktop和downloads两项能力。

2. 在Mac版Claude里打开做好的Artifact，点“或者，装进Mac版Claude”。
3. 打开E席，点一下玻璃，允许它读会话日志。

两边都装了，会一起响铃，留一扇就好。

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

```sh
curl -fsSL https://raw.githubusercontent.com/lcxlcxlcx5800/eseat/main/install.sh | sh -s -- --remove
```

钩子会一起撤走。直接把E席拖进废纸篓也行，那条钩子找不到它，立刻就退出，不碍事。画卷和车票留在`~/Library/Application Support/eseat`，不想要了就把这个文件夹也删掉。

</details>

<br>
<h3 id="inside"><picture><source media="(prefers-color-scheme: dark)" srcset="readme/inside-dark.svg"><img src="readme/inside-light.svg" alt="仓库里有什么"></picture></h3>

没有框架，没有打包。画是程序画的，声音是现算的。

- `index.html`、`js/`：画面、会话、交互。
- `mac/`：独立的Mac应用，Swift写的，管窗口、菜单栏、快捷键、整张桌面、小组件。
- `brush/`：画素材的程序，`npm run brush`从零重画一遍。
- `test/`：`npm install && npx playwright install chromium && npm test`，用假日志跑完整流程。真机上的在`mac/test/`。
- `AGENTS.md`：给agent看的说明。想改代码也从这儿看起，每个文件做什么、要留心什么，都写着。

代码和画都是[MIT许可证](LICENSE)，随便用、随便改，留着许可证就行。字体除外：全部的字都是[朱雀仿宋](https://github.com/TrionesType/zhuque)，裁到了常用字，SIL OFL 1.1，许可证在[font/OFL.txt](font/OFL.txt)。
