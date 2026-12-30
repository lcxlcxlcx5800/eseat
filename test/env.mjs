// 测试共用：临时目录、页面地址、浏览器
import os from 'os';
import path from 'path';
import { chromium } from 'playwright';

export const TMP = process.env.ESEAT_TMP || path.join(os.tmpdir(), 'eseat-test');
export const URL_ = `http://127.0.0.1:${process.env.ESEAT_PORT || 8790}/index.html`;
// 系统里管画布的那个进程没了：一页里平铺的画布全空，放哨的看见了，叫各处重画
export const wipe = async () => {
  const at = performance.getEntriesByType('resource').find((r) => /lookout\.js/.test(r.name)).name,
    { look } = await import(at);
  let n = 0;
  for (const c of document.querySelectorAll('canvas'))
    if (c.width > 4 && c.getContext('2d')) ((c.width = c.width), n++);
  look(true);
  return n;
};
// 从票夹里拿起一张，放回去，路上就往下滚：票要跟着票夹走，放下马上就在。room：滚的是哪一块，不给就是整页
export const putBack = async (room) => {
  const book = window.book || window.eseat.purse,
    box = room ? document.querySelector(room) : document.scrollingElement,
    at = (e) => {
      const b = e.getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    },
    frame = () => new Promise((r) => requestAnimationFrame(r)),
    f = book.fens.find((f) => f.near && f.k),
    L = [];
  f.click();
  while (!book.card.big || book.card.go) await frame();
  const y0 = box.scrollTop;
  book.card.close();
  for (let n = 0; n < 400 && L.filter((r) => !r.up).length < 12; n++) {
    await frame();
    const up = !book.card.el.hidden,
      [a, z] = [at(up ? book.card.yi : f.cv.at(-1)), at(f)];
    L.push({
      up,
      off: Math.hypot(a[0] - z[0], a[1] - z[1]),
      gone: box.scrollTop - y0,
      seen: +getComputedStyle(f.cv.at(-1)).opacity,
    });
    if (n > 3 && box.scrollTop - y0 < 300) box.scrollTop += 24; // 别滚得太远：看不见了的，画会收掉
  }
  const fly = L.filter((r) => r.up),
    rest = L.filter((r) => !r.up);
  return {
    from: fly[0].off,
    rolled: fly.at(-1).gone, // 还没放下，票夹已经滚了多远
    stray: Math.max(...fly.slice(1).map((r, i) => r.off - fly[i].off)), // 哪一帧比上一帧又远了多少：跟不上就越来越远
    land: Math.max(...rest.map((r) => r.off)), // 交回给原处那张的时候，还差多少
    seen: Math.min(...rest.map((r) => r.seen)),
    left: document.querySelectorAll('.qu').length,
  };
};
// 没有显卡的机器上用软件渲染；CHROME可以指定别的浏览器
export const browser = () =>
  chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
// 半路上又点了它，从那儿接着拿回来；半路上去点别的，这张自己走完剩下的路。都不能一下子跳过去
export const midway = async (room) => {
  const book = window.book || window.eseat.purse,
    box = room ? document.querySelector(room) : document.scrollingElement,
    at = (e) => {
      const b = e.getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    },
    apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    frame = () => new Promise((r) => requestAnimationFrame(r)),
    up = async () => {
      while (!book.card.big || book.card.go) await frame();
    },
    [f, g] = book.fens.filter((f) => f.near && f.k),
    fly = async () => {
      book.card.close();
      for (let n = 0; n < 6; n++) (await frame(), (box.scrollTop += 12));
      await frame();
    };
  f.click();
  await up();
  const held = at(book.card.yi);
  await fly();
  const a = at(book.card.yi);
  f.click();
  const again = apart(at(book.card.yi), a);
  await up();
  const back = apart(at(book.card.yi), held);
  await fly();
  const b = at(book.card.yi),
    away = apart(b, at(f));
  g.click();
  const other = apart(at(f.cv.at(-1)), b),
    out = f.classList.contains('qu');
  await up();
  await new Promise((r) => setTimeout(r, 300));
  const home = apart(at(f.cv.at(-1)), at(f)),
    same = book.want.id === g.S[0].id;
  book.card.close();
  while (book.card.homing) await frame();
  return { again, back, away, other, out, home, same, left: document.querySelectorAll('.qu').length };
};
