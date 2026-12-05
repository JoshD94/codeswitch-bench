import argparse
import hashlib
import json
import random
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import jiwer
import opencc

ROOT = Path(__file__).resolve().parent.parent
TASKS = ROOT / "tasks"
RAW = ROOT / "results" / "raw"
OUT_GRADED = ROOT / "results" / "graded.jsonl"
OUT_SUMMARY = ROOT / "results" / "summary.json"
ADJUDICATED = ROOT / "results" / "adjudicated.jsonl"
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
SHINJITAI = str.maketrans({
    "駅": "驿", "円": "圆", "発": "发", "気": "气", "楽": "乐", "広": "广", "売": "卖", "読": "读", "経": "经",
    "験": "验", "様": "样", "関": "关", "歩": "步", "図": "图", "転": "转", "対": "对", "価": "价", "戦": "战",
    "単": "单", "営": "营", "鉄": "铁", "続": "续", "実": "实", "険": "险", "済": "济", "処": "处", "変": "变",
    "数": "数", "労": "劳", "働": "动", "残": "残", "払": "付", "込": "込", "伝": "传", "総": "总", "録": "录",
    "帰": "归", "飲": "饮", "茶": "茶", "国": "国", "会": "会", "社": "社", "当": "当", "担": "担", "来": "来",
    "週": "周", "曜": "曜", "従": "从", "仏": "佛", "沢": "泽", "浜": "滨", "横": "横", "渋": "涩", "谷": "谷",
    "宿": "宿", "駐": "驻", "車": "车", "結": "结", "絡": "络", "連": "连", "議": "议", "資": "资", "料": "料",
    "予": "予", "算": "算", "締": "缔", "切": "切", "請": "请", "求": "求", "書": "书", "確": "确", "認": "认",
})
CN_DIGITS = {"零": 0, "〇": 0, "一": 1, "二": 2, "两": 2, "兩": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
CN_UNITS = {"十": 10, "百": 100, "千": 1000, "万": 10000, "萬": 10000, "亿": 100000000, "億": 100000000}
NUMBER_WORDS = {
    "es": {"cero": 0, "uno": 1, "una": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5, "seis": 6, "siete": 7, "ocho": 8, "nueve": 9, "diez": 10, "once": 11, "doce": 12, "quince": 15, "veinte": 20, "treinta": 30, "cien": 100, "mil": 1000},
    "id": {"nol": 0, "satu": 1, "dua": 2, "tiga": 3, "empat": 4, "lima": 5, "enam": 6, "tujuh": 7, "delapan": 8, "sembilan": 9, "sepuluh": 10, "sebelas": 11, "dua belas": 12, "lima belas": 15, "dua puluh": 20, "seratus": 100, "seribu": 1000},
    "ko": {"하나": 1, "둘": 2, "셋": 3, "넷": 4, "다섯": 5, "열": 10},
}


def is_cjk(ch):
    return bool(CJK_RE.match(ch))


def strip_marks(token):
    if any(is_cjk(c) for c in token):
        return token
    return unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", token) if unicodedata.category(c) != "Mn"))


def fold_kana(text):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)


def base_norm(text, lang):
    text = unicodedata.normalize("NFKC", text or "").casefold()
    if lang in ("zh", "ja"):
        text = T2S.convert(text)
    if lang == "ja":
        text = text.translate(SHINJITAI)
    out = []
    for c in text:
        cat = unicodedata.category(c)
        if c in "-‐‑‒–—_":
            out.append("-")
        elif cat == "Cf":
            continue
        elif cat[0] in ("P", "S"):
            out.append(" ")
        else:
            out.append(c)
    return "".join(out)


def cn_to_int(run):
    total, section, digit = 0, 0, None
    for c in run:
        if c in CN_DIGITS:
            digit = CN_DIGITS[c]
        elif c in CN_UNITS:
            unit = CN_UNITS[c]
            if unit >= 10000:
                total = (total + section + (digit or 0)) * unit
                section, digit = 0, None
            else:
                section += (1 if digit is None else digit) * unit
                digit = None
    return total + section + (digit or 0)


def numeral_variants(form, lang):
    out = set()
    if lang in ("zh", "ja"):
        runs = re.findall(f"[{''.join(CN_DIGITS)}{''.join(CN_UNITS)}]+", form)
        if runs:
            full, digits_only = form, form
            for run in runs:
                if not any(c in CN_DIGITS for c in run) and run[0] not in "十百千":
                    continue
                full = full.replace(run, str(cn_to_int(run)), 1)
                digits_only = digits_only.replace(run, "".join(str(CN_DIGITS[c]) if c in CN_DIGITS else c for c in run), 1)
            out.update({full, digits_only})
    words = NUMBER_WORDS.get(lang, {})
    key = " ".join(tokens(form, lang))
    if key in words:
        out.add(str(words[key]))
    if key.isdigit():
        out.update(w for w, n in words.items() if str(n) == key)
    out.discard(form)
    return sorted(out)


def expand_forms(forms, lang):
    out = []
    for f in forms:
        out.append(f)
        out.extend(numeral_variants(f, lang))
    return out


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
    forms = expand_forms(forms, lang)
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


def text_hash(text):
    return hashlib.sha1((text or "").encode("utf-8")).hexdigest()[:12]


def task_hash(task):
    return hashlib.sha1(json.dumps(task["keys"], sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:12]


def resolve(haiku, confirm):
    if haiku["verdict"] == "PASS" and "accept_gap" in haiku["guard"]:
        if confirm is None:
            return "FAIL", haiku["fallback_label"], "awaiting_confirm"
        if confirm["verdict"] != "PASS":
            return "FAIL", confirm["label"], "confirm_rejected"
        return "PASS", "formatting", "confirmed"
    return haiku["verdict"], haiku["label"], None


def load_adjudications():
    haiku, opus = {}, {}
    if ADJUDICATED.exists():
        rubric = hashlib.sha1((ROOT / "eval" / "rubric.md").read_bytes()).hexdigest()[:12]
        for line in ADJUDICATED.read_text(encoding="utf-8").splitlines():
            if line.strip():
                x = json.loads(line)
                if x.get("rubric") != rubric:
                    continue
                k = (x["id"], x["model"], x["source"], x["hint"], x["text_hash"])
                (haiku if x.get("rater") == "claude-haiku-5-5" else opus)[k] = x
    best = {}
    for k, x in haiku.items():
        o = opus.get(k)
        if o and o.get("task_hash") != x.get("task_hash"):
            o = None
        verdict, label, consensus = resolve(x, o)
        best[k] = {**x, "verdict": verdict, "label": label, "consensus": consensus}
    return best


def apply_adjudications(graded, tasks, adj=None):
    adj = load_adjudications() if adj is None else adj
    for row in graded:
        a = None if row["pass_lenient"] else adj.get((row["id"], row["model"], row["source"], row["hint"], text_hash(row["text"])))
        if a and a.get("task_hash") != task_hash(tasks[row["id"]]):
            a = None
        row["pass_adjudicated"] = row["pass_lenient"] or bool(a and a["verdict"] == "PASS")
        row["fail_label"] = None if row["pass_adjudicated"] else (a["label"] if a else "unadjudicated")
        row["accept_gap"] = bool(a and a["verdict"] == "PASS" and a.get("accept_gap"))
    return graded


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
            adjudicated = [1.0 if x.get("pass_adjudicated", x["pass_lenient"]) else 0.0 for x in rows]
            mers = [x["mer"] for x in rows if x["mer"] is not None]
            entry = {d: "all" for d in dims}
            entry.update(dict(zip(g, key)))
            entry.update({
                "n": len(rows),
                "pass_strict": round(sum(strict) / len(rows), 4),
                "pass_strict_ci95": bootstrap_ci(strict),
                "pass_lenient": round(sum(lenient) / len(rows), 4),
                "pass_lenient_ci95": bootstrap_ci(lenient),
                "pass_adjudicated": round(sum(adjudicated) / len(rows), 4),
                "pass_adjudicated_ci95": bootstrap_ci(adjudicated),
                "fail_labels": dict(sorted(Counter(x["fail_label"] for x in rows if x.get("fail_label")).items())),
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
    graded = apply_adjudications([grade_row(r, tasks[r["id"]]) for r in raw_rows if r.get("error") is None], tasks)
    graded.sort(key=lambda x: (x["model"], x["source"], x["hint"], x["id"]))
    with OUT_GRADED.open("w", encoding="utf-8") as f:
        for row in graded:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    summary = summarize(graded, raw_rows)
    OUT_SUMMARY.write_text(json.dumps(summary, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{'model':28} {'src':5} {'hint':5} {'n':>5} {'strict':>7} {'lenient':>7} {'adjud':>7} {'MER':>6}")
    for g in summary["groups"]:
        if g["lang"] == "all" and g["category"] == "all":
            print(f"{g['model']:28} {g['source']:5} {g['hint']:5} {g['n']:5d} {g['pass_strict']:7.3f} {g['pass_lenient']:7.3f} {g['pass_adjudicated']:7.3f} {g['mean_mer'] if g['mean_mer'] is not None else float('nan'):6.3f}")


if __name__ == "__main__":
    main()
