// 葡萄牙：恋人手帕的帘子，绣着一路顺风，底边钩一圈花；坠一颗维亚纳的金丝心。名签和印都是烧好的花砖
import { D, dot, line, fall, cast, heart, wares } from './draw.js';
const BLUE = '#23479c',
  DEEP = '#173275',
  YEL = '#e5a92c';
export default {
  id: 'portugal',
  cord: '#23479c',
  // 圈选用的笔：瓷砖上的青花，釉走到后头就淡了
  brush: { color: '#23479c', night: '#eef3ff', w: 3.4, dry: 0.16, vary: 0.8, head: 0.6, turn: 386, fade: 0.5 },
  css: wares({
    zhu: '#23479c',
    cloth: 'url(art/portugal/cloth.webp)',
    cw1: '176px',
    cw2: '132px',
    band: 'url(art/portugal/band.webp)',
    bh1: '64px',
    bh2: '0px',
    bh3: '40px',
    hem0: 'url(art/portugal/lace.webp) 50% 0 / auto 100%',
    hemh: '3px',
    hemd: '20px',
    cord2: '#b9862a',
    pa: 'linear-gradient(#ffffff, #eef1f5)',
    'pa-in': '#fbfbf8',
    'pa-edge': '#23479c',
    'pa-ink': '#1b3a86',
    gan: 'linear-gradient(#5a6c96, #22305a 45%, #0e1734)',
    tou: 'radial-gradient(circle at 38% 28%, #ffffff, #e6ecf6 36%, #3d63b4 40%, #23479c 58%, #f4f6fa 62%, #b9c6de)',
    'tou-w': '18px',
    'tou-h': '18px',
    'tou-r': '50%',
    rope: '#23479c',
    fr1: '#23479c',
    fr2: '#fbfbf8',
    fr3: '#23479c',
    shi: '#f8f8f4',
    'shi-ink': '#1a2f66',
    'shi-when': '#966510',
    'shi-trail': '#5a6f9e',
    'shi-line': 'rgba(35,71,156,.45)',
    'shi-pen': '#b5302f',
    'shi-ph': '#5c709f',
    rod: 'linear-gradient(90deg, #0c1530, #5b72a8 30%, #263a70 62%, #0a1128)',
    rodcap: 'linear-gradient(#f3cd74, #9a6c1c)',
  }),
  scroll: {
    night: {
      pap: 'url(art/portugal/p_night.webp)',
      pc: '#f4f3ea',
      pl: 'rgba(220,230,250,.5)',
      mt: '#0f1f4c',
      mt2: '#1e3a86',
      hc: '#a9bde8',
      hh: '#ffe3a0',
    },
    gold: {
      pap: 'url(art/portugal/p_gold.webp)',
      pc: '#1c2f66',
      pl: 'rgba(35,71,156,.45)',
      mt: '#1b3a86',
      mt2: '#2f5bb8',
      hc: '#c9d8f6',
      hh: '#ffe9b0',
    },
    day: {
      pap: 'url(art/portugal/p_day.webp)',
      pc: '#1b3a86',
      pl: 'rgba(35,71,156,.42)',
      mt: '#e2e6ee',
      mt2: '#f6f7f8',
      hc: '#5b77b4',
      hh: '#173275',
    },
  },
  room: {
    night: ['#0b1740', '#f1f0e6', '#9aabd6', '#2c4080', '#f6c85c', '#6f8fd8'],
    blue: ['#2c2f6c', '#f4ecdf', '#b7b4dc', '#5a5c9c', '#ffd083', '#b59ac0'],
    gold: ['#f8e6b4', '#1c2f66', '#6d6a5c', '#d8bf80', '#b5302f', '#c98f2c'],
    day: ['#f4f5f1', '#1b3a86', '#6278a6', '#ccd6e6', '#b57a14', '#6f93d2'],
  },
  // 题跋和说明里的话
  words: {
    peak: '河口老城',
    sea: '临河',
    day: ['见燕子', '只'],
    night: ['升纸灯', '盏'],
    stop: ['橙子熟了的', '杏花边上的', '葡萄架下的', '踩葡萄时节的'],
    ten: {
      sea: ['酒船', '铁桥酒船', '它去查网页，窗外就开到了河边。'],
      commit: ['纸灯', '节夜纸灯', '提交代码，夜里升起一片纸灯，白天惊起一群鸟。'],
      fuji: ['老城', '河口老城', '一口气跑满40分钟，河口的老城自己会出来。'],
      crane: ['叩窗', '陶燕叩窗', '远处的陶燕子是别的会话。哪一只有事，就衔着名签飞到窗边。'],
      arrive: ['候人', '葡萄架下', '跑完了，停在以它命名的小站，采葡萄的姑娘带着花公鸡等你。'],
    },
    fly: '陶燕子',
  },
  mild: { spring: 0.42, summer: 0, autumn: 0.3, winter: 0 }, // 这条线不下雪
  // 名签：一条手绘的花砖，四角各四分之一朵花
  slip: {
    w: [24, 38],
    head: 23.4,
    foot: [13, 25],
    long: 73,
    mark: 16.6,
    from: '#b57a14',
    ink: DEEP,
    seal: 14.2,
    lift: 7.6,
    paper(g, { x, w, h, cx, top, k }) {
      const b = top + h,
        d = (i) =>
          `M${x + i + 1.2} ${top + i}H${x + w - i - 1.2}Q${x + w - i} ${top + i} ${x + w - i} ${top + i + 1.2}V${b - i - 1.2}Q${x + w - i} ${b - i} ${x + w - i - 1.2} ${b - i}H${x + i + 1.2}Q${x + i} ${b - i} ${x + i} ${b - i - 1.2}V${top + i + 1.2}Q${x + i} ${top + i} ${x + i + 1.2} ${top + i}Z`;
      cast(g, k, () => D(g, d(0), fall(g, top, b, '#ffffff', '#f7f7f3', '#e9ecf2')));
      D(g, d(1.3), null, 1.1, BLUE);
      D(g, d(2.7), null, 0.4, BLUE);
      g.save();
      g.clip(new Path2D(d(1.8)));
      for (const [X, Y] of [
        [x + 1.8, top + 1.8],
        [x + w - 1.8, top + 1.8],
        [x + 1.8, b - 1.8],
        [x + w - 1.8, b - 1.8],
      ]) {
        dot(g, X, Y, 6, '#c9d9f3', 0.6, BLUE);
        for (let i = 0; i < 8; i++) {
          const t = (i * Math.PI) / 4 + 0.39;
          g.save();
          g.translate(X, Y);
          g.rotate(t);
          D(g, 'M0 0C1.6 -1.5 3.6 -1.4 5 0C3.6 1.4 1.6 1.5 0 0Z', BLUE);
          g.restore();
        }
        dot(g, X, Y, 1.9, YEL, 0.5, DEEP);
      }
      g.restore();
      // 底下一排小弧
      const n = w > 30 ? 4 : 2,
        u = (w - 15.6) / n;
      for (let i = 0; i < n; i++) dot(g, x + 7.8 + (i + 0.5) * u, b - 3.2, 1.05, i % 2 ? YEL : BLUE);
      // 釉面上一道光
      const G = g.createLinearGradient(x, top, x + w, top + w * 1.4);
      G.addColorStop(0, 'rgba(255,255,255,.55)');
      G.addColorStop(0.35, 'rgba(255,255,255,.08)');
      G.addColorStop(1, 'rgba(255,255,255,0)');
      D(g, d(0.4), G);
      dot(g, cx, top + 5, 1.5, DEEP);
      line(g, 1.1, '#b9862a', [cx, 0], [cx, top + 5]);
    },
  },
  // 印：一小块花砖，字是蓝的
  seal(g, x, y, a, h = a) {
    g.save();
    g.beginPath();
    g.roundRect(x, y, a, h, a * 0.07);
    g.fillStyle = '#fbfbf7';
    g.fill();
    g.clip();
    for (const [X, Y] of [
      [x, y],
      [x + a, y],
      [x, y + h],
      [x + a, y + h],
    ]) {
      dot(g, X, Y, a * 0.27, BLUE);
      dot(g, X, Y, a * 0.19, '#fbfbf7');
      dot(g, X, Y, a * 0.14, YEL);
    }
    g.restore();
    g.strokeStyle = BLUE;
    g.lineWidth = a * 0.07;
    g.beginPath();
    g.roundRect(x + a * 0.035, y + a * 0.035, a * 0.93, h - a * 0.07, a * 0.05);
    g.stroke();
  },
  sealInk: DEEP,
  sealFont: 0.62,
  // 纸上：四块一排的白瓷砖，接缝的地方画着小星星
  sheet: {
    bg: ['#fdfdfa', '#f8f8f4', '#eef1f4'],
    ink: '#1a2f66',
    when: '#b57a14',
    trail: '#5a6f9e',
    fleck(g, W, H) {
      const n = 4,
        u = W / n,
        m = Math.round(H / u),
        v = H / m;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          g.fillStyle = `rgba(120,150,205,${[0.05, 0.0, 0.085, 0.03, 0.06, 0.02][(i * 5 + j * 3) % 6]})`;
          g.fillRect(i * u, j * v, u, v);
        }
      g.strokeStyle = 'rgba(110,140,196,.3)';
      g.lineWidth = 1.6;
      for (let i = 1; i < n; i++) (g.beginPath(), g.moveTo(i * u, 0), g.lineTo(i * u, H), g.stroke());
      for (let j = 1; j < m; j++) (g.beginPath(), g.moveTo(0, j * v), g.lineTo(W, j * v), g.stroke());
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const rim = !i || !j || i === n || j === m;
          g.save();
          g.translate(i * u, j * v);
          g.globalAlpha = rim ? 1 : 0.22; // 当中的淡一点，别和字打架
          for (let q = 0; q < 4; q++) {
            g.rotate(Math.PI / 2);
            D(g, 'M3 3C12 4 18 10 20 20C10 18 4 12 3 3Z', 'rgba(35,71,156,.5)');
            D(g, 'M4 -1.5C9 -4 14 -3 17 0C14 3 9 4 4 1.5Z', 'rgba(35,71,156,.34)');
          }
          dot(g, 0, 0, 4, 'rgba(229,169,44,.85)');
          g.restore();
        }
    },
  },
  mount: { tile: 98, frame: ['#23479c', '#fbfbf8', '#23479c'] },
  rods: ['#0c1530', '#5b72a8', '#263a70', '#0a1128', '#f3cd74', '#9a6c1c'],
  lamp: [67, 264], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 维亚纳的金丝心
  tassel: `<defs><linearGradient id="oro" x1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b4"/><stop offset=".45" stop-color="#e9b440"/><stop offset="1" stop-color="#a26c12"/></linearGradient></defs>
    <path d="M9 -60V8" stroke="#b9862a" stroke-width="1.4"/><circle cx="9" cy="8.4" r="1.9" fill="none" stroke="#b9862a" stroke-width="1.2"/>
    <path d="M9 10.4C10.8 13 14.6 12.6 14.2 16.6C14 19 11.6 19.6 9 18C6.4 19.6 4 19 3.8 16.6C3.4 12.6 7.2 13 9 10.4Z" fill="url(#oro)" stroke="#6f4708" stroke-width=".7"/><circle cx="9" cy="15.4" r="1.5" fill="#fff6d2" stroke="#6f4708" stroke-width=".45"/>
    <path d="${heart(9, 32.6, 9.6)}" fill="url(#oro)" stroke="#6f4708" stroke-width=".9"/><path d="${heart(9, 32.4, 7.2)}" fill="#7a4e0c" fill-opacity=".42" stroke="#fff3c4" stroke-width=".55"/>
    <path d="M9 28.6V38.8M9 30C6.6 27.2 3.2 28.2 3.4 31.2C3.6 33.6 6.8 33.6 6.6 31.4C6.4 30.2 5 30.2 5 31.3M9 30C11.4 27.2 14.8 28.2 14.6 31.2C14.4 33.6 11.2 33.6 11.4 31.4C11.6 30.2 13 30.2 13 31.3M9 37.6C6.4 37 5.8 34.8 7.4 34.4M9 37.6C11.6 37 12.2 34.8 10.6 34.4" fill="none" stroke="#fff3c4" stroke-width=".75"/><circle cx="9" cy="43.4" r="1.4" fill="url(#oro)" stroke="#6f4708" stroke-width=".5"/><circle cx="9" cy="46.8" r="1.1" fill="url(#oro)" stroke="#6f4708" stroke-width=".5"/>`,
};
void cast;
