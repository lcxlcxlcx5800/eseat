// 它写的一大段话，摆到纸上：段落、标题、列表、代码、表格，照原来的样子。只认常见的几种写法，认不出的原样放着。
// 全用文字节点拼，话里写了什么标签都不会当真
const el = (t, c, ...kids) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  e.append(...kids);
  return e;
};
// 一行里头：`代码`、**重的**、[字](链接)只留字
const INLINE = /(`+)(.+?)\1|\*\*(.+?)\*\*|__(.+?)__|\[([^\]\n]+)\]\((?:[^()\s]|\([^()]*\))+\)/g;
export function inline(s) {
  const out = [];
  let at = 0;
  for (const m of s.matchAll(INLINE)) {
    if (m.index > at) out.push(s.slice(at, m.index));
    at = m.index + m[0].length;
    if (m[2] !== undefined) out.push(el('code', '', m[2].trim() || m[2]));
    else if (m[5] !== undefined) out.push(...inline(m[5]));
    else out.push(el('b', '', ...inline(m[3] ?? m[4])));
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
const ITEM = /^(\s*)(?:([-*+•])|(\d{1,3})[.)、])\s+(.*)$/,
  RULE = /^\s*(?:[-*_]\s*){3,}$/,
  cells = (l) =>
    l
      .trim()
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, '|'));
export function prose(text) {
  const L = String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\t/g, '    ')
      .split('\n'),
    F = document.createDocumentFragment();
  let p = []; // 攒着的一段
  const flush = () => {
    if (!p.length) return;
    const e = el('p');
    p.forEach((l, i) => e.append(...(i ? [el('br')] : []), ...inline(l)));
    F.append(e);
    p = [];
  };
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    let m;
    if ((m = /^\s*(`{3,}|~{3,})/.exec(l))) {
      flush();
      const code = [];
      while (++i < L.length && !L[i].trim().startsWith(m[1])) code.push(L[i]);
      const s = code.join('\n'),
        art = /[\u2500-\u257f]|^\s*[+|][-=+|]{3}/m.test(s); // 用字符画的框，折行就散了，横着滚；别的长了就折
      F.append(el('pre', art ? 'art' : '', s));
    } else if (!l.trim()) flush();
    else if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(l))) {
      flush();
      F.append(el('h4', '', ...inline(m[2])));
    } else if (RULE.test(l)) {
      flush();
      F.append(el('hr'));
    } else if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(L[i + 1] || '')) {
      flush();
      const rows = [cells(l)];
      for (i++; /^\s*\|.*\|\s*$/.test(L[i + 1] || ''); i++) rows.push(cells(L[i + 1]));
      F.append(
        el(
          'div',
          'biao',
          el('table', '', ...rows.map((r, n) => el('tr', '', ...r.map((c) => el(n ? 'td' : 'th', '', ...inline(c)))))),
        ),
      );
    } else if ((m = ITEM.exec(l))) {
      flush();
      const e = el('p', 'li');
      e.dataset.b = m[3] ? m[3] + '.' : '';
      e.style.setProperty('--in', Math.min(3, Math.floor(m[1].length / 2)));
      e.append(...inline(m[4]));
      // 缩进着接下去的几行，还是这一条的
      while (
        i + 1 < L.length &&
        /^\s{2,}\S/.test(L[i + 1]) &&
        !ITEM.test(L[i + 1]) &&
        !/^\s*(`{3,}|~{3,}|\|)/.test(L[i + 1])
      )
        e.append(el('br'), ...inline(L[++i].trim()));
      F.append(e);
    } else if ((m = /^\s{0,3}>\s?(.*)$/.exec(l))) {
      flush();
      const q = [m[1]];
      while (/^\s{0,3}>/.test(L[i + 1] || '')) q.push(L[++i].replace(/^\s{0,3}>\s?/, ''));
      const e = el('blockquote');
      e.append(prose(q.join('\n')));
      F.append(e);
    } else p.push(l.trim());
  }
  flush();
  return F;
}
