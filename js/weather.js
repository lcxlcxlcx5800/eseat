// 天气。按日子定：同一天看到的都一样；岁末年初一定下雪
import { hash } from './audio.js';
// hol：正过着年
export function weather(d, hol = false) {
  const m = d.getMonth(),
    q = d.getDate(),
    h = d.getHours(),
    r = hash(d.toDateString()) % 100;
  if (m < 2 || m === 11) {
    const s = hol || (m === 11 && q >= 20) || (m === 0 && q <= 5) || r < 45;
    return {
      cover: s ? 1 : 0.12,
      snow: s ? (h >= 16 || h < 8 ? 0.42 : r % 3 ? 0 : 0.22) : 0,
      cloud: s ? 0.48 : 0.3,
      petal: 0,
    };
  }
  return {
    cover: 0,
    snow: 0,
    cloud: 0.18 + (r % 50) / 100,
    petal: m >= 2 && m <= 4 ? 0.3 + (r % 40) / 100 : m >= 9 && r < 60 ? 0.22 : 0,
  };
}
// 摆到窗外。d几点钟，w那天的天气；hard一下子换好，不慢慢变
export function air(sc, d, w, hard) {
  const was = sc.season;
  sc.setClock(d);
  const q = sc.line?.kit.mild?.[sc.season]; // 天气和日本不一样的线：写个数是花瓣落多密，写一套就照那一套
  if (q !== undefined) Object.assign(w, { cover: 0, snow: 0, petal: 0 }, typeof q === 'number' ? { petal: q } : q);
  if (hard || was !== sc.season) {
    sc.cover = sc.coverT = w.cover;
    sc.snowing = sc.snowingT = w.snow;
    sc.cloud = sc.cloudT = w.cloud;
  } else {
    sc.coverT = Math.max(w.cover, sc.winter && sc.coverT > 0.9 ? 1 : 0);
    sc.snowingT = w.snow;
    sc.cloudT = w.cloud;
  }
  sc.petal = w.petal;
}
