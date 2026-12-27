// 一扇窗，四种纸：夜里是磁青纸上的泥金，破晓和入暮是金笺，白天是宣纸水墨，中间那一刻是黛紫。
// T天顶 M天中 H天际 C霞 G光晕 | fS fL远山 hS hL近丘 gS gL地 W水 V水纹 | iS iL屋舍与积雪 | aS aL花叶 | ld ll线(金或墨) | F雾 L灯 O日月 R朱 S雪点金屑
export const KEYS = [
  'T',
  'M',
  'H',
  'C',
  'G',
  'fS',
  'fL',
  'hS',
  'hL',
  'gS',
  'gL',
  'W',
  'V',
  'iS',
  'iL',
  'aS',
  'aL',
  'ld',
  'll',
  'F',
  'L',
  'O',
  'R',
  'S',
];
const o = (s) =>
  Object.fromEntries(
    s
      .trim()
      .split(/\s+/)
      .map((x) => {
        const [k, v] = x.split(':');
        return [k, '#' + v];
      }),
  );
const BASE = {
  night: o(
    'T:070f24 M:0f2042 H:2a4a78 C:6d87ab G:e0bf80 fS:0c1a38 fL:3f5c88 hS:0a1630 hL:35517c gS:0f1f40 gL:2d4a78 W:0b1938 V:c9a765 iS:070f20 iL:93abc9 aS:7a3440 aL:d99a86 ld:a47e42 ll:f1d79c F:2f4d7b L:ffbe66 O:f4e2b2 R:c43e2b S:eaf0f8',
  ),
  blue: o(
    'T:1b2656 M:565a94 H:dfa99a C:c9a9bd G:f7d0a6 fS:343b70 fL:8f88b4 hS:1f2852 hL:6a6b9c gS:353e74 gL:a493b2 W:4c5088 V:f0cf9c iS:10183a iL:d2c9df aS:8c4152 aL:e9ab9c ld:b58d54 ll:f9e2b2 F:b59cb3 L:ffc673 O:f9ead0 R:cb4731 S:f4eff6',
  ),
  gold: o(
    'T:c79a4e M:dcb56c H:f2d99d C:f8e8bf G:fff0c6 fS:b98c58 fL:f2dbab hS:755c43 hL:dcb97f gS:c99f5c gL:eccf96 W:cfa964 V:7a5432 iS:5a4231 iL:fcf2dc aS:8f3a24 aL:cf6a48 ld:2e2019 ll:6d4a30 F:efd6a2 L:ffdd94 O:c8432c R:b42f1c S:fffaf0',
  ),
  day: o(
    'T:b9c1c4 M:d3d7d5 H:f0ede3 C:fbf9f3 G:ffffff fS:8b979c fL:efede5 hS:666f73 hL:ebe9e1 gS:e3e0d5 gL:f4f1e8 W:cbd3d2 V:4f5f68 iS:63666a iL:fcfbf6 aS:a8574a aL:e3a493 ld:17191d ll:4e5357 F:edeae0 L:ffd890 O:fdfbf3 R:b53826 S:ffffff',
  ),
};
const OVER = {
  winter: { day: o('T:98a5ad M:bcc5c9 H:e6e7e3') },
  spring: {
    night: o('T:0a0f26 M:1a2346 H:4b5480 fL:55608c hL:46547c gL:414f7a F:4a557f aS:8d4c66 aL:f2bcc8'),
    blue: o('aS:a65a74 aL:f7c8cf hL:7c789c'),
    gold: o('hS:6b6040 hL:d0b878 gS:bf9c56 gL:ecd292 aS:b8566a aL:f9d3cd'),
    day: o(
      'T:c9d3d3 M:dfe3dc H:f4f0e4 fS:869fa2 fL:e9ebe1 hS:5f7f6c hL:d5ddc4 gS:d3d8bd gL:ebebd9 W:c3d3cd aS:c9737f aL:f7d9d8',
    ),
  },
  summer: {
    night: o(
      'T:031018 M:07222f H:215863 C:5f938f fS:061c28 fL:2f646c hS:04161c hL:25565a gS:07242c gL:1f545c W:05202b F:235a64 aS:1f5a4a aL:86c49a',
    ),
    blue: o(
      'T:123150 M:4a7796 H:efb891 fS:2c5673 fL:86a0ac hS:123c46 hL:5a8887 gS:215560 gL:95a49a W:3d6c80 F:b3aa9c aS:2f6a58 aL:9ecb96',
    ),
    gold: o(
      'T:bb9846 M:dab765 H:f4dd9f hS:3f6a4c hL:bfbd78 gS:a89a50 gL:e8d28c fS:7c8c70 fL:e8dcae aS:3f7a4a aL:a7b75e',
    ),
    day: o(
      'T:c7c9ae M:ddd7bb H:efe6cb C:faf4e2 fS:4c909b fL:dfe0c6 hS:1f7468 hL:b7cd9c gS:c9cf9e gL:e9e2c4 W:a9c8bf V:2f6f74 F:ebe3c9 iS:6a6253 aS:2f7d58 aL:8fbf74',
    ),
  },
  autumn: {
    night: o(
      'T:0d0c22 M:221e42 H:584c76 C:8f7f9c fS:171433 fL:574e7c hS:120f28 hL:4d4468 gS:1d1938 gL:4b426a W:161331 F:51476f aS:8f3a26 aL:ea7a4a',
    ),
    blue: o('T:252352 M:7d6290 H:f0a878 hL:8a6f88 gL:b8909a aS:a34528 aL:f29a62'),
    gold: o('hS:7a4a2c hL:e0a765 gS:c4863f gL:edc27e aS:a8391d aL:e4733c'),
    day: o(
      'T:cdc9bd M:e0dac9 H:f3ead4 fS:a1917f fL:efe5d2 hS:9c6240 hL:e8c79b gS:dcc79c gL:f0e4c6 aS:b0401f aL:e88349',
    ),
  },
};
const P = {
  winter: { night: 0, blue: 0, gold: 0, day: 0 },
  spring: { night: 0, blue: 0, gold: 0, day: 0 },
  summer: { night: 0, blue: 0, gold: 0, day: 0 },
  autumn: { night: 0, blue: 0, gold: 0, day: 0 },
};
const rgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
for (const s in P)
  for (const t in P[s])
    P[s][t] = KEYS.map((k) => {
      const v = (OVER[s]?.[t] || {})[k] || BASE[t][k];
      if (!v) throw new Error(`配色缺 ${t}.${k}`);
      return rgb(v);
    });
const ss = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// 太阳高度角 → 四个时辰之间平滑过渡
const span = (S, e) =>
    e < -5
      ? [S.night, S.blue, ss(-12, -5.5, e)]
      : e < 3.5
        ? [S.blue, S.gold, ss(-4.5, 2.8, e)]
        : [S.gold, S.day, ss(4, 19, e)],
  blend = ([a, b, k]) => a.map((c, i) => c.map((v, j) => v + (b[i][j] - v) * k));
export const palette = (season, e) => blend(span(P[season], e));
// 窗子所在的屋子：底、字、淡字、线、亮处、窗边
export const ROOM = ['room', 'ink', 'soft', 'line', 'hot', 'rim'],
  R = {
    night: ['#0a1122', '#e8d9b4', '#929db4', '#3d3b3b', '#f1d79c', '#c9a765'],
    blue: ['#282a4c', '#f3e6cf', '#b3aec6', '#5a5572', '#f9dca6', '#c9a77c'],
    gold: ['#ecdcb4', '#33251a', '#745d44', '#c3a878', '#a93220', '#a57c3a'],
    day: ['#efece3', '#23272c', '#5f666a', '#c6c3b8', '#b03626', '#8d938f'],
  };
const own = new Map(); // 别的线自己的屋子
export const room = (e, r = R) => {
  if (!own.has(r)) own.set(r, Object.fromEntries(Object.entries(r).map(([t, c]) => [t, c.map(rgb)])));
  return blend(span(own.get(r), e));
};
export const flat = (p) => {
  const o = new Float32Array(p.length * 3);
  p.forEach((c, i) => o.set(c, i * 3));
  return o;
};
export const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',')},${a})`;
