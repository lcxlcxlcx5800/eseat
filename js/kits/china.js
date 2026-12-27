// 中国：唐锦的帘子，联珠圈里开宝相花；坠一只檐角的铜铎。名签是一面小幡，印是朱文方印
import { D, dot, line, fall, cast, wares } from './draw.js';
const RED = '#a5392a',
  INK = '#2b1c16',
  GOLD = '#d2a349';
export default {
  id: 'china',
  cord: '#a5392a',
  css: wares({
    zhu: '#a5392a',
    cloth: 'url(art/china/cloth.webp)',
    cw1: '176px',
    cw2: '124px',
    band: 'url(art/china/band.webp)',
    bh1: '60px',
    bh2: '0px',
    bh3: '40px',
    hem0: 'linear-gradient(#f3dc98, #c9973b 50%, #7d5420)',
    hemh: '4px',
    cord2: '#a5392a',
    pa: 'linear-gradient(#ecd8a8, #dcc088)',
    'pa-in': '#a5392a',
    'pa-edge': '#d8ab4f',
    'pa-ink': '#2b1c16',
    gan: 'linear-gradient(#cf5a3e, #98301f 48%, #54150f)',
    tou: 'linear-gradient(#f8e3a4, #cf9f45 50%, #7a511c)',
    'tou-w': '13px',
    'tou-h': '20px',
    'tou-r': '3px 3px 3px 3px / 7px 7px 7px 7px',
    rope: '#c9973b',
    fr1: '#d8ab4f',
    fr2: '#1f3f6b',
    fr3: '#d8ab4f',
    shi: '#e6cf9f',
    'shi-ink': '#2b1c16',
    'shi-when': '#97301f',
    'shi-trail': '#6d5228',
    'shi-line': 'rgba(151,48,31,.5)',
    'shi-pen': '#1f4a78',
    'shi-ph': '#8d6f3f',
    rod: 'linear-gradient(90deg, #4a120c, #c4513a 30%, #8c2b1c 62%, #38100a)',
    rodcap: 'linear-gradient(#f8e3a4, #94681f)',
  }),
  scroll: {
    night: {
      pap: 'url(art/china/p_night.webp)',
      pc: '#efdcae',
      pl: 'rgba(216,171,79,.5)',
      mt: '#4f1712',
      mt2: '#7f2a20',
      hc: '#dcb478',
      hh: '#fbe9ba',
    },
    gold: {
      pap: 'url(art/china/p_gold.webp)',
      pc: '#2a120d',
      pl: 'rgba(60,20,12,.5)',
      mt: '#1a3a5e',
      mt2: '#2f5f92',
      hc: '#c4d5df',
      hh: '#fff',
    },
    day: {
      pap: 'url(art/china/p_day.webp)',
      pc: '#2b1c16',
      pl: 'rgba(120,48,30,.48)',
      mt: '#1b4c48',
      mt2: '#2f7568',
      hc: '#c5dccb',
      hh: '#fff',
    },
  },
  room: {
    night: ['#10203a', '#f0dcaa', '#98a6b4', '#354a62', '#f3cf79', '#c79a45'],
    blue: ['#33375c', '#f4e3c6', '#b6b0c6', '#5e5d80', '#f6cd8a', '#c78f5c'],
    gold: ['#d99a68', '#2d140e', '#6b3a26', '#b87246', '#7d1f14', '#8c4a22'],
    day: ['#e6d0a6', '#2b1c16', '#6d5538', '#c5aa79', '#9c2f1f', '#a37a3c'],
  },
  // 题跋和说明里的话
  words: {
    peak: '九层楼',
    sea: '渡莲池',
    day: ['见飞天', '身'],
    night: ['天雨花', '回'],
    stop: ['祁连雪下的', '杏花边上的', '白杨树下的', '胡杨黄了的'],
    ten: {
      sea: ['莲池', '莲池宝船', '它去查网页，窗外就开到了莲池边。'],
      commit: ['散花', '天女散花', '提交代码，满天就落花。'],
      fuji: ['千窟', '莫高千窟', '一口气跑满40分钟，九层楼和千窟自己会出来。'],
      crane: ['叩窗', '飞天叩窗', '远处的飞天是别的会话。哪一位有事，就捧着名签飞到窗边。'],
      arrive: ['候人', '行僧候人', '跑完了，停在以它命名的小站，行脚僧带着老虎等你。'],
    },
    fly: '飞天',
  },
  mild: true, // 这条线不下雪，下的是花
  // 名签：一面幡。三角的幡头，麻纸的幡身，底下三条飘带
  slip: {
    w: [24, 38],
    head: 22,
    foot: [8, 22],
    long: 74,
    mark: 15.6,
    from: '#97301f',
    ink: INK,
    seal: 14.2,
    lift: 5,
    paper(g, { x, w, h, cx, top, k, R }) {
      const b = top + h - 1,
        a = top + 9.4;
      // 飘带
      const n = 3,
        u = w / n,
        C = ['#2f7d68', '#27598f', '#a5392a'];
      cast(g, k, () => {
        for (let i = 0; i < n; i++) {
          const X = x + i * u,
            s = i - 1;
          D(
            g,
            `M${X + 0.7} ${b - 2}H${X + u - 0.7}C${X + u + s * 0.8} ${b + 3} ${X + u - 1 + s * 1.6} ${b + 5} ${X + u - 0.6 + s * 1.4} ${b + 9.6}L${X + u / 2 + s * 1.4} ${b + 7.4}L${X + 0.6 + s * 1.4} ${b + 9.6}C${X - 1 + s * 1.6} ${b + 5} ${X + s * 0.8} ${b + 3} ${X + 0.7} ${b - 2}Z`,
            C[i],
            0.5,
            INK,
          );
          line(g, 0.5, '#f3e8cf', [X + 1.4, b + 1.6], [X + u - 1.4, b + 1.6]);
        }
        D(g, `M${x} ${a - 1}H${x + w}V${b}H${x}Z`, fall(g, a, b, '#efdcae', '#e6cf9c', '#d8bd84'));
      });
      g.save();
      g.beginPath();
      g.rect(x, a - 1, w, b - a + 1);
      g.clip();
      for (let i = 0; i < 26; i++) {
        const X = x + R() * w,
          Y = a + R() * (b - a),
          t = R() * 3.1;
        line(
          g,
          0.3,
          `rgba(${120 + R() * 60},${84 + R() * 40},40,.4)`,
          [X, Y],
          [X + Math.cos(t) * 2.6, Y + Math.sin(t) * 2.6],
        );
      }
      g.restore();
      D(g, `M${x + 0.9} ${a}H${x + w - 0.9}V${b - 0.9}H${x + 0.9}Z`, null, 1.8, RED);
      D(g, `M${x + 2.3} ${a}V${b - 2.3}H${x + w - 2.3}V${a}`, null, 0.45, GOLD);
      // 幡头
      const y0 = top - 2.6,
        T = (i) => `M${cx} ${y0 + i * 1.5}L${x + w + 1.6 - i * 1.9} ${a + 0.4 - i * 0.7}H${x - 1.6 + i * 1.9}Z`;
      D(g, T(0), GOLD, 0.6, INK);
      D(g, T(1), RED);
      D(g, T(2.1), '#1d4a78');
      const f = Math.min(3.3, w * 0.13);
      for (const q of [-1, 1])
        D(
          g,
          `M${cx} ${a - 1.4}C${cx + q * f * 0.7} ${a - 1.6} ${cx + q * f * 1.7} ${a - 2.4} ${cx + q * f * 1.6} ${a - 3.6}C${cx + q * f * 0.9} ${a - 3.8} ${cx + q * f * 0.4} ${a - 3} ${cx} ${a - 1.4}Z`,
          '#e9b795',
          0.3,
          INK,
        );
      D(
        g,
        `M${cx} ${a - 1.2}C${cx - f * 0.8} ${a - 2.6} ${cx - f * 0.6} ${a - 4.6} ${cx} ${a - 6}C${cx + f * 0.6} ${a - 4.6} ${cx + f * 0.8} ${a - 2.6} ${cx} ${a - 1.2}Z`,
        '#f3e8cf',
        0.3,
        INK,
      );
      line(g, 1.1, RED, [cx, 0], [cx, y0 + 0.6]);
      dot(g, cx, y0 + 0.2, 1.3, GOLD, 0.4, INK);
    },
  },
  seal(g, x, y, a, h = a) {
    g.fillStyle = RED;
    g.beginPath();
    g.roundRect(x, y, a, h, a * 0.09);
    g.fill();
    g.strokeStyle = '#f6e6c4';
    g.lineWidth = a * 0.042;
    g.beginPath();
    g.roundRect(x + a * 0.085, y + a * 0.085, a * 0.83, h - a * 0.17, a * 0.05);
    g.stroke();
  },
  sealInk: '#f8ead0',
  sealFont: 0.66,
  // 纸上：染过的黄麻纸，看得见一根根麻
  sheet: {
    bg: ['#ecd8aa', '#e4cc99', '#d6b981'],
    ink: INK,
    when: '#97301f',
    trail: '#6d5228',
    fleck(g, W, H, R) {
      for (let i = 0; i < 7; i++) {
        const X = R() * W,
          Y = R() * H,
          r = 40 + R() * 90,
          G = g.createRadialGradient(X, Y, 0, X, Y, r);
        G.addColorStop(0, `rgba(150,104,50,${0.05 + R() * 0.09})`);
        G.addColorStop(1, 'rgba(150,104,50,0)');
        g.fillStyle = G;
        g.fillRect(0, 0, W, H);
      }
      for (let i = 0; i < 190; i++) {
        const X = R() * W,
          Y = R() * H,
          t = R() * 6.3,
          l = 6 + R() * 20;
        g.beginPath();
        g.moveTo(X, Y);
        g.quadraticCurveTo(
          X + Math.cos(t) * l * 0.6 + R() * 5,
          Y + Math.sin(t) * l * 0.6,
          X + Math.cos(t + 0.4) * l,
          Y + Math.sin(t + 0.4) * l,
        );
        g.strokeStyle = i % 3 ? `rgba(120,80,36,${0.1 + R() * 0.2})` : `rgba(250,236,200,${0.2 + R() * 0.3})`;
        g.lineWidth = 0.6 + R() * 1.1;
        g.stroke();
      }
      // 朱丝栏
      g.strokeStyle = 'rgba(165,57,42,.6)';
      g.lineWidth = 2.2;
      g.strokeRect(9, 9, W - 18, H - 18);
      g.lineWidth = 0.9;
      g.strokeRect(14, 14, W - 28, H - 28);
    },
  },
  mount: { tile: 92, frame: ['#d8ab4f', '#1f3f6b', '#d8ab4f'] },
  rods: ['#4a120c', '#c4513a', '#8c2b1c', '#38100a', '#f8e3a4', '#94681f'],
  // 檐角的铜铎，底下一片叶子似的风摆
  tassel: `<defs><linearGradient id="duo" x1="0" x2="1"><stop offset="0" stop-color="#2f5a4a"/><stop offset=".3" stop-color="#9cc7a4"/><stop offset=".55" stop-color="#5b957b"/><stop offset="1" stop-color="#1e4238"/></linearGradient></defs>
    <path d="M9 -60V8" stroke="#a5392a" stroke-width="1.5"/><circle cx="9" cy="8.6" r="2.5" fill="none" stroke="#c9973b" stroke-width="1.5"/>
    <path d="M9 30V37" stroke="#7d5420" stroke-width=".9"/>
    <path d="M5.4 12.2Q9 9.8 12.6 12.2L14 20C14.6 24.6 15.6 27.6 17.2 30.6Q13.4 28.4 9 28.4Q4.6 28.4 .8 30.6C2.4 27.6 3.4 24.6 4 20Z" fill="url(#duo)" stroke="#16302a" stroke-width=".8" stroke-linejoin="round"/>
    <path d="M4.5 16.2Q9 14.6 13.5 16.2L13.9 19Q9 17.4 4.1 19Z" fill="#e2b75c" stroke="#7d5420" stroke-width=".5"/><path d="M2.4 27.2Q9 24.2 15.6 27.2" fill="none" stroke="#e2b75c" stroke-width="1"/>
    ${[6, 9, 12].map((a) => `<circle cx="${a}" cy="22.2" r="1" fill="#e2b75c" stroke="#7d5420" stroke-width=".35"/>`).join('')}
    <path d="M9 34.6C12.6 37.4 13.4 41.6 9 48.4C4.6 41.6 5.4 37.4 9 34.6Z" fill="#c9502f" stroke="#5c1a10" stroke-width=".7"/><path d="M9 37.4C10.8 39.4 11 41.6 9 45C7 41.6 7.2 39.4 9 37.4Z" fill="#f3e0a6"/>`,
};
