// npm test：造一批假日志，依次跑解析、车轨声、安装脚本、装好后的完整流程、换会话、换放法、看全文、车票、七条线、走了好几轮的横卷、网页、歇着再醒、长跑
import fs from 'fs';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { TMP } from './env.mjs';
import { serve } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const port = +(process.env.ESEAT_PORT || 8790);
const fresh = () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.mkdirSync(path.join(TMP, 'home'), { recursive: true });
  execFileSync('python3', [path.join(here, 'fixtures.py'), path.join(TMP, 'home')], { stdio: 'ignore' });
};
const run = (name, file, ...args) =>
  new Promise((ok, no) => {
    console.log(`\n── ${name}`);
    const p = spawn(process.execPath, [path.join(here, file), ...args], {
      stdio: 'inherit',
      env: { ...process.env, ESEAT_TMP: TMP, ESEAT_PORT: port },
    });
    p.on('exit', (c) => (c ? no(new Error(`${name}没过`)) : ok()));
  });

const server = await serve(path.join(here, '..'), port);
try {
  fresh();
  await run('读日志', 'parser.mjs');
  await run('读Antigravity', 'antigravity.mjs');
  await run('问的、答的、那段钩子', 'ask.mjs');
  await run('Codex问的，连着它自己的插座', 'codex.mjs');
  await run('页面和本机的接头', 'shim.mjs');
  await run('车轨声', 'cabin.mjs');
  await run('装、一键设置、自查、卸', 'install.mjs');
  await run('装好以后的一整天', 'app.mjs', './flow.mjs');
  fresh();
  await run('上下滑换会话', 'app.mjs', './swipe.mjs');
  fresh();
  await run('召鹤换车，拉帘子', 'app.mjs', './cranes.mjs');
  fresh();
  await run('换放法：名签、立轴、再换回车窗', 'app.mjs', './forms.mjs');
  fresh();
  await run('在立轴上直接答', 'app.mjs', './answer.mjs');
  await run('立轴上看全文', 'read.mjs');
  fresh();
  await run('到站给一张车票，票夹', 'app.mjs', './purse.mjs');
  await run('七条线', 'lines.mjs');
  await run('走了好几轮的横卷', 'lake.mjs');
  await run('等着的人', 'act.mjs');
  await run('云上的字', 'cloud.mjs');
  await run('网页上当场试', 'page.mjs');
  await run('歇着再醒', 'rest.mjs');
  await run('窗外连开五个小时', 'soak.mjs');
  console.log('\n全部通过');
} catch (e) {
  console.error('\n' + e.message);
  process.exitCode = 1;
} finally {
  server.close();
}
