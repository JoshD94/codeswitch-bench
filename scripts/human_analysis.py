import json
import random
from collections import defaultdict
from pathlib import Path

from build_site_data import LANGUAGES, MODELS

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
SUBSET = ROOT / "tasks" / "subsets" / "human_subset.json"
QA = ROOT / "audio" / "human" / "qa.json"
OUT_MD = ROOT / "results" / "human_analysis.md"
OUT_JSON = ROOT / "results" / "human_analysis.json"
VOICES = [("human", "Human"), ("tts", "ElevenLabs TTS"), ("tts-openai", "OpenAI TTS")]
LANG_NAMES = {x["id"]: x["name"] for x in LANGUAGES}
CATEGORIES = {"1a": "1a: native word in English", "1b": "1b: native phrase in English", "2a": "2a: English word in native", "2b": "2b: English phrase in native", "3": "3: clause switch"}


def passed(r, metric):
    if metric == "strict":
        return bool(r["pass_strict"])
    if metric == "lenient":
        return bool(r["pass_lenient"])
    return bool(r.get("pass_adjudicated", r["pass_lenient"]))


def pct(xs):
    return None if not xs else 100.0 * sum(xs) / len(xs)


def fmt(v):
    return "–" if v is None else f"{v:.0f}%"


def name(m):
    return MODELS[m][0] if m in MODELS else m


def bootstrap_diff(pairs, n=2000, seed=7):
    if not pairs:
        return None
    rng = random.Random(seed)
    diffs = []
    for _ in range(n):
        s = [pairs[rng.randrange(len(pairs))] for _ in pairs]
        diffs.append(100.0 * sum(a - b for a, b in s) / len(s))
    diffs.sort()
    return diffs[int(0.025 * n)], diffs[int(0.975 * n)]


def main():
    subset = {x["id"]: x for x in json.loads(SUBSET.read_text())["items"]}
    qa = {r["id"]: r for r in json.loads(QA.read_text()) if r["ok"]} if QA.exists() else {}
    rows = defaultdict(dict)
    for line in GRADED.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        if r["id"] in subset:
            rows[(r["model"], r["source"], r["hint"])][r["id"]] = r
    human_ids = sorted({i for (m, s, h), d in rows.items() if s == "human" for i in d})
    speakers = {}
    for i in human_ids:
        speakers.setdefault(subset[i]["lang"], set()).add(qa[i]["speaker"].title() if i in qa else "?")
    models = sorted({m for (m, s, h) in rows if s == "human"}, key=lambda m: list(MODELS).index(m) if m in MODELS else 99)

    def rate(model, source, ids, hint="none", metric="adjudicated"):
        d = rows.get((model, source, hint), {})
        return pct([passed(d[i], metric) for i in ids if i in d])

    table = []
    for m in list(models):
        hum = rows.get((m, "human", "none"), {})
        el = rows.get((m, "tts", "none"), {})
        if not any(i in el for i in hum):
            models.remove(m)
            continue
        oa = rows.get((m, "tts-openai", "none"), {})
        ids = [i for i in hum if i in el]
        pairs = [(int(passed(hum[i], "adjudicated")), int(passed(el[i], "adjudicated"))) for i in ids]
        entry = {
            "model": m, "name": name(m), "n": len(ids),
            "human": rate(m, "human", ids), "tts": rate(m, "tts", ids),
            "tts_openai": rate(m, "tts-openai", [i for i in ids if i in oa]) if oa else None,
            "n_openai": sum(1 for i in ids if i in oa),
            "human_strict": rate(m, "human", ids, metric="strict"), "tts_strict": rate(m, "tts", ids, metric="strict"),
            "human_lenient": rate(m, "human", ids, metric="lenient"), "tts_lenient": rate(m, "tts", ids, metric="lenient"),
            "human_lang": rate(m, "human", ids, hint="lang") if rows.get((m, "human", "lang")) else None,
            "tts_lang": rate(m, "tts", ids, hint="lang") if rows.get((m, "tts", "lang")) else None,
            "diff_ci95": bootstrap_diff(pairs),
        }
        for diff in ("hard", "easy"):
            sub = [i for i in ids if subset[i]["difficulty"] == diff]
            entry[f"{diff}_human"] = rate(m, "human", sub)
            entry[f"{diff}_tts"] = rate(m, "tts", sub)
            entry[f"{diff}_openai"] = rate(m, "tts-openai", [i for i in sub if i in oa]) if oa else None
        table.append(entry)
    table.sort(key=lambda e: -(e["human"] or 0))

    def pooled(ids_filter, source, hint="none", only=None):
        xs = []
        for m in models:
            if only and m not in only:
                continue
            hum = rows.get((m, "human", "none"), {})
            d = rows.get((m, source, hint), {})
            xs += [passed(d[i], "adjudicated") for i in hum if i in d and ids_filter(i)]
        return pct(xs)

    api_models = [m for m in models if rows.get((m, "tts-openai", "none"))]

    md = []
    md.append("# Human vs AI voice\n")
    total = len(human_ids)
    per_lang = {l: sum(1 for i in human_ids if subset[i]["lang"] == l) for l in LANG_NAMES}
    md.append(f"{total} human recordings of the 100-task human subset ({', '.join(f'{LANG_NAMES[l]} {n}' for l, n in per_lang.items() if n)}), one speaker per language "
              f"({', '.join(f'{LANG_NAMES[l]}: {', '.join(sorted(s))}' for l, s in speakers.items())}). Every model transcribed the same clips that it had already transcribed as ElevenLabs TTS (all models) and OpenAI TTS (API models). "
              "Pass = adjudicated grade (lenient match, plus Haiku adjudication of lenient fails), no language hint, unless a column says otherwise. Clips under 15 KB, under 1 s or silent were rejected; none of the final takes were.\n")
    md.append("## Per model, same task ids\n")
    md.append("| Model | n | Human | ElevenLabs TTS | OpenAI TTS | Human − ElevenLabs (95% CI) | Human strict | ElevenLabs strict | Human, lang hint | ElevenLabs, lang hint |")
    md.append("|---|---|---|---|---|---|---|---|---|---|")
    for e in table:
        ci = e["diff_ci95"]
        d = None if e["human"] is None or e["tts"] is None else e["human"] - e["tts"]
        md.append(f"| {e['name']} | {e['n']} | {fmt(e['human'])} | {fmt(e['tts'])} | {fmt(e['tts_openai'])} | "
                  f"{'–' if d is None else f'{d:+.0f} pts'}{'' if not ci else f' ({ci[0]:+.0f} to {ci[1]:+.0f})'} | {fmt(e['human_strict'])} | {fmt(e['tts_strict'])} | {fmt(e['human_lang'])} | {fmt(e['tts_lang'])} |")
    md.append("")
    md.append("## Pooled over models\n")
    md.append(f"All {len(models)} models (open models have no OpenAI TTS run), and the {len(api_models)} API models that have all three voices.\n")
    md.append("| Slice | Human | ElevenLabs TTS | OpenAI TTS (API models) | Human, API models | ElevenLabs, API models |")
    md.append("|---|---|---|---|---|---|")

    def slice_row(label, f):
        md.append(f"| {label} | {fmt(pooled(f, 'human'))} | {fmt(pooled(f, 'tts'))} | {fmt(pooled(f, 'tts-openai', only=api_models))} | {fmt(pooled(f, 'human', only=api_models))} | {fmt(pooled(f, 'tts', only=api_models))} |")

    slice_row("All", lambda i: True)
    for diff in ("hard", "easy"):
        slice_row(f"{diff.title()} (picked on ElevenLabs TTS)", lambda i, diff=diff: subset[i]["difficulty"] == diff)
    for l in LANG_NAMES:
        if per_lang.get(l):
            slice_row(f"{LANG_NAMES[l]} ({', '.join(sorted(speakers.get(l, [])))})", lambda i, l=l: subset[i]["lang"] == l)
    for c, label in CATEGORIES.items():
        slice_row(label, lambda i, c=c: subset[i]["category"] == c)
    md.append("")

    def hd(diff, source, only=None):
        return pooled(lambda i: subset[i]["difficulty"] == diff, source, only=only)

    api = {d: {v: hd(d, v, api_models) for v in ("human", "tts", "tts-openai")} for d in ("hard", "easy")}
    allm = {d: {v: hd(d, v) for v in ("human", "tts")} for d in ("hard", "easy")}
    gap = lambda d, v, base="tts", pool=api: pool[d][v] - pool[d][base]
    md.append("## Hard vs easy\n")
    md.append("Hard and easy were picked from how many models failed the ElevenLabs TTS clip, so the ElevenLabs column is biased by construction: hard tasks look harder, and easy tasks easier, on that one recording than they really are. "
              "Any other recording of the same sentence regresses toward the middle, human or not.\n")
    md.append("| Pool | Difficulty | Human | ElevenLabs TTS | OpenAI TTS | Human − ElevenLabs | OpenAI − ElevenLabs | Human − OpenAI |")
    md.append("|---|---|---|---|---|---|---|---|")
    for d in ("hard", "easy"):
        md.append(f"| {len(api_models)} API models | {d} | {fmt(api[d]['human'])} | {fmt(api[d]['tts'])} | {fmt(api[d]['tts-openai'])} | {gap(d, 'human'):+.0f} pts | {gap(d, 'tts-openai'):+.0f} pts | {gap(d, 'human', 'tts-openai'):+.0f} pts |")
    for d in ("hard", "easy"):
        md.append(f"| all {len(models)} models | {d} | {fmt(allm[d]['human'])} | {fmt(allm[d]['tts'])} | – | {gap(d, 'human', pool=allm):+.0f} pts | – | – |")
    md.append("")
    md.append(f"Against ElevenLabs the human clips lose {-gap('easy', 'human'):.0f} points on easy tasks but only {-gap('hard', 'human'):.0f} on hard ones (API models). "
              f"OpenAI TTS, which is also AI, shows the same shape ({gap('easy', 'tts-openai'):+.0f} easy, {gap('hard', 'tts-openai'):+.0f} hard), so most of that asymmetry is regression to the mean from how the tasks were picked, not something about human speech. "
              f"OpenAI TTS was not used to pick tasks, so Human − OpenAI is the cleaner human-vs-AI comparison: {gap('hard', 'human', 'tts-openai'):+.0f} points on hard and {gap('easy', 'human', 'tts-openai'):+.0f} on easy.\n")
    md.append("| Model | Hard: Human | Hard: ElevenLabs | Hard: OpenAI | Easy: Human | Easy: ElevenLabs | Easy: OpenAI |")
    md.append("|---|---|---|---|---|---|---|")
    for e in table:
        md.append(f"| {e['name']} | {fmt(e['hard_human'])} | {fmt(e['hard_tts'])} | {fmt(e['hard_openai'])} | {fmt(e['easy_human'])} | {fmt(e['easy_tts'])} | {fmt(e['easy_openai'])} |")
    md.append("")

    md.append("## Where human and TTS diverge\n")
    md.append("Tasks with the largest gap between the number of models passing the human clip and the ElevenLabs clip (no hint, adjudicated).\n")
    divs = []
    for i in human_ids:
        h = [m for m in models if i in rows.get((m, "human", "none"), {}) and i in rows.get((m, "tts", "none"), {})]
        hp = [m for m in h if passed(rows[(m, "human", "none")][i], "adjudicated")]
        tp = [m for m in h if passed(rows[(m, "tts", "none")][i], "adjudicated")]
        divs.append((len(hp) - len(tp), i, len(h), hp, tp))
    divs.sort(key=lambda x: -abs(x[0]))
    picked, seen_dir = [], {"+": 0, "-": 0}
    for d in divs:
        k = "+" if d[0] > 0 else "-"
        if seen_dir[k] < 3 and len(picked) < 5:
            picked.append(d)
            seen_dir[k] += 1
    for d, i, n, hp, tp in picked:
        t = subset[i]
        ex = rows[(next(m for m in models if i in rows.get((m, "human", "none"), {})), "human", "none")][i]
        md.append(f"### {i} ({LANG_NAMES[t['lang']]}, {t['category']}, {t['difficulty']})\n")
        md.append(f"Sentence: {ex['ref']}  ")
        md.append(f"Key: {', '.join(k['text'] for k in ex['keys'])}  ")
        md.append(f"Models passing: human {len(hp)}/{n}, ElevenLabs {len(tp)}/{n}" + (f", OpenAI {sum(1 for m in api_models if i in rows.get((m, 'tts-openai', 'none'), {}) and passed(rows[(m, 'tts-openai', 'none')][i], 'adjudicated'))}/{sum(1 for m in api_models if i in rows.get((m, 'tts-openai', 'none'), {}))}" if api_models else "") + "\n")
        shown = [m for m in [e["model"] for e in table[:8]] if i in rows.get((m, "human", "none"), {}) and i in rows.get((m, "tts", "none"), {})][:3]
        md.append("| Model | Human transcript | ElevenLabs transcript |")
        md.append("|---|---|---|")
        for m in shown:
            hr, tr = rows[(m, "human", "none")][i], rows[(m, "tts", "none")][i]
            mark = lambda r: ("✓ " if passed(r, "adjudicated") else "✗ ") + r["text"].replace("|", "/")
            md.append(f"| {name(m)} | {mark(hr)} | {mark(tr)} |")
        md.append("")

    md.append("## Caveats\n")
    md.append("- One speaker per language, so language, speaker, accent and microphone are confounded. Indonesian, Chinese and Japanese are all read by Joshua, Spanish by Chimdi, Korean by Junghoon; a model's human score mixes the language with that one voice.\n"
              "- 20 tasks per language (4 per category: 2 hard, 2 easy), so per-language and per-category cells are 20 and 20×models clips; the per-model CIs above are wide.\n"
              "- Human clips are browser/phone recordings (webm, 16 kHz mono after conversion) with room noise; TTS clips are clean studio-quality audio.\n"
              "- Hard/easy were chosen on ElevenLabs TTS, see the regression-to-the-mean note above.\n"
              "- Same model and settings as the TTS runs, except Whisper large-v3-turbo: its TTS rows came from mlx-whisper on a Mac, its human rows from faster-whisper (fp16) on a Modal L4. Any model with n under 100 is partial.\n")
    OUT_MD.write_text("\n".join(md), encoding="utf-8")
    OUT_JSON.write_text(json.dumps({"n_clips": total, "per_lang": per_lang, "models": table}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(OUT_MD.read_text())


if __name__ == "__main__":
    main()
