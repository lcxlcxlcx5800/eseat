// 瑞士：雪绒花布的帘子，底边剪纸剪的赶牛上山；坠一只牛铃。名签是山里的黄路牌，印是一颗红心
import { D, dot, line, fall, cast, heart, wares } from './draw.js';
const K = '#17191f',
  RED = '#c8262c';
export default {
  id: 'swiss',
  cord: '#b32a28',
  // 圈选用的笔：海报上印的，一个正圆
  brush: {
    color: '#c8262c',
    night: '#ff5f58',
    w: 2.7,
    dry: 0,
    wob: 0.01,
    out: 0,
    turn: 361,
    vary: 0,
    head: 0,
    tail: 0,
    fade: 0,
  },
  css: wares({
    zhu: '#c8262c',
    nw: 'horizontal-tb', // 心形的印上宽下窄，“不准”横着写
    nf: '14px',
    cloth: 'url(art/swiss/cloth.webp)',
    cw1: '144px',
    cw2: '104px',
    band: 'url(art/swiss/band.webp)',
    bh1: '44px',
    bh2: '0px',
    bh3: '38px',
    hem0: 'linear-gradient(#e2433f, #b3201f 60%, #7c1416)',
    hemh: '5px',
    lift: '#fff6de',
    lift2: '#2a5796',
    cord2: '#c8262c',
    pa: 'linear-gradient(#fbd03a, #f2b91a)',
    'pa-in': '#f9cb2e',
    'pa-edge': '#1b1a18',
    'pa-ink': '#1b1a18',
    gan: 'linear-gradient(#d9ab72, #a9743f 45%, #6d4422)',
    tou: 'radial-gradient(circle at 40% 30%, #e6bd86, #a06b38 60%, #5f3a1c)',
    'tou-w': '17px',
    'tou-h': '21px',
    'tou-r': '7px',
    rope: '#c8262c',
    fr1: '#17191f',
    fr2: '#fbf6e6',
    fr3: '#17191f',
    shi: '#fcf9ef',
    'shi-ink': '#1d1d20',
    'shi-when': '#a92a26',
    'shi-trail': '#5d6470',
    'shi-line': 'rgba(23,25,31,.45)',
    'shi-pen': '#1f4781',
    'shi-ph': '#6d717a',
    rod: 'linear-gradient(90deg, #4c2d15, #c08a50 30%, #8a5a2e 62%, #3f2410)',
    rodcap: 'linear-gradient(#e2433f, #8c1719)',
  }),
  scroll: {
    night: {
      pap: 'url(art/swiss/p_night.webp)',
      pc: '#f6ecd0',
      pl: 'rgba(220,226,240,.5)',
      mt: '#1c3a6e',
      mt2: '#2f5f9e',
      hc: '#b9cde6',
      hh: '#fff',
    },
    gold: {
      pap: 'url(art/swiss/p_gold.webp)',
      pc: '#3a1f1d',
      pl: 'rgba(110,40,34,.5)',
      mt: '#8c1d20',
      mt2: '#b8302e',
      hc: '#f3c9b4',
      hh: '#fff',
    },
    day: {
      pap: 'url(art/swiss/p_day.webp)',
      pc: '#17274a',
      pl: 'rgba(23,39,74,.42)',
      mt: '#24508f',
      mt2: '#3a70b0',
      hc: '#cfe0f2',
      hh: '#fff',
    },
  },
  room: {
    night: ['#0a1637', '#f1e7cc', '#97a9cb', '#33476f', '#ffd36a', '#c9a765'],
    blue: ['#2b2f63', '#f8e8d4', '#b9b2d4', '#5c5b90', '#ffcf9a', '#e0a98c'],
    gold: ['#f6dfb2', '#30211f', '#7a5a4a', '#d3b185', '#c2362c', '#b5714a'],
    day: ['#f7f1e0', '#16274a', '#56688a', '#cbd3d6', '#c8262c', '#5b8bb8'],
  },
  // 题跋和说明里的话
  words: {
    peak: '马特洪峰',
    sea: '临湖',
    day: ['见气球', '只'],
    night: ['放烟花', '束'],
    stop: ['雪中', '草场返青的', '牛铃声里的', '新雪落过的'],
    ten: {
      sea: ['临湖', '雪峰临湖', '它去查网页，窗外就开到了湖边。'],
      commit: ['烟花', '国庆烟花', '提交代码，夜里放一束烟花，白天惊起一群鸟。'],
      fuji: ['雪峰', '朝日雪峰', '一口气跑满40分钟，马特洪峰自己会出来。'],
      crane: ['叩窗', '气球叩窗', '远处的热气球是别的会话。哪一只有事，就挂着名签飘到窗边。'],
      arrive: ['候人', '雪站候人', '跑完了，停在以它命名的小站，有人带着狗等你。'],
    },
    fly: '热气球',
  },
  // 名签：黄路牌，削成箭头；顶上一道白红白，是走山路认的标记
  slip: {
    w: [23, 37],
    head: 23.5,
    foot: [12, 21],
    long: 73,
    mark: 16.2,
    from: '#7a5200',
    ink: '#16150f',
    seal: 13.4,
    lift: 3.4,
    paper(g, { x, w, h, cx, top, k }) {
      const b = top + h,
        d = (i) =>
          `M${x + i + 1.4} ${top + i}H${x + w - i - 1.4}Q${x + w - i} ${top + i} ${x + w - i} ${top + i + 1.4}V${b - 2 - i * 0.5}L${cx} ${b + 5 - i * 1.15}L${x + i} ${b - 2 - i * 0.5}V${top + i + 1.4}Q${x + i} ${top + i} ${x + i + 1.4} ${top + i}Z`;
      cast(g, k, () => D(g, d(0), fall(g, top, b, '#fdd544', '#f6c021', '#eab012')));
      g.save();
      g.clip(new Path2D(d(1.5)));
      for (const [i, c] of [
        [0, '#fff'],
        [1, RED],
        [2, '#fff'],
      ])
        ((g.fillStyle = c), g.fillRect(x, top + 1.5 + i * 2.8, w, 2.85));
      g.restore();
      line(g, 0.7, K, [x + 1.5, top + 9.9], [x + w - 1.5, top + 9.9]);
      D(g, d(1.5), null, 0.8, K);
      line(g, 1.1, '#b32a28', [cx, 0], [cx, top + 1]);
      dot(g, cx, top + 5.7, 1.7, '#3a2a10', 0.7, '#fff3c4');
    },
  },
  seal(g, x, y, a, h = a) {
    if (h > a * 1.2) {
      // 长卷末尾那方长印：一条红布，底边剪成燕尾
      D(g, `M${x} ${y}H${x + a}V${y + h}L${x + a / 2} ${y + h - a * 0.2}L${x} ${y + h}Z`, RED);
      D(g, `M${x + a * 0.09} ${y + a * 0.09}H${x + a * 0.91}V${y + h * 0.9}`, null, a * 0.035, '#fbf6e6');
      D(g, `M${x + a * 0.09} ${y + a * 0.09}V${y + h * 0.9}`, null, a * 0.035, '#fbf6e6');
      return;
    }
    D(g, heart(x + a / 2, y + h / 2, a * 0.5), RED, a * 0.02, '#7c1416');
  },
  sealInk: '#fffaf0',
  sealFont: 0.54,
  sealDrop: -0.07,
  // 纸上：上下各一道剪纸花边
  sheet: {
    bg: ['#fdfaf1', '#fbf7ea', '#f7f1e0'],
    ink: '#1d1d20',
    when: '#a92a26',
    trail: '#5d6470',
    fleck(g, W, H) {
      for (const [y, s] of [
        [0, 1],
        [H, -1],
      ]) {
        g.fillStyle = K;
        g.fillRect(0, Math.min(y, y + s * 5), W, 5);
        const n = 23,
          u = W / n;
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5) * u;
          g.beginPath();
          g.arc(x, y + s * 4, u * 0.46, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : 2 * Math.PI);
          g.fill();
          D(g, heart(x, y + s * (4 + u * 0.18), u * 0.15), '#fdfaf1');
          dot(g, x + u / 2, y + s * 8.5, 1.7, K);
        }
      }
    },
  },
  mount: { tile: 74, frame: ['#17191f', '#fbf6e6', '#17191f'] },
  rods: ['#4c2d15', '#c08a50', '#8a5a2e', '#3f2410', '#e2433f', '#8c1719'],
  lamp: [103, 274], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 牛铃
  tassel: `<defs><linearGradient id="bell" x1="0" x2="1"><stop offset="0" stop-color="#8a5a12"/><stop offset=".3" stop-color="#f7dc86"/><stop offset=".55" stop-color="#d79f2c"/><stop offset="1" stop-color="#7c4d0e"/></linearGradient></defs>
    <path d="M9 -60V10" stroke="#b32a28" stroke-width="1.6"/>
    <path d="M5.7 9.5Q9 7.6 12.3 9.5V20H5.7Z" fill="#c8262c" stroke="#6f1214" stroke-width=".7"/><path d="M7 11V19M11 11V19" stroke="#fbf6e6" stroke-width=".7" stroke-dasharray="1.4 1"/>
    <path d="M4.2 20.6Q9 18.4 13.8 20.6C14.2 28.6 15.4 34 17.2 39.6Q9 42.6 .8 39.6C2.6 34 3.8 28.6 4.2 20.6Z" fill="url(#bell)" stroke="#5a360a" stroke-width=".8"/>
    <path d="M2.4 36.2Q9 38.8 15.6 36.2M4 24Q9 25.8 14 24" fill="none" stroke="#7c4d0e" stroke-width=".7"/>
    <path d="M9 26.6l.9 2.5 2.6-.5-1.7 2 1.7 2-2.6-.5-.9 2.5-.9-2.5-2.6.5 1.7-2-1.7-2 2.6.5z" fill="#fff6dc" stroke="#8a5a12" stroke-width=".4"/>
    <circle cx="9" cy="43.4" r="2.5" fill="#6d4310" stroke="#3c2305" stroke-width=".6"/>`,
};
void dot;
