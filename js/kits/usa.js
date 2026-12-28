// 美国：百衲被的帘子，底边一排雁阵；坠一条红头巾。名签是行李牌，印是国家公园的圆戳
import { D, dot, line, fall, cast, wares } from './draw.js';
const NAVY = '#24405e',
  RED = '#b5442c';
export default {
  id: 'usa',
  cord: '#c9a26a',
  // 圈选用的笔：丝网印的，留一道没合上的口
  brush: {
    color: '#b5442c',
    night: '#ff8658',
    w: 2.9,
    dry: 0,
    turn: 343,
    vary: 0.16,
    head: 0,
    tail: 0.12,
    out: 0.03,
    wob: 0.02,
    fade: 0,
    grain: 0.34,
  },
  css: wares({
    zhu: '#b5442c',
    cloth: 'url(art/usa/cloth.webp)',
    cw1: '156px',
    cw2: '112px',
    band: 'url(art/usa/band.webp)',
    bh1: '47px',
    bh2: '0px',
    bh3: '36px',
    hem0: 'linear-gradient(#d3764a, #b5442c 45%, #7c2a1a)',
    hemh: '5px',
    lift: '#f7e7c3',
    lift2: '#24405e',
    cord2: '#c9a26a',
    pa: 'linear-gradient(#f0dcac, #e0c084)',
    'pa-in': '#eed8a4',
    'pa-edge': '#24405e',
    'pa-ink': '#22303f',
    gan: 'linear-gradient(#e7c48d, #bd8c4c 48%, #7d5526)',
    tou: 'linear-gradient(#3f6285, #24405e 50%, #12233a)',
    'tou-w': '9px',
    'tou-h': '17px',
    'tou-r': '3px',
    rope: '#c9a26a',
    fr1: '#24405e',
    fr2: '#f4e7c8',
    fr3: '#b5442c',
    shi: '#f5e9cb',
    'shi-ink': '#1f2c3a',
    'shi-when': '#b0412a',
    'shi-trail': '#6d6248',
    'shi-line': 'rgba(36,64,94,.5)',
    'shi-pen': '#1c5a5e',
    'shi-ph': '#74674a',
    rod: 'linear-gradient(90deg, #5e3d18, #d9b173 30%, #a97b40 62%, #4a2e10)',
    rodcap: 'linear-gradient(#3f6285, #14263d)',
  }),
  scroll: {
    night: {
      pap: 'url(art/usa/p_night.webp)',
      pc: '#f3e2b8',
      pl: 'rgba(236,206,150,.42)',
      mt: '#122338',
      mt2: '#1f3c5a',
      hc: '#c3b48c',
      hh: '#ffe9b4',
    },
    gold: {
      pap: 'url(art/usa/p_gold.webp)',
      pc: '#3a1d14',
      pl: 'rgba(110,48,24,.5)',
      mt: '#7c2f1e',
      mt2: '#b5442c',
      hc: '#f2cb9c',
      hh: '#fff3d6',
    },
    day: {
      pap: 'url(art/usa/p_day.webp)',
      pc: '#1f3350',
      pl: 'rgba(36,64,94,.45)',
      mt: '#24405e',
      mt2: '#34597c',
      hc: '#c7d4d6',
      hh: '#fff',
    },
  },
  room: {
    night: ['#0b1a2a', '#f1e1b9', '#92a4ae', '#2c4358', '#ffc66b', '#c98a4e'],
    blue: ['#2c3558', '#f6e4cb', '#b8adc2', '#5e5a82', '#ffc58a', '#d0896a'],
    gold: ['#f3d49b', '#331e17', '#7c5638', '#d2a76a', '#a93a22', '#b8653a'],
    day: ['#f3e8cd', '#1f3350', '#5c6c78', '#cfc7ae', '#b5442c', '#5f9296'],
  },
  // 题跋和说明里的话
  words: {
    peak: '红岩拱门',
    sea: '临河',
    day: ['见飞机', '架'],
    night: ['放烟花', '束'],
    stop: ['雪落红岩的', '仙人掌开花的', '热风里的', '杨树黄了的'],
    ten: {
      sea: ['河湾', '河湾栈桥', '它去查网页，窗外就开到了河边。'],
      commit: ['烟花', '独立日烟花', '提交代码，夜里放一束烟花，白天惊起一群鸟。'],
      fuji: ['拱门', '落日拱门', '一口气跑满40分钟，红岩拱门自己会出来。'],
      crane: ['叩窗', '飞机叩窗', '远处的双翼机是别的会话。哪一架有事，就拖着名签飞到窗边。'],
      arrive: ['候人', '荒原候人', '跑完了，停在以它命名的小站，有人拎着红皮箱等你。'],
    },
    fly: '双翼机',
  },
  // 名签：硬卡纸的行李牌，剪掉两个角，孔上贴一圈红
  slip: {
    w: [24, 38],
    head: 23,
    foot: [12.5, 24.5],
    long: 73,
    mark: 16.4,
    from: RED,
    ink: '#1d2a38',
    seal: 14.6,
    lift: 7.4,
    paper(g, { x, w, h, cx, top, k, R }) {
      const b = top + h,
        c = 6.4,
        d = (i) =>
          `M${x + c + i * 0.4} ${top + i}H${x + w - c - i * 0.4}L${x + w - i} ${top + c + i * 0.4}V${b - i}H${x + i}V${top + c + i * 0.4}Z`;
      cast(g, k, () => D(g, d(0), fall(g, top, b, '#f3e0b2', '#ebd3a0', '#dfc088')));
      g.save();
      g.clip(new Path2D(d(0)));
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(${120 + R() * 40},${84 + R() * 30},40,${0.08 + R() * 0.16})`;
        g.fillRect(x + R() * w, top + R() * h, 0.4 + R() * 1.4, 0.35);
      }
      // 底下三道颜色：红岩、落日、绿水
      [
        ['#c25a36', 4.9],
        ['#e2a443', 3.5],
        ['#3f8486', 2.1],
      ].forEach(([q, y]) => ((g.fillStyle = q), g.fillRect(x + 1.6, b - y - 0.6, w - 3.2, 1.42)));
      g.restore();
      D(g, d(1.5), null, 0.7, NAVY);
      line(g, 0.5, NAVY, [x + 2.6, top + 10.6], [x + w - 2.6, top + 10.6]);
      dot(g, cx, top + 5.7, 3.1, RED, 0.4, '#7c2a1a');
      dot(g, cx, top + 5.7, 1.5, '#33261a');
      line(g, 1.2, '#c9a26a', [cx, 0], [cx, top + 5.6]);
      line(g, 0.35, '#f3dfb4', [cx - 0.3, 0], [cx - 0.3, top + 5]);
    },
  },
  // 圆戳：奶白的底，红的一圈，字也是红的
  seal(g, x, y, a, h = a) {
    if (h > a * 1.2) {
      for (const [i, w, f] of [
        [0, 0, '#f7ecd0'],
        [0.035, 0.07, null],
        [0.115, 0.024, null],
      ]) {
        g.beginPath();
        g.roundRect(x + a * i, y + a * i, a * (1 - 2 * i), h - a * 2 * i, a * (0.5 - i));
        if (f) ((g.fillStyle = f), g.fill());
        else ((g.strokeStyle = RED), (g.lineWidth = a * w), g.stroke());
      }
      return;
    }
    const X = x + a / 2,
      Y = y + h / 2,
      r = a * 0.5;
    dot(g, X, Y, r, '#f7ecd0');
    dot(g, X, Y, r * 0.93, null, a * 0.07, RED);
    dot(g, X, Y, r * 0.79, null, a * 0.022, RED);
    for (let i = 0; i < 24; i++) {
      const t = (i * Math.PI) / 12;
      line(
        g,
        a * 0.016,
        RED,
        [X + Math.cos(t) * r * 0.8, Y + Math.sin(t) * r * 0.8],
        [X + Math.cos(t) * r * 0.9, Y + Math.sin(t) * r * 0.9],
      );
    }
  },
  sealInk: '#a83b24',
  sealFont: 0.58,
  // 纸上：海报上那种一道道的太阳光
  sheet: {
    bg: ['#f6ebcf', '#f4e6c5', '#efdcb2'],
    ink: '#1f2c3a',
    when: '#b5442c',
    trail: '#6d6248',
    fleck(g, W, H) {
      const X = W * 0.5,
        Y = H * 1.02;
      for (let i = 0; i < 26; i++) {
        const a = Math.PI + ((i + 0.08) * Math.PI) / 26,
          b = a + (Math.PI / 26) * 0.46;
        g.beginPath();
        g.moveTo(X, Y);
        g.lineTo(X + Math.cos(a) * W, Y + Math.sin(a) * W);
        g.lineTo(X + Math.cos(b) * W, Y + Math.sin(b) * W);
        g.fillStyle = 'rgba(226,164,67,.13)';
        g.fill();
      }
      [
        ['rgba(194,90,54,.75)', 15],
        ['rgba(226,164,67,.85)', 10],
        ['rgba(63,132,134,.8)', 5],
      ].forEach(([q, y]) => ((g.fillStyle = q), g.fillRect(0, H - y, W, 5)));
    },
  },
  mount: { tile: 84, frame: ['#b5442c', '#f4e7c8', '#24405e'] },
  rods: ['#5e3d18', '#d9b173', '#a97b40', '#4a2e10', '#3f6285', '#14263d'],
  lamp: [105, 252], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 红头巾，打了个结
  tassel: `<path d="M9 -60V14" stroke="#c9a26a" stroke-width="1.7"/>
    <path d="M8.4 16.4C4.6 20.4 1.6 29 .4 41.6L4.6 38.6L6.6 46.4L9.4 40.6L13 47L14.4 38.4L17.8 40.2C16.6 28.6 13.6 20.6 9.8 16.4Z" fill="#c23a2c" stroke="#6e1812" stroke-width=".8" stroke-linejoin="round"/>
    <path d="M1.6 37.6L4.7 35.2L6.8 42L9.4 36.6L12.6 42.4L13.8 35L16.9 36.6" fill="none" stroke="#fdf1da" stroke-width=".9"/>
    <path d="M7.6 20C5.8 25 4.8 30 4.4 33.6M10.6 20C12.2 25 13 29.4 13.4 33" fill="none" stroke="#8a2118" stroke-width=".7"/>
    ${[
      [6.6, 24],
      [9.2, 22.6],
      [11.6, 25.2],
      [5, 29.4],
      [8, 28.6],
      [10.6, 30],
      [13.2, 30.6],
      [3.6, 34],
      [7, 34],
      [10, 35],
      [12.4, 36.4],
    ]
      .map(([a, b]) => `<circle cx="${a}" cy="${b}" r=".85" fill="#fdf1da"/>`)
      .join('')}
    <path d="M4.8 14.6C5.4 11.2 8 10.4 9 12.6C10 10.4 12.8 11 13.4 14.4C13.6 17.4 11.4 18.8 9 17.4C6.6 18.8 4.6 17.4 4.8 14.6Z" fill="#cf4736" stroke="#6e1812" stroke-width=".8"/><path d="M9 12.6V17.2" stroke="#6e1812" stroke-width=".7"/><circle cx="7" cy="14.8" r=".7" fill="#fdf1da"/><circle cx="11.2" cy="14.8" r=".7" fill="#fdf1da"/>`,
};
