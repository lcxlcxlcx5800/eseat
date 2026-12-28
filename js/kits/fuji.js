// 日本那条线的行头：泥金纸签、红绳、朱印。帘子和立轴的料子写在index.html里，别的线在那上面改
export const gold = (g, W, H, R, n, a = 1) => {
  for (let i = 0; i < n; i++) {
    const v = R(),
      y = H * (v < 0.7 ? 1 - v * v * 0.5 : (1 - v) * 0.4),
      s = 1.1 + R() * R() * 5.4;
    g.fillStyle = `rgba(${186 + R() * 30},${142 + R() * 26},${66 + R() * 20},${(0.14 + R() * 0.38) * a})`;
    g.save();
    g.translate(R() * W, y);
    g.rotate(R() * 3);
    g.fillRect(-s / 2, -s / 2, s, s * (0.5 + R() * 0.7));
    g.restore();
  }
};
export default {
  id: '',
  cord: '#b5382a',
  // 圈选用的笔：朱墨，写到后头出飞白
  brush: { color: '#b8352a', night: '#ff6c50' },
  // 名签：head是第一个字离签头多远，foot是签尾留多少（不盖印、盖印），mark是来历那个字的高低
  slip: {
    w: [22, 36],
    head: 18,
    foot: [9, 20],
    mark: 11.2,
    from: '#8b6428',
    ink: '#221c1a',
    seal: 12.4,
    paper(g, { x, w, h, cx, top, R, k, two }) {
      const cut = 3.5,
        edge = (d) => {
          g.beginPath();
          g.moveTo(x + cut + d * 0.4, top + d);
          g.lineTo(x + w - cut - d * 0.4, top + d);
          g.lineTo(x + w - d, top + cut + d * 0.4);
          g.lineTo(x + w - d, top + h - d);
          g.lineTo(x + d, top + h - d);
          g.lineTo(x + d, top + cut + d * 0.4);
          g.closePath();
        };
      g.shadowColor = 'rgba(10,14,34,.5)';
      g.shadowBlur = 3.4 * k;
      g.shadowOffsetY = 1.2 * k;
      const P = g.createLinearGradient(0, top, 0, top + h);
      P.addColorStop(0, '#f4e7c6');
      P.addColorStop(0.55, '#efdfb8');
      P.addColorStop(1, '#e6d1a0');
      g.fillStyle = P;
      edge(0);
      g.fill();
      g.shadowColor = 'transparent';
      // 洒金
      g.save();
      edge(0);
      g.clip();
      for (let n = 0; n < 46; n++) {
        const v = R(),
          y = top + h * (v < 0.62 ? 1 - v * v * 0.62 : (1 - v) * 0.4),
          z = 0.5 + R() * R() * 2.1;
        g.fillStyle = `rgba(${186 + R() * 30},${142 + R() * 26},${66 + R() * 20},${0.3 + R() * 0.5})`;
        g.save();
        g.translate(x + R() * w, y);
        g.rotate(R() * 3);
        g.fillRect(-z / 2, -z / 2, z, z * (0.5 + R() * 0.7));
        g.restore();
      }
      g.restore();
      g.strokeStyle = '#a5803f';
      g.lineWidth = 0.7;
      edge(1.9);
      g.stroke();
      // 结绳
      g.strokeStyle = g.fillStyle = '#b5382a';
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(cx, 0);
      g.lineTo(cx, top + 3);
      g.stroke();
      g.beginPath();
      g.arc(cx, top + 3.2, 1.7, 0, 7);
      g.fill();
      void two;
    },
  },
  // 印：a是边长。字的颜色另给
  seal(g, x, y, a) {
    g.fillStyle = '#b8352a';
    g.beginPath();
    g.roundRect(x, y, a, a, a * 0.13);
    g.fill();
  },
  sealInk: '#fbf1e2',
  // 立轴上那张纸
  sheet: {
    bg: ['#f6ebcd', '#efdfb8', '#e8d4a4'],
    ink: '#221c1a',
    when: '#855f25',
    trail: '#7d6335',
    fleck: (g, W, H, R) => gold(g, W, H, R, 190),
  },
  rods: ['#04060c', '#39415a', '#12182c', '#03050a', '#e6c680', '#8c6a34'],
  lamp: [80, 243], // 问你的那盏灯，在立轴的画里从多高到多低（整幅高318）
};
