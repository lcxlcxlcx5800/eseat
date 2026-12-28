// 法国：普罗旺斯印花布的帘子；坠一束倒挂着晾干的薰衣草。名签是一条画布，印是火漆
import { D, dot, line, fall, cast, wares } from './draw.js';
const RAW = '#efe5c8',
  ULTRA = '#23306e',
  WAX = '#8f2438';
// 一笔油彩：十来根笔毛拖过去，头厚尾薄
function stroke(g, R, x0, y0, x1, y1, w, cols) {
  const n = 9,
    a = Math.atan2(y1 - y0, x1 - x0),
    s = Math.sin(a),
    c = Math.cos(a);
  g.lineCap = 'round';
  // 先铺一道底色，再拖出笔毛
  g.strokeStyle = cols[0];
  g.lineWidth = w * 0.8;
  g.beginPath();
  g.moveTo(x0 + c * w * 0.5, y0 + s * w * 0.5);
  g.lineTo(x1 - c * w * 0.62, y1 - s * w * 0.62);
  g.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5,
      e = R() * w * 0.35,
      f = R() * w * 0.9,
      q = t * w;
    g.beginPath();
    g.moveTo(x0 - s * q + c * e, y0 + c * q + s * e);
    g.quadraticCurveTo(
      (x0 + x1) / 2 - s * q + (R() - 0.5) * 0.6,
      (y0 + y1) / 2 + c * q + (R() - 0.5) * 1.2,
      x1 - s * q - c * f,
      y1 + c * q - s * f,
    );
    g.strokeStyle = cols[Math.floor(R() * cols.length)];
    g.lineWidth = (w / n) * (1.2 + R() * 0.5);
    g.stroke();
  }
  g.lineCap = 'butt';
}
export default {
  id: 'france',
  cord: '#a8894e',
  // 圈选用的笔：石印的蜡笔，绕了快两圈
  brush: {
    color: '#a3283a',
    night: '#ff6377',
    w: 2,
    dry: 0,
    turn: 664,
    out: 0.24,
    wob: 0.11,
    head: 0,
    vary: 0.3,
    grain: 0.8,
    tail: 0.5,
    fade: 0,
  },
  css: wares({
    zhu: '#a3283a',
    cloth: 'url(art/france/cloth.webp)',
    cw1: '140px',
    cw2: '96px',
    band: 'url(art/france/band.webp)',
    bh1: '60px',
    bh2: '0px',
    bh3: '40px',
    hem0: 'linear-gradient(#fbf0cf, #e6ab2c 45%, #a86f14)',
    hemh: '4px',
    cord2: '#a8894e',
    pa: 'linear-gradient(#f7efd6, #ebdfbd)',
    'pa-in': '#f5ecd0',
    'pa-edge': '#2c4fa3',
    'pa-ink': '#23306e',
    gan: 'linear-gradient(#fbe9b0, #d6a544 45%, #8a5f1c)',
    tou: 'radial-gradient(circle at 40% 28%, #fff1bf, #d6a544 55%, #7c5316)',
    'tou-w': '15px',
    'tou-h': '22px',
    'tou-r': '50%',
    rope: '#a8894e',
    fr1: '#c4922f',
    fr2: '#a3283a',
    fr3: '#f3d489',
    shi: '#f4ecd2',
    'shi-ink': '#232a55',
    'shi-when': '#6a55a8',
    'shi-trail': '#746539',
    'shi-line': 'rgba(106,85,168,.5)',
    'shi-pen': '#a3283a',
    'shi-ph': '#746947',
    rod: 'linear-gradient(90deg, #6b4712, #f0cf7c 30%, #c0902f 62%, #573a0e)',
    rodcap: 'linear-gradient(#fbe9b0, #94681f)',
  }),
  scroll: {
    night: {
      pap: 'url(art/france/p_night.webp)',
      pc: '#f7e6b0',
      pl: 'rgba(244,214,130,.45)',
      mt: '#1a2a68',
      mt2: '#2c469a',
      hc: '#b9c4ee',
      hh: '#ffe9a6',
    },
    gold: {
      pap: 'url(art/france/p_gold.webp)',
      pc: '#2b2360',
      pl: 'rgba(80,40,90,.45)',
      mt: '#7c1f30',
      mt2: '#a8323f',
      hc: '#f4cfa0',
      hh: '#fff3cf',
    },
    day: {
      pap: 'url(art/france/p_day.webp)',
      pc: '#23306e',
      pl: 'rgba(44,79,163,.42)',
      mt: '#2a4a96',
      mt2: '#4470c0',
      hc: '#d5e0f6',
      hh: '#fff',
    },
  },
  room: {
    night: ['#0f1740', '#f6e7b6', '#a3abd6', '#333d78', '#ffd35c', '#d2a63e'],
    blue: ['#302c68', '#f9ead0', '#bcb3dd', '#5f5a99', '#ffd07a', '#d7a06a'],
    gold: ['#f5d98c', '#2c2350', '#76603f', '#d3ad58', '#a3283a', '#b5762c'],
    day: ['#f3eed8', '#232f66', '#5d6589', '#cbd0c4', '#a3283a', '#5a80bd'],
  },
  // 题跋和说明里的话
  words: {
    peak: '圣维克多山',
    sea: '望海',
    day: ['见火烈鸟', '只'],
    night: ['放烟花', '束'],
    stop: ['橄榄林边的', '杏花边上的', '薰衣草田里的', '葡萄园边的'],
    ten: {
      sea: ['断桥', '断桥归帆', '它去查网页，窗外就开到了海边。'],
      commit: ['烟花', '星夜烟花', '提交代码，夜里放一束烟花，白天惊起一群鸟。'],
      fuji: ['圣山', '圣维克多山', '一口气跑满40分钟，圣维克多山自己会出来。'],
      crane: ['叩窗', '火烈鸟叩窗', '远处的火烈鸟是别的会话。哪一只有事，就衔着名签飞到窗边。'],
      arrive: ['候人', '花田候人', '跑完了，停在以它命名的小站，画家牵着毛驴等你。'],
    },
    fly: '火烈鸟',
  },
  mild: { spring: 0.42, summer: 0, autumn: 0.3, winter: 0.22 }, // 这条线不下大雪：春天落花，秋天落叶，冬天零星几点雪
  // 名签：剪下来的一条生画布，毛边；上头抹一笔薰衣草紫，底下一笔麦田黄
  slip: {
    w: [24, 38],
    head: 22,
    foot: [12.5, 24],
    long: 74,
    mark: 11.6,
    from: '#fffaf0',
    ink: ULTRA,
    seal: 14.8,
    lift: 6.6,
    paper(g, { x, w, h, cx, top, k, R }) {
      const b = top + h,
        P = [];
      const edge = (x0, y0, x1, y1, n) => {
        for (let i = 0; i < n; i++)
          P.push([x0 + ((x1 - x0) * i) / n + (R() - 0.5) * 0.7, y0 + ((y1 - y0) * i) / n + (R() - 0.5) * 0.7]);
      };
      (edge(x, top, x + w, top, 8), edge(x + w, top, x + w, b, 26), edge(x + w, b, x, b, 8), edge(x, b, x, top, 26));
      const d = 'M' + P.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
      cast(g, k, () => D(g, d, fall(g, top, b, '#f8f0d8', RAW, '#e6d9b4')));
      // 毛边上的线头
      for (let i = 0; i < 16; i++) {
        const y = i % 2 ? b : top,
          X = x + R() * w;
        line(g, 0.3, '#cdbd92', [X, y], [X + (R() - 0.5) * 2, y + (i % 2 ? 1 : -1) * R() * 1.8]);
      }
      g.save();
      g.clip(new Path2D(d));
      g.fillStyle = 'rgba(140,116,70,.13)';
      for (let i = 0; i < w; i += 1.1) g.fillRect(x + i, top, 0.42, h);
      for (let i = 0; i < h; i += 1.1) g.fillRect(x, top + i, w, 0.42);
      stroke(g, R, x + 1.6, top + 11.4, x + w - 1, top + 10.4, 12.6, [
        '#6d58b4',
        '#8a74c4',
        '#5a49a4',
        '#a493da',
        '#4d3f98',
      ]);
      stroke(g, R, x + 1.5, b - 3.6, x + w - 1.2, b - 4.4, 4.6, ['#e6ab2c', '#f3c64d', '#d98a2c', '#f6d977']);
      g.restore();
      dot(g, cx, top + 2.7, 1.5, '#8a6a2c');
      dot(g, cx, top + 2.7, 0.85, '#fdf6dd');
      line(g, 1, '#a8894e', [cx, 0], [cx, top + 2.6]);
    },
  },
  // 火漆：边是流开的，中间压出一圈
  seal(g, x, y, a, h = a) {
    if (h > a * 1.2) {
      const G = g.createLinearGradient(x, y, x + a, y + h);
      G.addColorStop(0, '#c2475a');
      G.addColorStop(0.5, WAX);
      G.addColorStop(1, '#661526');
      g.beginPath();
      g.roundRect(x, y, a, h, [a * 0.42, a * 0.5, a * 0.38, a * 0.46]);
      g.fillStyle = G;
      g.fill();
      g.beginPath();
      g.roundRect(x + a * 0.13, y + a * 0.13, a * 0.74, h - a * 0.26, a * 0.34);
      g.strokeStyle = '#5a1020';
      g.lineWidth = a * 0.034;
      g.stroke();
      return;
    }
    const X = x + a / 2,
      Y = y + h / 2,
      r = a * 0.5,
      P = [...Array(22)].map((_, i) => {
        const t = (i * Math.PI) / 11,
          q = r * (0.93 + 0.055 * Math.sin(i * 2.1) + 0.03 * Math.cos(i * 3.7));
        return [X + Math.cos(t) * q, Y + Math.sin(t) * q];
      });
    g.beginPath();
    P.forEach((p, i) => {
      const n = P[(i + 1) % P.length],
        m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2];
      i ? g.quadraticCurveTo(...p, ...m) : g.moveTo(...m);
    });
    g.quadraticCurveTo(...P[0], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2);
    const G = g.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.1, X, Y, r);
    G.addColorStop(0, '#c2475a');
    G.addColorStop(0.55, WAX);
    G.addColorStop(1, '#661526');
    g.fillStyle = G;
    g.fill();
    dot(g, X, Y, r * 0.735, '#84203300', a * 0.034, '#5a1020');
    dot(g, X, Y + a * 0.014, r * 0.735, null, a * 0.016, '#d9788a');
  },
  sealInk: '#ffe9dc',
  sealFont: 0.54,
  // 纸上：上过底子的画布，边角试了几笔颜色
  sheet: {
    bg: ['#f7f0da', '#f4ecd2', '#ecdfb8'],
    ink: '#232a55',
    when: '#6a55a8',
    trail: '#7b6b3c',
    fleck(g, W, H, R) {
      g.fillStyle = 'rgba(140,116,70,.09)';
      for (let i = 0; i < W; i += 4) g.fillRect(i, 0, 1.6, H);
      for (let i = 0; i < H; i += 4) g.fillRect(0, i, W, 1.6);
      // 画完了，顺手在边上试的颜色
      const P = [
        ['#e6ab2c', '#f3c64d', '#d98a2c', '#f6d977'],
        ['#6f8a3c', '#8fa052', '#4f7440', '#b7bd66'],
        ['#6d58b4', '#8a74c4', '#5a49a4', '#a493da'],
        ['#3d72b8', '#5b93cf', '#87b4e2', '#2c5ea0'],
        ['#c9503a', '#e07a52', '#a83a30', '#f0a070'],
      ];
      for (let i = 0; i < 9; i++) {
        const X = W * (0.02 + i * 0.108) + R() * 10,
          Y = H - 8 - R() * 8;
        stroke(g, R, X, Y + 9, X + 44 + R() * 22, Y - 9 - R() * 6, 17 + R() * 6, P[(i * 2) % 5]);
      }
    },
  },
  mount: { tile: 74, frame: ['#f3d489', '#a3283a', '#c4922f'] },
  rods: ['#6b4712', '#f0cf7c', '#c0902f', '#573a0e', '#fbe9b0', '#94681f'],
  lamp: [111, 263], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 一束薰衣草，倒挂着
  tassel: `<path d="M9 -60V8" stroke="#a8894e" stroke-width="1.5"/>
    <path d="M7 5L8.2 18L5 30M9 4V32M11 5L9.8 18L13 30M8 6L8.8 18L7 31M10 6L9.2 18L11 31" fill="none" stroke="#6f8a3c" stroke-width=".95"/>
    ${[
      [3.2, 24, 14],
      [6, 27, 6],
      [9, 29, 0],
      [12, 27, -6],
      [14.8, 24, -14],
    ]
      .map(([x, y, a], n) =>
        [0, 1, 2, 3, 4, 5]
          .map(
            (i) =>
              `<g transform="rotate(${a} ${x} ${y})"><ellipse cx="${x - 1.15}" cy="${y + i * 3}" rx="1.5" ry="1.9" fill="${i % 2 ? '#7a63be' : '#9a86d6'}" stroke="#46338a" stroke-width=".35"/><ellipse cx="${x + 1.15}" cy="${y + 1.2 + i * 3}" rx="1.5" ry="1.9" fill="${(i + n) % 2 ? '#8b75cb' : '#6a54b0'}" stroke="#46338a" stroke-width=".35"/></g>`,
          )
          .join(''),
      )
      .join('')}
    <path d="M6 15.8H12L11.6 20.4H6.4Z" fill="#e9b73c" stroke="#8a5f1c" stroke-width=".7"/><path d="M6.4 18C2.6 15.6 1.8 19.4 4.4 20.4M11.6 18C15.4 15.6 16.2 19.4 13.6 20.4" fill="none" stroke="#e9b73c" stroke-width="1.3"/>`,
};
