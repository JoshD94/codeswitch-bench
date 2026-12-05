import json
from collections import defaultdict
from pathlib import Path

from build_site_data import EXCLUDED, LANGUAGES, MODELS

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "public" / "explorer-data"
HINTS = ("none", "lang")
SOURCES = ("tts", "tts-openai", "human")
OPENAI_AUDIO = ROOT / "web" / "public" / "audio" / "tts-openai"
HUMAN_AUDIO = ROOT / "web" / "public" / "audio" / "human"
DETAIL_KEY = {"tts": "", "tts-openai": "oa_", "human": "hu_"}


def load_tasks():
    tasks = []
    for lang in LANGUAGES:
        for line in (ROOT / "tasks" / f"{lang['id']}.jsonl").read_text().splitlines():
            if line.strip():
                tasks.append(json.loads(line))
    return tasks


def main():
    tasks = load_tasks()
    runs = defaultdict(dict)
    seen = set()
    for line in (ROOT / "results" / "graded.jsonl").read_text().splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        if r["source"] not in SOURCES or r["hint"] not in HINTS or r["model"] in EXCLUDED:
            continue
        seen.add(r["model"])
        runs[(r["id"], r["source"], r["hint"])][r["model"]] = r
    order = [m for m in MODELS if m in seen] + sorted(seen - set(MODELS))
    models = [{"id": m, "name": MODELS[m][0] if m in MODELS else m} for m in order]

    def code(task_id, source, hint):
        got = runs.get((task_id, source, hint), {})
        out = []
        for m in order:
            r = got.get(m)
            if r is None:
                out.append("-")
            else:
                out.append(str(int(bool(r["pass_strict"])) + 2 * int(bool(r.get("pass_adjudicated")))))
        return "".join(out)

    index = []
    chunks = defaultdict(dict)
    for t in tasks:
        oa_audio = (OPENAI_AUDIO / t["lang"] / f"{t['id']}.mp3").exists()
        hu_audio = (HUMAN_AUDIO / t["lang"] / f"{t['id']}.mp3").exists()
        index.append([t["id"], t["text"], [k["text"] for k in t["keys"]], code(t["id"], "tts", "none"), code(t["id"], "tts", "lang"), code(t["id"], "tts-openai", "none"), code(t["id"], "tts-openai", "lang"), int(oa_audio), int(hu_audio), code(t["id"], "human", "none"), code(t["id"], "human", "lang")])
        detail = {"keys": [{"text": k["text"], "gloss": k.get("gloss"), "accept": k.get("accept", []) + k.get("accept_translit", [])} for k in t["keys"]]}
        for source in SOURCES:
            for hint in HINTS:
                got = runs.get((t["id"], source, hint), {})
                key = DETAIL_KEY[source] + hint
                detail[key] = [[got[m]["text"], got[m].get("fail_label")] if m in got else None for m in order]
        chunks[t["lang"]][t["id"]] = detail

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "index.json").write_text(json.dumps({"models": models, "tasks": index}, ensure_ascii=False, separators=(",", ":")))
    for lang, data in chunks.items():
        (OUT / f"{lang}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    for p in sorted(OUT.glob("*.json")):
        print(p.relative_to(ROOT), p.stat().st_size)


if __name__ == "__main__":
    main()
