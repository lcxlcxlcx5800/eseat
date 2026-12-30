// 七条线。日本那条写在scene.js里；别的各有一份画法（js/lines/）、一份行头（js/kits/）和一份素材（art/）。
// paper：它的票是什么颜色的纸，还没印上画的时候先露着
export const LINES = [
  {
    id: 'fuji',
    name: '日本',
    mark: '日',
    route: '富士山下',
    art: '泥金水墨',
    say: '夜里磁青纸描金，早晚金笺勾墨，白天是宣纸上的水墨。',
    eye: 50,
    paper: { night: '#122244', gold: '#dcb871', day: '#edeae0' },
  },
  {
    id: 'china',
    name: '中国',
    mark: '中',
    route: '合福高铁',
    art: '新安山水',
    say: '几笔干墨勾出山，天和水都空着。夜里有人举着鱼灯沿江走。',
    eye: 66,
    paper: { night: '#1c323e', gold: '#e9d6b5', day: '#eee9dc' },
  },
  {
    id: 'swiss',
    name: '瑞士',
    mark: '瑞',
    route: '冰川快车',
    art: '石版海报',
    say: '大块平涂，过渡是石头上磨出来的砂目。太阳先照亮马特洪峰。',
    eye: 46,
    paper: { night: '#18316a', gold: '#f4d7a4', day: '#f2eddc' },
  },
  {
    id: 'norway',
    name: '挪威',
    mark: '挪',
    route: '奥福滕线',
    art: '木刻版画',
    say: '一刀一道光，极光也是刻出来的。红木屋站在峡湾边上。',
    eye: 63,
    paper: { night: '#1b2e48', gold: '#dfa575', day: '#e7d5b2' },
  },
  {
    id: 'france',
    name: '法国',
    mark: '法',
    route: '普罗旺斯',
    art: '厚涂油画',
    say: '一笔压着一笔，麦田烫手，夜里的星会转。',
    eye: 44,
    paper: { night: '#26387b', gold: '#eabd55', day: '#e9e5ce' },
  },
  {
    id: 'portugal',
    name: '葡萄牙',
    mark: '葡',
    route: '杜罗河线',
    art: '手绘花砖',
    say: '整片河谷烧在一块块瓷砖上，运酒的帆船从铁桥底下过。',
    eye: 66,
    paper: { night: '#1e4193', gold: '#faebbd', day: '#f5f6f8' },
  },
  {
    id: 'usa',
    name: '美国',
    mark: '美',
    route: '加州微风号',
    art: '丝网海报',
    say: '几层平色叠出一道峡谷，太阳是一圈一圈印上去的。',
    eye: 34,
    paper: { night: '#1b3a57', gold: '#edbc69', day: '#efe2c0' },
  },
];
export const lineAt = (id) => LINES.find((l) => l.id === id) || LINES[0];
// 每天换一国的时候，今天轮到哪一条
export const today = (t = new Date()) => LINES[Math.floor((t - t.getTimezoneOffset() * 6e4) / 864e5) % LINES.length].id;
// 画法用到了才去取
const got = new Map();
export async function lineOf(id) {
  const { id: k } = lineAt(id);
  if (k === 'fuji') return null;
  if (!got.has(k))
    got.set(
      k,
      Promise.all([import(`./${k}.js`), import(`../kits/${k}.js`)]).then(([a, b]) => ({
        ...a.default,
        kit: b.default,
      })),
    );
  try {
    return await got.get(k);
  } catch (e) {
    got.delete(k);
    console.warn('这条线没取到', k, e);
    return null;
  }
}
