export default async ({ p, assert, sleep, log, shot }) => {
  // 上下滑换会话
  const g = await p.locator('#glass').boundingBox(),
    cur = () => p.evaluate('eseat.con.cur?.title');
  await sleep(9000);
  await p.mouse.move(g.x + g.width * 0.5, g.y + g.height * 0.5);
  const a = await cur(),
    seen = [a];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 5; i++) {
      await p.mouse.wheel(0, 40);
      await sleep(40);
    }
    await sleep(2600);
    seen.push(await cur());
  }
  log('上下滑', seen);
  assert(new Set(seen).size >= 3, '每滑一次换一个会话');
  await p.mouse.wheel(0, 20);
  await sleep(1500);
  assert.equal(await cur(), seen.at(-1), '轻轻碰一下不换');
  log('换车通过');
};
