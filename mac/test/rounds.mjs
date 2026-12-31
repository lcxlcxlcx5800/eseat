// 编一份走了九轮的日志：改了二十来个文件，跑过测试，查过网页，报过错，叫过帮手，提交过几回。横卷该是一片湖
import fs from 'fs';
export const ID = 'dddddddd-1111-2222-3333-444444444444';
export function rounds(home) {
  const cwd = '/Users/me/Projects/web',
    dir = `${home}/.claude/projects/-Users-me-Projects-web`,
    L = [];
  let n = 0,
    t = Date.now() - 6 * 36e5;
  const say = (o) =>
      L.push(
        JSON.stringify({
          ...{ parentUuid: null, isSidechain: false, cwd, sessionId: ID, entrypoint: 'cli' },
          ...{ uuid: `d${n++}`, timestamp: new Date(t).toISOString() },
          ...o,
        }),
      ),
    asst = (content, stop_reason) =>
      say({
        type: 'assistant',
        message: {
          ...{ id: `m${n}`, model: 'claude-opus-5-6', role: 'assistant' },
          ...{ content: [content], stop_reason, usage: { output_tokens: 10 } },
        },
      }),
    user = (content) => say({ type: 'user', message: { role: 'user', content } }),
    use = (name, input, s, is_error = false) => {
      const id = `toolu_${n}`;
      asst({ type: 'tool_use', id, name, input }, 'tool_use');
      t += s * 1e3;
      user([{ type: 'tool_result', tool_use_id: id, content: is_error ? '没过' : 'ok', is_error }]);
    };
  for (let i = 0; i < 9; i++) {
    user(`第${i + 1}件事`);
    if (!i) say({ type: 'custom-title', customTitle: '重做结账页' });
    t += 20e3;
    for (let j = 0; j < 1 + ((i * 7) % 4); j++) {
      use('Edit', { file_path: `${cwd}/src/f${i}-${j}.ts`, old_string: 'a', new_string: 'b' }, 4);
      t += 60e3;
    }
    if (i % 3 === 1) use('Bash', { command: 'npm test', description: '跑测试' }, 90, i === 4);
    if (i % 4 === 2) use('WebSearch', { query: '表单' }, 5);
    if (i === 5) use('Task', { description: '看看别处', prompt: '看看', subagent_type: 'Explore' }, 60);
    if (i % 3 === 2) use('Bash', { command: 'git commit -m x', description: '提交改动' }, 2);
    t += 30e3;
    asst({ type: 'text', text: '好了。' }, 'end_turn');
    t += 15 * 60e3;
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${ID}.jsonl`, L.join('\n') + '\n');
  return ID;
}
