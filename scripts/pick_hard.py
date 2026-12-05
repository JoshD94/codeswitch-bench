#!/usr/bin/env python3
import json
import random
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
TASKS = ROOT / "tasks"
OUT = TASKS / "subsets" / "human_subset_hard50.json"
V1 = TASKS / "subsets" / "human_subset_v1.json"
SITE = ROOT / "web" / "public" / "hard_cases.json"
LANGS = ["id", "ko", "zh", "es", "ja"]
CATS = ["1a", "1b", "2a", "2b", "3"]
PER_CAT = 2
FULL = 1250
PREFER_WITHIN = 0.06
SEED = 20261205
KEEP_RECORDED = {"ko-1a-001"}
RULE = (
    "TTS audio, no language hint, every model with all 1,250 tasks graded; fail share = share of those models "
    "failing the adjudicated grade (lenient where no adjudication). Per language and category take the 2 hardest, "
    "skipping tasks every model fails; a task from human_subset_v1 replaces a harder one if within 6 points; "
    "ties prefer a new key position, then a new domain, then a seeded shuffle."
)


def passed(r):
    v = r.get("pass_adjudicated")
    return r["pass_lenient"] if v is None else v


def main():
    rows = [json.loads(l) for l in GRADED.open() if l.strip()]
    tts = [r for r in rows if r["source"] == "tts" and r["hint"] == "none"]
    cover = Counter(r["model"] for r in tts)
    models = sorted(m for m, n in cover.items() if n >= FULL)
    by_id = defaultdict(list)
    for r in tts:
        if r["model"] in models:
            by_id[r["id"]].append(r)
    wispr = {r["id"]: r for r in tts if r["model"] == "wispr-flow"}
    v1 = json.loads((V1 if V1.exists() else OUT).read_text())
    if not V1.exists():
        V1.write_text(json.dumps(v1, ensure_ascii=False, indent=1) + "\n")
    v1_ids = {i["id"] for i in v1["items"]}

    rng = random.Random(SEED)
    picks, cases, all_fail = [], [], []
    for lang in LANGS:
        tasks = [json.loads(l) for l in (TASKS / f"{lang}.jsonl").open() if l.strip()]
        for cat in CATS:
            items = []
            for t in tasks:
                if t["category"] != cat or t["id"] not in by_id:
                    continue
                rs = by_id[t["id"]]
                share = sum(0 if passed(r) else 1 for r in rs) / len(rs)
                mer = sum(r["mer"] or 0 for r in rs) / len(rs)
                if share >= 1.0:
                    all_fail.append((t["id"], t["text"], [k["text"] for k in t["keys"]]))
                    continue
                items.append({"t": t, "share": share, "mer": mer, "tie": rng.random()})
            items.sort(key=lambda x: (-x["share"], -x["mer"], x["tie"]))
            chosen = []
            for _ in range(PER_CAT):
                top = items[0]["share"]
                pool = [x for x in items if x["share"] >= top - PREFER_WITHIN]
                pos = {c["t"]["position"] for c in chosen}
                dom = {c["t"]["domain"] for c in chosen}
                tied = [x for x in items if x["share"] == top]

                def rank(x):
                    return (x["t"]["id"] not in v1_ids, x["t"]["position"] in pos, x["t"]["domain"] in dom, -x["share"], x["tie"])

                best = min(pool, key=rank) if any(x["t"]["id"] in v1_ids for x in pool) else min(tied, key=rank)
                chosen.append(best)
                items.remove(best)
            for c in chosen:
                t = c["t"]
                picks.append({
                    "id": t["id"], "lang": lang, "category": cat, "pick": "hard",
                    "position": t["position"], "domain": t["domain"],
                    "fail_share": round(c["share"], 4), "mean_mer": round(c["mer"], 4),
                    "in_v1": t["id"] in v1_ids,
                })
                fails = [r for r in by_id[t["id"]] if not passed(r)]
                fails.sort(key=lambda r: (-(r["mer"] or 0), r["model"]))
                seen, wrong = set(), []
                for r in fails:
                    if r["text"] in seen:
                        continue
                    seen.add(r["text"])
                    wrong.append({"model": r["model"], "text": r["text"], "label": r.get("fail_label")})
                    if len(wrong) == 3:
                        break
                w = wispr.get(t["id"])
                cases.append({
                    "id": t["id"], "lang": lang, "category": cat, "text": t["text"],
                    "keys": [{"text": k["text"], "gloss": k.get("gloss")} for k in t["keys"]],
                    "position": t["position"], "domain": t["domain"],
                    "fail_share": round(c["share"], 4), "failed": len(fails), "models": len(by_id[t["id"]]),
                    "wrong": wrong,
                    "wispr": {"text": w["text"], "pass": bool(passed(w))} if w else None,
                })

    OUT.write_text(json.dumps({
        "version": 2, "seed": SEED, "rule": RULE, "models": models, "source": "tts", "hint": "none",
        "grading": "adjudicated", "per_category": PER_CAT, "recorded_kept": sorted(KEEP_RECORDED),
        "items": picks,
        "excluded_all_fail": [{"id": i, "text": t, "keys": k} for i, t, k in all_fail],
    }, ensure_ascii=False, indent=1) + "\n")
    SITE.write_text(json.dumps({"rule": RULE, "models": len(models), "cases": cases}, ensure_ascii=False) + "\n")

    print(f"{len(models)} models; wrote {len(picks)} picks")
    for lang in LANGS:
        ps = [p for p in picks if p["lang"] == lang]
        print(lang, Counter(p["category"] for p in ps), "v1", sum(p["in_v1"] for p in ps),
              "fail", min(p["fail_share"] for p in ps), max(p["fail_share"] for p in ps))
    print(f"excluded all-fail: {len(all_fail)}")
    for a in all_fail:
        print("  ", *a)


if __name__ == "__main__":
    main()
