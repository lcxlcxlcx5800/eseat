# 往一份假日志后面接一句“跑完了”，当作这趟车刚刚到站。python3 arrive.py 日志
import datetime as D, json, sys, uuid

path = sys.argv[1]
rows = [json.loads(x) for x in open(path, encoding="utf8")]
last = next(x for x in reversed(rows) if x.get("timestamp"))
now = D.datetime.now(D.timezone.utc)
row = {
    "parentUuid": str(uuid.uuid4()),
    "isSidechain": False,
    "message": {
        "model": "claude-opus-5-6",
        "id": "msg_end",
        "type": "message",
        "role": "assistant",
        "content": [{"type": "text", "text": "登录流程重构完了，测试全部通过。要不要顺手把注册页也改成一样的？"}],
        "stop_reason": "end_turn",
        "stop_sequence": None,
        "usage": {"input_tokens": 3, "cache_read_input_tokens": 90000, "output_tokens": 400},
    },
    "type": "assistant",
    "uuid": str(uuid.uuid4()),
    "timestamp": now.strftime("%Y-%m-%dT%H:%M:%S.") + "%03dZ" % (now.microsecond // 1000),
}
row.update({k: last[k] for k in ("userType", "entrypoint", "cwd", "sessionId", "version", "gitBranch") if k in last})
with open(path, "a", encoding="utf8") as f:
    f.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")
