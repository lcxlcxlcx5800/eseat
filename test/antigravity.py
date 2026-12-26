# 按真机上量到的格式造Antigravity的会话（内容是编的）。单独运行：python3 antigravity.py 家目录
import json, os, sys, sqlite3, datetime as D
from urllib.parse import quote

PST = D.timezone(D.timedelta(hours=-8))


def z(t):
    return t.strftime("%Y-%m-%dT%H:%M:%SZ")


def local(t):
    return t.astimezone(PST).strftime("%Y-%m-%dT%H:%M:%S-08:00")


def varint(n):
    return bytes([n]) if n < 128 else bytes([(n & 127) | 128, n >> 7])


def field(tag, b):
    return bytes([tag]) + varint(len(b)) + b


class AG:
    """一个会话：brain里的日志，conversations里的数据库，presence里的锁，cache里的标题"""

    def __init__(s, root, id, cwd, start, home="antigravity-cli", title="", wal=False):
        s.id, s.t, s.n, s.used = id, start, 0, 9000
        s.R = os.path.join(root, ".gemini", home)
        logs = os.path.join(s.R, "brain", id, ".system_generated", "logs")
        for d in (logs, *(os.path.join(s.R, x) for x in ("conversations", "cache", "presence"))):
            os.makedirs(d, exist_ok=True)
        s.p = os.path.join(logs, "transcript.jsonl")
        s.f = open(s.p, "w", encoding="utf-8")
        uri = "file://" + quote(cwd)
        s._db(uri.encode(), wal)
        s._title(uri, title)
        open(os.path.join(s.R, "presence", id + ".lock"), "w").close()

    def _db(s, uri, wal):
        blob = field(0x0A, field(0x0A, uri) + field(0x12, uri) + field(0x1A, uri))
        c = sqlite3.connect(os.path.join(s.R, "conversations", s.id + ".db"))
        c.execute("PRAGMA journal_mode=WAL")
        c.execute("PRAGMA wal_autocheckpoint=0")
        c.execute('CREATE TABLE trajectory_metadata_blob (id text DEFAULT "main", data blob, PRIMARY KEY (id))')
        c.execute("INSERT INTO trajectory_metadata_blob VALUES ('main', ?)", (blob,))
        c.commit()
        if wal:
            s.open = c  # 正在跑的会话：内容还在-wal里，没写回主文件
        else:
            c.execute("PRAGMA wal_checkpoint(TRUNCATE)")
            c.close()

    def _title(s, uri, title):
        p = os.path.join(s.R, "cache", "conversation_metadata.json")
        j = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {"conversations": {}}
        j["conversations"][s.id] = {
            "summary": {"ID": s.id, "Title": title, "Preview": "…", "NumSteps": 1, "WorkspaceURIs": [uri]},
            "is_internal": False,
        }
        json.dump(j, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

    def raw(s, **k):
        s.f.write(json.dumps({"step_index": s.n, **k}, ensure_ascii=False, separators=(",", ":")) + "\n")
        s.f.flush()
        s.n += 1
        os.utime(s.p, (s.t.timestamp(),) * 2)

    def user(s, text):
        s.raw(
            source="USER_EXPLICIT",
            type="USER_INPUT",
            status="DONE",
            created_at=z(s.t),
            content=f"<USER_REQUEST>\n{text}\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\n"
            f"The current local time is: {local(s.t)}.\n</ADDITIONAL_METADATA>",
        )

    def plan(s, text="", calls=(), secs=6, out=400):
        """模型的一步：created_at是开始的时间，写进文件的时候已经结束了"""
        t0 = s.t
        s.t += D.timedelta(seconds=secs)
        s.used += out + 900
        o = dict(source="MODEL", type="PLANNER_RESPONSE", status="DONE", created_at=z(t0), model="gemini-4-neon-high")
        o.update(input_tokens=900, cache_read_tokens=s.used, output_tokens=out)
        if text:
            o["content"] = text
        o["thinking"] = "……"
        if calls:
            o["tool_calls"] = [
                {"name": n, "args": {a: json.dumps(v, ensure_ascii=False) for a, v in args.items()}}
                for n, args in calls
            ]
        s.raw(**o)

    def result(s, secs=2, text="ok", status="DONE"):
        t0 = s.t
        s.t += D.timedelta(seconds=secs)
        body = f"Created At: {local(t0)}\nCompleted At: {local(s.t)}\n{text}"
        s.raw(source="MODEL", type="GENERIC", status=status, created_at=z(t0), content=body)

    def system(s, text):
        s.raw(source="SYSTEM", type="SYSTEM_MESSAGE", status="DONE", created_at=z(s.t), content=text)

    def error(s, text):
        s.raw(source="SYSTEM", type="ERROR_MESSAGE", status="DONE", error=text, created_at=z(s.t))


def uid(n):
    return f"a6000000-0000-4000-8000-{n:012d}"


def sample(root, now):
    ago = lambda m: now - D.timedelta(minutes=m)
    web, api = "/Users/me/Projects/web 前端", "/Users/me/Projects/api"
    a = AG(root, uid(1), web, ago(12), title="给首页换一套插画", wal=True)
    a.user("给首页换一套插画，风格轻一点\n先看看现在用的是哪几张")
    a.plan(calls=[("read_file", {"Path": web + "/src/Home.tsx"}), ("read_file", {"Path": web + "/src/hero.css"})])
    a.result()
    a.result()
    a.plan("先搜一下参考", [("search_web", {"query": "light illustration style 参考"})])
    a.result(4)
    a.plan(
        calls=[
            ("edit_file", {"Path": web + "/src/Home.tsx", "Target": 'x "y"\n', "Replacement": "图" * 90000}),
            ("run_command", {"CommandLine": "npm run test -- --watch=false", "toolSummary": "跑一遍测试"}),
        ]
    )
    a.result(1)
    a.result(41, "Command exited with code 1.\nFAIL")
    a.plan(calls=[("write_file", {"Path": web + "/src/art/hero.svg", "Content": "<svg/>"})])
    a.result(1)
    a.plan("换好了，要不要把旧图删掉？", secs=9, out=1200)
    b = AG(root, uid(2), api, ago(3))  # 命令转到后台，话先说完了：不算到站
    b.user("<orca_context>\nOrca替它写的背景，不算你说的话\n</orca_context>\n[Orca: 来自看板]\n把登录接口的限流补上")
    b.plan(calls=[("run_command", {"CommandLine": "cd api && go test ./...", "WaitMsBeforeAsync": 500})])
    b.result(1, "Background command is still running", "RUNNING")
    b.plan("测试在后台跑，等它结束")
    c = AG(root, uid(3), api, ago(2))  # 子agent：第一步是系统替它写的
    c.system(f"The following is a <SYSTEM_MESSAGE> not actually sent by the user. [Message] sender={b.id} content=看限流")
    c.plan(calls=[("read_file", {"Path": api + "/limit.go"})])
    d = AG(root, uid(4), "/Users/me/Projects/docs", ago(5), home="antigravity")
    d.user("这页的配色怎么选？")
    d.plan(calls=[("ask_question", {"questions": [{"question": "想要深色还是浅色？", "options": ["深", "浅"]}]})])
    e = AG(root, uid(5), "/Users/me/Projects/blog", ago(8))
    e.user("发一篇更新日志")
    e.error("API error (attempt 1): transport error (HTTP 503)")
    e.t += D.timedelta(minutes=1)
    e.error("You have exhausted your quota. Resets at 5:00 AM")
    return a, b, c, d, e


if __name__ == "__main__":
    keep = sample(sys.argv[1], D.datetime.now(D.timezone.utc).replace(microsecond=0))
    print("ok", flush=True)
    if len(sys.argv) > 2:
        sys.stdin.read()  # 数据库先不关，-wal就还在
