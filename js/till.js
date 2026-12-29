// 售票口：哪趟车到站，开一张票，收进票夹。一张票一个小文件，画另存一张；这一页里只留眼下这几趟的，收走的不占地方
import { sunElevation } from './scene.js';
export const DIR = '~/Library/Application Support/eseat/tickets',
  KEEP = 800; // 票夹最多留这么多张，再多就从最早的扔起
const MIN = 60e3;
// 那会儿外面是什么天光：夜里、早晚、白天。票上的画、纸和字的颜色跟着它
export const mood = (t) => {
  const d = new Date(t),
    e = sunElevation(d.getHours() + d.getMinutes() / 60, Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5));
  return e < -2 ? 'night' : e < 11 ? 'gold' : 'day';
};
// 够不够开一张：动了文件、提交了，或者正经跑了一阵。随口问一句的不算一趟
export const due = (f) => !!f && (f.files.length > 0 || f.commits.length > 0 || f.cmds >= 3 || f.t1 - f.t0 >= 3 * MIN);
const name = (id) => id.replace(/[^\w-]/g, '_'),
  home = (desk) => (desk.home || '') + DIR.slice(1);
export const file = (id) => `${DIR}/${name(id)}`;
// 票夹里全部的票
export async function all(desk) {
  const r = await desk.run(
    '/bin/sh',
    ['-c', 'cd "$1" 2>/dev/null && ls | grep -q json && awk 1 ./*.json', '_', home(desk)],
    2e4,
  );
  return r.out.split('\n').flatMap((l) => {
    try {
      const t = JSON.parse(l);
      return t.line && t.id ? [t] : [];
    } catch {
      return [];
    }
  });
}
// 太多了，从最早的扔起
export const tidy = (desk) =>
  desk.run('/bin/sh', [
    '-c',
    'cd "$1" 2>/dev/null && ls -t | grep "[.]json$" | tail -n +"$2" | while read -r f; do rm -f -- "$f" "${f%.json}.jpg"; done',
    '_',
    home(desk),
    String(KEEP + 1),
  ]);

export class Till {
  // fs：存到哪儿，没有就只记在这一页里（网页上）；n：开到第几号了；tell(n)：号往前走了
  constructor(o = {}) {
    Object.assign(this, { fs: null, n: 0 }, o);
    this.m = new Map(); // 会话号 → 它最近那张
    this.old = null; // 正在补票：一个月里跑过的，先攒着
  }
  // 这趟车眼下该露出来的那张：正是它刚停下来的这一程
  of(s) {
    const t = s && this.m.get(s.sid),
      T = t && s.turns[s.turns.length - 1];
    return T && T.t0 === t.t0 ? t : null;
  }
  // 到站，开票。同一程又到了一回（派出去的帮手后来才回来），还是那一张，账补上
  async issue(s, line, now) {
    const f = s.fare();
    if (!due(f)) return null;
    let t = this.m.get(s.sid);
    if (t?.id !== f.id) {
      const was = await this._was(f.id);
      if (this.m.get(s.sid)?.id === f.id) return this.m.get(s.sid);
      this.drop(s.sid);
      t = was || { n: this._next(), line, mood: mood(now || f.t1) };
    }
    Object.assign(t, f);
    this.m.set(s.sid, t);
    await this._save(t);
    return t;
  }
  _next() {
    this.tell?.(++this.n);
    return this.n;
  }
  // 重开以后，还停在站上的那几趟，票早开过了
  async _was(id) {
    if (!this.fs) return null;
    try {
      const f = file(id),
        t = JSON.parse(await this.fs.readFile(f + '.json', 'utf8'));
      if (t.shot) t.pic = 'data:image/jpeg;base64,' + (await this.fs.readFile(f + '.jpg', 'base64'));
      return t;
    } catch {
      return null;
    }
  }
  async _save(t) {
    if (!this.fs) return;
    try {
      await (this.made ||= this.fs.mkdir(DIR, { recursive: true }));
      await this.fs.writeFile(file(t.id) + '.json', JSON.stringify({ ...t, pic: undefined, miss: undefined }), 'utf8');
    } catch (e) {
      console.warn('票没存上', e);
    }
  }
  // 留影：到站那一刻窗外的样子
  async shoot(t, c) {
    t.shot = 1;
    const b = c && (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)));
    if (c) c.width = c.height = 0;
    if (!b) return void ((t.shot = 0), (t.miss = 1)); // 照不成，用备好的那张
    t.pic = URL.createObjectURL(b);
    if (!this.fs) return;
    try {
      await (this.made ||= this.fs.mkdir(DIR, { recursive: true }));
      await this.fs.writeFile(file(t.id) + '.jpg', new Uint8Array(await b.arrayBuffer()));
      await this._save(t);
    } catch (e) {
      console.warn('画没存上', e);
    }
  }
  // 回了话，剪一个口
  nip(t) {
    if (t.nip) return;
    t.nip = 1;
    return this._save(t);
  }
  drop(sid) {
    const t = this.m.get(sid);
    if (this.fs && t?.pic?.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(t.pic), 4000); // 可能正画着
    this.m.delete(sid);
  }
  // ── 补票 ──头一回用上票夹的时候，这一个月里跑过的，一程一张补上。那时候没走哪条线，就按日子轮着来
  back(s) {
    if (!this.old || s.sub || s.headless) return;
    for (const T of s.turns) {
      const f = !T.cut && s.fare(T);
      if (due(f)) this.old.push(f);
    }
  }
  // lineOn(日子)：那天轮到哪条线；but：还停在站上的那几程，不在这儿补，照平常开
  async settle(lineOn, but) {
    const L = (this.old || [])
      .filter((f) => !but.has(f.id))
      .sort((a, b) => a.t1 - b.t1)
      .slice(-KEEP);
    this.old = null;
    for (const f of L)
      await this._save({ n: this._next(), line: lineOn(new Date(f.t1)), mood: mood(f.t1), nip: 1, ...f });
    return L.length;
  }
}
