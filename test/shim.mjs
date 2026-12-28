// 独立版里页面和本机的接头：几扇窗各起各的命令，补给网页的鼠标移动
// 本机那边只有一张表（Shell.swift里的jobs），编号撞了，后起的会把先起的顶掉
import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
const src = fs.readFileSync(new URL('../mac/shim.js', import.meta.url), 'utf8');
const jobs = new Map();
const open = async (name) => {
  const seen = [],
    own = [],
    el = { parentElement: null, dispatchEvent: (e) => seen.push(e) };
  const w = {
    performance,
    btoa,
    addEventListener: (n, f) => n === 'pointermove' && own.push(f),
    document: { elementFromPoint: () => el },
    PointerEvent: function (type, o) {
      Object.assign(this, o, { type });
    },
    localStorage: { setItem() {} },
    webkit: {
      messageHandlers: {
        eseat: {
          async postMessage({ op, a }) {
            if (op !== 'proc.spawn') return null;
            assert(!jobs.has(a[0]), `${name}起的命令顶掉了${jobs.get(a[0])?.name}的`);
            jobs.set(a[0], { name, w });
            return jobs.size;
          },
        },
      },
    },
  };
  w.window = w;
  vm.runInNewContext(src, w);
  const d = await w.claude.use('desktop'),
    got = [];
  return {
    got,
    seen,
    mouse: w.__eseat.mouse,
    move: (x, y) => own.forEach((f) => f({ isTrusted: true, clientX: x, clientY: y })), // 网页自己收到的
    async run(cmd) {
      const c = d.childProcess.spawn(cmd, []);
      c.stdout.on('data', (t) => got.push(t));
      await c.pid;
    },
  };
};
const main = await open('车窗'),
  desk = await open('桌面'),
  again = await open('车窗又载了一遍');
await main.run('perl');
for (let i = 0; i < 12; i++) (await desk.run('cat'), await again.run('cat'));
for (const [id, { name, w }] of jobs) w.__eseat.on(id, 'out', name);
assert.deepEqual(main.got, ['车窗'], '读日志的那一个，说的话只有主窗听得见');
assert.deepEqual([desk.got.length, again.got.length], [12, 12]);
// 窗口在屏幕上337的地方。鼠标没动，窗口自己往左挪了20：窗口里的位置变了，屏幕上的没变，不能算鼠标动了
main.mouse(376, 82, 713, 82);
main.mouse(396, 82, 713, 82);
main.mouse(400, 90, 717, 90);
main.mouse(null, null);
assert.deepEqual(
  main.seen.filter((e) => e.type === 'pointermove').map((e) => [e.clientX, e.screenX, e.movementX, e.screenY]),
  [
    [376, 713, 0, 82],
    [396, 713, 0, 82],
    [400, 717, 4, 90],
  ],
);
assert.deepEqual(
  main.seen.slice(-2).map((e) => [e.type, e.clientX, e.screenX]),
  [
    ['pointerout', 400, 717],
    ['pointerleave', 400, 717],
  ],
  '走开的那一下，说的是最后在的地方',
);
// 网页自己收得到的时候不补。它收到的那一下说的要是别处，等一拍，它没跟上就照补，不然“进来了”没人说
const of = (s) => s.splice(0).map((e) => e.type);
of(main.seen);
main.move(502, 301);
main.mouse(502, 301, 839, 301);
assert.deepEqual(of(main.seen), []);
main.mouse(null, null);
of(main.seen);
main.move(321, 38);
main.mouse(343, 14, 680, 14);
assert.deepEqual(of(main.seen), [], '先等一拍');
await new Promise((r) => setTimeout(r, 170));
main.mouse(343, 14, 680, 14);
assert.deepEqual(of(main.seen), ['pointerover', 'pointerenter', 'pointermove'], '它没跟上，照补');
console.log('几扇窗各用各的编号，补的鼠标位置不错，通过');
