#!/usr/bin/env python3
"""Cost report for the subagents of a Claude Code session.

Usage: scripts/agent-cost.py <session-id | --last N> [--root DIR]

Reads <root>/<session>/subagents/*.jsonl (and the .meta.json beside each) and
prints one row per agent: type, model, input and output tokens, wall time,
model time against tool time, tool calls. Input counts fresh input plus cache
creation plus cache reads. Model time is the gap from the message that
prompted a reply to that reply; tool time is the gap from a tool call to its
result. Both are read from transcript timestamps, so they are approximations.
"""
import glob
import json
import os
import subprocess
import sys
from datetime import datetime

def default_root():
    # Claude Code names a project folder after the main checkout's path, "/" and "." replaced by "-".
    common = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                            capture_output=True, text=True).stdout.strip()
    checkout = os.path.dirname(common) if common else os.getcwd()
    name = checkout.replace("/", "-").replace(".", "-")
    return os.path.expanduser("~/.claude/projects/" + name)


DEFAULT_ROOT = default_root()


def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp()


def read_agent(path):
    meta = {}
    mpath = path[: -len(".jsonl")] + ".meta.json"
    if os.path.exists(mpath):
        with open(mpath) as f:
            meta = json.load(f)
    msgs = {}  # message id -> usage of its last line (streamed lines repeat an id)
    times = []
    model_t = tool_t = 0.0
    calls = {}
    prev = None  # (kind, time) of the previous user/assistant line
    models = []
    with open(path) as f:
        for line in f:
            e = json.loads(line)
            if e.get("type") not in ("user", "assistant") or not e.get("timestamp"):
                continue
            t = ts(e["timestamp"])
            times.append(t)
            m = e.get("message") or {}
            if e["type"] == "assistant":
                u = m.get("usage") or {}
                msgs[m.get("id") or e.get("uuid")] = u
                if m.get("model") and m["model"] not in models:
                    models.append(m["model"])
                if prev and not (prev[0] == "assistant" and prev[2] == m.get("id")):
                    model_t += t - prev[1]
                calls[m.get("id") or e.get("uuid")] = sum(
                    1 for c in m.get("content") or [] if isinstance(c, dict) and c.get("type") == "tool_use"
                )
                prev = ("assistant", t, m.get("id"))
            else:
                if prev and prev[0] == "assistant":
                    tool_t += t - prev[1]
                prev = ("user", t, None)
    inp = sum(
        (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0)
        for u in msgs.values()
    )
    out = sum(u.get("output_tokens") or 0 for u in msgs.values())
    return {
        "agent": os.path.basename(path)[: -len(".jsonl")],
        "type": meta.get("agentType", "?"),
        "model": ",".join(models) or meta.get("model", "?"),
        "input": inp,
        "output": out,
        "wall": (max(times) - min(times)) if times else 0.0,
        "model_time": model_t,
        "tool_time": tool_t,
        "calls": sum(calls.values()),
    }


def report(session_dir):
    rows = [read_agent(p) for p in sorted(glob.glob(os.path.join(session_dir, "subagents", "*.jsonl")))]
    rows.sort(key=lambda r: r["agent"])
    return rows


def fmt(rows):
    head = f"{'type':<10} {'model':<20} {'in':>10} {'out':>8} {'wall':>7} {'model':>7} {'tool':>7} {'calls':>5}"
    lines = [head]
    for r in rows:
        lines.append(
            f"{r['type']:<10} {r['model']:<20} {r['input']:>10} {r['output']:>8} "
            f"{r['wall'] / 60:>6.1f}m {r['model_time'] / 60:>6.1f}m {r['tool_time'] / 60:>6.1f}m {r['calls']:>5}"
        )
    return "\n".join(lines)


def sessions(root, last):
    dirs = [d for d in glob.glob(os.path.join(root, "*", "subagents"))]
    dirs.sort(key=os.path.getmtime, reverse=True)
    return [os.path.dirname(d) for d in dirs[:last]]


def main(argv):
    root = DEFAULT_ROOT
    if "--root" in argv:
        i = argv.index("--root")
        root = argv[i + 1]
        argv = argv[:i] + argv[i + 2 :]
    if len(argv) == 2 and argv[0] == "--last":
        dirs = sessions(root, int(argv[1]))
    elif len(argv) == 1 and not argv[0].startswith("-"):
        dirs = [os.path.join(root, argv[0])]
    else:
        print(__doc__.split("\n\n")[1].strip(), file=sys.stderr)
        return 2
    for d in dirs:
        print(f"session {os.path.basename(d)}")
        print(fmt(report(d)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
