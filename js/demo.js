// 演示列车：用和真实会话完全相同的事件喂给列车长。内容是编的。
import { Session } from './sessions.js';
import { knock } from './ask.js';
const MIN = 60e3,
  FILES = [
    'LoginForm.tsx',
    'useSession.ts',
    'nav.css',
    'checkout.test.ts',
    'SocialButtons.tsx',
    'orders.ts',
    'theme.json',
    'Sidebar.tsx',
  ];
// 每个文件改了几行：加、删、是不是新写的
const ROWS = {
  'LoginForm.tsx': '96,31,',
  'useSession.ts': '12,6,',
  'nav.css': '22,9,',
  'checkout.test.ts': '41,0,n',
  'SocialButtons.tsx': '74,0,n',
  'orders.ts': '18,11,',
  'theme.json': '3,2,',
  'Sidebar.tsx': '8,3,',
  'orders.test.ts': '210,4,',
  'refund.test.ts': '96,0,n',
  'mock.ts': '33,2,',
  'ci.yml': '5,0,',
  'Icon.tsx': '28,40,',
  'index.ts': '24,24,',
  'search.svg': '6,9,',
  'settings.svg': '8,14,',
  'exit.svg': '5,5,',
};
let n = 0;
const id = () => 'd' + n++;
// 编出来的三问，和Claude Code真问的是同一种写法
const ASK = {
  side: {
    question: '第三方登录的按钮，放在哪儿？',
    options: [
      { label: '表单下面', description: '先填账号，再看别的办法' },
      { label: '表单上面', description: '多数人直接点它，省一步' },
      { label: '单独一页', description: '最清爽，多点一下' },
    ],
  },
  doc: {
    question: '有两个接口的返回和文档对不上，按哪边改？',
    options: [
      { label: '按文档', description: '改接口，老客户端要跟着升' },
      { label: '按接口', description: '改文档，谁也不用动' },
      { label: '两边都留', description: '新旧字段一起返回，下个大版本再删' },
    ],
  },
};
// 话长的两趟，立轴上往下拉开就是全文
const LONG = {
  doc: `订单接口的测试补齐了，一共31个。补的时候发现有两个接口的返回和文档对不上，得先定按哪边改，后面的测试才好写死。

## 哪两个

| 接口 | 文档写的 | 实际返回 |
| --- | --- | --- |
| \`GET /orders\` | \`total\`是数字 | 是字符串，带两位小数 |
| \`POST /refund\` | 返回整张订单 | 只返回\`id\`和\`status\` |

## 三种办法

1. **按文档改接口**：最干净，可老客户端读的是字符串，得跟着升一版
2. **按接口改文档**：今天就能完，以后别人照文档写也不会错
3. **新旧字段一起返回**：两边都不用动，下个大版本再删旧的

我倾向第二种，线上还有大约3%的人在用老版本。`,
  icon: `二十四个图标都重画好了，圆角按新规范。旧的那套还留着，没动。

## 怎么画的

- 圆角统一成4，线宽1.5，端点都是圆的
- 按24格排，最外圈空两格
- 深色模式单独调过，线细了一点点，不然会显得发胀

## 三个要你看一眼的

1. **搜索**：手柄短了一截，小尺寸下不糊
2. **设置**：齿轮从八个齿减到六个
3. **退出**：箭头改成朝右。原来朝左，容易看成返回

## 导出

| 尺寸 | 几个 | 一共多大 |
| --- | --- | --- |
| 16 | 24 | 9 KB |
| 20 | 24 | 11 KB |
| 24 | 24 | 12 KB |

用的时候换个名字就行，别的不用改：

\`\`\`tsx
import { Icon } from '@/icons';

<Icon name="search" size={20} />
\`\`\`

旧的那套要一起删掉吗？`,
};
// 日志里只留头尾，和真的一样
const brief = (t) => {
  const s = t.replace(/\s+/g, ' ').trim();
  return JSON.stringify(s.length > 360 ? s.slice(0, 240) + '…… ' + s.slice(-110) : s).slice(1, -1);
};
const RUN = { command: 'rm -rf dist && npm run build -- --mode production', description: '清掉旧的构建，重新打包' };
// 沿途十景：[动作, 短名, 画题, 说明]
export const TEN = [
  ['edit', '添灯', '雪野添灯', '每改一个文件，路边多亮起一户人家；白天是一缕炊烟。'],
  ['tunnel', '照影', '长隧照影', '命令跑得久，车就进隧道。玻璃成了镜子，映着命令和秒数，跑完才出来。'],
  ['rain', '骤雨', '车窗骤雨', '出错就下雨，顺上一阵子才放晴。'],
  ['sea', '归帆', '远海归帆', '它去查网页，窗外就开到了海边。'],
  ['commit', '花火', '夏夜花火', '提交代码，夜里放一束花火，白天惊起一群鸟。'],
  ['meet', '来车', '暮野来车', '派出子agent，远处开过一列亮着灯的小车。'],
  ['fuji', '富士', '朝雪富士', '一口气跑满40分钟，山自己会出来。'],
  ['crane', '叩窗', '孤鹤叩窗', '远处的鹤是别的会话。哪一只有事，就衔着名签飞到窗边。'],
  ['arrive', '候人', '雪站候人', '跑完了，停在以它命名的小站，有人撑着伞等你。'],
  ['ask', '问路', '红灯问路', '有事要你定，车就停在一盏写着“候”的灯前。'],
];
export class Demo {
  constructor(con, cap) {
    this.c = con;
    this.cap = cap;
    const now = Date.now(),
      mk = (i, kind, name, cwd, p, ago) => {
        const s = new Session(i, kind, `/demo/${i}.jsonl`);
        s.apply('M', now - ago, cwd, 'cli');
        s.apply('N', 0, name, '');
        s.apply('G', 0, { c: 'claude', x: 'codex', g: 'gemini' }[kind]);
        s.apply('P', now - ago, p, '');
        return s;
      };
    const a = (this.a = mk(
        'demo-a1619',
        'c',
        '重构登录页',
        '/Users/me/shop-web',
        '把登录页拆成三个组件，保持现有行为，跑通全部测试',
        47 * MIN,
      )),
      past = (m, name, arg, d, err, s = a) => {
        const k = id(),
          t = now - m * MIN;
        s.apply('T', t, name, arg, k);
        this._did(s, t, name, arg, k, err);
        s.apply('R', t + d * 1000, err ? 'e' : '', k);
      };
    past(44, 'Edit', '/x/LoginForm.tsx', 2);
    past(41, 'Edit', '/x/SocialButtons.tsx', 2);
    past(38, 'Bash', 'npm test\\u0001跑一遍测试', 42, 1);
    past(35, 'Edit', '/x/useSession.ts', 2);
    past(31, 'WebSearch', '无障碍表单的写法', 5);
    past(27, 'Edit', '/x/nav.css', 2);
    past(24, 'Bash', 'npm run build\\u0001构建生产包', 95);
    past(20, 'Bash', "git commit -m '登录页拆成三块'\\u0001提交改动", 1);
    past(16, 'Agent', '检查类型错误', 60);
    past(12, 'Edit', '/x/checkout.test.ts', 2);
    past(10, 'Bash', 'npm test\\u0001跑一遍测试', 39);
    past(8, 'Edit', '/x/Sidebar.tsx', 2);
    past(4, 'Edit', '/x/theme.json', 2);
    a.apply('U', 0, '104000', '200000');
    a.last = now;
    this.b = mk('demo-b', 'x', '审一遍改动', '/Users/me/shop-web', '审一下这次改动', 9 * MIN);
    this.d = mk('demo-c', 'c', '给接口补测试', '/Users/me/orders-api', '把订单接口的测试补齐', 21 * MIN);
    this.e = mk('demo-d', 'g', '换一版图标', '/Users/me/design-kit', '按新规范重画图标', 26 * MIN);
    for (const [m, f] of [
      [19, 'orders.test.ts'],
      [15, 'mock.ts'],
      [11, 'refund.test.ts'],
      [6, 'ci.yml'],
    ])
      // prettier-ignore
      past(m, 'Edit', '/x/' + f, 2, 0, this.d);
    past(9, 'Bash', 'npm test\\u0001跑一遍测试', 21, 0, this.d);
    past(4, 'Bash', "git commit -m '补三十一个测试'\\u0001提交改动", 1, 0, this.d);
    for (const [m, f] of [
      [22, 'search.svg'],
      [18, 'settings.svg'],
      [13, 'exit.svg'],
      [8, 'Icon.tsx'],
      [5, 'index.ts'],
    ])
      // prettier-ignore
      past(m, 'Edit', '/x/' + f, 2, 0, this.e);
    for (const s of [this.b, this.d, this.e]) s.last = now;
    this.d.apply('U', 0, '61000', '200000');
    this.list = [a, this.b, this.d, this.e];
    this.i = 5;
    this.nth = 0;
    this.q = [];
    this.auto = true;
    this.t0 = performance.now();
    this.at = 0;
    this.beat = 0;
  }
  _ev(s, ...x) {
    const e = s.apply(...x);
    if (e) this.c.event(s, e);
  }
  // 这一步改了几行，提交了哪一笔
  _did(s, t, name, arg, k, err) {
    if (err) return;
    const f = arg.split('/').pop();
    if (name === 'Edit') s.apply('L', t, f, ROWS[f] || '4,1,', k);
    else if (/git commit/.test(arg))
      s.apply('V', t, ((n * 7919 + 0xa41f9c) & 0xfffffff).toString(16).slice(0, 7), arg.split("'")[1], k);
  }
  // 它说了一段话。why：end_turn是说完就到站，tool_use是说完接着干
  _say(s, why, t) {
    s.said = t;
    this._ev(s, 'A', Date.now(), why, brief(t));
  }
  _go(s = this.a) {
    if (s.box) this.answer(s);
    else if (s.state !== 'run') {
      this._ev(s, 'P', Date.now(), '好，继续', '');
      s.apply('U', 0, '104000', '200000');
    }
  }
  later(ms, f) {
    this.q.push({ at: performance.now() + ms, f });
  }
  tool(name, arg, ms, err) {
    this._go();
    const s = this.a,
      k = id();
    this._ev(s, 'T', Date.now(), name, arg, k);
    this._did(s, Date.now(), name, arg, k, err);
    this.later(ms, () => this._ev(s, 'R', Date.now(), err ? 'e' : '', k));
  }
  do(k) {
    const c = this.c;
    if (k !== 'crane') {
      c.pinned = null;
      if (c.cur !== this.a && c.cur) c.look(this.a);
      if (c.busy) return this.later(150, () => this.do(k)); // 正换着车：等画面淡完再演，不然这一下就看不见了
    }
    if (k === 'edit') this.tool('Edit', '/x/' + FILES[this.i++ % FILES.length], 900);
    else if (k === 'tunnel') this.tool('Bash', 'npm run build\\u0001构建生产包', 9500);
    else if (k === 'rain') this.tool('Bash', 'npm test\\u0001跑一遍测试', 500, true);
    else if (k === 'sea') this.tool('WebSearch', '无障碍表单的写法', 1500);
    else if (k === 'meet') this.tool('Agent', '检查类型错误', 2500);
    else if (k === 'commit') this.tool('Bash', "git commit -m '按钮和样式收拾好'\\u0001提交改动", 600);
    else if (k === 'fuji') {
      this._go();
      c.scene?.fuji(true);
    } else if (k === 'arrive') {
      this._go();
      this._say(this.a, 'end_turn', '登录页拆成了三个部分，42个测试全部通过。有一处旧接口没人用了，要一起删掉吗？');
    } else if (k === 'ask') {
      this._go();
      this.ask(this.a, this.nth++ % 2 ? RUN : ASK.side);
    } else if (k === 'crane') {
      this._go();
      const s = this.d;
      this._go(s);
      this._say(s, 'end_turn', '补了31个测试，有两个接口的返回和文档对不上，按哪边改？');
      this.later(16000, () => {
        this._go(s);
        s.last = Date.now();
        if (this.auto) c.look(this.a);
        c.pinned = null;
      });
    }
  }
  press(k) {
    this.auto = false;
    this.do(k);
    this.cap && this.cap(k);
  }
  // 停下来问你：给几个选项，或者要跑一条命令等你点头。和真的一样，日志一行，信箱一封
  ask(s, q) {
    const t = Date.now(),
      k = id(),
      run = q.command,
      input = run ? q : { questions: [q] },
      tool = run ? 'Bash' : 'AskUserQuestion',
      b = knock(k, JSON.stringify({ session_id: s.sid, tool_name: tool, tool_input: input }));
    this._ev(s, 'T', t, tool, run ? `${run}\\u0001${q.description}` : '', k);
    s.asked = k;
    const e = s.knock(b, t);
    if (e) this.c.event(s, e);
  }
  // 你在纸上答了
  answer(s) {
    const e = s.box && s.unknock(s.box.id, true);
    s.last = Date.now();
    if (e) this.c.event(s, e);
    this.later(1400, () => this._ev(s, 'R', Date.now(), '', s.asked));
    this.later(5200, () => {
      if (s === this.a && s.state === 'run') this.tool('Edit', '/x/' + FILES[this.i++ % FILES.length], 900);
    });
  }
  // 名签要有事才垂下来：一趟问你选哪个，一趟到了站等你回话
  need() {
    this.auto = false;
    const { d, e } = this;
    if (d.state === 'run') {
      this._say(d, 'tool_use', LONG.doc);
      this.ask(d, ASK.doc);
    }
    if (e.state === 'run') this._say(e, 'end_turn', LONG.icon);
  }
  reply(s) {
    if (s.box) return this.answer(s);
    this._ev(s, 'P', Date.now(), '好', '');
    s.last = Date.now();
    this.later(5200, () => {
      if (s === this.a && s.state === 'run') this.tool('Edit', '/x/' + FILES[this.i++ % FILES.length], 900);
    });
  }
  // 没人碰的时候自己走一遍十景
  tick() {
    const p = performance.now();
    for (const x of this.q.filter((x) => x.at <= p)) x.f();
    this.q = this.q.filter((x) => x.at > p);
    if (p - this.beat > 7000) {
      this.beat = p;
      for (const s of [this.b, this.d, this.e])
        if (s.state === 'run') {
          const k = id();
          s.apply('T', Date.now(), 'Read', '/x/a.ts', k);
          s.apply('R', Date.now(), '', k);
        }
      if (this.a.state === 'run' && !this.a.pend.size) this.a.last = Date.now();
    }
    if (!this.auto) return;
    const plan = [
        [3, 'edit'],
        [10, 'edit', 1],
        [16, 'tunnel'],
        [31, 'rain'],
        [50, 'edit', 1],
        [54, 'sea'],
        [86, 'commit'],
        [97, 'meet'],
        [108, 'fuji'],
        [138, 'edit', 1],
        [142, 'crane'],
        [172, 'arrive'],
        [190, 'ask'],
        [203, 'edit'],
      ],
      t = (p - this.t0) / 1000;
    while (this.at < plan.length && plan[this.at][0] <= t) {
      const [, k, mute] = plan[this.at++];
      this.do(k);
      if (!mute) this.cap && this.cap(k);
    }
    if (this.at >= plan.length && t > 212) {
      this.at = 0;
      this.t0 = p;
    }
  }
}
// 票夹的样品：几天里编出来的几趟车，七条线都走过
export function fares() {
  const D = new Date(),
    now = +D,
    at = (d, h, m) => new Date(D.getFullYear(), D.getMonth(), D.getDate() - d, h, m).getTime(),
    late = at(0, 12, 0) > now; // 上午来看的，今天的就往回挪
  const L = [
    [0, 16, 8, 38, 'usa', 'x', 'shop-web', '升级依赖', 'day', ['package.json 14 14', 'vite.config.ts 8 3', 'main.tsx 2 2'], ['e13c5d9 依赖升到最新'], [4, 0, true], [11, 1, 2, 0], 0.71, '依赖都升到最新，跑不通的修好', '都升好了，测试全过。'],
    [0, 14, 20, 47, 'fuji', 'c', 'shop-web', '重构登录页', 'gold', ['LoginForm.tsx 96 31', 'SocialButtons.tsx 74 0 1', 'auth.css 22 9', 'useSession.ts 12 6', 'login.test.tsx 41 0 1', 'README.md 3 2'], ['a41f9c2 登录页换成三种方式'], [2, 0, true], [9, 0, 0, 0], 0.62, '登录页太旧了，换成邮箱、手机号、第三方三种方式，旧的先留着', '三种方式都接好了，旧页面放在old文件夹里。要不要顺手把注册页也换掉？'],
    [0, 11, 2, 26, 'fuji', 'c', 'shop-web', '重构登录页', 'day', ['LoginForm.tsx 40 12', 'auth.css 18 4'], [], null, [4, 0, 1, 0], 0.8, '先把登录页拆成几块，看看怎么分', '分成邮箱、手机号、第三方三块，样子先搭好了。接着往里填吗？'],
    [0, 9, 41, 19, 'china', 'x', 'eseat', '审一遍改动', 'day', ['session.js 18 22', 'app.js 6 3'], [], [1, 0, true], [6, 0, 0, 0], 0.9, '把昨天的改动从头审一遍，有问题直接改', '改了两处：会话名重复时会串，还有一个没关的定时器。'],
    [1, 20, 12, 108, 'norway', 'c', 'auth', '查登录超时', 'night', ['token.go 44 12', 'session.go 9 9', 'retry.go 58 0 1', 'config.yaml 2 1', 'token_test.go 61 0 1'], ['c90aa17 令牌过期前先续上'], [3, 1, true], [19, 3, 2, 1], 0.41, '用户说隔一夜就要重新登录，查查为什么', '是续期的那一步在休眠后没跑。已经改成醒来先续。'],
    [1, 17, 49, 51, 'portugal', 'c', 'orders-api', '给接口补测试', 'gold', ['orders.test.ts 210 4', 'refund.test.ts 96 0 1', 'mock.ts 33 2', 'orders.ts 3 3', 'ci.yml 5 0'], ['0d4e8b3 补三十一个测试', '5aa1f07 在CI里跑'], [6, 0, true], [22, 0, 0, 0], 0.55, '订单接口一个测试都没有，补上', '补了31个测试，有两个接口的返回和文档对不上，按哪边改？'],
    [1, 14, 6, 33, 'portugal', 'c', 'orders-api', '给接口补测试', 'day', ['orders.test.ts 88 0 1', 'mock.ts 41 0 1'], ['7710cde 先搭测试的架子'], [2, 0, true], [12, 1, 0, 0], 0.78, '先把测试的架子搭起来', '架子搭好了，跑通了两个。'],
    [1, 10, 30, 32, 'swiss', 'c', 'docs', '写更新说明', 'day', ['CHANGELOG.md 64 0', 'README.md 12 5', 'guide.md 31 8'], ['7be02d1 更新说明'], null, [3, 0, 1, 0], 0.83, '把这一版的更新写成说明', '写好了，分成新功能和修好的两段。'],
    [2, 21, 4, 72, 'fuji', 'c', 'shop-web', '重做购物车', 'night', ['Cart.tsx 180 96', 'cart.css 64 41', 'useCart.ts 38 20', 'cart.test.tsx 77 0 1'], ['b2f60a4 购物车重写', '19ce7d3 数量改完立刻算'], [5, 1, true], [24, 2, 0, 1], 0.36, '购物车改数量要等两秒才变，重做一遍', '改成先变再存，存不上再退回来。现在一点就动。'],
    [2, 16, 30, 32, 'france', 'g', 'dotfiles', '整理配置', 'gold', ['zshrc 20 88', 'gitconfig 4 11', 'aliases.sh 37 0 1', 'Brewfile 9 2'], [], null, [5, 0, 0, 0], undefined, '把这些配置文件归归类，没用的删掉', '归好了，删掉的都列在最后，你看看有没有还要的。'],
    [2, 13, 15, 9, 'usa', 'x', 'orders-api', '为什么构建变慢了', 'day', [], [], null, [3, 0, 2, 0], 0.93, '最近构建慢了一倍，帮我看看为什么，先别改', '是上周升级的那个压缩插件，每次都把没变的图片重压一遍。'],
    [4, 22, 40, 64, 'swiss', 'c', 'orders-api', '迁到新数据库', 'night', ['schema.sql 120 14', 'migrate.ts 96 0 1', 'db.ts 22 30', 'orders.ts 14 14'], ['4f0b9aa 建新表', 'd77e120 搬旧数据'], [7, 2, true], [31, 2, 1, 2], 0.22, '订单表搬到新的数据库，搬的时候不能停', '搬完了，两边对过，一条不差。旧表先留一周。'],
    [4, 18, 2, 28, 'china', 'g', 'design-kit', '换一版图标', 'gold', ['search.svg 6 9', 'settings.svg 8 14', 'exit.svg 5 5', 'Icon.tsx 28 40', 'index.ts 24 24'], [], null, [4, 0, 0, 0], undefined, '按新规范重画图标', '二十四个图标都重画好了，圆角按新规范。旧的那套要一起删掉吗？'],
    [4, 11, 20, 41, 'norway', 'x', 'auth', '接上单点登录', 'day', ['sso.go 142 0 1', 'routes.go 12 3', 'config.yaml 8 0'], ['88c1d0e 接上单点登录'], [3, 0, true], [14, 0, 3, 0], 0.66, '给公司的账号接上单点登录', '接好了，本地试过能登。线上要你去后台加一个回调地址。'],
  ]; // prettier-ignore
  return L.map(([d, h, m, min, line, kind, project, title, mood, F, C, tests, [cmds, errs, webs, agents], left, prompt, final], i) => {
    const t0 = at(d + (late ? 1 : 0), h, m),
      n = 148 - i,
      ev = [...F.map(() => 'edit'), ...(tests ? ['bash', 'bash'] : ['bash']), ...Array(errs).fill('err'), ...C.map(() => 'commit')];
    return {
      id: 'sample-' + i, n, line, mood, kind, project, title, leg: 1 + (i % 3), t0, t1: t0 + min * MIN,
      sid: project + title,
      files: F.map((s) => s.split(' ')).map(([f, a, b, born]) => [f, +a, +b, born ? 1 : 0]),
      more: 0,
      commits: C.map((s) => [s.slice(0, 7), s.slice(8)]),
      tests, cmds, errs, webs, agents, reads: 9, steps: ev.length + 9, left, prompt, final,
      nip: i ? 1 : 0,
      tl: ev.map((k, j) => [Math.round(((j + 0.7) / (ev.length + 0.6)) * min * 60), k]).sort((a, b) => a[0] - b[0]),
    };
  }); // prettier-ignore
}
// 横卷的样品：四趟编出来的车，头一趟来回说了九轮
export function samples() {
  const D = new Date(),
    at = (d, h, m) => {
      const x = new Date(D);
      x.setDate(x.getDate() - d);
      x.setHours(h, m, 0, 0);
      return +x;
    },
    // legs：走了好几轮的，每一轮从第几分钟开动、走了几分钟
    mk = ({ legs, ...o }) => {
      const L = legs || [[0, (o.t1 - o.t0) / 6e4]],
        D = L.map((l) => l[1] * 6e4),
        c = (k) => o.tl.filter((e) => e[1] === k).length,
        tl = o.tl.map(([m, k, l, d]) => [m * 60, k, l, d || 0]);
      return {
        turns: L.length,
        steps: 60,
        edits: c('edit') * 3,
        files: c('edit'),
        cmds: c('bash') + 9,
        errs: c('err'),
        webs: c('web'),
        agents: c('agent'),
        commits: c('commit'),
        path: '',
        cwd: '/Users/me/' + o.project,
        model: '',
        entry: '',
        long: Math.max(...D),
        run: D.reduce((a, b) => a + b, 0),
        stops: L.map(([m], i) => [o.t0 + m * 6e4, D[i]]),
        ...o,
        tl,
      };
    };
  return [
    mk({
      id: 'demo-s0',
      kind: 'c',
      title: '重做结账页',
      project: 'shop-web',
      t0: at(1, 17, 10),
      t1: at(1, 22, 24),
      left: 0.46,
      final: '结账改成三步走完，旧地址能一键带出来，退款那条路也补了测试。',
      legs: [
        [0, 14],
        [31, 8],
        [52, 18],
        [105, 7],
        [130, 21],
        [176, 9],
        [210, 25],
        [260, 9],
        [292, 22],
      ],
      tl: [
        [3, 'edit', 'Cart.tsx'],
        [8, 'edit', 'Checkout.tsx'],
        [12, 'bash', '跑一遍测试', 62],
        [34, 'web', '各家支付的文档'],
        [38, 'edit', 'pay.ts'],
        [55, 'edit', 'Address.tsx'],
        [60, 'edit', 'Coupon.tsx'],
        [64, 'err', '跑一遍测试'],
        [68, 'edit', 'address.css'],
        [107, 'bash', '构建生产包', 190],
        [111, 'commit', '提交改动'],
        [133, 'agent', '检查类型错误'],
        [139, 'edit', 'Summary.tsx'],
        [146, 'edit', 'money.ts'],
        [178, 'edit', 'i18n.ts'],
        [183, 'edit', 'zh.json'],
        [214, 'edit', 'refund.ts'],
        [220, 'edit', 'webhook.ts'],
        [226, 'bash', '全部测试', 420],
        [233, 'commit', '提交改动'],
        [262, 'web', '退款要几天到账'],
        [267, 'edit', 'Receipt.tsx'],
        [296, 'edit', 'Steps.tsx'],
        [302, 'edit', 'steps.css'],
        [308, 'edit', 'checkout.test.ts'],
        [313, 'commit', '提交改动'],
      ],
    }),
    mk({
      id: 'demo-s1',
      kind: 'c',
      title: '重构登录页',
      project: 'shop-web',
      t0: at(1, 21, 4),
      t1: at(1, 22, 16),
      left: 0.34,
      final: '拆成了三个部分，42个测试全部通过。有一处旧接口没人用了，要一起删掉吗？',
      tl: [
        [3, 'edit', 'LoginForm.tsx'],
        [7, 'edit', 'SocialButtons.tsx'],
        [11, 'bash', '跑一遍测试', 44],
        [12, 'err', '跑一遍测试'],
        [16, 'edit', 'useSession.ts'],
        [21, 'web', '无障碍表单的写法'],
        [26, 'edit', 'nav.css'],
        [30, 'edit', 'theme.json'],
        [35, 'bash', '构建生产包', 190],
        [40, 'commit', '提交改动'],
        [45, 'edit', 'Sidebar.tsx'],
        [50, 'edit', 'checkout.test.ts'],
        [55, 'agent', '检查类型错误'],
        [60, 'edit', 'orders.ts'],
        [65, 'edit', 'README.md'],
        [69, 'commit', '提交改动'],
        [72, 'stop', '拆成了三个部分'],
      ],
    }),
    mk({
      id: 'demo-s2',
      kind: 'x',
      title: '审一遍改动',
      project: 'shop-web',
      t0: at(2, 16, 20),
      t1: at(2, 16, 51),
      left: 0.71,
      final: '发现两处：过期时间没有校验；退出登录后本地缓存还在。',
      tl: [
        [5, 'bash', '看改动', 26],
        [11, 'edit', 'session.test.ts'],
        [17, 'bash', '跑一遍测试', 38],
        [22, 'edit', 'cache.ts'],
        [28, 'commit', '提交改动'],
        [31, 'stop', '发现两处'],
      ],
    }),
    mk({
      id: 'demo-s3',
      kind: 'c',
      title: '夜里跑完迁移',
      project: 'orders-api',
      t0: at(3, 1, 12),
      t1: at(3, 6, 48),
      left: 0.12,
      final: '46个接口全部迁完，回退过两次，最后一轮测试全绿。',
      tl: [
        [14, 'edit', 'routes.ts'],
        [30, 'edit', 'orders.ts'],
        [48, 'bash', '迁移第一批', 420],
        [66, 'err', '迁移第一批'],
        [84, 'edit', 'schema.ts'],
        [102, 'edit', 'refund.ts'],
        [120, 'bash', '全部测试', 600],
        [140, 'commit', '提交改动'],
        [160, 'edit', 'invoice.ts'],
        [178, 'web', '新版接口文档'],
        [200, 'edit', 'coupon.ts'],
        [216, 'err', '跑一遍测试'],
        [232, 'edit', 'stock.ts'],
        [250, 'edit', 'cart.ts'],
        [268, 'bash', '全部测试', 640],
        [286, 'commit', '提交改动'],
        [300, 'edit', 'user.ts'],
        [318, 'commit', '提交改动'],
        [336, 'stop', '全部迁完'],
      ],
    }),
  ];
}
