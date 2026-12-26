// 测试共用：临时目录、页面地址、浏览器
import os from 'os';
import path from 'path';
import { chromium } from 'playwright';

export const TMP = process.env.ESEAT_TMP || path.join(os.tmpdir(), 'eseat-test');
export const URL_ = `http://127.0.0.1:${process.env.ESEAT_PORT || 8790}/index.html`;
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
