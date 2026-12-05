#!/usr/bin/env python3
import json
import math
import random
import re
import statistics
from collections import Counter, defaultdict
from multiprocessing import Pool
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GRADED = ROOT / "results" / "graded.jsonl"
TASKS = ROOT / "tasks"
OUT_IDS = TASKS / "subsets" / "mini50_selection.json"
REPORT = ROOT / "results" / "mini_ablation.md"
LANGS = ["id", "ko", "zh", "es", "ja"]
CATS = ["1a", "1b", "2a", "2b", "3"]
PER_CELL = 2
FULL = 1250
SEED = 20261205
SPLITS = 100
RANDOM_SEEDS = 1000
BOOT = 2000
BAD_KEYS = {"es-2a-010"}
MIN_PASS = 3
SWAPS = json.loads((TASKS / "subsets" / "mini50_swaps.json").read_text()) if (TASKS / "subsets" / "mini50_swaps.json").exists() else {}


def passed(r):
    v = r.get("pass_adjudicated")
    return r["pass_lenient"] if v is None else v


def load():
    rows = [json.loads(l) for l in GRADED.open() if l.strip()]
    tts = [r for r in rows if r["source"] == "tts" and r["hint"] == "none"]
    cover = Counter(r["model"] for r in tts)
    models = sorted(m for m, n in cover.items() if n >= FULL and not m.startswith("groq-"))
    tasks = {}
    for lang in LANGS:
        for l in (TASKS / f"{lang}.jsonl").open():
            if l.strip():
                t = json.loads(l)
                tasks[t["id"]] = t
    ids = sorted(tasks)
    mi = {m: i for i, m in enumerate(models)}
    y = {i: [0] * len(models) for i in ids}
    labels = defaultdict(Counter)
    for r in tts:
        if r["model"] in mi:
            y[r["id"]][mi[r["model"]]] = 1 if passed(r) else 0
            if not passed(r):
                labels[r["id"]][r.get("fail_label") or "other"] += 1
    return models, tasks, ids, y, labels


def excluded(tasks, y):
    hard = json.loads((TASKS / "subsets" / "human_subset_hard50.json").read_text())
    out = {e["id"]: "every model fails" for e in hard["excluded_all_fail"]}
    for i, v in y.items():
        if sum(v) == 0:
            out.setdefault(i, "every model fails")
    review = (TASKS / "subsets" / "human_subset_review.md").read_text()
    section = None
    for line in review.splitlines():
        if line.startswith("### "):
            section = "rejected" in line
        elif section:
            m = re.match(r"- `([a-z]{2}-\w+-\d{3})`", line)
            if m:
                out.setdefault(m.group(1), "rejected in human_subset_review.md")
    for i, v in y.items():
        if sum(v) < MIN_PASS:
            out.setdefault(i, f"fewer than {MIN_PASS} models pass (mostly TTS or key artifacts)")
    for i in BAD_KEYS:
        out[i] = "bad key"
    for i in SWAPS:
        out.setdefault(i, "hand review: " + SWAPS[i])
    return out


def ranks(v):
    order = sorted(range(len(v)), key=lambda k: v[k])
    r = [0.0] * len(v)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
            j += 1
        for k in range(i, j + 1):
            r[order[k]] = (i + j) / 2
        i = j + 1
    return r


def pearson(a, b):
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    sa = math.sqrt(sum((x - ma) ** 2 for x in a))
    sb = math.sqrt(sum((x - mb) ** 2 for x in b))
    if sa == 0 or sb == 0:
        return 0.0
    return sum((x - ma) * (z - mb) for x, z in zip(a, b)) / (sa * sb)


def spearman(a, b):
    return pearson(ranks(a), ranks(b))


def kendall(a, b):
    n = len(a)
    c = d = ta = tb = 0
    for i in range(n):
        for j in range(i + 1, n):
            x = a[i] - a[j]
            z = b[i] - b[j]
            if x == 0 and z == 0:
                continue
            if x == 0:
                ta += 1
            elif z == 0:
                tb += 1
            elif (x > 0) == (z > 0):
                c += 1
            else:
                d += 1
    den = math.sqrt((c + d + ta) * (c + d + tb))
    return (c - d) / den if den else 0.0


def acc(sel, y, ms):
    return [sum(y[i][m] for i in sel) / len(sel) for m in ms]


def full_acc(ids, y, ms):
    return [sum(y[i][m] for i in ids) / len(ids) for m in ms]


def metrics(sel, ids, y, ms):
    a, f = acc(sel, y, ms), full_acc(ids, y, ms)
    return {
        "tau": kendall(a, f),
        "rho": spearman(a, f),
        "mae": sum(abs(x - z) for x, z in zip(a, f)) / len(ms),
    }


def cells(pool, tasks):
    out = defaultdict(list)
    for i in pool:
        out[(tasks[i]["lang"], tasks[i]["category"])].append(i)
    return out


def pick_random(cell, rng, **_):
    sel = []
    for k in sorted(cell):
        sel += rng.sample(cell[k], PER_CELL)
    return sel


def fit_2pl(items, y, ms, iters=400, lr=0.05):
    th = {m: 0.0 for m in ms}
    a = {i: 1.0 for i in items}
    b = {i: 0.0 for i in items}
    for _ in range(iters):
        gth = {m: -th[m] for m in ms}
        ga, gb = {}, {}
        for i in items:
            gai = -math.log(a[i]) / a[i]
            gbi = -b[i] / 4
            yi = y[i]
            for m in ms:
                z = a[i] * (th[m] - b[i])
                p = 1 / (1 + math.exp(-max(-30, min(30, z))))
                e = yi[m] - p
                gth[m] += e * a[i]
                gai += e * (th[m] - b[i])
                gbi -= e * a[i]
            ga[i], gb[i] = gai, gbi
        for m in ms:
            th[m] += lr * gth[m] / 10
        for i in items:
            a[i] = min(4.0, max(0.2, a[i] + lr * ga[i]))
            b[i] = min(6.0, max(-6.0, b[i] + lr * gb[i]))
        mu = statistics.mean(th.values())
        for m in ms:
            th[m] -= mu
        for i in items:
            b[i] -= mu
    return th, a, b


def pick_irt(cell, y=None, ms=None, irt=None, **_):
    th, a, b = irt
    ts = sorted(th[m] for m in ms)
    med = statistics.median(ts)

    def info(i):
        s = 0.0
        for t in ts:
            p = 1 / (1 + math.exp(-max(-30, min(30, a[i] * (t - b[i])))))
            s += a[i] ** 2 * p * (1 - p)
        return s

    sel = []
    for k in sorted(cell):
        c = sorted(cell[k], key=lambda i: (-info(i), i))
        first = c[0]
        other = [i for i in c[1:] if (b[i] > med) != (b[first] > med)]
        sel += [first, (other or c[1:])[0]]
    return sel


def pick_spread(cell, y=None, ms=None, **_):
    sel = []
    for k in sorted(cell):
        c = [(sum(y[i][m] for m in ms) / len(ms), i) for i in cell[k]]
        c = [x for x in c if 0 < x[0] < 1] or c
        c.sort()
        n = len(c)
        sel += [c[int(n * 0.25)][1], c[min(n - 1, int(n * 0.75))][1]]
    return sel


def pick_greedy(cell, y=None, ms=None, ids=None, **_):
    f = full_acc(ids, y, ms)
    left = {k: PER_CELL for k in cell}
    sums = [0] * len(ms)
    sel = []
    n = 0
    while any(left.values()):
        best = None
        for k in sorted(cell):
            if not left[k]:
                continue
            for i in cell[k]:
                if i in sel:
                    continue
                a = [(s + y[i][m]) / (n + 1) for s, m in zip(sums, ms)]
                mae = sum(abs(x - z) for x, z in zip(a, f)) / len(ms)
                score = kendall(a, f) - mae
                key = (score, i)
                if best is None or key > best[0]:
                    best = (key, k, i)
        _, k, i = best
        sel.append(i)
        left[k] -= 1
        sums = [s + y[i][m] for s, m in zip(sums, ms)]
        n += 1
    return sel


METHODS = {
    "a_random": pick_random,
    "b_irt_2pl": pick_irt,
    "c_greedy_tau": pick_greedy,
    "d_difficulty_spread": pick_spread,
}


def coverage(sel, labels, pool):
    tot = Counter()
    for i in pool:
        tot.update(labels[i])
    mini = Counter()
    for i in sel:
        mini.update(labels[i])
    keys = ["phonetic", "translated", "dropped", "wrong_word", "partial", "other"]
    st, sm = sum(tot.values()) or 1, sum(mini.values()) or 1
    tvd = sum(abs(tot[k] / st - mini[k] / sm) for k in keys) / 2
    return {"present": sum(1 for k in keys if mini[k]), "of": len(keys), "tvd": tvd, "mini": {k: mini[k] for k in keys}}


def run_split(args):
    s, models, tasks, ids, y, pool = args
    rng = random.Random(SEED + s)
    idx = list(range(len(models)))
    rng.shuffle(idx)
    half = len(idx) // 2
    train, test = sorted(idx[:half]), sorted(idx[half:])
    cell = cells(pool, tasks)
    irt = fit_2pl(pool, y, train, iters=200)
    out = {}
    for name, fn in METHODS.items():
        sel = fn(cell, y=y, ms=train, ids=ids, irt=irt, rng=random.Random(SEED * 7 + s))
        out[name] = metrics(sel, ids, y, test)
    return out


def summ(xs):
    xs = sorted(xs)
    return statistics.mean(xs), xs[int(0.025 * len(xs))], xs[min(len(xs) - 1, int(0.975 * len(xs)))]


def main():
    models, tasks, ids, y, labels = load()
    ex = excluded(tasks, y)
    pool = [i for i in ids if i not in ex]
    allm = list(range(len(models)))
    cell = cells(pool, tasks)

    with Pool(8) as p:
        res = p.map(run_split, [(s, models, tasks, ids, y, pool) for s in range(SPLITS)])

    rand_all = []
    for s in range(RANDOM_SEEDS):
        sel = pick_random(cell, random.Random(SEED + 10_000 + s))
        rand_all.append(metrics(sel, ids, y, allm))

    irt = fit_2pl(pool, y, allm)
    finals = {}
    for name, fn in METHODS.items():
        finals[name] = fn(cell, y=y, ms=allm, ids=ids, irt=irt, rng=random.Random(SEED))

    table = []
    for name in METHODS:
        tau = summ([r[name]["tau"] for r in res])
        rho = summ([r[name]["rho"] for r in res])
        mae = summ([r[name]["mae"] for r in res])
        cov = coverage(finals[name], labels, pool)
        table.append((name, tau, rho, mae, cov))

    score = {n: t[0] - m[0] for n, t, _, m, _ in table}
    chosen = max(score, key=score.get)
    sel = finals[chosen]

    a_mini, a_full = acc(sel, y, allm), full_acc(ids, y, allm)
    brng = random.Random(SEED + 99)
    bt, bm = [], []
    for _ in range(BOOT):
        ms = [brng.choice(allm) for _ in allm]
        if len(set(ms)) < 3:
            continue
        a = [a_mini[m] for m in ms]
        f = [a_full[m] for m in ms]
        bt.append(kendall(a, f))
        bm.append(sum(abs(x - z) for x, z in zip(a, f)) / len(ms))
    ibt = []
    by_cell = cells(sel, tasks)
    for _ in range(BOOT):
        s2 = [brng.choice(by_cell[k]) for k in sorted(by_cell) for _ in range(PER_CELL)]
        ibt.append(kendall(acc(s2, y, allm), a_full))

    _th, a, b = irt
    items = []
    for i in sel:
        t = tasks[i]
        items.append({
            "id": i, "lang": t["lang"], "category": t["category"],
            "pass_rate": round(sum(y[i]) / len(models), 4),
            "irt_a": round(a[i], 3), "irt_b": round(b[i], 3),
            "fail_labels": dict(labels[i]),
        })
    OUT_IDS.write_text(json.dumps({
        "seed": SEED, "method": chosen, "models": models, "source": "tts", "hint": "none",
        "grading": "adjudicated (lenient where no adjudication)",
        "excluded": dict(sorted(ex.items())), "items": items,
    }, ensure_ascii=False, indent=1) + "\n")

    rt = summ([r["tau"] for r in rand_all])
    rm = summ([r["mae"] for r in rand_all])
    L = []
    L.append("# Mini-50 ablation\n")
    L.append(f"Generated by `scripts/pick_mini.py` (seed {SEED}). Data: `results/graded.jsonl`, ElevenLabs TTS audio, no language hint, "
             f"the {len(models)} models with all {FULL} tasks graded; pass = adjudicated grade, lenient where no adjudication. "
             f"Full score = pass rate over all {FULL} tasks. Pool: {len(pool)} tasks after excluding {len(ex)} "
             f"(fewer than {MIN_PASS} models pass, which hand review found is mostly TTS or key artifacts; rejected in `tasks/subsets/human_subset_review.md`; bad keys; hand-review swaps). "
             f"Every method picks exactly {PER_CELL} per language x category (5 x 5 x {PER_CELL} = 50).\n")
    L.append(f"Held-out test: {SPLITS} random half splits of the models. Each method selects using only one half "
             f"({len(models) // 2} models); tau, rho and MAE are measured on the other half against their full-benchmark scores. "
             "Values are mean [2.5%, 97.5%] over splits.\n")
    L.append("| Method | Held-out Kendall tau | Held-out Spearman rho | Held-out MAE (pts) | Failure types present | Failure-mix distance (TVD) |")
    L.append("|---|---|---|---|---|---|")
    for name, tau, rho, mae, cov in table:
        mark = " (chosen)" if name == chosen else ""
        L.append(f"| {name}{mark} | {tau[0]:.3f} [{tau[1]:.3f}, {tau[2]:.3f}] | {rho[0]:.3f} [{rho[1]:.3f}, {rho[2]:.3f}] | "
                 f"{100 * mae[0]:.1f} [{100 * mae[1]:.1f}, {100 * mae[2]:.1f}] | {cov['present']}/{cov['of']} | {cov['tvd']:.3f} |")
    L.append("")
    L.append(f"Paired over the same {SPLITS} splits, {chosen} vs each other method (mean held-out difference; share of splits where {chosen} is at least as good):\n")
    for name in METHODS:
        if name == chosen:
            continue
        dt = [r[chosen]["tau"] - r[name]["tau"] for r in res]
        dm = [r[chosen]["mae"] - r[name]["mae"] for r in res]
        L.append(f"- vs {name}: tau {statistics.mean(dt):+.3f} (>= in {sum(x >= 0 for x in dt)}/{SPLITS}), "
                 f"MAE {100 * statistics.mean(dm):+.1f} pts (<= in {sum(x <= 0 for x in dm)}/{SPLITS})")
    L.append("")
    L.append(f"Stratified random over {RANDOM_SEEDS} seeds, scored on all {len(models)} models: tau {rt[0]:.3f} [{rt[1]:.3f}, {rt[2]:.3f}], "
             f"MAE {100 * rm[0]:.1f} [{100 * rm[1]:.1f}, {100 * rm[2]:.1f}] pts.\n")
    L.append(f"Chosen method: **{chosen}** (highest held-out tau minus MAE). Final set selected on all {len(models)} models.\n")
    fm = metrics(sel, ids, y, allm)
    L.append(f"Final set vs full benchmark (all models, in-sample): tau {fm['tau']:.3f}, rho {fm['rho']:.3f}, MAE {100 * fm['mae']:.1f} pts. "
             f"Bootstrap over models: tau {summ(bt)[0]:.3f} [{summ(bt)[1]:.3f}, {summ(bt)[2]:.3f}], MAE {100 * summ(bm)[0]:.1f} pts "
             f"[{100 * summ(bm)[1]:.1f}, {100 * summ(bm)[2]:.1f}]. Bootstrap over items (resampled within cells): tau "
             f"[{summ(ibt)[1]:.3f}, {summ(ibt)[2]:.3f}]. The held-out row above is the honest number; in-sample is optimistic.\n")
    cov = coverage(sel, labels, pool)
    L.append("Failure labels across the 50 (model failures): " + ", ".join(f"{k} {v}" for k, v in cov["mini"].items()) + "\n")
    L.append("## Per-model accuracy, full vs mini\n")
    L.append("| Model | Full (1,250) | Mini (50) | Diff (pts) | Full rank | Mini rank |")
    L.append("|---|---|---|---|---|---|")
    rf = ranks([-x for x in a_full])
    rm2 = ranks([-x for x in a_mini])
    for m in sorted(allm, key=lambda m: -a_full[m]):
        L.append(f"| {models[m]} | {100 * a_full[m]:.1f}% | {100 * a_mini[m]:.1f}% | {100 * (a_mini[m] - a_full[m]):+.1f} | "
                 f"{rf[m] + 1:g} | {rm2[m] + 1:g} |")
    L.append("")
    if SWAPS:
        L.append("## Hand-review swaps\n")
        L.append("Items removed after reading the sentence, keys and model transcripts; the method then refilled the cell.\n")
        for i, why in SWAPS.items():
            L.append(f"- `{i}`: {why}")
        L.append("")
    L.append("## Chosen items\n")
    L.append("| Id | Pass rate | IRT a | IRT b | Text |")
    L.append("|---|---|---|---|---|")
    for it in items:
        L.append(f"| {it['id']} | {100 * it['pass_rate']:.0f}% | {it['irt_a']} | {it['irt_b']} | {tasks[it['id']]['text']} |")
    REPORT.write_text("\n".join(L) + "\n")
    print("\n".join(L[:14]))


if __name__ == "__main__":
    main()
