import argparse
import hashlib
import json
import os
import random
import shlex
import subprocess
import sys
import threading
import time
import unicodedata
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import grade

ROOT = grade.ROOT
RUBRIC = ROOT / "eval" / "rubric.md"
GRADED = ROOT / "results" / "graded.jsonl"
OUT = ROOT / "results" / "adjudicated.jsonl"
SAMPLE = ROOT / "results" / "agreement_sample.jsonl"
AGREEMENT = ROOT / "results" / "agreement.json"
PAGE = ROOT / "web" / "public" / "review" / "adjudication.html"
PAGE_TEMPLATE = ROOT / "eval" / "adjudication_page.html"
CLAUDE = shlex.split(os.environ.get("CLAUDE_CMD", "claude"))
MODELS = {"haiku": "claude-haiku-5-5", "opus": "claude-opus-5-5"}
FAIL_LABELS = ["translated", "phonetic", "wrong_word", "partial", "dropped", "other"]
LABELS = ["formatting", *FAIL_LABELS]
CLOSED = set(grade.PRICE_PER_SECOND)
SUFFIXES = {
    "id": ["nya", "ku", "mu", "lah", "kah", "pun", "in", "an"],
    "es": ["s", "es"],
    "ko": ["을", "를", "이", "가", "은", "는", "에", "에서", "도", "의", "로", "으로", "랑", "하고", "만", "요", "해", "하다", "했어", "해요"],
    "ja": ["を", "が", "は", "に", "で", "の", "も", "と", "する", "して", "した", "さん"],
    "zh": ["的", "了"],
}
EN_SUFFIXES = ["s", "es", "ed", "d", "ing"]
PREFIXES = {"id": ["ke", "di", "se"]}
SCHEMA = {
    "type": "object",
    "properties": {
        "rows": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "verdict": {"type": "string", "enum": ["PASS", "FAIL"]},
                    "label": {"type": "string", "enum": LABELS},
                    "evidence": {"type": "array", "items": {"type": "string"}},
                    "accept_gap": {"type": "boolean"},
                    "fallback_label": {"type": "string", "enum": FAIL_LABELS},
                    "why": {"type": "string"},
                },
                "required": ["id", "verdict", "label", "evidence", "accept_gap", "fallback_label", "why"],
            },
        }
    },
    "required": ["rows"],
}
lock = threading.Lock()


def rubric_hash():
    return hashlib.sha1(RUBRIC.read_bytes()).hexdigest()[:12]


def text_hash(text):
    return hashlib.sha1((text or "").encode("utf-8")).hexdigest()[:12]


def row_key(r):
    return (r["id"], r["model"], r["source"], r["hint"], text_hash(r["text"]))


def judged_keys(row, task):
    out = []
    for gk, tk in zip(row["keys"], task["keys"], strict=True):
        if not gk["lenient"]:
            out.append(tk)
    return out


def sk(text, lang):
    return grade.fold_kana(grade.compact(text, lang))


def levenshtein(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def kanji_skeleton(s):
    return "".join(c for c in s if not ("぀" <= c <= "ゟ"))


def close_to(ev, form, lang, english_key, accept_gap):
    if not ev or not form:
        return None
    if ev == form:
        return "exact"
    if ev.startswith(form):
        rest = ev[len(form):]
        if rest in (EN_SUFFIXES if english_key else []) + SUFFIXES.get(lang, []):
            return "affix"
    if ev.endswith(form) and ev[: len(ev) - len(form)] in PREFIXES.get(lang, []):
        return "affix"
    if lang == "ja" and grade.CJK_RE.search(form):
        a, b = kanji_skeleton(ev), kanji_skeleton(form)
        if a and a == b and a != ev and abs(len(ev) - len(form)) <= 2:
            return "okurigana"
    if english_key and lang in ("id", "es", "zh"):
        return None
    if accept_gap and len(form) >= 4 and levenshtein(ev, form) <= (2 if len(form) >= 10 else 1):
        return "accept_gap"
    return None


def guard(result, keys, transcript, lang, category):
    if result["verdict"] != "PASS":
        return "model_fail"
    evidence = [e for e in result.get("evidence") or [] if e]
    if len(evidence) != len(keys):
        return "evidence_count"
    nt = unicodedata.normalize("NFC", transcript)
    reasons = []
    for ev, key in zip(evidence, keys, strict=True):
        if ev not in transcript and unicodedata.normalize("NFC", ev) not in nt:
            return "not_substring"
        english_key = category in ("2a", "2b")
        forms = grade.expand_forms(list(key.get("accept") or []) + list(key.get("accept_translit") or []), lang)
        e = sk(ev, lang)
        hit = None
        for f in forms:
            hit = close_to(e, sk(f, lang), lang, english_key, bool(result.get("accept_gap")))
            if hit:
                break
        if not hit:
            return "not_close"
        reasons.append(hit)
    return "ok:" + ",".join(reasons)


def payload_row(i, row, task):
    return {
        "id": f"r{i}",
        "lang": task["lang"],
        "category": task["category"],
        "sentence": task["text"],
        "transcript": row["text"],
        "keys": [
            {"key": k["text"], "gloss": k.get("gloss", ""), "accept": k["accept"], "accept_translit": k.get("accept_translit", [])}
            for k in judged_keys(row, task)
        ],
    }


def call_claude(model, rubric, rows_payload, timeout=300):
    prompt = (
        "Adjudicate each row below using the rubric in your instructions. Return one result per row, same ids.\n\n"
        + "\n".join(json.dumps(p, ensure_ascii=False) for p in rows_payload)
    )
    cmd = [
        *CLAUDE, "-p", "--model", model, "--output-format", "json", "--tools", "", "--no-session-persistence",
        "--setting-sources", "", "--strict-mcp-config", "--system-prompt", rubric, "--json-schema", json.dumps(SCHEMA),
        prompt,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=str(Path.home()), stdin=subprocess.DEVNULL, check=False)
    out = json.loads(proc.stdout)
    if out.get("is_error"):
        raise RuntimeError(str(out.get("result"))[:300])
    rows = (out.get("structured_output") or {}).get("rows")
    if rows is None:
        rows = json.loads(out["result"])["rows"]
    return rows, out.get("total_cost_usd") or 0.0


def adjudicate_batch(rater, batch, tasks, rubric, retries=3):
    payload = [payload_row(i, r, tasks[r["id"]]) for i, r in enumerate(batch)]
    last = None
    for attempt in range(retries):
        try:
            results, cost = call_claude(MODELS[rater], rubric, payload)
            by_id = {x["id"]: x for x in results}
            missing = [p["id"] for p in payload if p["id"] not in by_id]
            if len(missing) > len(payload) // 5:
                raise RuntimeError(f"missing {len(missing)} ids")
            out = []
            for p, row in zip(payload, batch, strict=True):
                res = by_id.get(p["id"])
                if res is None:
                    continue
                task = tasks[row["id"]]
                g = guard(res, judged_keys(row, task), row["text"], task["lang"], task["category"])
                accepted = g.startswith("ok")
                label = "formatting" if accepted else (res["label"] if res["label"] in FAIL_LABELS else res["fallback_label"])
                out.append({
                    "id": row["id"], "model": row["model"], "source": row["source"], "hint": row["hint"],
                    "lang": task["lang"], "category": task["category"], "text_hash": text_hash(row["text"]), "task_hash": grade.task_hash(task),
                    "rater": MODELS[rater], "rubric": rubric_hash(), "keys": [k["text"] for k in judged_keys(row, task)], "transcript": row["text"],
                    "verdict_raw": res["verdict"], "label_raw": res["label"], "fallback_label": res["fallback_label"],
                    "evidence": res.get("evidence") or [], "accept_gap": bool(res.get("accept_gap")), "why": res.get("why", ""),
                    "guard": g, "verdict": "PASS" if accepted else "FAIL", "label": label,
                })
            return out, cost
        except Exception as e:
            last = e
            time.sleep(5 * (attempt + 1))
    print(f"batch failed after {retries}: {last}", file=sys.stderr)
    return [], 0.0


def load_jsonl(path):
    if not path.exists():
        return []
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def candidates(models=None):
    rows = [r for r in load_jsonl(GRADED) if not r["pass_lenient"] and (not models or r["model"] in models)]
    rows.sort(key=lambda r: (r["model"] not in CLOSED, r["model"], r["lang"], r["category"], r["id"], r["source"], r["hint"]))
    return rows


def run(rater, rows, out_path, batch_size, workers, tasks):
    rubric = RUBRIC.read_text(encoding="utf-8")
    rh = rubric_hash()
    done = {
        (x["id"], x["model"], x["source"], x["hint"], x["text_hash"])
        for x in load_jsonl(out_path)
        if x["rater"] == MODELS[rater] and x.get("rubric") == rh and x.get("task_hash") == grade.task_hash(tasks[x["id"]])
    }
    todo = [r for r in rows if row_key(r) not in done]
    print(f"{rater}: {len(rows)} rows, {len(rows) - len(todo)} cached, {len(todo)} to run", flush=True)
    batches = [todo[i:i + batch_size] for i in range(0, len(todo), batch_size)]
    total_cost, n_done = 0.0, 0
    t0 = time.time()
    with ThreadPoolExecutor(max_workers=workers) as ex, out_path.open("a", encoding="utf-8") as f:
        futs = [ex.submit(adjudicate_batch, rater, b, tasks, rubric) for b in batches]
        for fut in as_completed(futs):
            out, cost = fut.result()
            with lock:
                for o in out:
                    f.write(json.dumps(o, ensure_ascii=False) + "\n")
                f.flush()
                total_cost += cost
                n_done += len(out)
            print(f"  {n_done}/{len(todo)} rows, {time.time() - t0:.0f}s, ${total_cost:.2f} list", flush=True)


def latest(path, rater=None):
    best = {}
    rh = rubric_hash()
    tasks = grade.load_tasks()
    for x in load_jsonl(path):
        if (rater and x["rater"] != rater) or x.get("rubric") != rh or x.get("task_hash") != grade.task_hash(tasks[x["id"]]):
            continue
        best[(x["id"], x["model"], x["source"], x["hint"], x["text_hash"])] = x
    return best


def kappa(a, b):
    n = len(a)
    if not n:
        return None
    po = sum(x == y for x, y in zip(a, b, strict=True)) / n
    ca, cb = Counter(a), Counter(b)
    pe = sum(ca[k] * cb[k] for k in set(a) | set(b)) / (n * n)
    return round((po - pe) / (1 - pe), 4) if pe < 1 else 1.0


def draw_sample(adj, n=150, seed=7):
    rng = random.Random(seed)
    cells = defaultdict(lambda: {"PASS": [], "FAIL": []})
    for x in adj.values():
        cells[(x["lang"], x["category"])][x["verdict"]].append(x)
    per_cell = max(1, n // max(1, len(cells)))
    picked = []
    for key in sorted(cells):
        c = cells[key]
        for v in ("PASS", "FAIL"):
            rng.shuffle(c[v])
        n_pass = min(len(c["PASS"]), max(2, per_cell // 3))
        chosen = c["PASS"][:n_pass] + c["FAIL"][: per_cell - n_pass]
        picked.extend(chosen)
    rest = [x for x in adj.values() if x not in picked]
    rng.shuffle(rest)
    picked.extend(rest[: max(0, n - len(picked))])
    return picked[:n]


def confirm(workers):
    tasks = grade.load_tasks()
    graded = {row_key(r): r for r in load_jsonl(GRADED)}
    haiku = latest(OUT, MODELS["haiku"])
    rows = [graded[k] for k, x in haiku.items() if k in graded and x["verdict"] == "PASS" and "accept_gap" in x["guard"]]
    run("opus", rows, OUT, 25, workers, tasks)


def agree(workers):
    tasks = grade.load_tasks()
    graded = {row_key(r): r for r in load_jsonl(GRADED)}
    confirms = latest(OUT, MODELS["opus"])
    haiku = {}
    for k, v in latest(OUT, MODELS["haiku"]).items():
        if k in graded:
            verdict, label, consensus = grade.resolve(v, confirms.get(k))
            haiku[k] = {**v, "verdict_guard": v["verdict"], "label_guard": v["label"], "verdict": verdict, "label": label, "consensus": consensus}
    sample_keys = [(x["id"], x["model"], x["source"], x["hint"], x["text_hash"]) for x in load_jsonl(SAMPLE)]
    if not sample_keys or any(k not in haiku for k in sample_keys):
        sample = draw_sample(haiku)
        sample_keys = [(x["id"], x["model"], x["source"], x["hint"], x["text_hash"]) for x in sample]
    rows = [graded[k] for k in sample_keys]
    opus_path = SAMPLE.with_suffix(".opus.tmp")
    prior = {(x["id"], x["model"], x["source"], x["hint"], x["text_hash"]): x for x in load_jsonl(SAMPLE) if x.get("opus")}
    if opus_path.exists():
        opus_path.unlink()
    for k, x in prior.items():
        with opus_path.open("a", encoding="utf-8") as f:
            f.write(json.dumps(x["opus"], ensure_ascii=False) + "\n")
    run("opus", rows, opus_path, 25, workers, tasks)
    opus = latest(opus_path, MODELS["opus"])
    opus_path.unlink()
    lines = []
    for k in sample_keys:
        h, o = haiku[k], opus.get(k)
        lines.append({**h, "haiku": {f: h[f] for f in ("verdict_raw", "label_raw", "verdict_guard", "label_guard", "verdict", "label", "consensus", "evidence", "guard", "why")}, "opus": o})
    SAMPLE.write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in lines), encoding="utf-8")
    both = [x for x in lines if x["opus"]]

    def stats(fa, fb):
        a, b = [fa(x) for x in both], [fb(x) for x in both]
        return {"n": len(a), "agreement": round(sum(p == q for p, q in zip(a, b, strict=True)) / len(a), 4), "kappa": kappa(a, b)}

    def raw_label(r):
        return "formatting" if r["verdict_raw"] == "PASS" else r["label_raw"] if r["label_raw"] in FAIL_LABELS else r["fallback_label"]

    fail_both = [x for x in both if x["verdict"] == "FAIL" and x["opus"]["verdict"] == "FAIL"]
    conf = Counter((x["haiku"]["verdict"], x["opus"]["verdict"]) for x in both)
    result = {
        "rubric": "eval/rubric.md",
        "notes": [
            "verdict_after_guard is the independent comparison: Haiku after code guardrails vs a separate Opus pass on the same rows.",
            "verdict_final adds the consensus rule: an accept_gap PASS needs an Opus confirmation, so it agrees with Opus by construction on those rows.",
            "The sample was stratified by language x category on the Haiku verdict after guardrails, oversampling PASS.",
        ],
        "population": "rows the code grader failed under lenient scoring",
        "sample": {
            "n": len(lines),
            "by_lang": dict(Counter(x["lang"] for x in lines)),
            "by_category": dict(Counter(x["category"] for x in lines)),
            "haiku_pass": sum(x["verdict"] == "PASS" for x in lines),
        },
        "haiku_vs_opus": {
            "raters": [MODELS["haiku"], MODELS["opus"]],
            "verdict_final": stats(lambda x: x["haiku"]["verdict"], lambda x: x["opus"]["verdict"]),
            "verdict_after_guard": stats(lambda x: x["haiku"]["verdict_guard"], lambda x: x["opus"]["verdict"]),
            "verdict_raw": stats(lambda x: x["haiku"]["verdict_raw"], lambda x: x["opus"]["verdict_raw"]),
            "label_final": stats(lambda x: x["haiku"]["label"], lambda x: x["opus"]["label"]),
            "label_after_guard": stats(lambda x: x["haiku"]["label_guard"], lambda x: x["opus"]["label"]),
            "label_raw": stats(lambda x: raw_label(x["haiku"]), lambda x: raw_label(x["opus"])),
            "label_given_both_fail": {
                "n": len(fail_both),
                "agreement": round(sum(x["label"] == x["opus"]["label"] for x in fail_both) / len(fail_both), 4) if fail_both else None,
                "kappa": kappa([x["label"] for x in fail_both], [x["opus"]["label"] for x in fail_both]),
            },
            "verdict_confusion": {f"haiku_{a}_opus_{b}": n for (a, b), n in sorted(conf.items())},
        },
        "human": {"page": "https://codeswitch-bench.vercel.app/review/adjudication.html", "n": None, "vs_haiku": None, "vs_opus": None},
    }
    old = json.loads(AGREEMENT.read_text()) if AGREEMENT.exists() else {}
    if old.get("human", {}).get("n"):
        result["human"] = old["human"]
    AGREEMENT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(result["haiku_vs_opus"], indent=1))


def sample_key(x):
    return "|".join([x["id"], x["model"], x["source"], x["hint"], x["text_hash"]])


def write_page(lines, n_per_lang=8, seed=11):
    tasks = grade.load_tasks()
    rng = random.Random(seed)
    picked = []
    for lang in grade.LANGS:
        rows = [x for x in lines if x["lang"] == lang]
        rng.shuffle(rows)
        passes = [x for x in rows if x["haiku"]["verdict"] == "PASS"][:3]
        fails = [x for x in rows if x["haiku"]["verdict"] == "FAIL"][: n_per_lang - len(passes)]
        picked.extend(passes + fails)
    rng.shuffle(picked)
    data = []
    for x in picked:
        task = tasks[x["id"]]
        keys = [k for k in task["keys"] if k["text"] in x["keys"]]
        data.append({
            "key": sample_key(x), "lang": x["lang"], "category": x["category"], "sentence": task["text"],
            "transcript": x["transcript"],
            "keys": [{"key": k["text"], "gloss": k.get("gloss", ""), "accept": k["accept"], "accept_translit": k.get("accept_translit", [])} for k in keys],
            "ai": {"verdict": x["haiku"]["verdict"], "label": x["haiku"]["label"], "why": x["haiku"]["why"]},
        })
    html = PAGE_TEMPLATE.read_text(encoding="utf-8").replace("__ROWS__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
    PAGE.parent.mkdir(parents=True, exist_ok=True)
    PAGE.write_text(html, encoding="utf-8")
    print(f"{PAGE}: {len(data)} rows")


def human(answers_path):
    answers = json.loads(Path(answers_path).read_text(encoding="utf-8"))["answers"]
    by_key = {sample_key(x): x for x in load_jsonl(SAMPLE)}
    rows = [(a, by_key[a["key"]]) for a in answers if a["key"] in by_key]

    def vs(get):
        pairs = [(a, get(x)) for a, x in rows if get(x)]
        hv, mv = [a["verdict"] for a, _ in pairs], [m["verdict"] for _, m in pairs]
        hl, ml = [a["label"] for a, _ in pairs], [m["label"] for _, m in pairs]
        return {
            "n": len(pairs),
            "verdict": {"agreement": round(sum(p == q for p, q in zip(hv, mv, strict=True)) / len(pairs), 4), "kappa": kappa(hv, mv)},
            "label": {"agreement": round(sum(p == q for p, q in zip(hl, ml, strict=True)) / len(pairs), 4), "kappa": kappa(hl, ml)},
        } if pairs else None

    result = json.loads(AGREEMENT.read_text(encoding="utf-8"))
    result["human"].update({"n": len(rows), "vs_haiku": vs(lambda x: x["haiku"]), "vs_opus": vs(lambda x: x.get("opus"))})
    AGREEMENT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(result["human"], indent=1))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["run", "confirm", "agree", "page", "human"])
    ap.add_argument("--answers")
    ap.add_argument("--models", nargs="+")
    ap.add_argument("--limit", type=int)
    ap.add_argument("--batch", type=int, default=25)
    ap.add_argument("--workers", type=int, default=4)
    args = ap.parse_args()
    if args.cmd == "run":
        rows = candidates(args.models)
        if args.limit:
            rows = rows[: args.limit]
        run("haiku", rows, OUT, args.batch, args.workers, grade.load_tasks())
    elif args.cmd == "confirm":
        confirm(args.workers)
    elif args.cmd == "agree":
        agree(args.workers)
        write_page(load_jsonl(SAMPLE))
    elif args.cmd == "page":
        write_page(load_jsonl(SAMPLE))
    else:
        human(args.answers)


if __name__ == "__main__":
    main()
