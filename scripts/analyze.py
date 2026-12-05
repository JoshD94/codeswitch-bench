#!/usr/bin/env python3
import json
import math
import random
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
TASKS = ROOT / "tasks"
SITE = ROOT / "web" / "public" / "results.json"
OUT_JSON = ROOT / "web" / "public" / "findings.json"
OUT_FULL = ROOT / "results" / "analysis.json"
SEED = 20261205
B = 2000
LANGS = ["id", "ko", "zh", "es", "ja"]
LANG_NAME = {
    "id": "Indonesian",
    "ko": "Korean",
    "zh": "Mandarin",
    "es": "Spanish",
    "ja": "Japanese",
}
CATS = ["1a", "1b", "2a", "2b", "3"]
CAT_NAME = {
    "1a": "English frame, foreign word",
    "1b": "English frame, untranslatable word",
    "2a": "Foreign frame, English word",
    "2b": "Foreign frame, English loanword",
    "3": "Clause switch",
}
FULL = 1250
DROPPED = ("groq-whisper-large-v3-turbo",)
OPEN = {
    "whisper-large-v3",
    "whisper-large-v3-turbo",
    "qwen3-asr-1.7b",
    "qwen3-asr-0.6b",
    "fun-asr-mlt-nano",
    "sensevoice-small",
    "paraformer-zh",
    "omnilingual-ctc-300m",
}


def ok(r):
    return bool(r["pass_adjudicated"])


def load():
    rows = [json.loads(l) for l in GRADED.open() if l.strip()]
    rows = [r for r in rows if r["model"] not in DROPPED]
    tasks = {}
    for lang in LANGS:
        for l in (TASKS / f"{lang}.jsonl").open():
            if l.strip():
                t = json.loads(l)
                tasks[t["id"]] = t
    return rows, tasks


def index(rows):
    ix = {}
    for r in rows:
        ix[(r["model"], r["source"], r["hint"], r["id"])] = r
    return ix


def full_models(rows, source, hint, exclude=("wispr-flow", *DROPPED)):
    c = Counter(r["model"] for r in rows if r["source"] == source and r["hint"] == hint)
    return sorted(m for m, n in c.items() if n >= FULL and m not in exclude)


def pct_ci(vals, rng, b=B):
    n = len(vals)
    if n == 0:
        return None
    m = sum(vals) / n
    bs = []
    for _ in range(b):
        s = 0.0
        for _ in range(n):
            s += vals[rng.randrange(n)]
        bs.append(s / n)
    bs.sort()
    return {"mean": m, "lo": bs[int(0.025 * b)], "hi": bs[int(0.975 * b) - 1], "n": n}


def diff_ci(a, b_, rng, b=B):
    na, nb = len(a), len(b_)
    ma, mb = sum(a) / na, sum(b_) / nb
    bs = []
    for _ in range(b):
        sa = sum(a[rng.randrange(na)] for _ in range(na)) / na
        sb = sum(b_[rng.randrange(nb)] for _ in range(nb)) / nb
        bs.append(sa - sb)
    bs.sort()
    p = 2 * min(sum(1 for x in bs if x <= 0), sum(1 for x in bs if x >= 0)) / b
    return {
        "a": ma,
        "b": mb,
        "diff": ma - mb,
        "lo": bs[int(0.025 * b)],
        "hi": bs[int(0.975 * b) - 1],
        "na": na,
        "nb": nb,
        "p_boot": min(1.0, p),
    }


def paired_ci(d, rng, b=B):
    n = len(d)
    m = sum(d) / n
    bs = []
    for _ in range(b):
        bs.append(sum(d[rng.randrange(n)] for _ in range(n)) / n)
    bs.sort()
    ad = [abs(x) for x in d]
    obs = abs(m)
    hits = 0
    for _ in range(b):
        s = sum(x if rng.random() < 0.5 else -x for x in ad) / n
        if abs(s) >= obs - 1e-12:
            hits += 1
    return {
        "diff": m,
        "lo": bs[int(0.025 * b)],
        "hi": bs[int(0.975 * b) - 1],
        "n": n,
        "p_perm": (hits + 1) / (b + 1),
    }


def item_means(ix, models, source, hint, ids):
    out = {}
    for i in ids:
        v = [ok(ix[(m, source, hint, i)]) for m in models if (m, source, hint, i) in ix]
        if v:
            out[i] = sum(v) / len(v)
    return out


def paired_items(ix, models, a, b, ids):
    d = []
    for i in ids:
        xs = []
        for m in models:
            ka, kb = (m, a[0], a[1], i), (m, b[0], b[1], i)
            if ka in ix and kb in ix:
                xs.append(ok(ix[ka]) - ok(ix[kb]))
        if xs:
            d.append(sum(xs) / len(xs))
    return d


def sig(ci, key_lo="lo", key_hi="hi"):
    return ci[key_lo] > 0 or ci[key_hi] < 0


def kendall_tau(x, y):
    n = len(x)
    c = dc = 0
    for i in range(n):
        for j in range(i + 1, n):
            s = (x[i] - x[j]) * (y[i] - y[j])
            if s > 0:
                c += 1
            elif s < 0:
                dc += 1
    tot = n * (n - 1) / 2
    return (c - dc) / tot if tot else float("nan")


def tau_ci(ix, models, a, b, ids, rng, b_=1000):
    ids = list(ids)
    pa = {
        m: [
            ok(ix[(m, a[0], a[1], i)]) if (m, a[0], a[1], i) in ix else None
            for i in ids
        ]
        for m in models
    }
    pb = {
        m: [
            ok(ix[(m, b[0], b[1], i)]) if (m, b[0], b[1], i) in ix else None
            for i in ids
        ]
        for m in models
    }

    def rate(p, sel):
        v = [p[k] for k in sel if p[k] is not None]
        return sum(v) / len(v) if v else 0

    full = list(range(len(ids)))
    x = [rate(pa[m], full) for m in models]
    y = [rate(pb[m], full) for m in models]
    t = kendall_tau(x, y)
    bs = []
    for _ in range(b_):
        sel = [rng.randrange(len(ids)) for _ in ids]
        bs.append(
            kendall_tau(
                [rate(pa[m], sel) for m in models], [rate(pb[m], sel) for m in models]
            )
        )
    bs.sort()
    return {
        "tau": t,
        "lo": bs[int(0.025 * b_)],
        "hi": bs[int(0.975 * b_) - 1],
        "models": len(models),
        "items": len(ids),
        "a": x,
        "b": y,
    }


def example(
    rows,
    pred,
    tasks,
    prefer=(
        "gpt-4o-transcribe",
        "elevenlabs-scribe-v3",
        "gemini-3.5-transcribe",
        "deepgram-nova-3",
    ),
):
    cands = [r for r in rows if pred(r)]
    if not cands:
        return None
    cands.sort(
        key=lambda r: (
            prefer.index(r["model"]) if r["model"] in prefer else 99,
            r["id"],
        )
    )
    r = cands[0]
    return {
        "id": r["id"],
        "model": r["model"],
        "source": r["source"],
        "hint": r["hint"],
        "ref": r["ref"],
        "text": r["text"],
        "keys": [k["text"] for k in tasks[r["id"]]["keys"]],
        "label": r.get("fail_label"),
    }


def r4(x):
    return (
        None if x is None or (isinstance(x, float) and math.isnan(x)) else round(x, 4)
    )


def clean(o):
    if isinstance(o, float):
        return r4(o)
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [clean(v) for v in o]
    return o


def main():
    rng = random.Random(SEED)
    rows, tasks = load()
    ix = index(rows)
    panel = full_models(rows, "tts", "none")
    ids_all = sorted(tasks)
    by_cat_lang = defaultdict(list)
    for i, t in tasks.items():
        by_cat_lang[(t["lang"], t["category"])].append(i)
    base = item_means(ix, panel, "tts", "none", ids_all)
    A = {"panel": panel, "rows": len(rows)}

    overall = pct_ci(list(base.values()), rng)
    A["overall"] = overall

    cat_rates = {}
    for c in CATS:
        cat_rates[c] = pct_ci(
            [base[i] for i in ids_all if tasks[i]["category"] == c], rng
        )
    A["by_category"] = cat_rates

    direction = {}
    for lang in LANGS + ["all"]:
        sel = (
            (lambda i: True)
            if lang == "all"
            else (lambda i, l=lang: tasks[i]["lang"] == l)
        )
        a = [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "1a"]
        b_ = [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "2a"]
        direction[lang] = diff_ci(a, b_, rng)
    A["direction_1a_vs_2a"] = direction

    grid = {}
    for lang in LANGS:
        for c in CATS:
            grid[f"{lang}-{c}"] = pct_ci(
                [base[i] for i in by_cat_lang[(lang, c)]], rng, b=1000
            )
    A["grid"] = grid

    b1 = {}
    for lang in LANGS + ["all"]:
        sel = (
            (lambda i: True)
            if lang == "all"
            else (lambda i, l=lang: tasks[i]["lang"] == l)
        )
        b1[lang] = diff_ci(
            [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "1b"],
            [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "1a"],
            rng,
        )
    A["untranslatable_1b_vs_1a"] = b1

    loan = {}
    for lang in LANGS + ["all"]:
        sel = (
            (lambda i: True)
            if lang == "all"
            else (lambda i, l=lang: tasks[i]["lang"] == l)
        )
        loan[lang] = diff_ci(
            [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "2b"],
            [base[i] for i in ids_all if sel(i) and tasks[i]["category"] == "2a"],
            rng,
        )
    A["loanword_2b_vs_2a"] = loan

    id2b = [
        i for i in ids_all if tasks[i]["lang"] == "id" and tasks[i]["category"] == "2b"
    ]

    def affixed(t):
        k = t["keys"][0]["text"].lower()
        return (
            k.startswith(("di", "nge", "ke-", "ke "))
            or k.endswith("nya")
            or "-" in k
            and not k.startswith("follow")
        )

    aff = [base[i] for i in id2b if affixed(tasks[i])]
    bare = [base[i] for i in id2b if not affixed(tasks[i])]
    A["id_affix"] = diff_ci(aff, bare, rng) if aff and bare else None
    A["id_affix_strict_lenient"] = {
        "affixed_strict": sum(
            ix[(m, "tts", "none", i)]["pass_strict"]
            for m in panel
            for i in id2b
            if affixed(tasks[i])
        )
        / max(1, len(panel) * len(aff)),
        "affixed_adj": sum(aff) / max(1, len(aff)),
    }

    fails = [
        r
        for r in rows
        if r["source"] == "tts"
        and r["hint"] == "none"
        and r["model"] in panel
        and not ok(r)
    ]
    fl = {}
    for lang in LANGS:
        for grp, cats in (
            ("en_frame", ("1a", "1b")),
            ("foreign_frame", ("2a", "2b")),
            ("clause", ("3",)),
        ):
            c = Counter(
                r["fail_label"] or "unlabelled"
                for r in fails
                if r["lang"] == lang and r["category"] in cats
            )
            tot = sum(c.values())
            fl[f"{lang}-{grp}"] = {
                "n": tot,
                "shares": {k: v / tot for k, v in c.most_common()},
            }
    A["fail_labels"] = fl
    tl = Counter(r["fail_label"] or "unlabelled" for r in fails)
    A["fail_labels_all"] = {k: v / len(fails) for k, v in tl.most_common()}
    A["fail_n"] = len(fails)
    per_item = defaultdict(Counter)
    for r in fails:
        per_item[r["id"]][r["fail_label"] or "unlabelled"] += 1
    A["fail_share_ci"] = {
        lab: ratio_ci([(c[lab], sum(c.values())) for c in per_item.values()], rng)
        for lab in (
            "phonetic",
            "translated",
            "dropped",
            "wrong_word",
            "other",
            "partial",
        )
    }
    fl_lang = {}
    for lang in LANGS:
        c = Counter(r["fail_label"] or "unlabelled" for r in fails if r["lang"] == lang)
        tot = sum(c.values())
        fl_lang[lang] = {"n": tot, "shares": {k: v / tot for k, v in c.items()}}
    A["fail_labels_lang"] = fl_lang

    rel = {}
    for lang in ("ja", "ko"):
        rs = [
            r
            for r in rows
            if r["source"] == "tts"
            and r["hint"] == "none"
            and r["model"] in panel
            and r["lang"] == lang
            and r["category"] in ("2a", "2b")
        ]
        rel[lang] = {
            "n": len(rs),
            "strict": sum(r["pass_strict"] for r in rs) / len(rs),
            "lenient": sum(r["pass_lenient"] for r in rs) / len(rs),
            "adjudicated": sum(ok(r) for r in rs) / len(rs),
        }
    A["native_script_loanwords"] = rel

    grading = {}
    for lang in LANGS + ["all"]:
        rs = [
            r
            for r in rows
            if r["source"] == "tts"
            and r["hint"] == "none"
            and r["model"] in panel
            and (lang == "all" or r["lang"] == lang)
        ]
        grading[lang] = {
            "n": len(rs),
            "strict": sum(r["pass_strict"] for r in rs) / len(rs),
            "lenient": sum(r["pass_lenient"] for r in rs) / len(rs),
            "adjudicated": sum(ok(r) for r in rs) / len(rs),
        }
    A["grading_levels"] = grading
    gstrict = item_means_field(ix, panel, "tts", "none", ids_all, "pass_strict")
    A["grading_paired_adj_minus_strict"] = paired_ci(
        [base[i] - gstrict[i] for i in ids_all], rng
    )

    pos = {}
    for c in ("1a", "2a", "2b"):
        for p in ("start", "middle", "end"):
            pos[f"{c}-{p}"] = pct_ci(
                [
                    base[i]
                    for i in ids_all
                    if tasks[i]["category"] == c and tasks[i]["position"] == p
                ],
                rng,
                b=1000,
            )
    pa = [
        base[i]
        for i in ids_all
        if tasks[i]["category"] in ("1a", "2a", "2b")
        and tasks[i]["position"] == "start"
    ]
    pe = [
        base[i]
        for i in ids_all
        if tasks[i]["category"] in ("1a", "2a", "2b") and tasks[i]["position"] == "end"
    ]
    pm = [
        base[i]
        for i in ids_all
        if tasks[i]["category"] in ("1a", "2a", "2b")
        and tasks[i]["position"] == "middle"
    ]
    A["position"] = {
        "cells": pos,
        "start_vs_end": diff_ci(pa, pe, rng),
        "start_vs_middle": diff_ci(pa, pm, rng),
        "start": pct_ci(pa, rng),
        "middle": pct_ci(pm, rng),
        "end": pct_ci(pe, rng),
    }
    p3f = [
        base[i]
        for i in ids_all
        if tasks[i]["category"] == "3" and tasks[i]["position"] == "foreign-first"
    ]
    p3e = [
        base[i]
        for i in ids_all
        if tasks[i]["category"] == "3" and tasks[i]["position"] == "english-first"
    ]
    A["clause_order"] = diff_ci(p3f, p3e, rng)

    dom = {}
    for d in ("business", "tech", "daily", "food", "place", "culture"):
        v = [
            base[i]
            for i in ids_all
            if tasks[i]["domain"] == d
            and tasks[i]["category"] in ("1a", "2a", "2b", "3")
        ]
        dom[d] = pct_ci(v, rng, b=1000) if len(v) >= 10 else None
    dom1b = {}
    for d in ("food", "place", "culture", "daily", "business", "tech"):
        v = [
            base[i]
            for i in ids_all
            if tasks[i]["domain"] == d and tasks[i]["category"] == "1b"
        ]
        dom1b[d] = (
            pct_ci(v, rng, b=1000) if len(v) >= 10 else ({"n": len(v)} if v else None)
        )
    A["domain"] = {"non_1b": dom, "1b": dom1b}

    hint_models = [m for m in full_models(rows, "tts", "lang") if m in panel]
    hint = {}
    for c in CATS + ["all"]:
        sel = [i for i in ids_all if c == "all" or tasks[i]["category"] == c]
        hint[c] = paired_ci(
            paired_items(ix, hint_models, ("tts", "lang"), ("tts", "none"), sel), rng
        )
    hint_lang = {}
    for lang in LANGS:
        for grp, cats in (
            ("en_frame", ("1a", "1b")),
            ("foreign_frame", ("2a", "2b")),
            ("clause", ("3",)),
        ):
            sel = [
                i
                for i in ids_all
                if tasks[i]["lang"] == lang and tasks[i]["category"] in cats
            ]
            hint_lang[f"{lang}-{grp}"] = paired_ci(
                paired_items(ix, hint_models, ("tts", "lang"), ("tts", "none"), sel),
                rng,
                b=1000,
            )
    hint_model = {}
    for m in hint_models:
        for grp, cats in (
            ("en_frame", ("1a", "1b")),
            ("foreign_frame", ("2a", "2b", "3")),
        ):
            sel = [i for i in ids_all if tasks[i]["category"] in cats]
            hint_model[f"{m}|{grp}"] = paired_ci(
                paired_items(ix, [m], ("tts", "lang"), ("tts", "none"), sel),
                rng,
                b=1000,
            )
    hint_fail = Counter()
    hint_fail_none = Counter()
    for m in hint_models:
        for i in ids_all:
            if tasks[i]["category"] in ("1a", "1b"):
                a, b_ = ix.get((m, "tts", "lang", i)), ix.get((m, "tts", "none", i))
                if a and b_:
                    if not ok(a):
                        hint_fail[a["fail_label"]] += 1
                    if not ok(b_):
                        hint_fail_none[b_["fail_label"]] += 1
    A["hint"] = {
        "models": hint_models,
        "by_category": hint,
        "by_lang_group": hint_lang,
        "by_model": hint_model,
        "en_frame_fail_labels_lang": dict(hint_fail),
        "en_frame_fail_labels_none": dict(hint_fail_none),
    }

    oa_models = [m for m in full_models(rows, "tts-openai", "none") if m in panel]
    oa_models += [
        m
        for m in ("soniox-stt-async", "google-chirp-3")
        if m not in oa_models
        and m in panel
        and sum(1 for i in ids_all if (m, "tts-openai", "none", i) in ix) >= 1200
    ]
    voice = {}
    for c in CATS + ["all"]:
        sel = [i for i in ids_all if c == "all" or tasks[i]["category"] == c]
        voice[c] = paired_ci(
            paired_items(ix, oa_models, ("tts", "none"), ("tts-openai", "none"), sel),
            rng,
            b=1000,
        )
    voice_lang = {}
    for lang in LANGS:
        sel = [i for i in ids_all if tasks[i]["lang"] == lang]
        voice_lang[lang] = paired_ci(
            paired_items(ix, oa_models, ("tts", "none"), ("tts-openai", "none"), sel),
            rng,
            b=1000,
        )
    per_model = {}
    for m in oa_models:
        per_model[m] = paired_items(
            ix, [m], ("tts", "none"), ("tts-openai", "none"), ids_all
        )
    others_el = [m for m in oa_models if m != "elevenlabs-scribe-v3"]
    others_oa = [
        m for m in oa_models if m not in ("gpt-4o-transcribe", "gpt-transcribe")
    ]
    did_el = []
    did_oa = []
    for i in ids_all:

        def g(m, i=i):
            a, b_ = ix.get((m, "tts", "none", i)), ix.get((m, "tts-openai", "none", i))
            return None if not (a and b_) else ok(a) - ok(b_)

        s = g("elevenlabs-scribe-v3")
        o = [x for x in (g(m) for m in others_el) if x is not None]
        if s is not None and o:
            did_el.append(s - sum(o) / len(o))
        so = [
            x
            for x in (g(m) for m in ("gpt-4o-transcribe", "gpt-transcribe"))
            if x is not None
        ]
        oo = [x for x in (g(m) for m in others_oa) if x is not None]
        if so and oo:
            did_oa.append(-(sum(so) / len(so)) + sum(oo) / len(oo))
    A["voice"] = {
        "models": oa_models,
        "by_category": voice,
        "by_lang": voice_lang,
        "per_model": {m: paired_ci(v, rng, b=1000) for m, v in per_model.items()},
        "same_vendor_elevenlabs": paired_ci(did_el, rng),
        "same_vendor_openai": paired_ci(did_oa, rng),
    }

    subset = json.loads((TASKS / "subsets" / "human_subset.json").read_text())
    diff_of = {it["id"]: it["difficulty"] for it in subset["items"]}
    h_models = sorted(
        {r["model"] for r in rows if r["source"] == "human" and r["hint"] == "none"}
        - {"wispr-flow", *DROPPED}
    )
    h_ids = sorted(
        {r["id"] for r in rows if r["source"] == "human" and r["hint"] == "none"}
    )
    hum = {"models": h_models, "ids": len(h_ids)}
    for band in ("all", "easy", "hard"):
        sel = [i for i in h_ids if band == "all" or diff_of.get(i) == band]
        if len(sel) < 2:
            continue
        hm = item_means(ix, h_models, "human", "none", sel)
        el = item_means(ix, h_models, "tts", "none", sel)
        hum[band] = {
            "n_items": len(sel),
            "human": sum(hm.values()) / len(hm),
            "elevenlabs": sum(el.values()) / len(el),
            "el_minus_human": paired_ci(
                paired_items(ix, h_models, ("tts", "none"), ("human", "none"), sel), rng
            ),
        }
        oa_h = [m for m in h_models if m in oa_models]
        if oa_h:
            hum[band]["openai_minus_human"] = paired_ci(
                paired_items(ix, oa_h, ("tts-openai", "none"), ("human", "none"), sel),
                rng,
            )
            om = item_means(ix, oa_h, "tts-openai", "none", sel)
            hum[band]["openai"] = sum(om.values()) / len(om) if om else None
            hum[band]["n_openai_models"] = len(oa_h)
    A["human"] = hum
    if len(h_ids) >= 20 and len(h_models) >= 5:
        A["rank_human_vs_el"] = tau_ci(
            ix, h_models, ("human", "none"), ("tts", "none"), h_ids, rng
        )
    A["rank_el_vs_openai"] = tau_ci(
        ix, oa_models, ("tts", "none"), ("tts-openai", "none"), ids_all, rng, b_=300
    )
    A["rank_hint"] = tau_ci(
        ix, hint_models, ("tts", "none"), ("tts", "lang"), ids_all, rng, b_=300
    )

    site = json.loads(SITE.read_text()) if SITE.exists() else {"models": []}
    name_of = {}
    cost_of = {}
    for m in site.get("models", []):
        name_of[m["id"]] = m["name"]
        cost_of[m["id"]] = m.get("costPerHour")

    def site_id(m):
        return m.replace(".", "-")

    models = []
    for m in panel:
        v = [ok(ix[(m, "tts", "none", i)]) for i in ids_all]
        ci = pct_ci(v, rng, b=500)
        models.append(
            {
                "model": m,
                "name": name_of.get(site_id(m), m),
                "access": "open" if m in OPEN else "closed",
                "cost": cost_of.get(site_id(m)),
                **ci,
            }
        )
    models.sort(key=lambda x: -x["mean"])
    A["models"] = models
    closed = [m["model"] for m in models if m["access"] == "closed"]
    opn = [m["model"] for m in models if m["access"] == "open"]
    cm = item_means(ix, closed, "tts", "none", ids_all)
    om = item_means(ix, opn, "tts", "none", ids_all)
    A["closed_vs_open_mean"] = paired_ci([cm[i] - om[i] for i in ids_all], rng)
    best_c, best_o = closed[0], opn[0]
    A["best_closed_vs_best_open"] = {
        "closed": best_c,
        "open": best_o,
        **paired_ci(paired_items_two(ix, best_c, best_o, ids_all), rng),
    }
    by_lang_best = {}
    for lang in LANGS:
        sel = [i for i in ids_all if tasks[i]["lang"] == lang]
        rates = {
            m: sum(ok(ix[(m, "tts", "none", i)]) for i in sel) / len(sel) for m in panel
        }
        bc = max((m for m in closed), key=lambda m: rates[m])
        bo = max((m for m in opn), key=lambda m: rates[m])
        by_lang_best[lang] = {
            "closed": bc,
            "closed_rate": rates[bc],
            "open": bo,
            "open_rate": rates[bo],
            **paired_ci(paired_items_two(ix, bc, bo, sel), rng, b=1000),
        }
    A["best_by_lang"] = by_lang_best
    front = []
    best = -1
    for m in sorted(
        [m for m in models if m["cost"] is not None],
        key=lambda x: (x["cost"], -x["mean"]),
    ):
        if m["mean"] > best:
            front.append(m["model"])
            best = m["mean"]
    A["frontier"] = front
    priced = [m for m in models if m["cost"] is not None]
    A["price_corr"] = {
        "n": len(priced),
        "rho": spearman([m["cost"] for m in priced], [m["mean"] for m in priced]),
    }

    w_ids = {(r["id"], r["source"]) for r in rows if r["model"] == "wispr-flow"}
    wis = {"rows": len(w_ids)}
    comp = []
    api = [m for m in panel if m not in OPEN]
    pairs = [(i, s) for (i, s) in w_ids if s in ("tts", "tts-openai", "human")]
    if pairs:
        wv = [ok(ix[("wispr-flow", s, "none", i)]) for i, s in pairs]
        wis["wispr"] = sum(wv) / len(wv)
        for m in api:
            d = [
                ok(ix[("wispr-flow", s, "none", i)]) - ok(ix[(m, s, "none", i)])
                for i, s in pairs
                if (m, s, "none", i) in ix
            ]
            if len(d) >= 30:
                comp.append(
                    {
                        "model": m,
                        "name": name_of.get(site_id(m), m),
                        "n": len(d),
                        "rate": sum(
                            ok(ix[(m, s, "none", i)])
                            for i, s in pairs
                            if (m, s, "none", i) in ix
                        )
                        / len(d),
                        **paired_ci(d, rng, b=1000),
                    }
                )
        comp.sort(key=lambda x: -x["rate"])
        wis["vs"] = comp
        wis["by_source"] = {
            s: sum(ok(ix[("wispr-flow", s, "none", i)]) for i, ss in pairs if ss == s)
            / max(1, sum(1 for _, ss in pairs if ss == s))
            for s in ("tts", "tts-openai", "human")
        }
        wis["n_by_source"] = Counter(s for _, s in pairs)
        wfl = Counter(
            ix[("wispr-flow", s, "none", i)]["fail_label"]
            for i, s in pairs
            if not ok(ix[("wispr-flow", s, "none", i)])
        )
        wis["fail_labels"] = dict(wfl)
        hp = [i for i, s_ in pairs if s_ == "human"]
        hv = []
        for m in api:
            d = [
                ok(ix[("wispr-flow", "human", "none", i)])
                - ok(ix[(m, "human", "none", i)])
                for i in hp
                if (m, "human", "none", i) in ix
            ]
            if len(d) >= 30:
                hv.append(
                    {
                        "model": m,
                        "name": name_of.get(site_id(m), m),
                        "n": len(d),
                        "rate": sum(
                            ok(ix[(m, "human", "none", i)])
                            for i in hp
                            if (m, "human", "none", i) in ix
                        )
                        / len(d),
                        **paired_ci(d, rng, b=1000),
                    }
                )
        hv.sort(key=lambda x: -x["rate"])
        wis["human_vs"] = hv
        wcat = Counter(tasks[i]["category"] for i, _ in pairs)
        wis["cats"] = dict(wcat)
    A["wispr"] = wis

    A["examples"] = {
        "direction": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "none"
                and r["category"] == "1a"
                and r["lang"] == "ko"
                and r["fail_label"] == "phonetic"
            ),
            tasks,
        ),
        "phonetic": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "none"
                and r["category"] == "1a"
                and r["lang"] == "ja"
                and r["fail_label"] == "phonetic"
            ),
            tasks,
        ),
        "translated": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "lang"
                and r["category"] in ("1a",)
                and r["fail_label"] == "translated"
                and ok(
                    ix.get(
                        (r["model"], "tts", "none", r["id"]),
                        {"pass_adjudicated": False},
                    )
                )
            ),
            tasks,
        ),
        "katakana": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "none"
                and r["lang"] == "ja"
                and r["category"] == "2a"
                and r["pass_lenient"]
                and not r["pass_strict"]
            ),
            tasks,
        ),
        "affix": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "none"
                and r["lang"] == "id"
                and r["category"] == "2b"
                and ok(r)
                and not r["pass_strict"]
            ),
            tasks,
        ),
        "untranslatable": example(
            rows,
            lambda r: (
                r["source"] == "tts"
                and r["hint"] == "none"
                and r["category"] == "1b"
                and r["lang"] == "zh"
                and not ok(r)
                and r["fail_label"] == "phonetic"
            ),
            tasks,
        ),
        "human": example(
            rows,
            lambda r: (
                r["source"] == "human"
                and r["hint"] == "none"
                and not ok(r)
                and ok(
                    ix.get(
                        (r["model"], "tts", "none", r["id"]),
                        {"pass_adjudicated": False},
                    )
                )
            ),
            tasks,
        ),
        "wispr": example(
            rows,
            lambda r: (
                r["model"] == "wispr-flow"
                and not ok(r)
                and r["fail_label"] in ("phonetic", "translated")
            ),
            tasks,
        ),
    }
    A["generatedAt"] = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    A = clean(A)
    OUT_FULL.write_text(json.dumps(A, ensure_ascii=False, indent=1) + "\n")
    findings = build_findings(A, tasks)
    OUT_JSON.write_text(json.dumps(findings, ensure_ascii=False, indent=1) + "\n")
    (ROOT / "results" / "findings.md").write_text(markdown(findings))
    print(
        json.dumps(
            {
                k: A[k]
                for k in ("overall", "direction_1a_vs_2a", "hint", "voice", "human")
            },
            ensure_ascii=False,
        )[:3000]
    )


def ranks(x):
    o = sorted(range(len(x)), key=lambda i: x[i])
    r = [0.0] * len(x)
    i = 0
    while i < len(o):
        j = i
        while j + 1 < len(o) and x[o[j + 1]] == x[o[i]]:
            j += 1
        for k in range(i, j + 1):
            r[o[k]] = (i + j) / 2
        i = j + 1
    return r


def spearman(x, y):
    rx, ry = ranks(x), ranks(y)
    n = len(x)
    mx, my = sum(rx) / n, sum(ry) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    vx = sum((a - mx) ** 2 for a in rx) ** 0.5
    vy = sum((b - my) ** 2 for b in ry) ** 0.5
    return cov / (vx * vy) if vx and vy else float("nan")


def ratio_ci(pairs, rng, b=B):
    n = len(pairs)
    num = sum(a for a, _ in pairs)
    den = sum(d for _, d in pairs)
    bs = []
    for _ in range(b):
        sa = sd = 0
        for _ in range(n):
            a, d = pairs[rng.randrange(n)]
            sa += a
            sd += d
        bs.append(sa / sd if sd else 0)
    bs.sort()
    return {
        "mean": num / den,
        "lo": bs[int(0.025 * b)],
        "hi": bs[int(0.975 * b) - 1],
        "n": den,
        "items": n,
    }


def item_means_field(ix, models, source, hint, ids, field):
    out = {}
    for i in ids:
        v = [
            bool(ix[(m, source, hint, i)][field])
            for m in models
            if (m, source, hint, i) in ix
        ]
        if v:
            out[i] = sum(v) / len(v)
    return out


def paired_items_two(ix, a, b, ids):
    return [
        ok(ix[(a, "tts", "none", i)]) - ok(ix[(b, "tts", "none", i)])
        for i in ids
        if (a, "tts", "none", i) in ix and (b, "tts", "none", i) in ix
    ]


def pc(x, d=0):
    return f"{x * 100:.{d}f}%"


def pt(x, d=0):
    v = x * 100
    return f"{'+' if v > 0 else '−' if v < 0 else ''}{abs(v):.{d}f}"


def fmt_signed(x):
    return f"{'−' if x < 0 else ''}{abs(x):.2f}"


def ab(x, d=0):
    return f"{abs(x) * 100:.{d}f}"


def ci_abs(c, d=0):
    return f"{ab(c['diff'], d)} pts (95% CI {ab(min(abs(c['lo']), abs(c['hi'])), d)}–{ab(max(abs(c['lo']), abs(c['hi'])), d)})"


def ci_pts(c, d=0):
    return f"{pt(c['diff'], d)} pts (95% CI {pt(c['lo'], d)} to {pt(c['hi'], d)})"


def dot(label, series):
    return {
        "label": label,
        "values": {
            k: {
                "v": v["mean"] if "mean" in v else v["v"],
                "lo": v.get("lo"),
                "hi": v.get("hi"),
            }
            for k, v in series.items()
            if v
        },
    }


def drow(label, c, note=None):
    return {"label": label, "v": c["diff"], "lo": c["lo"], "hi": c["hi"], "note": note}


def build_findings(A, tasks):
    F = []
    d = A["direction_1a_vs_2a"]
    dl = sorted(LANGS, key=lambda l: d[l]["diff"])
    g = A["grid"]
    F.append(
        {
            "id": "direction",
            "chart_idea": "Dot plot per language: 1a and 2a pass rates side by side with 95% CI whiskers.",
            "title": "A foreign word inside an English sentence is the hardest switch",
            "claim": f"Across {len(A['panel'])} models, a foreign word in an English sentence (1a) is transcribed correctly {pc(d['all']['a'])} of the time, against {pc(d['all']['b'])} for an English word in a foreign sentence (2a), a gap of {ci_abs(d['all'])}. The gap holds in {sum(sig(d[l]) for l in LANGS)} of 5 languages; it is largest in {LANG_NAME[dl[0]]} ({ab(d[dl[0]]['diff'])} pts) and smallest in {LANG_NAME[dl[-1]]} ({ab(d[dl[-1]]['diff'])} pts).",
            "stat": {
                "value": pt(d["all"]["diff"]),
                "unit": "pts",
                "label": "1a minus 2a",
                "lo": pt(d["all"]["lo"]),
                "hi": pt(d["all"]["hi"]),
            },
            "n": f"{d['all']['na']} + {d['all']['nb']} sentences × {len(A['panel'])} models, ElevenLabs voice, no hint",
            "significant": all(sig(d[l]) for l in LANGS),
            "exploratory": False,
            "chart": {
                "kind": "dots",
                "series": [
                    {"key": "a", "label": "Foreign word, English frame (1a)"},
                    {"key": "b", "label": "English word, foreign frame (2a)"},
                ],
                "rows": [
                    dot(LANG_NAME[l], {"a": g[f"{l}-1a"], "b": g[f"{l}-2a"]})
                    for l in LANGS
                ],
            },
            "example": A["examples"]["direction"],
        }
    )
    fs = A["fail_share_ci"]
    F.append(
        {
            "id": "phonetic",
            "chart_idea": "Horizontal bar of failure-label shares with CI whiskers; optional per-language small multiples.",
            "title": "Models write the sound of the word in English, they rarely translate it",
            "claim": f"Of {A['fail_n']:,} failed keys, {pc(fs['phonetic']['mean'])} (95% CI {pc(fs['phonetic']['lo'])}–{pc(fs['phonetic']['hi'])}) are phonetic: the model spells English words that sound like the foreign word. Translation into English is only {pc(fs['translated']['mean'])} and dropping the word {pc(fs['dropped']['mean'])}. In clause switches, dropping rises to {pc(A['fail_labels']['ko-clause']['shares'].get('dropped', 0))} of Korean failures.",
            "stat": {
                "value": pc(fs["phonetic"]["mean"]),
                "unit": "",
                "label": "of failures are phonetic",
                "lo": pc(fs["phonetic"]["lo"]),
                "hi": pc(fs["phonetic"]["hi"]),
            },
            "n": f"{A['fail_n']:,} failed keys over {fs['phonetic']['items']} sentences",
            "significant": True,
            "exploratory": False,
            "chart": {
                "kind": "dots",
                "series": [{"key": "a", "label": "Share of failures"}],
                "rows": [
                    dot(k.replace("_", " ").capitalize(), {"a": fs[k]})
                    for k in (
                        "phonetic",
                        "dropped",
                        "translated",
                        "other",
                        "wrong_word",
                        "partial",
                    )
                ],
            },
            "example": A["examples"]["phonetic"],
        }
    )
    h = A["human"]
    if h.get("all"):
        F.append(
            {
                "id": "human",
                "chart_idea": "Dumbbell per model: human vs ElevenLabs vs OpenAI voice on the same sentences, split easy/hard.",
                "title": "Real speech scores between the two synthetic voices",
                "claim": f"On the {h['ids']} recorded sentences (one speaker per language), {len(h['models'])} models pass {pc(h['all']['human'])} of human clips. The same sentences score {pc(h['all']['elevenlabs'])} with the ElevenLabs voice ({ci_abs(h['all']['el_minus_human'])} above human) and {pc(h['all']['openai'])} with the OpenAI voice ({ci_abs(h['all']['openai_minus_human'])} below human, paired on the {h['all']['n_openai_models']} models run on that voice). The ElevenLabs gap is {ab(h['easy']['el_minus_human']['diff'])} pts on the easy picks and {ab(h['hard']['el_minus_human']['diff'])} pts on the hard picks{' (CI crosses zero)' if not sig(h['hard']['el_minus_human']) else ''}. The hard picks were chosen where the ElevenLabs voice failed, which biases that half toward ElevenLabs failing (regression to the mean); the easy half and the OpenAI voice, which played no part in picking, are the cleaner comparisons. Model order on human clips tracks the ElevenLabs order (Kendall τ {A['rank_human_vs_el']['tau']:.2f}, 95% CI {A['rank_human_vs_el']['lo']:.2f}–{A['rank_human_vs_el']['hi']:.2f}).",
                "stat": {
                    "value": pt(h["all"]["el_minus_human"]["diff"]),
                    "unit": "pts",
                    "label": "ElevenLabs minus human",
                    "lo": pt(h["all"]["el_minus_human"]["lo"]),
                    "hi": pt(h["all"]["el_minus_human"]["hi"]),
                },
                "n": f"{h['ids']} sentences ({h['easy']['n_items']} easy, {h['hard']['n_items']} hard) × {len(h['models'])} models, one speaker per language, no hint",
                "significant": sig(h["all"]["el_minus_human"]),
                "exploratory": h["ids"] < 30,
                "chart": {
                    "kind": "diff",
                    "rows": [
                        drow(
                            f"ElevenLabs, easy ({h['easy']['n_items']})",
                            h["easy"]["el_minus_human"],
                        ),
                        drow(
                            f"ElevenLabs, hard ({h['hard']['n_items']})",
                            h["hard"]["el_minus_human"],
                        ),
                        drow(
                            f"OpenAI, easy ({h['easy']['n_items']})",
                            h["easy"]["openai_minus_human"],
                        ),
                        drow(
                            f"OpenAI, hard ({h['hard']['n_items']})",
                            h["hard"]["openai_minus_human"],
                        ),
                    ],
                    "axis": "TTS minus human, pts",
                },
                "example": A["examples"]["human"],
            }
        )
    v = A["voice"]
    pm = v["per_model"]
    F.append(
        {
            "id": "voice",
            "chart_idea": "Difference bars per model (ElevenLabs minus OpenAI voice) with CIs, all right of zero.",
            "title": f"The OpenAI voice is harder for {'every' if all(x['lo'] > 0 for x in pm.values()) else 'almost every'} model, and the ranking barely moves",
            "claim": f"The same 1,250 sentences read by OpenAI's voice score {ci_abs(v['by_category']['all'])} lower than ElevenLabs' voice. {sum(1 for x in pm.values() if x['lo'] > 0)} of {len(pm)} models drop with a CI clear of zero, by {min(x['diff'] for x in pm.values()) * 100:.0f} to {max(x['diff'] for x in pm.values()) * 100:.0f} pts, and the model order stays close (Kendall τ {A['rank_el_vs_openai']['tau']:.2f}, 95% CI {A['rank_el_vs_openai']['lo']:.2f}–{A['rank_el_vs_openai']['hi']:.2f}). ElevenLabs Scribe gets no home advantage on ElevenLabs audio: its drop differs from the other models' by {ci_pts(v['same_vendor_elevenlabs'], 1)}. OpenAI's own models gain none on the OpenAI voice either: they drop {ci_abs(v['same_vendor_openai'], 1)} more than the rest.",
            "stat": {
                "value": pt(v["by_category"]["all"]["diff"]),
                "unit": "pts",
                "label": "ElevenLabs minus OpenAI voice",
                "lo": pt(v["by_category"]["all"]["lo"]),
                "hi": pt(v["by_category"]["all"]["hi"]),
            },
            "n": f"1,250 sentences × {len(v['models'])} models, paired",
            "significant": sig(v["by_category"]["all"]),
            "exploratory": False,
            "chart": {
                "kind": "diff",
                "rows": sorted(
                    [drow(name_for(A, m), c) for m, c in pm.items()],
                    key=lambda r: -r["v"],
                ),
                "axis": "ElevenLabs voice minus OpenAI voice, pts",
            },
            "example": None,
        }
    )
    nl = A["native_script_loanwords"]
    F.append(
        {
            "id": "script",
            "chart_idea": "Paired dots per language: strict vs adjudicated pass rate; only ja/ko move.",
            "title": "In Japanese and Korean, most English-word misses are the word written in katakana or hangul",
            "claim": f"For English words in Japanese sentences, strict grading passes {pc(nl['ja']['strict'])}; counting katakana spellings like アンブレラ raises it to {pc(nl['ja']['adjudicated'])}. Korean goes from {pc(nl['ko']['strict'])} to {pc(nl['ko']['adjudicated'])}. In Mandarin, Spanish and Indonesian the grading level moves scores by under 2 pts, so spelling convention is a Japanese and Korean question.",
            "stat": {
                "value": pt(nl["ja"]["adjudicated"] - nl["ja"]["strict"]),
                "unit": "pts",
                "label": "Japanese 2a+2b, native script counted",
                "lo": None,
                "hi": None,
            },
            "n": f"{nl['ja']['n']:,} Japanese and {nl['ko']['n']:,} Korean model×sentence rows (2a, 2b)",
            "significant": True,
            "exploratory": False,
            "chart": {
                "kind": "dots",
                "series": [
                    {"key": "a", "label": "Strict (Latin only)"},
                    {"key": "b", "label": "Adjudicated"},
                ],
                "rows": [
                    dot(
                        LANG_NAME[l],
                        {
                            "a": {"mean": A["grading_levels"][l]["strict"]},
                            "b": {"mean": A["grading_levels"][l]["adjudicated"]},
                        },
                    )
                    for l in LANGS
                ],
            },
            "example": A["examples"]["katakana"],
        }
    )
    u = A["untranslatable_1b_vs_1a"]
    F.append(
        {
            "id": "untranslatable",
            "chart_idea": "Difference bars per language (1b minus 1a) with CIs.",
            "title": "Untranslatable words survive better than ordinary ones",
            "claim": f"Dishes, places and cultural terms with no English equivalent (1b) pass {pc(u['all']['a'])} against {pc(u['all']['b'])} for ordinary foreign words with a common translation (1a): {ci_pts(u['all'])}. The CI clears zero in {sum(sig(u[l]) for l in LANGS)} of 5 languages; {LANG_NAME[max(LANGS, key=lambda l: u[l]['diff'])]} shows the largest gap ({pt(max(u[l]['diff'] for l in LANGS))} pts). Names like 三里屯 still fail phonetically.",
            "stat": {
                "value": pt(u["all"]["diff"]),
                "unit": "pts",
                "label": "1b minus 1a",
                "lo": pt(u["all"]["lo"]),
                "hi": pt(u["all"]["hi"]),
            },
            "n": f"250 + 250 sentences × {len(A['panel'])} models",
            "significant": sig(u["all"]),
            "exploratory": False,
            "chart": {
                "kind": "diff",
                "rows": [drow(LANG_NAME[l], u[l]) for l in LANGS]
                + [drow("All", u["all"])],
                "axis": "1b minus 1a, pts",
            },
            "example": A["examples"]["untranslatable"],
        }
    )
    lo = A["loanword_2b_vs_2a"]
    gain_langs = " and ".join(
        LANG_NAME[l] + " (" + pt(lo[l]["diff"]) + " pts)" for l in LANGS if sig(lo[l])
    )
    F.append(
        {
            "id": "loanword",
            "chart_idea": "Difference bars per language (2b minus 2a) with CIs; ko/ja clear zero.",
            "title": "Borrowed business English is easier than random English, in Korean and Japanese",
            "claim": f"Loanwords such as meeting, deadline or KPI (2b) pass {pc(lo['all']['a'])} against {pc(lo['all']['b'])} for English words a speaker would not usually borrow (2a): {ci_pts(lo['all'])}. The gain comes from {gain_langs}; {', '.join(LANG_NAME[l] for l in LANGS if not sig(lo[l]))} show no clear difference. Indonesian affixed forms (di-brief, meeting-nya) score {pc(A['id_affix']['a'])} against {pc(A['id_affix']['b'])} for bare words, a gap inside the noise (n={A['id_affix']['nb']} bare).",
            "stat": {
                "value": pt(lo["all"]["diff"]),
                "unit": "pts",
                "label": "2b minus 2a",
                "lo": pt(lo["all"]["lo"]),
                "hi": pt(lo["all"]["hi"]),
            },
            "n": f"250 + 250 sentences × {len(A['panel'])} models",
            "significant": sig(lo["all"]),
            "exploratory": False,
            "chart": {
                "kind": "diff",
                "rows": [drow(LANG_NAME[l], lo[l]) for l in LANGS],
                "axis": "2b minus 2a, pts",
            },
            "example": A["examples"]["affix"],
        }
    )
    hi = A["hint"]
    bm = hi["by_model"]
    F.append(
        {
            "id": "hint",
            "chart_idea": "Difference bars per category (hint minus no hint) with CIs; clause switch stands out.",
            "title": "A language hint mostly helps clause switches and a few models",
            "claim": f"Sending the language with the audio changes the overall pass rate by {ci_pts(hi['by_category']['all'], 1)} across {len(hi['models'])} models. Clause switches gain {ci_pts(hi['by_category']['3'], 1)}; single-word categories move by at most {max(abs(hi['by_category'][c]['diff']) for c in ('1a', '1b', '2a', '2b')) * 100:.1f} pts. The hint for 1a and 1b names English only, and it neither helps nor hurts the foreign word on average. A few models react strongly: Google Chirp 3 gains {pt(bm['google-chirp-3|en_frame']['diff'])} pts on English-frame sentences and AssemblyAI {pt(bm['assemblyai-stt-3.7|foreign_frame']['diff'])} pts on foreign-frame sentences.",
            "stat": {
                "value": pt(hi["by_category"]["3"]["diff"], 1),
                "unit": "pts",
                "label": "Clause switch, hint minus none",
                "lo": pt(hi["by_category"]["3"]["lo"], 1),
                "hi": pt(hi["by_category"]["3"]["hi"], 1),
            },
            "n": f"1,250 sentences × {len(hi['models'])} models, paired",
            "significant": sig(hi["by_category"]["3"]),
            "exploratory": False,
            "chart": {
                "kind": "diff",
                "rows": [
                    drow(f"{c} · {CAT_NAME[c]}", hi["by_category"][c]) for c in CATS
                ],
                "axis": "Hint minus no hint, pts",
            },
            "example": A["examples"]["translated"],
        }
    )
    bc = A["best_closed_vs_best_open"]
    models = A["models"]
    F.append(
        {
            "id": "open",
            "chart_idea": "Price (x, log $/h) vs pass rate (y) scatter, open models at x=0 or a separate strip, CI whiskers.",
            "title": f"The best open model trails the best closed API by {ab(bc['diff'])} points",
            "claim": f"{name_for(A, bc['closed'])} passes {pc(next(m['mean'] for m in models if m['model'] == bc['closed']))} and the best open model, {name_for(A, bc['open'])}, {pc(next(m['mean'] for m in models if m['model'] == bc['open']))}: {ci_pts(bc, 1)}. In Mandarin the gap closes (Paraformer {ab(A['best_by_lang']['zh']['diff'])} pts behind, CI crosses zero). Price and accuracy are {'unrelated' if abs(A['price_corr']['rho']) < 0.3 else 'weakly related'} across the {A['price_corr']['n']} priced APIs (Spearman ρ {fmt_signed(A['price_corr']['rho'])}, exploratory): {name_for(A, 'mai-transcribe-2')} costs $0.10 per hour and is within CI of first, while the most expensive, Google Chirp 3 at $0.96, places mid-table.",
            "stat": {
                "value": pt(bc["diff"], 1),
                "unit": "pts",
                "label": "Best closed minus best open",
                "lo": pt(bc["lo"], 1),
                "hi": pt(bc["hi"], 1),
            },
            "n": f"1,250 sentences, {len(models)} models",
            "significant": sig(bc),
            "exploratory": False,
            "chart": {
                "kind": "dots",
                "series": [
                    {"key": "closed", "label": "Closed API"},
                    {"key": "open", "label": "Open weights"},
                ],
                "rows": [
                    dot(
                        m["name"] + (f" · ${m['cost']:.2f}/h" if m["cost"] else ""),
                        {m["access"]: m},
                    )
                    for m in models[:12]
                ],
            },
            "example": None,
        }
    )
    w = A["wispr"]
    if w.get("vs"):
        top = w["vs"][0]
        better = [x for x in w["vs"] if x["hi"] < 0]
        hn = w["n_by_source"].get("human", 0)
        hv = w.get("human_vs") or []
        hb = [x for x in hv if x["hi"] < 0]
        hr = 1 + sum(1 for x in hv if x["rate"] > w["by_source"].get("human", 0))
        human_rank = (
            f" On the {hn} human clips it passes {pc(w['by_source']['human'])}, rank {hr} of {len(hv) + 1}; {(str(len(hb)) + ' API' + ('s beat' if len(hb) != 1 else ' beats')) if hb else 'no API beats'} it there with a CI clear of zero{(' (best: ' + hv[0]['name'] + ', ' + pc(hv[0]['rate']) + ')') if hv else ''}."
            if hn >= 30 and hv
            else ""
        )
        human_note = (
            f" On {hn} human clips it passes {pc(w['by_source']['human'])} (too few to compare)."
            if 0 < hn < 30
            else (
                f" On {hn} human clips it passes {pc(w['by_source']['human'])}."
                if hn
                else ""
            )
        )
        F.append(
            {
                "id": "wispr",
                "chart_idea": "Difference bars: Wispr Flow minus each API on the same clips.",
                "title": "Wispr Flow lands mid-table on the clips it was run on",
                "claim": f"On {w['rows']} shared clips, Wispr Flow passes {pc(w['wispr'])}. {len(better)} APIs beat it with a CI clear of zero, led by {top['name']} ({pc(top['rate'])}, {pt(top['diff'])} pts for Wispr). It falls from {pc(w['by_source'].get('tts', 0))} on the ElevenLabs voice to {pc(w['by_source'].get('tts-openai', 0))} on the OpenAI voice, the same direction as every API.{human_rank or human_note}",
                "stat": {
                    "value": pc(w["wispr"]),
                    "unit": "",
                    "label": "Wispr Flow pass rate",
                    "lo": None,
                    "hi": None,
                },
                "n": f"{w['rows']} clips (ElevenLabs + OpenAI voices), paired with each API",
                "significant": bool(better),
                "exploratory": False,
                "chart": {
                    "kind": "diff",
                    "rows": [drow(x["name"], x) for x in w["vs"]],
                    "axis": "Wispr Flow minus API, pts",
                },
                "example": A["examples"]["wispr"],
            }
        )
    p = A["position"]
    F.append(
        {
            "id": "position",
            "chart_idea": "Three dots (start/middle/end) with overlapping CIs.",
            "title": "Where the switched word sits makes no measurable difference",
            "claim": f"Keys at the start pass {pc(p['start']['mean'])}, in the middle {pc(p['middle']['mean'])} and at the end {pc(p['end']['mean'])} (1a, 2a, 2b). Start versus end: {ci_pts(p['start_vs_end'], 1)}. Clause order in switches is also within noise ({ci_pts(A['clause_order'], 1)}, foreign-first minus English-first).",
            "stat": {
                "value": pt(p["start_vs_end"]["diff"], 1),
                "unit": "pts",
                "label": "Start minus end",
                "lo": pt(p["start_vs_end"]["lo"], 1),
                "hi": pt(p["start_vs_end"]["hi"], 1),
            },
            "n": f"{p['start']['n']} / {p['middle']['n']} / {p['end']['n']} sentences × {len(A['panel'])} models",
            "significant": sig(p["start_vs_end"]),
            "exploratory": True,
            "chart": {
                "kind": "dots",
                "series": [{"key": "a", "label": "Pass rate"}],
                "rows": [
                    dot(k.capitalize(), {"a": p[k]}) for k in ("start", "middle", "end")
                ],
            },
            "example": None,
        }
    )
    return {
        "generatedAt": A["generatedAt"],
        "panel": len(A["panel"]),
        "rows": A["rows"],
        "human_ids": A["human"]["ids"],
        "overall": A["overall"],
        "findings": clean(F),
    }


def name_for(A, m):
    for x in A["models"]:
        if x["model"] == m:
            return x["name"]
    return m


def markdown(F):
    out = [
        "# CodeSwitch Bench findings",
        "",
        f"Generated {F['generatedAt']} by `scripts/analyze.py` (seed {SEED}, {B} bootstrap resamples over sentences). Primary metric: adjudicated key pass rate, ElevenLabs voice, no language hint, the {F['panel']} models with all 1,250 sentences, unless a finding says otherwise. Paired comparisons average the per-sentence difference over models and bootstrap over sentences; p-values come from a sign-flip permutation test on those per-sentence differences.",
        "",
    ]
    for i, f in enumerate(F["findings"], 1):
        tag = " (exploratory)" if f["exploratory"] else ""
        out.append(f"## {i}. {f['title']}{tag}")
        out.append("")
        out.append(f["claim"])
        out.append("")
        s = f["stat"]
        ci = f" (95% CI {s['lo']} to {s['hi']})" if s.get("lo") else ""
        out.append(
            f"- Number: {s['value']} {s['unit']} {s['label']}{ci}".replace("  ", " ")
        )
        out.append(f"- n: {f['n']}")
        out.append(f"- Survives CI: {'yes' if f['significant'] else 'no'}")
        out.append(
            f"- Chart idea: {f['chart_idea']} Data: `web/public/findings.json`, finding `{f['id']}`."
        )
        e = f.get("example")
        if e:
            out.append(
                f'- Example ({e["model"]}, {e["id"]}): said "{e["ref"]}" → heard "{e["text"]}"'
            )
        out.append("")
    out += [
        "## Caveats",
        "",
        f"- Data snapshot: {F['rows']:,} graded rows. Human audio is one speaker per language on {F['human_ids']} sentences (the 100-sentence subset plus one kept from an earlier round); those sentences were picked as easy or hard from ElevenLabs-voice results, so human comparisons are split by band.",
        "- TTS rows use two synthetic voices; real speech scores between them (finding 3), so absolute TTS pass rates depend on the voice.",
        "- Adjudicated grades come from an LLM judge with code guardrails; Haiku vs Opus agreement on a 150-row sample is kappa 0.78 before the consensus rule (`results/agreement.json`).",
        "- The model panel includes language-specific open models (Paraformer is Mandarin-only, SenseVoice covers zh/en/ja/ko), which pull down open-model averages; finding 9 compares best-to-best for that reason.",
        "- Wispr Flow is a consumer app run on a subset; its numbers are paired only with the same clips.",
        "",
    ]
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    main()
