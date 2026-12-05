import argparse
import json
import random
import re
import unicodedata
from collections import defaultdict
from pathlib import Path

import jiwer
import opencc

ROOT = Path(__file__).resolve().parent.parent
TASKS = ROOT / "tasks"
RAW = ROOT / "results" / "raw"
OUT_GRADED = ROOT / "results" / "graded.jsonl"
OUT_SUMMARY = ROOT / "results" / "summary.json"
LANGS = ["id", "ko", "zh", "es", "ja"]

PRICE_PER_SECOND = {
    "gpt-transcribe": 0.000075,
    "gpt-4o-transcribe": 0.0001,
    "gemini-3.5-transcribe": 0.000095,
    "assemblyai-stt-3.7": 0.00005834,
    "mai-transcribe-2": 0.00002778,
    "voxtral-mini-transcribe-3": 0.00005834,
    "grok-stt": 0.000028,
    "elevenlabs-scribe-v3": 0.0000611,
    "deepgram-nova-3": 0.0000917,
}

HINT_IGNORED = {"gemini-3.5-transcribe"}
NOTES = [
    "gemini-3.5-transcribe: the AI Gateway accepted no language option (languageCode, language, languageCodes, prompt all left the request unchanged), so only hint=none is reported.",
    "Hint lang: gpt-transcribe gets [en, task language]; mai-transcribe-2 accepts one locale only; all others get the matrix language (en for 1a/1b, task language for 2a/2b/3).",
    "Costs are estimates from seconds of audio times list price per second.",
]
T2S = opencc.OpenCC("t2s")
CJK_RE = re.compile(r"[ᄀ-ᇿ぀-ヿ㄰-㆏ㇰ-ㇿ㐀-䶿一-鿿가-힯豈-﫿ｦ-ﾟ]")
SEP_RE = re.compile(r"[\s\-‐‑‒–—_]+")


def is_cjk(ch):
    return bool(CJK_RE.match(ch))


def strip_marks(token):
    if any(is_cjk(c) for c in token):
        return token
    return unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", token) if unicodedata.category(c) != "Mn"))


def base_norm(text, lang):
    text = unicodedata.normalize("NFKC", text or "").casefold()
    if lang == "zh":
        text = T2S.convert(text)
    out = []
    for c in text:
        cat = unicodedata.category(c)
        if c in "-‐‑‒–—_":
            out.append("-")
        elif cat[0] in ("P", "S"):
            out.append(" ")
        else:
            out.append(c)
    return "".join(out)


def tokens(text, lang):
    units = []
    for tok in SEP_RE.split(base_norm(text, lang)):
        buf = ""
        for c in tok:
            if is_cjk(c):
                if buf:
                    units.append(strip_marks(buf))
                    buf = ""
                units.append(c)
            else:
                buf += c
        if buf:
            units.append(strip_marks(buf))
    return units


def compact(text, lang):
    return "".join(tokens(text, lang))


def form_matches(form, hyp_tokens, hyp_compact, lang):
    f = compact(form, lang)
    if not f:
        return False
    if any(is_cjk(c) for c in f):
        return f in hyp_compact
    n = len(hyp_tokens)
    for i in range(n):
        acc = ""
        for j in range(i, n):
            acc += hyp_tokens[j]
            if acc == f:
                return True
            if len(acc) >= len(f) or not f.startswith(acc):
                break
    return False


def key_pass(key, hyp_tokens, hyp_compact, lang, lenient):
    forms = list(key.get("accept") or [])
    if lenient:
        forms += list(key.get("accept_translit") or [])
    return any(form_matches(f, hyp_tokens, hyp_compact, lang) for f in forms)


def mixed_error_rate(ref, hyp, lang):
    r = tokens(ref, lang)
    h = tokens(hyp, lang)
    if not r:
        return None
    if not h:
        return 1.0
    return float(jiwer.wer(" ".join(r), " ".join(h)))


def load_tasks():
    tasks = {}
    for lang in LANGS:
        for line in (TASKS / f"{lang}.jsonl").read_text(encoding="utf-8").splitlines():
            if line.strip():
                t = json.loads(line)
                tasks[t["id"]] = t
    return tasks


def load_raw():
    best = {}
    for p in sorted(RAW.glob("*.jsonl")):
        for line in p.read_text(encoding="utf-8").splitlines():
            if not line.strip():
                continue
            try:
                r = json.loads(line)
            except json.JSONDecodeError:
                continue
            k = (r["model"], r["id"], r["source"], r["hint"])
            prev = best.get(k)
            if prev is None or prev.get("error") is not None:
                best[k] = r
    return list(best.values())


def bootstrap_ci(values, n_boot=1000, seed=0):
    if not values:
        return [None, None]
    rng = random.Random(seed)
    n = len(values)
    means = sorted(sum(rng.choices(values, k=n)) / n for _ in range(n_boot))
    return [round(means[int(0.025 * n_boot)], 4), round(means[int(0.975 * n_boot) - 1], 4)]


def grade_row(r, task):
    lang = task["lang"]
    hyp = r.get("text") or ""
    ht = tokens(hyp, lang)
    hc = "".join(ht)
    keys = []
    for k in task["keys"]:
        keys.append({"text": k["text"], "strict": key_pass(k, ht, hc, lang, False), "lenient": key_pass(k, ht, hc, lang, True)})
    return {
        "id": r["id"],
        "model": r["model"],
        "source": r["source"],
        "hint": r["hint"],
        "lang": lang,
        "category": task["category"],
        "domain": task.get("domain"),
        "position": task.get("position"),
        "ref": task["text"],
        "text": hyp,
        "keys": keys,
        "pass_strict": all(k["strict"] for k in keys),
        "pass_lenient": all(k["lenient"] for k in keys),
        "mer": mixed_error_rate(task["text"], hyp, lang),
        "seconds_audio": r.get("seconds_audio"),
        "seconds_wall": r.get("seconds_wall"),
    }


def summarize(graded, raw_rows):
    dims = ["model", "lang", "category", "source", "hint"]
    groupings = [
        ["model", "source", "hint"],
        ["model", "lang", "source", "hint"],
        ["model", "category", "source", "hint"],
        ["model", "lang", "category", "source", "hint"],
    ]
    groups = []
    for g in groupings:
        buckets = defaultdict(list)
        for row in graded:
            buckets[tuple(row[d] for d in g)].append(row)
        for key in sorted(buckets):
            rows = buckets[key]
            strict = [1.0 if x["pass_strict"] else 0.0 for x in rows]
            lenient = [1.0 if x["pass_lenient"] else 0.0 for x in rows]
            mers = [x["mer"] for x in rows if x["mer"] is not None]
            entry = {d: "all" for d in dims}
            entry.update(dict(zip(g, key)))
            entry.update({
                "n": len(rows),
                "pass_strict": round(sum(strict) / len(rows), 4),
                "pass_strict_ci95": bootstrap_ci(strict),
                "pass_lenient": round(sum(lenient) / len(rows), 4),
                "pass_lenient_ci95": bootstrap_ci(lenient),
                "mean_mer": round(sum(mers) / len(mers), 4) if mers else None,
            })
            groups.append(entry)
    models = defaultdict(lambda: {"rows_ok": 0, "rows_error": 0, "seconds_audio": 0.0, "seconds_wall": 0.0})
    for r in raw_rows:
        m = models[r["model"]]
        if r.get("error") is None:
            m["rows_ok"] += 1
            m["seconds_audio"] += r.get("seconds_audio") or 0.0
            m["seconds_wall"] += r.get("seconds_wall") or 0.0
        else:
            m["rows_error"] += 1
    per_model = {}
    for name, m in sorted(models.items()):
        mg = [x for x in graded if x["model"] == name]
        mers = [x["mer"] for x in mg if x["mer"] is not None]
        price = PRICE_PER_SECOND.get(name)
        per_model[name] = {
            "rows_ok": m["rows_ok"],
            "rows_error": m["rows_error"],
            "seconds_audio": round(m["seconds_audio"], 1),
            "mean_mer": round(sum(mers) / len(mers), 4) if mers else None,
            "cost_estimate_usd": round(m["seconds_audio"] * price, 4) if price else None,
            "mean_latency_s": round(m["seconds_wall"] / m["rows_ok"], 3) if m["rows_ok"] else None,
        }
    return {"notes": NOTES, "models": per_model, "groups": groups}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", nargs="+")
    args = ap.parse_args()
    tasks = load_tasks()
    raw_rows = [r for r in load_raw() if r["id"] in tasks and (not args.models or r["model"] in args.models) and not (r["model"] in HINT_IGNORED and r["hint"] == "lang")]
    graded = [grade_row(r, tasks[r["id"]]) for r in raw_rows if r.get("error") is None]
    graded.sort(key=lambda x: (x["model"], x["source"], x["hint"], x["id"]))
    with OUT_GRADED.open("w", encoding="utf-8") as f:
        for row in graded:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    summary = summarize(graded, raw_rows)
    OUT_SUMMARY.write_text(json.dumps(summary, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{'model':28} {'src':5} {'hint':5} {'n':>5} {'strict':>7} {'lenient':>7} {'MER':>6}")
    for g in summary["groups"]:
        if g["lang"] == "all" and g["category"] == "all":
            print(f"{g['model']:28} {g['source']:5} {g['hint']:5} {g['n']:5d} {g['pass_strict']:7.3f} {g['pass_lenient']:7.3f} {g['mean_mer'] if g['mean_mer'] is not None else float('nan'):6.3f}")


if __name__ == "__main__":
    main()
