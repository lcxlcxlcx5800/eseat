# 造一批和真实格式一致的会话日志（内容是编的），用来端到端测试
import json, os, sys, random, datetime as D, uuid

root = sys.argv[1]
now = D.datetime.now(D.timezone.utc)
random.seed(5)


def iso(t):
    return t.strftime("%Y-%m-%dT%H:%M:%S.") + "%03dZ" % (t.microsecond // 1000)


cl = os.path.join(root, ".claude/projects")
cx = os.path.join(root, ".codex/sessions")
FILES = [
    "src/app.tsx",
    "src/api/login.ts",
    "src/components/Nav.tsx",
    "server/auth.py",
    "README.md",
    "tests/login.test.ts",
    "src/utils/日期.ts",
]


class CC:
    def __init__(s, proj, name, start, entry="cli", model="claude-opus-5-6"):
        s.id = str(uuid.UUID(int=random.getrandbits(128)))
        s.cwd = "/Users/me/Projects/" + proj
        d = os.path.join(cl, s.cwd.replace("/", "-"))
        os.makedirs(d, exist_ok=True)
        s.p = os.path.join(d, s.id + ".jsonl")
        s.t = start
        s.f = open(s.p, "w", encoding="utf-8")
        s.e = entry
        s.m = model
        s.n = 0
        if name:
            s.raw({"type": "custom-title", "customTitle": name, "sessionId": s.id})
            s.raw({"type": "agent-name", "agentName": name, "sessionId": s.id})

    def raw(s, o):
        s.f.write(json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "\n")
        s.f.flush()

    def base(s):
        return {"parentUuid": str(uuid.uuid4()), "isSidechain": False}

    def tail(s):
        return {
            "uuid": str(uuid.uuid4()),
            "timestamp": iso(s.t),
            "userType": "external",
            "entrypoint": s.e,
            "cwd": s.cwd,
            "sessionId": s.id,
            "version": "2.1.345",
            "gitBranch": "main",
        }

    def adv(s, x):
        s.t += D.timedelta(seconds=x)

    def prompt(s, t, **k):
        s.raw(
            {
                **s.base(),
                "promptId": str(uuid.uuid4()),
                "type": "user",
                "message": {"role": "user", "content": t},
                **k,
                **s.tail(),
            }
        )

    def asst(s, blocks, stop=None):
        s.n += 1
        for b in blocks:
            s.raw(
                {
                    **s.base(),
                    "message": {
                        "model": s.m,
                        "id": "msg_%06d" % s.n,
                        "type": "message",
                        "role": "assistant",
                        "content": [b],
                        "stop_reason": stop,
                        "stop_sequence": None,
                        "usage": {"input_tokens": 3, "cache_read_input_tokens": 90000, "output_tokens": 400},
                    },
                    "requestId": "req_x",
                    "type": "assistant",
                    **s.tail(),
                }
            )

    def tool(s, name, inp, secs=3, err=False, out="ok", res=None):
        i = "toolu_%08x" % random.getrandbits(32)
        s.asst([{"type": "tool_use", "id": i, "name": name, "input": inp, "caller": {"type": "direct"}}], "tool_use")
        s.adv(secs)
        s.raw(
            {
                **s.base(),
                "promptId": "p",
                "type": "user",
                "message": {
                    "role": "user",
                    "content": [{"tool_use_id": i, "type": "tool_result", "content": out, "is_error": err}],
                },
                **s.tail(),
                "toolUseResult": res
                or {
                    "type": "text",
                    "stdout": '"type":"assistant" "name":"Edit"',
                    "timestamp": "1999-01-01T00:00:00Z",
                },
                "sourceToolAssistantUUID": "x",
            }
        )
        return i

    def end(s, t, bg=0, summary=True):
        s.asst([{"type": "text", "text": t}], "end_turn")
        s.adv(0.2)
        s.raw(
            {
                **s.base(),
                "type": "system",
                "subtype": "stop_hook_summary",
                "hookCount": 1,
                "hookInfos": [],
                "hookErrors": [],
                "preventedContinuation": False,
                "hasOutput": False,
                **s.tail(),
            }
        )
        s.raw(
            {
                **s.base(),
                "type": "system",
                "subtype": "turn_duration",
                "durationMs": 1000,
                "messageCount": 9,
                "pendingBackgroundAgentCount": bg,
                "isMeta": False,
                **s.tail(),
            }
        )


def work(s, k):
    for _ in range(k):
        r = random.random()
        f = random.choice(FILES)
        if r < 0.34:
            s.tool(
                "Edit",
                {
                    "replace_all": False,
                    "old_string": 'a "quoted" \n line\t' * 30,
                    "new_string": "b",
                    "file_path": s.cwd + "/" + f,
                },
                2,
            )
        elif r < 0.5:
            s.tool("Read", {"file_path": s.cwd + "/" + f}, 1, out='const x = "type\\":\\"assistant";\n' * 40)
        elif r < 0.62:
            s.tool("Grep", {"pattern": "useAuth\\(", "path": "src"}, 1)
        elif r < 0.86:
            s.tool(
                "Bash",
                {"command": "npm test -- --watch=false", "description": "运行单元测试"},
                random.choice([4, 9, 25, 60]),
                err=random.random() < 0.2,
                out="1 failed",
            )
        elif r < 0.92:
            s.tool("WebSearch", {"query": "react 19 useActionState 示例"}, 4)
        elif r < 0.96:
            s.tool("Agent", {"description": "检查登录流程", "prompt": "x" * 500, "subagent_type": "Explore"}, 30)
        else:
            s.tool("Bash", {"command": "git commit -m 'fix: 登录'", "description": "提交改动"}, 1)
        s.adv(random.uniform(2, 30))


def day(d, h, m=0):
    t = (now - D.timedelta(days=d)).replace(hour=h, minute=m, second=3, microsecond=120000)
    return t


names = [
    "web-dashboard",
    "login-refactor",
    "docs-site",
    "fix-ci",
    "mobile-nav",
    "data-export",
    "release-notes",
    "perf-pass",
]
for d in range(26, 0, -1):
    for j in range(random.choice([1, 2, 3, 4])):
        s = CC(
            random.choice(["web", "api", "docs-site"]),
            random.choice(names) if random.random() < 0.7 else None,
            day(d, random.choice([1, 4, 7, 15, 18, 21]), random.randrange(60)),
        )
        if random.random() < 0.5:
            s.raw({"type": "ai-title", "aiTitle": "整理登录页的表单校验", "sessionId": s.id})
        for k in range(random.choice([1, 1, 2, 4])):
            s.prompt(
                random.choice(
                    [
                        "把登录页拆成三个组件，保持现有行为",
                        "修一下CI里偶发失败的用例",
                        "给导出功能加进度条",
                        "看看为什么首屏这么慢\n顺便记一下结论",
                    ]
                )
            )
            s.adv(5)
            work(s, random.choice([4, 9, 22, 60]))
            s.end("改完了：拆成三个组件，测试全部通过。")
            s.adv(random.choice([60, 400, 4000]))
        s.f.close()
        os.utime(s.p, (s.t.timestamp(),) * 2)
# 现在正在发生的几趟
A = CC("web", "web-dashboard", now - D.timedelta(minutes=52))
A.prompt("重构登录流程，跑通全部测试")
A.adv(4)
work(A, 30)
A.t = now - D.timedelta(seconds=5)
A.tool("Edit", {"file_path": A.cwd + "/src/app.tsx", "old_string": "a", "new_string": "b"}, 1)
B = CC("api", "login-refactor", now - D.timedelta(minutes=34))
B.prompt("检查鉴权中间件")
work(B, 8)
B.t = now - D.timedelta(minutes=6)
B.end("鉴权中间件没有问题，但有两处可以简化，要不要我一起改？")
E = CC("docs-site", "docs-site", now - D.timedelta(minutes=20))
E.prompt("把文档站升级到新版")
work(E, 5)
E.t = now - D.timedelta(minutes=2)
E.asst(
    [
        {
            "type": "tool_use",
            "id": "toolu_ask",
            "name": "AskUserQuestion",
            "input": {"questions": [{"question": "用哪个主题？"}]},
        }
    ],
    "tool_use",
)
G = CC("api", "quota-hit", now - D.timedelta(minutes=70))
G.prompt("批量改接口")
work(G, 5)
G.t = now - D.timedelta(minutes=11)
G.raw(
    {
        **G.base(),
        "message": {
            "model": "<synthetic>",
            "id": "x",
            "type": "message",
            "role": "assistant",
            "content": [{"type": "text", "text": "You've hit your limit · resets 9:40pm (America/Los_Angeles)"}],
            "stop_reason": "stop_sequence",
        },
        "isApiErrorMessage": True,
        "type": "assistant",
        **G.tail(),
    }
)
T = CC("web", "long-build", now - D.timedelta(minutes=15))
T.prompt("构建并部署预览")
work(T, 3)
T.t = now - D.timedelta(seconds=95)
T.asst(
    [
        {
            "type": "tool_use",
            "id": "toolu_long",
            "name": "Bash",
            "input": {"command": "npm run build && npm run deploy", "description": "构建并部署"},
        }
    ],
    "tool_use",
)
P = CC("api", "headless", now - D.timedelta(minutes=9), "sdk-cli")
P.prompt("夜间检查")
work(P, 3)
P.end("done")
open(os.path.join(cl, "-Users-me-Projects-web", "partial.jsonl"), "w").write('{"type":"user","mess')
os.makedirs(os.path.join(os.path.dirname(A.p), A.id, "subagents"), exist_ok=True)


# Codex
def cdx(start, src, cwd, done, cmds):
    d = start.astimezone()
    q = os.path.join(cx, d.strftime("%Y/%m/%d"))
    os.makedirs(q, exist_ok=True)
    i = str(uuid.UUID(int=random.getrandbits(128)))
    p = os.path.join(q, "rollout-%s-%s.jsonl" % (d.strftime("%Y-%m-%dT%H-%M-%S"), i))
    t = [start]
    f = open(p, "w", encoding="utf-8")

    def w(ty, pl, s=1):
        f.write(
            json.dumps({"timestamp": iso(t[0]), "type": ty, "payload": pl}, ensure_ascii=False, separators=(",", ":"))
            + "\n"
        )
        t[0] += D.timedelta(seconds=s)

    w(
        "session_meta",
        {
            "session_id": i,
            "id": i,
            "timestamp": iso(start),
            "cwd": cwd,
            "originator": "codex_cli_rs",
            "cli_version": "0.160.0",
            "source": src,
            "base_instructions": {"text": "x" * 3000},
        },
    )
    w("event_msg", {"type": "task_started", "turn_id": "1", "model_context_window": 400000})
    w("turn_context", {"cwd": cwd, "approval_policy": "never", "model": "gpt-6.2-sol"})
    w(
        "response_item",
        {"type": "message", "role": "user", "content": [{"type": "input_text", "text": "审一下这次改动"}]},
    )
    w("event_msg", {"type": "user_message", "message": "审一下这次改动，重点看鉴权", "images": []})
    for c in cmds:
        if c[0] == "patch":
            w(
                "response_item",
                {
                    "type": "custom_tool_call",
                    "status": "completed",
                    "call_id": "c1",
                    "name": "apply_patch",
                    "input": "*** Begin Patch\n*** Update File: server/auth.py\n@@\n-x\n+y\n+y2\n*** Add File: server/新文件.py\n+z\n*** End Patch",
                },
            )
            w("response_item", {"type": "custom_tool_call_output", "call_id": "c1", "output": "ok"})
        else:
            w(
                "response_item",
                {
                    "type": "function_call",
                    "name": "exec_command",
                    "arguments": json.dumps({"cmd": c[1], "workdir": cwd}),
                    "call_id": "c2",
                },
                c[2],
            )
            w(
                "response_item",
                {"type": "function_call_output", "call_id": "c2", "output": "Process exited with code %d\nout" % c[3]},
            )
        w(
            "event_msg",
            {
                "type": "token_count",
                "info": {
                    "total_token_usage": {
                        "input_tokens": 9,
                        "cached_input_tokens": 1,
                        "output_tokens": 777,
                        "reasoning_output_tokens": 5,
                        "total_tokens": 9,
                    },
                    "last_token_usage": {"output_tokens": 3},
                },
                "rate_limits": None,
            },
        )
    if done:
        w("event_msg", {"type": "agent_message", "message": "两处问题", "phase": "final"})
        w(
            "event_msg",
            {
                "type": "task_complete",
                "turn_id": "1",
                "last_agent_message": "发现两处问题：\n1. 过期时间没校验",
                "duration_ms": 9000,
            },
        )
    f.close()
    os.utime(p, (t[0].timestamp(),) * 2)
    return p


cdx(
    now - D.timedelta(minutes=3),
    "cli",
    "/Users/me/Projects/api",
    False,
    [("sh", 'rg "expire" server', 2, 0), ("patch",), ("sh", "pytest -q", 8, 1)],
)
cdx(now - D.timedelta(days=2, hours=3), "exec", "/Users/me/Projects/web", True, [("sh", "git diff", 2, 0), ("patch",)])
cdx(now - D.timedelta(days=1, hours=1), {"subagent": "review"}, "/Users/me/Projects/web", True, [("sh", "ls", 1, 0)])
# 记账用的一趟：改了几行、提交了哪几笔、测试过没过，都有数可对
V = CC("shop", "ledger", now - D.timedelta(days=2, hours=2))


def hunk(*lines):
    return {"oldStart": 3, "oldLines": 4, "newStart": 3, "newLines": 5, "lines": list(lines)}


def edit(f, *hunks, err=False):
    old = 'const a = ["+x", "-y"];\nfoo("a",\n' * 9
    V.tool(
        "Edit",
        {"file_path": V.cwd + "/" + f, "old_string": "a", "new_string": "b"},
        2,
        err=err,
        res="Error: 没找到要换的那一段"
        if err
        else {
            "filePath": V.cwd + "/" + f,
            "oldString": "a",
            "newString": "b",
            "originalFile": old,
            "structuredPatch": list(hunks),
            "userModified": False,
            "replaceAll": False,
        },
    )


def write(f, text, kind="create", patch=()):
    V.tool(
        "Write",
        {"file_path": V.cwd + "/" + f, "content": text},
        2,
        res={
            "type": kind,
            "filePath": V.cwd + "/" + f,
            "content": text,
            "structuredPatch": list(patch),
            "originalFile": None if kind == "create" else 'x,"+旧的"\n',
        },
    )


def bash(cmd, out="", err=False):
    V.tool(
        "Bash",
        {"command": cmd, "description": "跑一下"},
        2,
        err=err,
        out=out,
        res={"stdout": out, "stderr": "", "interrupted": False, "isImage": False},
    )


V.prompt("先热个身")
edit("src/old.ts", hunk("+a"))
V.end("好")
V.adv(30)
V.prompt("把登录页换成三种方式")
V.adv(3)
edit("src/登录 页.tsx", hunk(" keep", '-  foo("a",', '+  foo("b",', '+  bar(["+z", "-q"]),', " "), hunk("-", "+++"))
edit("src/登录 页.tsx", hunk('+  "x",'))
edit("src/gone.ts", err=True)
write("src/新的.ts", 'one\n"two\\n",\nthree')
write("src/空的.ts", "")
write("src/有的.ts", "z\n", "update", [hunk("-a", "-b", "+z")])
bash("npm test", "2 failed", err=True)
bash("npm test -- --run", "ok")
bash("cat notes.md", "[main 1234567] 这是笔记里的字，不是提交")
bash("git add -A && git commit -m '三种方式'", "[main a41f9c2] 登录页换成三种方式，\"旧的\"留着\n 3 files changed, 9 insertions(+)")
bash("git commit -qm '悄悄的一笔'")
bash("git push", "To github.com:me/shop\n   a41f9c2..b51d002  main -> main")
V.end("三种方式都接好了。")
os.utime(V.p, (V.t.timestamp(),) * 2)
print(A.p)
