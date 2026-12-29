// 中国：文房四宝都产在这条线上。立轴是泾县的宣纸，名签是一锭徽墨，隧道里是歙砚，帘绳上坠着一支宣笔。
// 帘子是竹帘，帘脚画着山水；印是随形的石头章，边角磕掉了几处
import { D, dot, line, cast, wares } from './draw.js';
const RED = '#b5371f',
  INK = '#22292c',
  GOLD = '#e6c98a';
// 随形章：一块石头本来的样子，照着边勾一圈
const PEBBLE = [
    [0.5, 0.0], [0.71, 0.02], [0.88, 0.1], [0.97, 0.27], [1.0, 0.5], [0.96, 0.74], [0.86, 0.91], [0.67, 0.985],
    [0.46, 1.0], [0.26, 0.97], [0.1, 0.87], [0.02, 0.69], [0.0, 0.46], [0.045, 0.23], [0.16, 0.08], [0.33, 0.015],
  ], // prettier-ignore
  pebble = (x, y, a, h, k = 0) =>
    PEBBLE.map(([u, v]) => [
      x + a * (0.5 + (u - 0.5) * (1 - 2 * k)),
      y + h * (0.5 + (v - 0.5) * (1 - (2 * k * a) / h)),
    ]),
  smooth = (P) => {
    let d = '';
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      d += i ? `Q${p[0]} ${p[1]} ${m[0]} ${m[1]}` : `M${m[0]} ${m[1]}`;
    });
    const p = P[0],
      q = P[1];
    return `${d}Q${p[0]} ${p[1]} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}Z`;
  };
export default {
  id: 'china',
  cord: '#a8351f',
  // 圈选用的笔：蘸足了朱砂，厚，少飞白
  brush: { color: RED, night: '#ff7350', w: 3.5, dry: 0.4, head: 0.62, vary: 0.62, fade: 0.12, hair: 14 },
  css: wares({
    zhu: RED,
    cloth: 'url(art/china/cloth.webp)',
    cw1: '176px',
    cw2: '115.1px',
    band: 'url(art/china/band.webp)',
    bh1: '104px',
    bh2: '0px',
    bh3: '68px',
    foot: '66px',
    // 竹帘不打褶：光从篾缝里透进来，中间亮，四边暗
    fold: 'radial-gradient(62% 84% at 60% 36%, rgba(255,246,218,.40), rgba(255,240,206,.14) 52%, rgba(74,52,24,.20) 100%)',
    fold2: 'linear-gradient(transparent, transparent)',
    'fold-n':
      'radial-gradient(46% 74% at 52% 40%, rgba(255,196,112,.26), transparent 80%), linear-gradient(rgba(38,27,18,.46), rgba(38,27,18,.46))',
    'fold2-n':
      'linear-gradient(rgba(38,27,18,0), rgba(38,27,18,.176) 5.2%, rgba(38,27,18,.3) 7.9%, rgba(38,27,18,.39) 10.7%, rgba(38,27,18,.46) 15.9%)',
    hem0: 'linear-gradient(#a98d5e, #6d5433 45%, #34260f)',
    hemh: '7.4px',
    cord2: '#a8351f',
    pa: 'linear-gradient(#fbf8ef, #ece5d3)',
    'pa-in': '#fbf8ef',
    'pa-edge': '#b5371f',
    'pa-ink': INK,
    gan: 'linear-gradient(#8b6d44, #4a3720 46%, #1f150a)',
    tou: 'linear-gradient(90deg, #a9c4b8, #eef4ee 40%, #8fb0a3)',
    'tou-w': '12px',
    'tou-h': '19px',
    'tou-r': '5px / 8px',
    rope: '#8fa9a6',
    fr1: '#9db3b2',
    fr2: '#efe9da',
    fr3: '#9db3b2',
    shi: '#f5f1e5',
    'shi-ink': INK,
    'shi-when': '#a8321d',
    'shi-trail': '#666d6a',
    'shi-line': 'rgba(70,104,112,.42)',
    'shi-pen': '#205272',
    'shi-ph': '#6a6e66',
    rod: 'linear-gradient(90deg, #1f150a, #8b6d44 30%, #4a3720 62%, #171007)',
    rodcap: 'linear-gradient(90deg, #a9c4b8, #eef4ee 40%, #8fb0a3)',
  }),
  scroll: {
    night: {
      pap: 'url(art/china/p_night.webp)',
      pc: '#e2e9e4',
      pl: 'rgba(168,196,200,.40)',
      mt: '#14252e',
      mt2: '#2c4855',
      hc: '#9fb9be',
      hh: '#f4f1e2',
    },
    gold: {
      pap: 'url(art/china/p_gold.webp)',
      pc: '#2a2022',
      pl: 'rgba(92,60,38,.40)',
      mt: '#5d7f7d',
      mt2: '#8daaa3',
      hc: '#e7f0ea',
      hh: '#fff',
    },
    day: {
      pap: 'url(art/china/p_day.webp)',
      pc: INK,
      pl: 'rgba(64,92,98,.36)',
      mt: '#6c8d94',
      mt2: '#9db6b7',
      hc: '#edf3f0',
      hh: '#fff',
    },
  },
  room: {
    night: ['#0f1f2a', '#e2e9e4', '#94aab0', '#304a57', '#f3c67e', '#c9904f'],
    blue: ['#434f62', '#f1ede1', '#bcc0ca', '#667086', '#f6cb8e', '#cb935f'],
    gold: ['#e8c8a1', '#2a2022', '#6e5147', '#c9a07b', '#a5311c', '#8a5b3b'],
    day: ['#ece6d7', '#22292c', '#5e6663', '#c5c5b7', '#a8321d', '#7b8f8d'],
  },
  // 题跋和说明里的话
  words: {
    peak: '黄山',
    sea: '渡江',
    day: ['见鱼灯', '尾'],
    night: ['放鱼灯', '回'],
    stop: ['蜡梅边上的', '菜花黄了的', '荷塘边上的', '晒秋时节的'],
    // 停下来的时候题在天上的诗：到站、有事问你、出错，各有各的两句；横卷上另题两句
    poem: {
      wait: ['牧童归去横牛背', '短笛无腔信口吹'],
      ask: ['借问酒家何处有', '牧童遥指杏花村'],
      err: ['行到水穷处', '坐看云起时'],
      run: ['人行明镜中', '鸟度屏风里'],
      idle: ['相看两不厌', '只有敬亭山'],
      juan: ['两岸猿声啼不住', '轻舟已过万重山'],
    },
    ten: {
      sea: ['江渡', '一江烟渡', '它去查网页，窗外就漫成一片江。'],
      commit: ['鱼灯', '鱼灯上天', '提交代码，江里就游起一群鱼灯，绕个弯，往天上去。'],
      fuji: ['黄山', '云开黄山', '一口气跑满40分钟，云散开，黄山自己会出来。'],
      crane: ['叩窗', '鱼灯叩窗', '远处的鱼灯是别的会话。哪一尾有事，就衔着名签游到窗边。'],
      arrive: ['候人', '牧童候人', '跑完了，停在以它命名的小站，牧童骑着水牛等你。'],
    },
    fly: '鱼灯',
  },
  mild: { winter: { cover: 1, snow: 0.2 }, spring: 0.36, summer: 0, autumn: 0.26 }, // 冬天总在下小雪，春天落杏花，秋天落红叶
  // 名签：一锭徽墨。乌黑的墨身，金线一圈，字也是填的金；墨头一轮圆光
  slip: {
    w: [24, 38],
    head: 25,
    foot: [13, 24.5],
    long: 74,
    mark: 13.6,
    from: '#f2dca6',
    ink: GOLD,
    seal: 14.6,
    lift: 5.2,
    paper(g, { x, w, h, cx, top, k, need, from }) {
      const b = top + h - 1,
        r = x + w,
        body = (i) =>
          `M${x + i} ${top + 5.4 + i * 0.4}Q${x + i + 0.4} ${top + i + 1.6} ${x + i + 5} ${top + i + 0.9}Q${cx} ${top + i - 1.6} ${r - i - 5} ${top + i + 0.9}Q${r - i - 0.4} ${top + i + 1.6} ${r - i} ${top + 5.4 + i * 0.4}V${b - i - 2.4}Q${r - i} ${b - i} ${r - i - 2.6} ${b - i}H${x + i + 2.6}Q${x + i} ${b - i} ${x + i} ${b - i - 2.4}Z`,
        G = g.createLinearGradient(x, 0, r, 0),
        A = g.createLinearGradient(x, top, r, b);
      [
        [0, '#4b555a'],
        [0.07, '#2b3236'],
        [0.3, '#1b2124'],
        [0.62, '#23292d'],
        [0.9, '#121618'],
        [1, '#070909'],
      ].forEach((q) => G.addColorStop(...q));
      [
        [0, '#f6e3b0'],
        [0.35, '#c79a4a'],
        [0.55, '#ecd08c'],
        [1, '#a87a34'],
      ].forEach((q) => A.addColorStop(...q));
      cast(g, k, () => D(g, body(0), G), 0.55);
      D(g, body(0.35), null, 0.5, 'rgba(255,255,255,.10)');
      D(g, body(2.4), null, 0.75, A);
      D(g, body(3.7), null, 0.3, A);
      // 圆光
      dot(g, cx, top + 13.4, 6.7, '#14191b', 0.8, A);
      // 没有来历的（“请勿打扰”）：里头填一弯月亮
      if (!from) {
        const y = top + 13.4;
        D(g, `M${cx - 0.4} ${y - 4.3}A4.3 4.3 0 1 1 ${cx - 4.1} ${y + 1.5}A3.5 3.5 0 1 0 ${cx - 0.4} ${y - 4.3}Z`, A);
      }
      // 墨脚：三叠小山
      if (!need) {
        const y = b - 4.3,
          u = Math.min(5.6, w * 0.19);
        for (const [q, s] of [
          [-0.86, 0.72],
          [0.9, 0.64],
          [0, 1],
        ])
          D(
            g,
            `M${cx + q * u - u * s} ${y}Q${cx + q * u - u * s * 0.4} ${y - 0.6} ${cx + q * u} ${y - 4.4 * s}Q${cx + q * u + u * s * 0.4} ${y - 0.6} ${cx + q * u + u * s} ${y}Z`,
            '#1d2427',
            0.5,
            A,
          );
      }
      line(g, 1.1, '#a8351f', [cx, 0], [cx, top - 0.4]);
      dot(g, cx, top + 0.9, 1.5, '#14191b', 0.6, A);
    },
  },
  seal(g, x, y, a, h = a) {
    // 磕掉的几处先挖出来，再盖
    const c = new Path2D();
    c.rect(x - a, y - a, a * 3, h + a * 2);
    for (const [u, v, r] of [
      [0.99, 0.36, 0.05],
      [0.15, 0.965, 0.055],
      [0.02, 0.3, 0.036],
      [0.8, 0.02, 0.038],
      [0.62, 0.995, 0.03],
    ])
      (c.moveTo(x + a * (u + r), y + h * v), c.arc(x + a * u, y + h * v, a * r, 0, 7));
    g.save();
    g.clip(c, 'evenodd');
    D(g, smooth(pebble(x, y, a, h)), RED);
    D(g, smooth(pebble(x, y, a, h, 0.082)), null, a * 0.04, '#f7e7d6');
    g.restore();
  },
  sealInk: '#fbeedd',
  sealFont: 0.64,
  // 信笺：宣纸，纸脚淡淡印着一带远山
  sheet: {
    bg: ['#f8f5ea', '#f2ecdd', '#e7e0cd'],
    ink: INK,
    when: '#a8321d',
    trail: '#6b726f',
    fleck(g, W, H, R) {
      for (let x = 3; x < W; x += 7) line(g, 0.6, `rgba(120,116,96,${0.03 + R() * 0.04})`, [x, 0], [x, H]);
      const Z = Math.min(H, 430), // 摆全文的时候纸长了，山还是那么高，不往字里长
        hill = (y0, A, c, a) => {
          const p = new Path2D();
          p.moveTo(0, H);
          for (let x = 0; x <= W; x += 6) {
            let y = 0;
            for (const [u, w, h] of A) {
              const t = Math.abs(x / W - u) / w;
              if (t < 1) y = Math.max(y, h * (1 - t ** 1.6) ** 1.3);
            }
            p.lineTo(x, y0 - y * Z);
          }
          p.lineTo(W, H);
          const G = g.createLinearGradient(0, y0 - 0.3 * Z, 0, y0 + 0.02 * Z);
          G.addColorStop(0, `rgba(${c},${a})`);
          G.addColorStop(1, `rgba(${c},0)`);
          ((g.fillStyle = G), g.fill(p));
        };
      hill(H * 0.98, [[0.16, 0.26, 0.2], [0.62, 0.3, 0.27], [0.95, 0.2, 0.16]], '52,112,150', 0.3); // prettier-ignore
      hill(H, [[0.02, 0.26, 0.13], [0.38, 0.28, 0.17], [0.82, 0.3, 0.19]], '66,138,120', 0.32); // prettier-ignore
      for (let i = 0; i < 90; i++) {
        const X = R() * W,
          Y = R() * H,
          t = R() * 6.3,
          l = 8 + R() * 26;
        g.beginPath();
        g.moveTo(X, Y);
        g.quadraticCurveTo(
          X + Math.cos(t) * l * 0.6 + R() * 6,
          Y + Math.sin(t) * l * 0.6,
          X + Math.cos(t + 0.4) * l,
          Y + Math.sin(t + 0.4) * l,
        );
        g.strokeStyle = i % 3 ? `rgba(255,253,246,${0.35 + R() * 0.4})` : `rgba(128,120,96,${0.08 + R() * 0.14})`;
        g.lineWidth = 0.6 + R() * 0.9;
        g.stroke();
      }
      g.strokeStyle = 'rgba(96,128,132,.42)';
      g.lineWidth = 1.1;
      g.strokeRect(11, 11, W - 22, H - 22);
    },
  },
  mount: { tile: 110, frame: ['#9db3b2', '#efe9da', '#9db3b2'] },
  rods: ['#1f150a', '#8b6d44', '#4a3720', '#171007', '#eef4ee', '#8fb0a3'],
  lamp: [73, 245], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
  // 倒挂着的一支宣笔：斑竹的杆，兼毫的笔头，刚蘸过墨
  tassel: `<defs><linearGradient id="zhuGan" x1="0" x2="1"><stop offset="0" stop-color="#6f5530"/><stop offset=".32" stop-color="#e3cd97"/><stop offset=".62" stop-color="#b99a60"/><stop offset="1" stop-color="#5a4322"/></linearGradient><linearGradient id="haoTou" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6d2"/><stop offset=".34" stop-color="#b9a98c"/><stop offset=".62" stop-color="#3a3d3e"/><stop offset="1" stop-color="#0f1315"/></linearGradient></defs>
    <path d="M9 -60V6.4" stroke="#a8351f" stroke-width="1.5"/><circle cx="9" cy="8.4" r="2.4" fill="none" stroke="#a8351f" stroke-width="1.3"/>
    <path d="M6.9 10.6Q9 9.2 11.1 10.6L11.3 13H6.7Z" fill="#eef4ee" stroke="#6f8f85" stroke-width=".5"/>
    <path d="M7 13H11L11.3 33.4H6.7Z" fill="url(#zhuGan)" stroke="#3c2b12" stroke-width=".55"/>
    ${[
      [8.2, 16.6, 0.7],
      [10.1, 19.4, 0.55],
      [7.9, 22.2, 0.5],
      [9.6, 25, 0.75],
      [8.3, 28.6, 0.6],
      [10.2, 30.6, 0.45],
    ]
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.35}" fill="#5b3a1c" opacity=".62"/>`)
      .join('')}
    <path d="M6.3 33H11.7L12 37H6Z" fill="#22292c" stroke="#0d1011" stroke-width=".5"/><path d="M6.2 34.6H11.8" stroke="#d9b878" stroke-width=".7"/>
    <path d="M6.2 37H11.8C13.4 40.4 12.8 45 9.2 52.4C5.2 45.2 4.6 40.4 6.2 37Z" fill="url(#haoTou)" stroke="#171b1d" stroke-width=".55"/><path d="M8.2 38.2C7.4 42 7.8 45.6 8.8 49M10 38.2C10.6 42 10.2 45.4 9.5 48.4" fill="none" stroke="#fbf6ea" stroke-width=".4" opacity=".5"/>`,
};
