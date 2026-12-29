// 挪威：塞尔布毛衣做帘子，底边一圈驯鹿；坠一只小手套。名签是松木片，刻了花，印是八角星
import { D, dot, line, fall, cast, star8, wares } from './draw.js';
const RED = '#ad262c',
  CUT = '#6b3a1c';
export default {
  id: 'norway',
  cord: '#b3282e',
  // 圈选用的笔：刻刀，一刀一个尖核
  brush: { color: '#b3282e', night: '#ff625c', w: 3.7, cut: 11, turn: 360, wob: 0.02, out: 0, vary: 0 },
  css: wares({
    zhu: '#b3282e',
    cloth: 'url(art/norway/cloth.webp)',
    cw1: '138px',
    cw2: '96px',
    band: 'url(art/norway/band.webp)',
    bh1: '94px',
    bh2: '0px',
    bh3: '0px',
    hem0: 'repeating-linear-gradient(90deg, #6e1419 0 1px, #b3282e 2.5px 4px, #8c1c22 5.5px 6px)',
    hemh: '9px',
    lift: '#fdf3dc',
    lift2: '#152140',
    cord2: '#b3282e',
    pa: 'linear-gradient(#f1d6a8, #ddb67f)',
    'pa-in': '#eccd9b',
    'pa-edge': '#8a5426',
    'pa-ink': '#2a170b',
    gan: 'linear-gradient(#ecd2a4, #c5955c 45%, #7f5229)',
    tou: 'radial-gradient(circle at 40% 30%, #dd5a55, #ad262c 55%, #5e1013)',
    'tou-w': '18px',
    'tou-h': '20px',
    'tou-r': '9px',
    rope: '#b3282e',
    fr1: '#b98146',
    fr2: '#f3ecd9',
    fr3: '#7f1a1f',
    shi: 'linear-gradient(#f6e8ca, #eed9b3)',
    'shi-ink': '#241710',
    'shi-when': '#a3252b',
    'shi-trail': '#76593a',
    'shi-line': 'rgba(122,74,34,.6)',
    'shi-pen': '#1f3a66',
    'shi-ph': '#735b3d',
    rod: 'linear-gradient(90deg, #5d3816, #dcb27a 30%, #a87440 62%, #4b2c10)',
    rodcap: 'linear-gradient(#cf3f42, #7d171c)',
  }),
  scroll: {
    night: {
      pap: 'url(art/norway/p_night.webp)',
      pc: '#efe3c6',
      pl: 'rgba(196,214,226,.44)',
      mt: '#152140',
      mt2: '#24386a',
      hc: '#a9bbd6',
      hh: '#fff',
    },
    gold: {
      pap: 'url(art/norway/p_gold.webp)',
      pc: '#331a10',
      pl: 'rgba(96,42,20,.5)',
      mt: '#6e161b',
      mt2: '#a3252b',
      hc: '#efc6b2',
      hh: '#fff',
    },
    day: {
      pap: 'url(art/norway/p_day.webp)',
      pc: '#22304a',
      pl: 'rgba(70,58,40,.44)',
      mt: '#1f2f55',
      mt2: '#34508a',
      hc: '#c4d2ea',
      hh: '#fff',
    },
  },
  room: {
    night: ['#08141f', '#e9e4cf', '#8ea7b2', '#24424c', '#8fe0b4', '#5fa88f'],
    blue: ['#1d2a4c', '#f1e6d2', '#a5afcb', '#475684', '#f3b9a0', '#b98f9a'],
    gold: ['#f0d3ac', '#2f1d18', '#79573f', '#cfa67c', '#a8252b', '#a9643a'],
    day: ['#eee8d8', '#1e2c44', '#5d6b7c', '#c8c8c0', '#a8252b', '#7f97a6'],
  },
  // 题跋和说明里的话
  words: {
    peak: '斯泰廷山',
    sea: '临峡湾',
    day: ['见天鹅', '只'],
    night: ['极光大作', '回'],
    stop: ['极光底下的', '化雪时节的', '午夜太阳下的', '初雪落过的'],
    ten: {
      sea: ['峡湾', '峡湾归船', '它去查网页，窗外就开到了峡湾边。'],
      commit: ['极光', '满天极光', '提交代码，夜里极光一下子亮起来，白天惊起一群鸟。'],
      fuji: ['尖峰', '冬夜尖峰', '一口气跑满40分钟，斯泰廷山自己会出来。'],
      crane: ['叩窗', '天鹅叩窗', '远处的天鹅是别的会话。哪一只有事，就衔着名签飞到窗边。'],
      arrive: ['候人', '雪站候人', '跑完了，停在以它命名的小站，有人牵着驯鹿等你。'],
    },
    fly: '天鹅',
  },
  // 名签：一片松木，顶上钻个孔拴红毛线，上下各刻一道花
  slip: {
    w: [23, 37],
    head: 22.5,
    foot: [11.5, 23],
    long: 74,
    mark: 16,
    from: '#9a2f22',
    ink: '#24140a',
    seal: 14.4,
    lift: 5.6,
    paper(g, { x, w, h, cx, top, k, R }) {
      const b = top + h,
        d = (i) =>
          `M${x + i} ${top + 7}Q${x + i} ${top + i} ${x + 6 + i * 0.4} ${top + i}H${x + w - 6 - i * 0.4}Q${x + w - i} ${top + i} ${x + w - i} ${top + 7}V${b - 4}Q${x + w - i} ${b - i} ${x + w - 4.6} ${b - i}H${x + 4.6}Q${x + i} ${b - i} ${x + i} ${b - 4}Z`;
      cast(g, k, () => D(g, d(0), fall(g, top, b, '#f3d8aa', '#e7c18c', '#d8ac73')));
      g.save();
      g.clip(new Path2D(d(0)));
      // 木纹
      const kx = x + w * (0.25 + R() * 0.5),
        ky = top + h * (0.35 + R() * 0.4);
      for (let i = 0; i < 13; i++) {
        const u = x + ((i + 0.5 + R() * 0.4) * w) / 13,
          s = Math.sign(u - kx) || 1,
          q = 3.4 * Math.exp(-Math.abs(u - kx) / 5);
        g.beginPath();
        g.moveTo(u, top);
        g.bezierCurveTo(u + R(), ky - 16, u + s * q, ky - 7, u + s * q, ky);
        g.bezierCurveTo(u + s * q, ky + 7, u + R(), ky + 16, u + (R() - 0.5), b);
        g.strokeStyle = `rgba(150,96,46,${0.16 + R() * 0.26})`;
        g.lineWidth = 0.35 + R() * 0.55;
        g.stroke();
      }
      dot(g, kx, ky, 1.5, 'rgba(120,70,30,.5)');
      dot(g, kx, ky, 0.7, 'rgba(84,44,18,.6)');
      g.restore();
      D(g, d(0.4), null, 0.8, 'rgba(116,70,32,.85)');
      // 刻的花：两道线夹一排叉
      for (const y of [top + 9.4]) {
        const n = w > 30 ? 9 : 5,
          u = (w - 5) / n;
        for (let i = 0; i < n; i++) {
          const X = x + 2.5 + (i + 0.5) * u;
          line(g, 0.6, CUT, [X - u * 0.38, y - 1.4], [X + u * 0.38, y + 1.4]);
          line(g, 0.6, CUT, [X + u * 0.38, y - 1.4], [X - u * 0.38, y + 1.4]);
        }
        line(g, 0.55, CUT, [x + 1.4, y - 2.4], [x + w - 1.4, y - 2.4]);
        line(g, 0.55, CUT, [x + 1.4, y + 2.4], [x + w - 1.4, y + 2.4]);
      }
      const m = w > 30 ? 6 : 4,
        u = (w - 4) / m;
      g.beginPath();
      for (let i = 0; i <= m * 2; i++) g.lineTo(x + 2 + (i * u) / 2, b - 2 - (i % 2 ? 2 : 0));
      g.strokeStyle = CUT;
      g.lineWidth = 0.6;
      g.stroke();
      dot(g, cx, top + 3.9, 1.6, '#5a3216');
      line(g, 1.5, RED, [cx, 0], [cx, top + 3.9]);
      line(g, 0.4, '#e5736d', [cx - 0.4, 0], [cx - 0.4, top + 3.4]);
    },
  },
  seal(g, x, y, a, h = a) {
    if (h > a * 1.2) {
      const c = a * 0.2,
        d = (i) =>
          `M${x + c} ${y + i}H${x + a - c}L${x + a - i} ${y + c}V${y + h - c}L${x + a - c} ${y + h - i}H${x + c}L${x + i} ${y + h - c}V${y + c}Z`;
      D(g, d(0), RED);
      D(g, d(a * 0.085), null, a * 0.035, '#f3ecd9');
      return;
    }
    D(g, star8(x + a / 2, y + h / 2, a * 0.5, 0.8), RED);
    D(g, star8(x + a / 2, y + h / 2, a * 0.435, 0.8), null, a * 0.028, '#f3ecd9');
  },
  sealInk: '#fbf4e2',
  sealFont: 0.52,
  sealDrop: -0.005,
  // 纸上：一块刨光的木板
  sheet: {
    bg: ['#f6e8ca', '#f2dfbb', '#ead2a8'],
    ink: '#241710',
    when: '#a3252b',
    trail: '#76593a',
    fleck(g, W, H, R) {
      const kx = W * 0.8,
        ky = H * 0.68;
      for (let i = 0; i < 34; i++) {
        const v = ((i + 0.5 + R() * 0.5) * H) / 34,
          s = Math.sign(v - ky) || 1,
          q = 26 * Math.exp(-Math.abs(v - ky) / 34),
          a = 0.08 + R() * 0.16;
        g.beginPath();
        g.moveTo(0, v + R() * 6);
        g.bezierCurveTo(W * 0.3, v + R() * 8 - 4, kx - 110, v + s * q * 0.4, kx, v + s * q);
        g.bezierCurveTo(kx + 50, v + s * q, W, v, W, v + R() * 6);
        g.strokeStyle = `rgba(150,92,40,${a})`;
        g.lineWidth = 0.8 + R() * 2.2;
        g.stroke();
      }
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        g.ellipse(kx, ky, 26 - i * 6, 15 - i * 3.4, 0, 0, 7);
        g.strokeStyle = `rgba(140,82,34,${0.16 + i * 0.05})`;
        g.lineWidth = 1.6;
        g.stroke();
      }
    },
  },
  mount: { tile: 70, frame: ['#7f1a1f', '#f3ecd9', '#b98146'] },
  rods: ['#5d3816', '#dcb27a', '#a87440', '#4b2c10', '#cf3f42', '#7d171c'],
  lamp: [54, 234], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 一只塞尔布手套
  tassel: `<path d="M9 -60V12" stroke="#b3282e" stroke-width="1.7"/><path d="M9 6.4C5.4 6.4 5.6 11.6 9 12.4C12.4 11.6 12.6 6.4 9 6.4Z" fill="none" stroke="#b3282e" stroke-width="1.3"/>
    <path d="M13.6 27.4C16.6 27 18.6 30.4 17.8 34.6C17.2 37.4 14.4 37.8 13.6 35.4Z" fill="#f3ecd9" stroke="#16213f" stroke-width=".9"/>
    <path d="M3.7 20.4H14.3C15.2 28 15.2 34.6 14.4 40C13.8 44.6 11.8 47.6 9 47.6C6.2 47.6 4.2 44.6 3.6 40C2.8 34.6 2.8 28 3.7 20.4Z" fill="#f3ecd9" stroke="#16213f" stroke-width=".9"/>
    <path d="M4 12.6H14V20.6H4Z" fill="#b3282e" stroke="#5e1013" stroke-width=".8"/><path d="M4.2 15.2H13.8M4.2 18H13.8" stroke="#f3ecd9" stroke-width="1"/>
    <path d="${star8(9, 31.4, 5.2, 0.5)}" fill="#1f2f55"/><circle cx="9" cy="31.4" r="1" fill="#b3282e"/>
    <path d="M5.4 39.4L7.2 41.2L9 39.4L10.8 41.2L12.6 39.4M7.2 44.2L9 42.6L10.8 44.2" fill="none" stroke="#1f2f55" stroke-width="1"/><path d="M4 23.2H14" stroke="#1f2f55" stroke-width="1" stroke-dasharray="1.2 1.1"/>`,
};
