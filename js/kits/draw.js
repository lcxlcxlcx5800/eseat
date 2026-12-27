// 做行头用的几样小工具
export const D = (g, d, fill, w, ink) => {
  const p = new Path2D(d);
  if (fill) ((g.fillStyle = fill), g.fill(p));
  if (w) ((g.strokeStyle = ink), (g.lineWidth = w), g.stroke(p));
  return p;
};
export const dot = (g, x, y, r, fill, w, ink) => {
  g.beginPath();
  g.arc(x, y, r, 0, 6.2832);
  if (fill) ((g.fillStyle = fill), g.fill());
  if (w) ((g.strokeStyle = ink), (g.lineWidth = w), g.stroke());
};
export const line = (g, w, ink, ...p) => {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = ink;
  g.lineWidth = w;
  g.stroke();
};
// 从上到下的一道渐变
export const fall = (g, y0, y1, ...c) => {
  const G = g.createLinearGradient(0, y0, 0, y1);
  c.forEach((q, i) => G.addColorStop(i / (c.length - 1), q));
  return G;
};
export const cast = (g, k, f, a = 0.5) => {
  // 带一点影子
  g.shadowColor = `rgba(10,14,34,${a})`;
  g.shadowBlur = 3.4 * k;
  g.shadowOffsetY = 1.2 * k;
  f();
  g.shadowColor = 'transparent';
};
export const heart = (x, y, r) =>
  `M${x} ${y + r * 0.95}C${x - r * 0.55} ${y + r * 0.45} ${x - r * 1.02} ${y + r * 0.1} ${x - r} ${y - r * 0.32}C${x - r * 0.97} ${y - r * 0.86} ${x - r * 0.28} ${y - r * 0.96} ${x} ${y - r * 0.42}C${x + r * 0.28} ${y - r * 0.96} ${x + r * 0.97} ${y - r * 0.86} ${x + r} ${y - r * 0.32}C${x + r * 1.02} ${y + r * 0.1} ${x + r * 0.55} ${y + r * 0.45} ${x} ${y + r * 0.95}Z`;
// 八角星：塞尔布毛衣上的那种
export const star8 = (x, y, r, k = 0.76) =>
  'M' +
  [...Array(16)]
    .map((_, i) => {
      const a = (i * Math.PI) / 8,
        q = i % 2 ? r * k : r;
      return `${(x + Math.sin(a) * q).toFixed(2)} ${(y - Math.cos(a) * q).toFixed(2)}`;
    })
    .join('L') +
  'Z';
// CSS变量里常用的一套：一张纸、一根杆、一个框
export const wares = (o) => {
  const V = {};
  for (const k in o) V['--' + k] = o[k];
  return V;
};
