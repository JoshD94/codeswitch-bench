import json
import re
import sys
from collections import Counter
from pathlib import Path

LANGS = {"id", "ko", "zh", "es", "ja"}
CATS = ["1a", "1b", "2a", "2b", "3"]
POS = {"1a": {"start", "middle", "end"}, "1b": {"start", "middle", "end"}, "2a": {"start", "middle", "end"}, "2b": {"start", "middle", "end"}, "3": {"foreign-first", "english-first"}}
DOMAINS = {"business", "daily", "food", "place", "culture", "tech"}
FIELDS = {"id", "lang", "category", "matrix", "text", "keys", "position", "domain", "review"}


def norm(s):
    return re.sub(r"[\s\-_.;,]+", "", s.lower())


def check(path):
    errors = []
    rows = []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            rows.append(json.loads(line))
        except json.JSONDecodeError as e:
            errors.append(f"{path.name}:{n} bad json: {e}")
    lang = path.stem
    ids = Counter(r.get("id") for r in rows)
    errors += [f"{path.name}: duplicate id {i}" for i, c in ids.items() if c > 1]
    per_cat = Counter(r.get("category") for r in rows)
    for c in CATS:
        if per_cat[c] != 50:
            errors.append(f"{path.name}: category {c} has {per_cat[c]} rows, want 50")
    seen_keys = {c: Counter() for c in CATS}
    for r in rows:
        rid = r.get("id", "?")
        missing = FIELDS - r.keys()
        if missing:
            errors.append(f"{rid}: missing {sorted(missing)}")
            continue
        if r["lang"] != lang or r["lang"] not in LANGS:
            errors.append(f"{rid}: lang {r['lang']} in {path.name}")
        cat = r["category"]
        if cat not in CATS:
            errors.append(f"{rid}: bad category {cat}")
            continue
        if not re.fullmatch(rf"{lang}-{cat}-\d{{3}}", rid):
            errors.append(f"{rid}: id format")
        want_matrix = "en" if cat in ("1a", "1b") else ("mixed" if cat == "3" else lang)
        if r["matrix"] != want_matrix:
            errors.append(f"{rid}: matrix {r['matrix']} want {want_matrix}")
        if r["position"] not in POS[cat]:
            errors.append(f"{rid}: position {r['position']}")
        if r["domain"] not in DOMAINS:
            errors.append(f"{rid}: domain {r['domain']}")
        if not isinstance(r["review"], bool):
            errors.append(f"{rid}: review not bool")
        keys = r["keys"]
        want = (2,) if cat == "3" else ((1, 2) if cat == "1b" else (1,))
        if len(keys) not in want:
            errors.append(f"{rid}: {len(keys)} keys")
        for k in keys:
            if not {"text", "accept", "accept_translit", "gloss"} <= k.keys():
                errors.append(f"{rid}: key fields")
                continue
            if k["text"] not in r["text"]:
                errors.append(f"{rid}: key {k['text']!r} not in text")
            if not k["accept"] or k["text"] not in k["accept"]:
                errors.append(f"{rid}: accept must include key text")
            gloss = norm(k["gloss"])
            if cat in ("1a", "1b", "3") and any(norm(a) == gloss for a in k["accept"] + k["accept_translit"]):
                errors.append(f"{rid}: English gloss {k['gloss']!r} inside accept lists")
            seen_keys[cat][norm(k["text"])] += 1
    for cat, ctr in seen_keys.items():
        dups = [k for k, c in ctr.items() if c > 1 and cat != "3"]
        if dups:
            errors.append(f"{path.name}: repeated key words in {cat}: {dups[:8]}")
    return rows, errors


def main():
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "tasks")
    total, all_errors = 0, []
    for path in sorted(root.glob("[a-z][a-z].jsonl")):
        rows, errors = check(path)
        total += len(rows)
        review = sum(1 for r in rows if r.get("review"))
        print(f"{path.name}: {len(rows)} rows, {review} flagged for review, {len(errors)} errors")
        all_errors += errors
    for e in all_errors[:60]:
        print("  " + e)
    print(f"total {total} rows, {len(all_errors)} errors")
    sys.exit(1 if all_errors else 0)


if __name__ == "__main__":
    main()
