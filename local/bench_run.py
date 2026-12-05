import argparse
import json
import os
import sys
import time
from pathlib import Path

SOURCES = ("tts", "human")
EXTS = (".mp3", ".wav", ".flac", ".m4a")


def load_tasks(root):
    tasks = []
    for f in sorted((root / "tasks").glob("*.jsonl")):
        for line in f.read_text(encoding="utf-8").splitlines():
            if line.strip():
                tasks.append(json.loads(line))
    return tasks


def order_key(t, langs=()):
    num = int(t["id"].rsplit("-", 1)[1])
    rank = langs.index(t["lang"]) if t["lang"] in langs else len(langs)
    return (rank, num, t["category"], t["lang"])


def hint_language(task, hint):
    if hint == "none":
        return None
    return "en" if task["category"] in ("1a", "1b") else task["lang"]


def find_audio(root, source, task):
    base = root / "audio" / source / task["lang"] / task["id"]
    for ext in EXTS:
        p = base.with_suffix(ext)
        if p.exists() and p.stat().st_size > 0:
            return p
    return None


def read_done(out, retry_errors):
    done = set()
    if out.exists():
        for line in out.read_text(encoding="utf-8").splitlines():
            try:
                r = json.loads(line)
            except json.JSONDecodeError:
                continue
            if retry_errors and r.get("error"):
                continue
            done.add((r["id"], r["source"], r["hint"]))
    return done


def decode(path):
    import numpy as np
    import soundfile as sf

    wav, sr = sf.read(str(path), dtype="float32", always_2d=True)
    wav = wav.mean(axis=1)
    if sr != 16000:
        n = int(round(len(wav) * 16000 / sr))
        wav = np.interp(np.linspace(0, len(wav), n, endpoint=False), np.arange(len(wav)), wav).astype("float32")
    return wav


def load_mlx(name):
    import mlx_whisper

    repo = {"whisper-large-v3-turbo": "mlx-community/whisper-large-v3-turbo", "whisper-large-v3": "mlx-community/whisper-large-v3-mlx"}[name]

    def run(path, language):
        res = mlx_whisper.transcribe(decode(path), path_or_hf_repo=repo, language=language, temperature=0.0, condition_on_previous_text=False)
        return res["text"].strip()

    return run


def load_local(name, threads):
    os.cpu_count = lambda: threads
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import transcribe_local as tl

    try:
        import torch

        torch.set_num_threads(threads)
    except ImportError:
        pass
    run = tl.LOADERS[tl.MODELS[name]](name, "auto")

    def call(path, language):
        return run(path)[0]

    return call


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--backend", choices=["local", "mlx"], default="local")
    ap.add_argument("--root", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--hints", default="none")
    ap.add_argument("--sources", default=",".join(SOURCES))
    ap.add_argument("--threads", type=int, default=8)
    ap.add_argument("--wait-until", type=float, default=0)
    ap.add_argument("--retry-errors", action="store_true")
    ap.add_argument("--lang-order", default="")
    args = ap.parse_args()

    root = Path(args.root)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    hints = args.hints.split(",")
    sources = args.sources.split(",")
    lang_order = tuple(x for x in args.lang_order.split(",") if x)
    tasks = sorted(load_tasks(root), key=lambda t: order_key(t, lang_order))
    run = load_mlx(args.model) if args.backend == "mlx" else load_local(args.model, args.threads)
    done = read_done(out, args.retry_errors)
    print(f"loaded {args.model}; {len(done)} rows already done", flush=True)

    while True:
        todo = []
        for hint in hints:
            for t in tasks:
                for source in sources:
                    if (t["id"], source, hint) in done:
                        continue
                    p = find_audio(root, source, t)
                    if p:
                        todo.append((t, source, hint, p))
        for t, source, hint, p in todo:
            secs = len(decode(p)) / 16000
            t0 = time.time()
            text, err = "", None
            try:
                text = run(p, hint_language(t, hint))
            except Exception as e:
                err = f"{type(e).__name__}: {e}"[:500]
            rec = {"id": t["id"], "model": args.model, "source": source, "hint": hint, "text": text,
                   "seconds_audio": round(secs, 3), "seconds_wall": round(time.time() - t0, 3), "error": err}
            with open(out, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec, ensure_ascii=False) + "\n")
            done.add((t["id"], source, hint))
        tts_missing = sum(1 for hint in hints for t in tasks if (t["id"], sources[0], hint) not in done)
        print(f"{time.strftime('%H:%M:%S')} pass +{len(todo)} rows, {sources[0]} missing {tts_missing}", flush=True)
        if tts_missing == 0 or time.time() > args.wait_until:
            break
        if not todo:
            time.sleep(20)


if __name__ == "__main__":
    main()
