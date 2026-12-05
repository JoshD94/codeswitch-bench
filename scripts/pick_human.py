#!/usr/bin/env python3
import argparse
import json
import math
import random
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
TASKS = ROOT / "tasks"
OUT = TASKS / "subsets" / "human_subset.json"
REVIEW_IN = TASKS / "subsets" / "human_subset_decisions.json"
REVIEW_MD = TASKS / "subsets" / "human_subset_review.md"
V1 = TASKS / "subsets" / "human_subset_v1.json"
LANGS = ["id", "ko", "zh", "es", "ja"]
CATS = ["1a", "1b", "2a", "2b", "3"]
PER_SLOT = 2
FULL = 1250
SEED = 20261205
MIN_POOL = 6
HARD_SHARE = (0.40, 0.85)
EASY_SHARE = (0.05, 0.25)
HARD_FLOOR_SHARE = 0.15
EASY_CEIL_SHARE = 0.45
GAP = 2
KEEP_RECORDED = {"ko-1a-001"}
RULE = (
    "TTS audio, no language hint, the {n} models with all 1,250 tasks graded; fail count = models failing the "
    "adjudicated grade (lenient where no adjudication). Bands are fail counts out of {n}. Default HARD band "
    "40-85% of models (above that is mostly TTS or key artifacts) and EASY band at least 1 model up to 25% "
    "(0 excluded). When a band has fewer than 6 tasks in a language/category cell, HARD's lower bound drops (not "
    "below 15%) and EASY's upper bound rises (not above 45%) until it has 6, keeping EASY's top at least 2 below HARD's bottom. "
    "Where even that leaves EASY short (1a in ko and ja, where every task is hard), EASY starts at the cell's "
    "lowest fail count and widens upward to 6 tasks, and HARD starts 2 above it. "
    "Candidates are ranked by distance to the band median, then Wispr Flow coverage (human_subset_v1), then a "
    "seeded shuffle; every candidate was reviewed by hand (sentence, keys, accept lists, model transcripts) and "
    "rejected for TTS artifacts, bad or over-strict keys, missing accept spellings, unnatural sentences or "
    "trivial keys. Per slot the 2 best accepted candidates are taken, the second preferring a new key position "
    "and domain."
)


def passed(r):
    v = r.get("pass_adjudicated")
    return r["pass_lenient"] if v is None else v


def load():
    rows = [json.loads(l) for l in GRADED.open() if l.strip()]
    tts = [r for r in rows if r["source"] == "tts" and r["hint"] == "none"]
    cover = Counter(r["model"] for r in tts)
    models = sorted(m for m, n in cover.items() if n >= FULL)
    by_id = defaultdict(list)
    for r in tts:
        if r["model"] in models:
            by_id[r["id"]].append(r)
    tasks = {}
    for lang in LANGS:
        for l in (TASKS / f"{lang}.jsonl").open():
            if l.strip():
                t = json.loads(l)
                tasks[t["id"]] = t
    v1_ids = {i["id"] for i in json.loads(V1.read_text())["items"]}
    return models, by_id, tasks, v1_ids


def bands(counts, n):
    lo, hi = math.ceil(HARD_SHARE[0] * n), math.floor(HARD_SHARE[1] * n)
    floor, ceil = math.ceil(HARD_FLOOR_SHARE * n), math.floor(EASY_CEIL_SHARE * n)
    while lo > floor and sum(lo <= c <= hi for c in counts) < MIN_POOL:
        lo -= 1
    elo, ehi = 1, math.floor(EASY_SHARE[1] * n)
    ehi = min(ehi, lo - GAP)
    while ehi < min(ceil, lo - GAP) and sum(elo <= c <= ehi for c in counts) < MIN_POOL:
        ehi += 1
    if sum(elo <= c <= ehi for c in counts) < MIN_POOL:
        elo = ehi = min(counts)
        while sum(elo <= c <= ehi for c in counts) < MIN_POOL:
            ehi += 1
        lo = max(lo, ehi + GAP)
    return {"hard": [lo, hi], "easy": [elo, ehi]}


def slots(models, by_id, tasks, v1_ids):
    rng = random.Random(SEED)
    out = {}
    for lang in LANGS:
        for cat in CATS:
            ids = sorted(i for i, t in tasks.items() if t["lang"] == lang and t["category"] == cat and i in by_id)
            fails = {i: sum(not passed(r) for r in by_id[i]) for i in ids}
            tie = {i: rng.random() for i in ids}
            b = bands(list(fails.values()), len(models))
            for diff in ("hard", "easy"):
                lo, hi = b[diff]
                pool = [i for i in ids if lo <= fails[i] <= hi]
                vals = sorted(fails[i] for i in pool)
                med = vals[len(vals) // 2] if vals else (lo + hi) / 2
                pool.sort(key=lambda i: (abs(fails[i] - med), i not in v1_ids, tie[i]))
                out[(lang, cat, diff)] = {"band": [lo, hi], "median": med, "ranked": pool, "fails": fails}
    return out


def transcripts(rs, n_fail=6, n_pass=2):
    fails = sorted((r for r in rs if not passed(r)), key=lambda r: (-(r["mer"] or 0), r["model"]))
    oks = sorted((r for r in rs if passed(r)), key=lambda r: r["model"])
    seen, out = set(), []
    for group, n in ((fails, n_fail), (oks, n_pass)):
        k = 0
        for r in group:
            if k == n or r["text"] in seen:
                continue
            seen.add(r["text"])
            out.append({"model": r["model"], "pass": bool(passed(r)), "label": r.get("fail_label"), "text": r["text"]})
            k += 1
    return out


def dump(dest, models, by_id, tasks, v1_ids, depth):
    dest.mkdir(parents=True, exist_ok=True)
    s = slots(models, by_id, tasks, v1_ids)
    for lang in LANGS:
        packet = []
        for cat in CATS:
            for diff in ("hard", "easy"):
                sl = s[(lang, cat, diff)]
                cands = []
                for rank, i in enumerate(sl["ranked"][:depth]):
                    t = tasks[i]
                    cands.append({
                        "rank": rank + 1, "id": i, "fail": f"{sl['fails'][i]}/{len(models)}",
                        "in_wispr_set": i in v1_ids, "flagged_review": t.get("review", False),
                        "matrix": t["matrix"], "position": t["position"], "domain": t["domain"],
                        "text": t["text"], "keys": t["keys"],
                        "transcripts": transcripts(by_id[i]),
                    })
                packet.append({"category": cat, "difficulty": diff, "band": sl["band"], "candidates": cands})
        (dest / f"{lang}.json").write_text(json.dumps(packet, ensure_ascii=False, indent=1) + "\n")
    print(f"wrote packets to {dest}")


def build(models, by_id, tasks, v1_ids):
    dec = json.loads(REVIEW_IN.read_text())
    s = slots(models, by_id, tasks, v1_ids)
    n = len(models)
    items, md, used_bands = [], ["# Human recording set: review", "", RULE.format(n=n), ""], {}
    for lang in LANGS:
        md += [f"## {lang}", ""]
        rejects = []
        for cat in CATS:
            for diff in ("hard", "easy"):
                sl = s[(lang, cat, diff)]
                used_bands[f"{lang}-{cat}-{diff}"] = sl["band"]
                accepted, chosen = [], []
                for i in sl["ranked"]:
                    d = dec.get(i)
                    if not d:
                        continue
                    if d["verdict"] == "accept":
                        accepted.append(i)
                    else:
                        rejects.append((i, cat, diff, sl["fails"][i], d["note"]))
                if len(accepted) < PER_SLOT:
                    raise SystemExit(f"{lang} {cat} {diff}: only {len(accepted)} accepted")
                chosen.append(accepted[0])
                rank = {i: k for k, i in enumerate(sl["ranked"])}
                first = tasks[accepted[0]]
                rest = accepted[1:]
                rest.sort(key=lambda i: (
                    abs(sl["fails"][i] - sl["median"]),
                    tasks[i]["position"] == first["position"],
                    tasks[i]["domain"] == first["domain"],
                    rank[i],
                ))
                chosen.append(rest[0])
                for i in chosen:
                    t = tasks[i]
                    items.append({
                        "id": i, "lang": lang, "category": cat, "difficulty": diff,
                        "fail_share": round(sl["fails"][i] / n, 4), "fail_count": sl["fails"][i],
                        "band": sl["band"], "position": t["position"], "domain": t["domain"],
                        "in_v1": i in v1_ids, "review": dec[i]["note"],
                    })
                md += [f"- **{cat} {diff}** (band {sl['band'][0]}-{sl['band'][1]}/{n})"]
                for i in chosen:
                    md += [f"  - `{i}` {sl['fails'][i]}/{n}: {tasks[i]['text']} — {dec[i]['note']}"]
                spare = [i for i in accepted if i not in chosen]
                if spare:
                    md += [f"  - accepted, not needed: {', '.join(f'`{i}`' for i in spare)}"]
        md += ["", f"### {lang} rejected ({len(rejects)})", ""]
        md += [f"- `{i}` ({cat} {diff}, {f}/{n}): {note}" for i, cat, diff, f, note in rejects]
        md += [""]
    reviewed = sum(1 for i in dec if i.split("-")[0] in LANGS)
    rejected = sum(1 for d in dec.values() if d["verdict"] != "accept")
    OUT.write_text(json.dumps({
        "version": 3, "seed": SEED, "rule": RULE.format(n=n), "models": models, "source": "tts", "hint": "none",
        "grading": "adjudicated", "per_slot": PER_SLOT, "bands": used_bands,
        "reviewed": reviewed, "rejected": rejected,
        "recorded_kept": sorted(KEEP_RECORDED), "items": items,
    }, ensure_ascii=False, indent=1) + "\n")
    REVIEW_MD.write_text("\n".join(md).rstrip() + "\n")
    print(f"{len(items)} items, reviewed {reviewed}, rejected {rejected}")
    print(Counter((i["lang"], i["difficulty"]) for i in items))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump")
    ap.add_argument("--depth", type=int, default=8)
    a = ap.parse_args()
    data = load()
    if a.dump:
        dump(Path(a.dump), *data, a.depth)
    else:
        build(*data)


if __name__ == "__main__":
    main()
