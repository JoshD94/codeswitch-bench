import json, os, signal, subprocess, sys
from pathlib import Path
W = Path.home() / "Documents/projects/codeswitch-bench-worktrees/oai"
os.chdir(W)
PERSONAL = str(Path.home() / ".local/bin/personal")
ENV = dict(os.environ, GIT_AUTHOR_NAME="Joshua Dirga", GIT_COMMITTER_NAME="Joshua Dirga", GIT_AUTHOR_EMAIL="123490950+JoshD94@users.noreply.github.com", GIT_COMMITTER_EMAIL="123490950+JoshD94@users.noreply.github.com")
msg = sys.argv[1] if len(sys.argv) > 1 else "Add tts-openai STT results"
paths = sys.argv[2:] or ["results/raw"]

def sh(*a, check=True, cap=True):
    r = subprocess.run(a, env=ENV, capture_output=cap, text=True)
    if check and r.returncode:
        raise SystemExit(f"{a}: {r.stderr}")
    return r.stdout

def key(r):
    return (r["id"], r["model"], r["source"], r["hint"])

def mine(r):
    return r["source"] == "tts-openai" or (r["model"] == "soniox-stt-async" and r["source"] == "tts")

def merge(base_text, local_text):
    base = [l for l in base_text.splitlines() if l.strip()]
    ok = {key(json.loads(l)) for l in base if json.loads(l).get("error") is None}
    seen = {key(json.loads(l)) for l in base}
    add = {}
    for line in local_text.splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        k = key(r)
        if not mine(r) or k in ok:
            continue
        if r.get("error") is None:
            add[k] = line
        elif k not in seen and k not in add:
            add[k] = line
    restore = [l for l in (W.parent / "logs/restore.jsonl").read_text().splitlines() if l.strip()]
    first = json.loads(base[0])["model"] if base else None
    extra = [l for l in restore if json.loads(l)["model"] == first and l not in set(base)]
    return "\n".join(base + extra + list(add.values())) + "\n"

pids = [p for p in sh("pgrep", "-f", "eval/(run_api|adapters_extra)\\.py.*tts-openai|adapters_extra\\.py.*soniox", check=False).split()]
for p in pids:
    os.kill(int(p), signal.SIGSTOP)
try:
    for attempt in range(6):
        sh(PERSONAL, "git", "fetch", "-q", "origin")
        for f in sorted(Path("results/raw").glob("*.jsonl")):
            base = subprocess.run(["git", "show", f"origin/main:{f}"], capture_output=True, text=True).stdout
            f.write_text(merge(base, f.read_text(encoding="utf-8")), encoding="utf-8")
        sh("git", "reset", "-q", "--mixed", "origin/main")
        sh("git", "add", *paths)
        if not sh("git", "diff", "--cached", "--name-only").strip():
            print("nothing to commit"); break
        sh("git", "commit", "-q", "-m", msg, "-m", "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
        r = subprocess.run([PERSONAL, "git", "push", "-q", "origin", "HEAD:main"], env=ENV, capture_output=True, text=True)
        if r.returncode == 0:
            print("pushed", sh("git", "log", "-1", "--format=%h %s").strip()); break
        print("push rejected, retry", r.stderr[-200:])
finally:
    for p in pids:
        try:
            os.kill(int(p), signal.SIGCONT)
        except ProcessLookupError:
            pass
