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
