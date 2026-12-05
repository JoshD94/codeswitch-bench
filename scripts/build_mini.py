#!/usr/bin/env python3
import csv
import html
import json
import re
import shutil
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TASKS = ROOT / "tasks"
SEL = TASKS / "subsets" / "mini50_selection.json"
OUT = ROOT / "mini50"
PAGE = ROOT / "web" / "public" / "review" / "mini50.html"
GRADED = ROOT / "results" / "graded.jsonl"
SITE = "https://codeswitch-bench.pages.dev"
LANG_NAMES = {"id": "Indonesian", "ko": "Korean", "zh": "Mandarin", "es": "Spanish", "ja": "Japanese"}
CAT_NAMES = {
    "1a": "English sentence, one everyday foreign word",
    "1b": "English sentence, one foreign word with no English equivalent",
    "2a": "Foreign sentence, one everyday English word",
    "2b": "Foreign sentence, one English loanword",
    "3": "Clause switch",
}
PROMPT = (
    "Transcribe the attached audio clip exactly as spoken. The speaker mixes English with another language. "
    "Write every word in the language and script it was spoken in: do not translate any word, and do not add "
    "anything else. Reply with the transcript only."
)


GAP = r"[\s\-_.,;:'’!?]*"
LATIN = "a-zA-ZÀ-ɏ"


VARIANTS = {
    "a": "aàáâäāǎã", "e": "eèéêëēě", "i": "iìíîïīǐ", "o": "oòóôöōǒõ", "u": "uùúûüūǔǖǘǚǜ", "n": "nñ", "c": "cç",
}


def char_class(ch):
    base = "".join(c for c in unicodedata.normalize("NFD", ch) if not unicodedata.combining(c)).lower()
    if base in VARIANTS:
        return "[" + "".join(dict.fromkeys(ch + VARIANTS[base])) + "]"
    return re.escape(ch)


def form_regex(form):
    chars = [c for c in form if c not in " -_.,;:'’!?"]
    body = GAP.join(char_class(c) for c in chars)
    pre = f"(?<![{LATIN}])" if re.match(f"[{LATIN}]", chars[0]) else ""
    post = f"(?![{LATIN}])" if re.match(f"[{LATIN}]", chars[-1]) else ""
    return pre + body + post


def key_regex(key):
    forms = list(dict.fromkeys(key["accept"] + key.get("accept_translit", [])))
    forms.sort(key=len, reverse=True)
    return "(?i)(" + "|".join(form_regex(unicodedata.normalize("NFC", f)) for f in forms) + ")"


def passes(rx, text):
    return re.search(rx, unicodedata.normalize("NFC", text or "")) is not None


def main():
    sel = json.loads(SEL.read_text())
    tasks = {}
    for lang in LANG_NAMES:
        for line in (TASKS / f"{lang}.jsonl").open():
            if line.strip():
                t = json.loads(line)
                tasks[t["id"]] = t
    items = [dict(tasks[i["id"]], **{k: i[k] for k in ("pass_rate", "irt_a", "irt_b")}) for i in sel["items"]]
    items.sort(key=lambda t: (list(LANG_NAMES).index(t["lang"]), t["category"], t["id"]))

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "audio").mkdir(parents=True)
    rows = []
    for t in items:
        src = ROOT / "audio" / "tts" / t["lang"] / f"{t['id']}.mp3"
        shutil.copy(src, OUT / "audio" / src.name)
        rows.append({
            "id": t["id"], "lang": t["lang"], "category": t["category"], "domain": t["domain"],
            "audio": f"audio/{t['id']}.mp3", "audio_url": f"{SITE}/audio/tts/{t['lang']}/{t['id']}.mp3",
            "audio_source": "ElevenLabs TTS",
            "reference": t["text"],
            "keys": [{"text": k["text"], "accept": k["accept"], "accept_translit": k.get("accept_translit", []),
                      "gloss": k.get("gloss"), "regex": key_regex(k)} for k in t["keys"]],
            "grading": "pass when every key matches its regex (any accept or accept_translit form, case-insensitive) in the transcript",
            "full_bench_pass_rate": t["pass_rate"],
        })
    with (TASKS / "subsets" / "mini50.jsonl").open("w") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    suite = {
        "title": "CodeSwitch Bench Mini-50",
        "description": "50 code-switched speech clips (5 languages x 5 categories x 2). The model transcribes the audio; "
                       "each check passes when the switched key phrase appears in an accepted spelling. "
                       "Translating the foreign word fails.",
        "tests": [{
            "input_under_test": PROMPT,
            "files_under_test": [r["audio"]],
            "right_answer": r["reference"],
            "tags": [r["lang"], "cat-" + r["category"], r["domain"]],
            "checks": [{"operator": "regex", "criteria": k["regex"]} for k in r["keys"]],
        } for r in rows],
    }
    (OUT / "vals_suite.json").write_text(json.dumps(suite, ensure_ascii=False, indent=1) + "\n")

    with (OUT / "vals_import.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Test Id", "Test Input", "Right Answer", "Tags", "Files", "Operator", "Criteria"])
        for r in rows:
            for n, k in enumerate(r["keys"]):
                if n == 0:
                    w.writerow([r["id"], PROMPT, r["reference"], r["lang"], f"documents/{r['id']}.mp3", "regex", k["regex"]])
                else:
                    w.writerow(["", "", "", "", "", "regex", k["regex"]])
            w.writerow(["", "", "", "cat-" + r["category"], "", "", ""])
    with zipfile.ZipFile(OUT / "vals_import.zip", "w", zipfile.ZIP_DEFLATED) as z:
        z.write(OUT / "vals_import.csv", "tests.csv")
        for r in rows:
            z.write(OUT / r["audio"], f"documents/{r['id']}.mp3")

    by = defaultdict(list)
    for line in GRADED.open():
        g = json.loads(line)
        if g["source"] == "tts" and g["hint"] == "none" and g["id"] in tasks:
            by[g["id"]].append(g)
    agree = total = 0
    diffs = []
    for r in rows:
        for g in by[r["id"]]:
            mine = all(passes(k["regex"], g["text"]) for k in r["keys"])
            total += 1
            if mine == g["pass_lenient"]:
                agree += 1
            elif len(diffs) < 12:
                diffs.append((r["id"], g["model"], g["pass_lenient"], g["text"]))
    (OUT / "regex_check.json").write_text(json.dumps({
        "rows": total, "agree_with_repo_grader_lenient": agree,
        "disagreements": [{"id": a, "model": b, "repo_pass": c, "transcript": d} for a, b, c, d in diffs],
    }, ensure_ascii=False, indent=1) + "\n")
    print(f"regex vs repo lenient grader: {agree}/{total} agree")
    for d in diffs:
        print("  ", *d)

    write_page(rows)


def write_page(rows):
    cards = []
    for n, r in enumerate(rows, 1):
        keys = "".join(
            f"<li><b>{html.escape(k['text'])}</b> <span class=mut>({html.escape(k['gloss'] or '')})</span><br>"
            f"<span class=mut>accepts</span> {html.escape(' / '.join(k['accept'] + k['accept_translit']))}</li>"
            for k in r["keys"])
        cards.append(
            f"<section><div class=row><span class=n>{n}</span><span class=id>{r['id']}</span>"
            f"<span class=tag>{LANG_NAMES[r['lang']]}</span><span class=tag>{r['category']}</span>"
            f"<span class=mut>{round(100 * r['full_bench_pass_rate'])}% of models pass</span></div>"
            f"<p class=text>{html.escape(r['reference'])}</p>"
            f"<audio controls preload=none src=\"/audio/tts/{r['lang']}/{r['id']}.mp3\"></audio>"
            f"<ul>{keys}</ul></section>")
    legend = "".join(f"<li><b>{c}</b> {html.escape(v)}</li>" for c, v in CAT_NAMES.items())
    PAGE.write_text(f"""<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Mini-50</title><style>
:root{{--bg:#fff;--fg:#111;--mut:#666;--line:#e5e5e5;--acc:#1f5fd6}}
@media (prefers-color-scheme:dark){{:root{{--bg:#111;--fg:#eee;--mut:#999;--line:#2a2a2a;--acc:#7aa7ff}}}}
body{{background:var(--bg);color:var(--fg);font:16px/1.45 system-ui,sans-serif;margin:0 auto;max-width:720px;padding:16px}}
h1{{font-size:22px;margin:8px 0}} .mut{{color:var(--mut)}} section{{border-top:1px solid var(--line);padding:14px 0}}
.row{{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px}} .n{{font-weight:600;min-width:22px}}
.id{{font-family:ui-monospace,monospace}} .tag{{border:1px solid var(--line);border-radius:999px;padding:1px 8px}}
.text{{font-size:18px;margin:8px 0}} audio{{width:100%;height:36px}} ul{{padding-left:18px;margin:8px 0 0;font-size:14px}}
a{{color:var(--acc)}}
</style></head><body>
<h1>CodeSwitch Bench Mini-50</h1>
<p class=mut>50 clips, 2 per language and category, picked by greedy rank matching against the full 1,250-task benchmark
(see <a href="https://github.com/JoshD94/codeswitch-bench/blob/main/results/mini_ablation.md">mini_ablation.md</a>). ElevenLabs TTS audio.
A clip passes when every key phrase appears in one of its accepted spellings.</p>
<ul class=mut>{legend}</ul>
{''.join(cards)}
</body></html>
""")


if __name__ == "__main__":
    main()
