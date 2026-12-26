// 一个够用的静态服务器。node test/serve.mjs [端口]，然后打开http://localhost:8790
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const TYPE = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  webp: 'image/webp',
  woff2: 'font/woff2',
  txt: 'text/plain; charset=utf-8',
};

export const serve = (root, port) =>
  new Promise((ok, no) => {
    const s = http.createServer((q, r) => {
      const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''));
      const file = fs.existsSync(f) && fs.statSync(f).isDirectory() ? path.join(f, 'index.html') : f;
      if (!file.startsWith(root) || !fs.existsSync(file)) return void r.writeHead(404).end();
      r.writeHead(200, {
        'content-type': TYPE[path.extname(file).slice(1)] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      fs.createReadStream(file).pipe(r);
    });
    s.on('error', no).listen(port, '127.0.0.1', () => ok(s));
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +(process.argv[2] || 8790);
  await serve(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port);
  console.log(`http://localhost:${port}`);
}
