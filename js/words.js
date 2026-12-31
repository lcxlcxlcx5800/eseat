// 把数字和状态说成人话。窗上不出现"23m · step 11"这种东西。
const D = '零一二三四五六七八九';
export const cn = (n) => {
  n = Math.max(0, Math.round(n));
  if (n < 10) return D[n];
  if (n < 20) return '十' + (n % 10 ? D[n % 10] : '');
  if (n < 100) return D[(n / 10) | 0] + '十' + (n % 10 ? D[n % 10] : '');
  if (n < 1000) {
    const r = n % 100;
    return D[(n / 100) | 0] + '百' + (r ? (r < 10 ? '零' + D[r] : r < 20 ? '一' + cn(r) : cn(r)) : '');
  }
  if (n < 10000) {
    const r = n % 1000;
    return D[(n / 1000) | 0] + '千' + (r ? (r < 100 ? '零' : '') + cn(r) : '');
  }
  return n.toLocaleString('zh-CN');
};
export const cq = (n) => (Math.round(n) === 2 ? '两' : cn(n));
export const how = (ms) => {
  const s = Math.max(0, ms / 1000),
    m = Math.round(s / 60);
  if (s < 55) return cn(Math.max(1, s)) + '秒';
  if (m < 60) return cq(m) + '分钟';
  const h = Math.floor(m / 60),
    r = m % 60;
  return cq(h) + '小时' + (r ? cn(r) + '分' : '');
};
export const clockCn = (t) => {
  const d = new Date(t),
    h = d.getHours(),
    m = d.getMinutes();
  return cn(h) + '点' + (m ? (m < 10 ? '零' : '') + cn(m) + '分' : '整');
};
const first = (s, n = 26) => {
  s = String(s || '')
    .replace(/[*_`#>|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const m = s.match(/^.{4,}?[。！？!?；;](?=.|$)/);
  if (m && m[0].length <= n) s = m[0];
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
};
const last = (s, n = 26) => {
  s = String(s || '')
    .replace(/[*_`#>|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const q = s.match(/[^。！？!?；;]*[？?]\s*$/);
  return q && q[0].trim().length >= 4 && q[0].trim().length <= n ? q[0].trim() : first(s, n);
};
const VERB = /^(构建|提交|检查|安装|运行|测试|启动|部署|查|看|读|找|列|比|确认|验证|推送|拉取)/,
  ran = (l) => (/^跑/.test(l) ? '跑了' + l.slice(1) : VERB.test(l) ? l : '跑了' + l); // 命令自带的说明多半就是一句话
export function doing(s, now) {
  const n = s.now,
    q = now - s.last;
  if (s.bg) return `等后台${cq(s.bg)}件事做完`;
  if (!n) return q > 20e3 ? '在想下一步' : '在琢磨';
  return (
    {
      edit: `正在改${n.label}`,
      read: `正在看${n.label}`,
      bash: `正在${/^跑/.test(n.label) || VERB.test(n.label) ? '' : '跑'}${n.label}`,
      web: `在网上找${n.label}`,
      agent: '等帮手回来',
      ask: '在等你',
    }[n.k] || `正在用${n.label}`
  );
}
// 云上的题字：先是最要紧的一句，再一行小字。话和话之间空一格，不用标点
export function verse(s, now) {
  const T = s.turns[s.turns.length - 1] || { t0: now },
    d = now - s.since,
    ago = d < 60e3 ? '刚刚' : how(d) + '前';
  if (s.state === 'run') {
    const r = now - T.t0;
    return [s.title, `${r < 60e3 ? '刚出发' : `走了${how(r)}`}　${doing(s, now)}`];
  }
  if (s.state === 'wait') return [last(T.final, 30) || '跑完了，没有留话', d < 60e3 ? '刚到站' : `到了${how(d)}`];
  if (s.state === 'ask') return [last(s.now?.q, 30) || '有件事要你定', `${s.title}　${ago}停下来问你`];
  if (s.state === 'err') return [say(s, now)[1], `${s.title}　${ago}停在红灯前`];
  return [s.title, '已经收车'];
}
// 念出来的那几句（读屏用）
export function say(s, now) {
  const T = s.turns[s.turns.length - 1] || { t0: now },
    L = [s.title];
  if (s.state === 'run') {
    const d = now - T.t0;
    L.push((d < 60e3 ? '刚出发，' : `走了${how(d)}，`) + doing(s, now));
  } else if (s.state === 'wait') {
    const d = now - s.since;
    L.push(d < 60e3 ? '刚到站' : `到了${how(d)}了`);
    const f = last(T.final, 24);
    if (f) L.push(f);
  } else if (s.state === 'ask') L.push('停下来，有件事要问你');
  else if (s.state === 'err') {
    const m = (s.err || '').match(/resets?\s+(?:at\s+)?([^()]+?)(?:\s*\(|$)/i);
    L.push(
      /limit|quota|exhaust/i.test(s.err || '') ? `额度用完了${m ? `，${m[1].trim()}再走` : ''}` : '前面红灯，请求没通',
    );
  } else L.push('已经收车');
  return L;
}
export const SEAL = { run: '行', wait: '到', ask: '问', err: '停', idle: '闲', nap: '歇', go: '行' };
export function sign(s) {
  const t = s.turns[s.turns.length - 1] || {},
    d = (t.t1 || 0) - (t.t0 || 0);
  return {
    name: s.title,
    sub: s.title === s.project ? s.agent : s.project,
    prev: t.edits
      ? `改了${cq(t.files.size)}个文件`
      : t.cmds
        ? `跑了${cq(t.cmds)}条命令`
        : d > 60e3
          ? `走了${how(d)}`
          : '来路',
    next: '下一站 由你定',
  };
}
export function note(m, end) {
  // end：这一趟哪天收的车；不是同一天的事，前头写上日子
  const t = (end && new Date(m.t).toDateString() !== new Date(end).toDateString() ? dayCn(m.t) : '') + clockCn(m.t);
  return [
    t,
    {
      edit: `改了${m.l}`,
      bash: `${ran(String(m.l || ''))}${m.d > 30e3 ? `，用了${how(m.d)}` : ''}`,
      err: m.l ? `${m.l}，没成` : '出了点错',
      web: `查了${m.l}`,
      agent: `派了帮手去${m.l}`,
      commit: '提交了代码',
      stop: `到站：${first(m.l, 20)}`,
      go: `你说：${first(m.l, 20)}`,
      ask: '停下来问过你',
    }[m.k] || m.l,
  ];
}
// 标题、列表、表格、代码的记号。挤成一行没法看，往下拉开再摆
const MARK = String.raw`\s+(?:#{1,6}|[-*•]|\d{1,2}[.)]|\||\x60{3}\w*)\s`,
  TOP = new RegExp(`^(.{16,}?)${MARK}`, 'su'),
  CUT = new RegExp(MARK, 'su'),
  plain = (s) =>
    String(s || '')
      .replace(/[*_`#>|]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
// 打头那一段，去掉记号
export const opening = (s) => plain(TOP.exec(String(s || ''))?.[1] ?? s);
// 长话留头，也留住最后那句问话
const gist = (raw, n = 96) => {
  const s = plain(raw),
    top = opening(raw);
  if ([...s].length <= n) return s;
  let q = (plain(
    String(raw || '')
      .split(CUT)
      .pop(),
  ).match(/[^。！？!?；;…]*[？?]\s*$/) || [''])[0].trim();
  if ([...q].length > 44) q = q.split(/[，,]/).slice(-2).join('，'); // 一逗到底的，只要末了那半句
  if ([...q].length > 60) q = '';
  const k = n - [...q].length - 2;
  if (top !== s && [...top].length < k) return top + (q ? `…… ${q}` : '……');
  if (q && k > 14)
    return (
      [...s]
        .slice(0, k)
        .join('')
        .replace(/[，,、：:；;\s]+$/, '') +
      '…… ' +
      q
    );
  return [...s].slice(0, n - 1).join('') + '…';
};
// 立轴上那张纸：什么时候，它说了什么，刚才做过什么
export function letter(s, now, here, ask) {
  if (here) {
    const [when, body] = note(here);
    return { when, body, trail: '' };
  }
  const T = s.turns[s.turns.length - 1] || { t0: now };
  if (s.state === 'run') {
    const d = now - T.t0,
      L = [];
    for (let i = s.tl.length - 1; i >= 0 && L.length < 3; i--) {
      const m = s.tl[i];
      if (m.t < T.t0 || !/^(edit|bash|commit|err|web|agent)$/.test(m.k) || (s.now && m.t === s.now.t)) continue;
      const w = note({ ...m, d: 0, l: [...String(m.l || '')].slice(0, 18).join('') })[1];
      if (!L.includes(w)) L.push(w);
    }
    return {
      when: d < 60e3 ? '刚出发' : `走了${how(d)}`,
      body: doing(s, now),
      trail: L.length ? `刚才${L.reverse().join('，')}` : '',
    };
  }
  const d = now - s.since,
    ago = d < 60e3 ? '刚刚' : how(d) + '前';
  if (s.state === 'wait')
    return {
      when: d < 60e3 ? '刚到站' : `到了${how(d)}了`,
      body: gist(T.final) || '跑完了，没有留话。',
      trail: '',
      long: [...String(T.final || '')].length > 96, // 纸上摆不全，往下还有
    };
  if (s.state === 'ask' && ask?.k?.kind === 'let') {
    const { k, way, seen, deep } = ask;
    return {
      when: `${ago}停下来，等你点头`,
      body: k.why ? `${k.title}：${k.why}` : k.title,
      trail: [
        ...k.marks,
        way !== 'go' || k.long
          ? (k.long ? '太长，没摆全。' : '') + '点上面的画，去那边定'
          : deep && !seen
            ? '往下看到底，才能盖准'
            : '',
      ]
        .filter(Boolean)
        .join('，'),
    };
  }
  if (s.state === 'ask' && ask?.k) {
    const { page, way, sheet } = ask,
      { multi, opts } = sheet.q;
    return {
      when: page || `${ago}停下来问你`,
      body: sheet.q.q,
      trail:
        way === 'there'
          ? '点上面的画，去那边选'
          : opts.some((o) => o.view)
            ? '它还附了样子，点上面的画能看'
            : multi
              ? '可以圈几条，圈好了点右下角的印'
              : '',
      long: !!s.now?.lead,
      fold: '前面还说了一段',
    };
  }
  // 知道它在等，可这一步只能过去定
  if (s.state === 'ask' && s.box?.kind === 'see')
    return { when: `${ago}停下来，等你点头`, body: s.now?.q || '有一步等你定。', trail: '点上面的画，去那边定' };
  if (s.state === 'ask')
    return {
      when: `${ago}停下来问你`,
      body: gist(s.now?.q) || '有几个选项等你挑。',
      trail: '点上面的画，去那边选',
      long: !!(s.now?.plan || s.now?.lead),
      fold: s.now?.plan ? '往下看计划' : '前面还说了一段',
    };
  if (s.state === 'err') return { when: `${ago}停在红灯前`, body: say(s, now)[1], trail: gist(s.err, 60) };
  return { when: '已经收车', body: gist(T.final) || '这一趟结束了。', trail: '' };
}
const HOUR = (h) =>
  h < 5
    ? '夜半'
    : h < 8
      ? '拂晓'
      : h < 12
        ? '上午'
        : h < 14
          ? '晌午'
          : h < 17
            ? '午后'
            : h < 19
              ? '黄昏'
              : h < 23
                ? '入夜'
                : '夜深';
export const dayCn = (t) => {
  const d = new Date(t),
    q = d.getDate();
  return `${cn(d.getMonth() + 1)}月${q > 20 && q < 30 ? '廿' + D[q - 20] : cn(q)}`;
};
// 题跋：一趟车的统计，写成画后面的几行字。lit：画上天黑了没有，黑了说灯和花火，没黑说炊烟和鹤，字和画对得上
export function colophon(t, w, lit) {
  const d = new Date(t.t0),
    many = t.stops?.length > 1, // 走了好几轮的，一幅画只有一个光，照到站那一刻说
    e = many ? new Date(t.t1) : d,
    m = e.getMonth(),
    // 走的是哪条线，沿途看见的就不一样
    {
      peak,
      sea,
      day,
      night: dark,
      stop,
    } = w || {
      peak: '富士',
      sea: '望海',
      day: ['见鹤', '只'],
      night: ['放花火', '束'],
      stop: ['雪中', '花下', '蝉声里的', '红叶深处的'],
    },
    [act, unit] = lit ? dark : day,
    c = (k) => (t.tl || []).filter((e) => e[1] === k).length,
    A = [],
    tun = c('bash');
  if (t.files) A.push(lit ? `添灯${cn(t.files)}盏` : `起炊烟${cn(t.files)}缕`);
  if (tun) A.push(`过隧${cn(tun)}处`);
  if (t.errs) A.push(`遇雨${cn(t.errs)}回`);
  if (t.webs) A.push(`${sea}${cn(t.webs)}次`);
  if (t.commits) A.push(`${act}${cn(t.commits)}${unit}`);
  if (t.agents) A.push(`对岸过车${cn(t.agents)}列`);
  const rest = many ? `，歇脚${cn(Math.max(t.turns || 0, t.stops.length) - 1)}站` : '',
    L = [`${dayCn(t.t0)}${HOUR(d.getHours())}，自${t.project}启程，行${how(t.run)}${rest}。`],
    a = dayCn(t.t1) === dayCn(t.t0) ? '' : dayCn(t.t1),
    b = HOUR(e.getHours()),
    when = many && (a || b !== HOUR(d.getHours())) ? a + b : '';
  if (A.length) L.push(A.join('，') + '。');
  if (t.long >= 40 * 60e3) L.push(`途中望见${peak}。`);
  L.push(`${when}止于${stop[m < 2 || m === 11 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3]}小站。`);
  return L;
}
