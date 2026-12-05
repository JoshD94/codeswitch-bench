#!/usr/bin/env python3
import json
import random
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
TASKS = ROOT / "tasks"
OUT = TASKS / "subsets" / "human_subset_v1.json"
LANGS = ["id", "ko", "zh", "es", "ja"]
CATS = ["1a", "1b", "2a", "2b", "3"]
CLOSED = {
    "gpt-transcribe",
    "gpt-4o-transcribe",
    "gemini-3.5-transcribe",
    "assemblyai-stt-3.7",
    "mai-transcribe-2",
    "voxtral-mini-transcribe-3",
    "grok-stt",
    "elevenlabs-scribe-v3",
    "deepgram-nova-3",
}
N_HARD = 5
N_CONTROL = 3
SEED = 20261205


def main():
    fails = defaultdict(list)
    mers = defaultdict(list)
    for line in GRADED.open():
        r = json.loads(line)
        if r["source"] != "tts" or r["hint"] != "none" or r["model"] not in CLOSED:
            continue
        fails[r["id"]].append(0 if r["pass_lenient"] else 1)
        if r.get("mer") is not None:
            mers[r["id"]].append(r["mer"])

    rng = random.Random(SEED)
    picks = []
    texts = {}
    for lang in LANGS:
        rows = [json.loads(l) for l in (TASKS / f"{lang}.jsonl").open() if l.strip()]
        for cat in CATS:
            items = []
            for t in rows:
                if t["category"] != cat:
                    continue
                f = fails.get(t["id"])
                if not f:
                    continue
                share = sum(f) / len(f)
                mer = sum(mers[t["id"]]) / len(mers[t["id"]]) if mers[t["id"]] else 0.0
                items.append((share, mer, t["id"]))
                texts[t["id"]] = t["text"]
            items.sort(key=lambda x: (-x[0], -x[1], x[2]))
            hard = items[:N_HARD]
            rest = sorted(items[N_HARD:], key=lambda x: x[2])
            control = rng.sample(rest, N_CONTROL)
            for pick, group in (("hard", hard), ("control", control)):
                for share, mer, tid in group:
                    picks.append({"id": tid, "lang": lang, "category": cat, "pick": pick, "tts_fail_share": round(share, 4), "tts_mean_mer": round(mer, 4)})

    OUT.write_text(json.dumps({"seed": SEED, "models": sorted(CLOSED), "source": "tts", "hint": "none", "grading": "lenient", "items": picks}, ensure_ascii=False, indent=1) + "\n")

    print(f"wrote {len(picks)} items to {OUT.relative_to(ROOT)}")
    print(f"{'lang':<5}{'hard':>5}{'ctrl':>5}{'hard fail':>11}{'ctrl fail':>11}")
    for lang in LANGS:
        h = [p for p in picks if p["lang"] == lang and p["pick"] == "hard"]
        c = [p for p in picks if p["lang"] == lang and p["pick"] == "control"]
        hm = sum(p["tts_fail_share"] for p in h) / len(h)
        cm = sum(p["tts_fail_share"] for p in c) / len(c)
        print(f"{lang:<5}{len(h):>5}{len(c):>5}{hm:>11.2f}{cm:>11.2f}")
    print("top hard examples:")
    for p in sorted((p for p in picks if p["pick"] == "hard"), key=lambda p: (-p["tts_fail_share"], -p["tts_mean_mer"]))[:5]:
        print(f"  {p['id']} fail={p['tts_fail_share']:.2f} mer={p['tts_mean_mer']:.2f} {texts[p['id']]}")


if __name__ == "__main__":
    main()
