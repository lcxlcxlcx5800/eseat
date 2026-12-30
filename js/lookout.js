// 放哨。画布上的东西归系统里另一个进程管：它没了（睡醒、显卡重启、被系统收走），一页里平铺的画布一下子全空，谁也不说一声。
// 留小小一块画布，隔一会儿看它身上的颜色还在不在；不在了，叫各处重画
const L = [];
let g = null;
const dab = () => {
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 2, 2);
};
// gone：不用看了，就当空了
export function look(gone) {
  if (!g || document.visibilityState === 'hidden') return;
  if (gone !== true && g.getImageData(0, 0, 1, 1).data[3]) return;
  dab();
  for (const f of L)
    try {
      f();
    } catch (e) {
      console.warn(e);
    }
}
// 空了叫我
export function blank(f) {
  if (!g) {
    const c = Object.assign(document.createElement('canvas'), { width: 2, height: 2 });
    g = c.getContext('2d', { willReadFrequently: true });
    dab();
    setInterval(look, 2000);
    document.addEventListener('visibilitychange', look);
  }
  L.push(f);
}
