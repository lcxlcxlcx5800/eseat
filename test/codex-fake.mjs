// 扮演Codex的app-server：一个只在本机的插座，WebSocket，一帧一条JSON。只演E席用得着的那几样
import assert from 'assert';
import fs from 'fs';
import net from 'net';
import path from 'path';
import crypto from 'crypto';
export class Fake {
  constructor(home) {
    this.dir = path.join(home, '.codex/app-server-control');
    this.loaded = ['t1'];
    this.pend = new Map(); // 还没人答的
    this.said = []; // 收到的
    this.on = new Set();
    this.n = 0;
  }
  async open() {
    fs.mkdirSync(this.dir, { recursive: true });
    this.tmp = fs.mkdtempSync('/tmp/cxs-');
    const real = path.join(this.tmp, 's'); // 真的那个也是一根链接，指着/tmp里的短路径
    this.srv = net.createServer((s) => this._hi(s));
    await new Promise((r) => this.srv.listen(real, r));
    fs.rmSync(this.dir + '/app-server-control.sock', { force: true });
    fs.symlinkSync(real, this.dir + '/app-server-control.sock');
    return this;
  }
  close() {
    for (const s of this.on) s.destroy();
    this.srv.close();
    for (const d of [this.dir, this.tmp]) fs.rmSync(d, { recursive: true, force: true });
  }
  _hi(s) {
    let buf = Buffer.alloc(0),
      up = false;
    s.on('error', () => {});
    s.on('close', () => this.on.delete(s));
    s.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      if (!up) {
        const i = buf.indexOf('\r\n\r\n');
        if (i < 0) return;
        const key = /Sec-WebSocket-Key: (.*)\r/.exec(buf.toString())[1],
          ok = crypto
            .createHash('sha1')
            .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
            .digest('base64');
        s.write(
          `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${ok}\r\n\r\n`,
        );
        buf = buf.slice(i + 4);
        up = true;
        this.on.add(s);
        s.subs = new Set();
      }
      while (buf.length >= 2) {
        const op = buf[0] & 15;
        let l = buf[1] & 127,
          o = 2;
        assert(buf[1] & 128, '客户端发的都要蒙面');
        if (l === 126) [l, o] = [buf.readUInt16BE(2), 4];
        else if (l === 127) [l, o] = [Number(buf.readBigUInt64BE(2)), 10];
        if (buf.length < o + 4 + l) break;
        const m = buf.slice(o, o + 4),
          p = Buffer.from(buf.slice(o + 4, o + 4 + l));
        for (let i = 0; i < l; i++) p[i] ^= m[i & 3];
        buf = buf.slice(o + 4 + l);
        if (op === 10) this.pong = p.toString();
        if (op === 1) this._get(s, JSON.parse(p.toString()));
      }
    });
  }
  frame(s, t, op = 129) {
    const p = Buffer.from(t),
      h =
        p.length < 126
          ? Buffer.from([op, p.length])
          : p.length < 65536
            ? Buffer.from([op, 126, p.length >> 8, p.length & 255])
            : Buffer.alloc(10);
    if (h.length === 10) {
      h[0] = op;
      h[1] = 127;
      h.writeBigUInt64BE(BigInt(p.length), 2);
    }
    s.write(Buffer.concat([h, p]));
  }
  tell(s, o) {
    this.frame(s, JSON.stringify(o));
  }
  _get(s, m) {
    this.said.push(m);
    if (m.method === undefined) {
      // 谁先答算谁的，告诉每一个
      const q = this.pend.get(m.id);
      if (!q) return;
      this.pend.delete(m.id);
      q.got = m.result;
      this.all(q.params.threadId, {
        method: 'serverRequest/resolved',
        params: { threadId: q.params.threadId, requestId: m.id },
      });
      return;
    }
    const ok = (result) => this.tell(s, { id: m.id, result });
    if (m.method === 'initialize') {
      this.hush = m.params.capabilities.optOutNotificationMethods;
      return ok({ userAgent: 'codex-tui/0.180.0 (Mac OS)', codexHome: '/x' });
    }
    if (m.method === 'thread/loaded/list') return ok({ data: this.loaded, nextCursor: null });
    if (m.method === 'thread/resume') {
      assert(this.loaded.includes(m.params.threadId), '没开着的，不许去碰');
      s.subs.add(m.params.threadId);
      // 还没人答的，补给后来的；真的那边，问有时比回话先到
      for (const q of this.pend.values()) this.tell(s, { ...q, got: undefined });
      return ok({ thread: { id: m.params.threadId, cwd: '/p' } });
    }
    if (m.method === 'thread/unsubscribe') return (s.subs.delete(m.params.threadId), ok({ status: 'unsubscribed' }));
    if (m.method === 'turn/start') return ok({ turn: { id: 'u2' } });
    if (m.id !== undefined) this.tell(s, { id: m.id, error: { code: -32601, message: '没有这个' } });
  }
  all(t, o) {
    for (const s of this.on) if (s.subs.has(t)) this.tell(s, o);
  }
  ask(method, params) {
    const q = { id: this.n++, method, params: { threadId: this.loaded[0], turnId: 'u1', itemId: 'i1', ...params } };
    this.pend.set(q.id, q);
    this.all(q.params.threadId, q);
    return q;
  }
}
