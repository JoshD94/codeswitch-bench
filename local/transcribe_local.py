import argparse
import json
import os
import sys
import threading
import time
from pathlib import Path

import psutil

AUDIO_EXTS = {".wav", ".mp3", ".flac", ".m4a", ".ogg", ".opus"}
MODELS = {
    "whisper-large-v3-turbo": "faster-whisper",
    "whisper-large-v3": "faster-whisper",
    "sensevoice-small": "funasr",
    "fun-asr-mlt-nano": "funasr",
    "paraformer-zh": "funasr",
    "qwen3-asr-0.6b": "qwen",
    "qwen3-asr-1.7b": "qwen",
    "omnilingual-ctc-300m": "omni",
}
WHISPER_IDS = {"whisper-large-v3-turbo": "large-v3-turbo", "whisper-large-v3": "large-v3"}
QWEN_IDS = {"qwen3-asr-0.6b": "Qwen/Qwen3-ASR-0.6B", "qwen3-asr-1.7b": "Qwen/Qwen3-ASR-1.7B"}
QWEN_LANGS = {
    "zh": "Chinese", "en": "English", "id": "Indonesian", "ms": "Malay", "ja": "Japanese",
    "ko": "Korean", "es": "Spanish", "fr": "French", "de": "German", "th": "Thai",
    "vi": "Vietnamese", "ar": "Arabic", "hi": "Hindi", "pt": "Portuguese", "ru": "Russian",
    "it": "Italian", "tr": "Turkish", "yue": "Cantonese",
}
OMNI_LANGS = {
    "zh": "cmn_Hans", "en": "eng_Latn", "id": "ind_Latn", "ms": "zsm_Latn", "ja": "jpn_Jpan",
    "ko": "kor_Hang", "es": "spa_Latn", "fr": "fra_Latn", "de": "deu_Latn",
}


class PeakRss:
    def __init__(self):
        self.proc = psutil.Process()
        self.peak = 0
        self.stop = False
        self.thread = threading.Thread(target=self.run, daemon=True)

    def rss(self):
        total = self.proc.memory_info().rss
        for child in self.proc.children(recursive=True):
            try:
                total += child.memory_info().rss
            except psutil.Error:
                pass
        return total

    def run(self):
        while not self.stop:
            self.peak = max(self.peak, self.rss())
            time.sleep(0.2)

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *exc):
        self.stop = True
        self.thread.join()
        self.peak = max(self.peak, self.rss())


def audio_seconds(path):
    import soundfile as sf

    try:
        info = sf.info(path)
        return info.frames / info.samplerate
    except Exception:
        import librosa

        return librosa.get_duration(path=path)


def collect(audio):
    p = Path(audio)
    if p.is_dir():
        return sorted(f for f in p.rglob("*") if f.suffix.lower() in AUDIO_EXTS)
    return [p]


def lang_arg(language):
    return None if language in (None, "auto") else language


def load_faster_whisper(name, language):
    from faster_whisper import WhisperModel

    model = WhisperModel(WHISPER_IDS[name], device="cpu", compute_type="int8", cpu_threads=os.cpu_count())
    lang = lang_arg(language)

    def run(path):
        import librosa

        wav, _ = librosa.load(str(path), sr=16000, mono=True)
        segments, info = model.transcribe(wav, language=lang, beam_size=5, vad_filter=False)
        return "".join(s.text for s in segments).strip(), info.language

    return run


def load_funasr(name, language):
    from funasr import AutoModel

    lang = language or "auto"
    if name == "sensevoice-small":
        from funasr.utils.postprocess_utils import rich_transcription_postprocess

        model = AutoModel(model="FunAudioLLM/SenseVoiceSmall", hub="hf", device="cpu", disable_update=True)

        def run(path):
            res = model.generate(input=str(path), language=lang, use_itn=True, batch_size_s=60)
            return rich_transcription_postprocess(res[0]["text"]), lang

        return run
    if name == "fun-asr-mlt-nano":
        from huggingface_hub import snapshot_download

        local = snapshot_download("FunAudioLLM/Fun-ASR-MLT-Nano-2512")
        sys.path.insert(0, local)
        model = AutoModel(model=local, trust_remote_code=True, remote_code=str(Path(local) / "model.py"), device="cpu", disable_update=True)

        def run(path):
            kwargs = {"input": [str(path)], "cache": {}, "batch_size": 1, "itn": True}
            if lang != "auto":
                kwargs["language"] = lang
            res = model.generate(**kwargs)
            return res[0]["text"], lang

        return run
    model = AutoModel(model="paraformer-zh", hub="hf", device="cpu", disable_update=True)

    def run(path):
        res = model.generate(input=str(path), batch_size_s=300)
        return res[0]["text"], "zh"

    return run


def load_qwen(name, language):
    import torch
    from qwen_asr import Qwen3ASRModel

    torch.set_num_threads(os.cpu_count())
    model = Qwen3ASRModel.from_pretrained(QWEN_IDS[name], dtype=torch.float32, device_map="cpu", max_inference_batch_size=1, max_new_tokens=512)
    lang = lang_arg(language)
    qlang = QWEN_LANGS.get(lang, lang) if lang else None

    def run(path):
        res = model.transcribe(audio=str(path), language=qlang)
        return res[0].text.strip(), res[0].language

    return run


def load_omni(name, language):
    from omnilingual_asr.models.inference.pipeline import ASRInferencePipeline

    pipe = ASRInferencePipeline(model_card="omniASR_CTC_300M", device="cpu")
    lang = lang_arg(language)
    olang = OMNI_LANGS.get(lang, lang) if lang else None

    def run(path):
        out = pipe.transcribe([str(path)], lang=[olang] if olang else None, batch_size=1)
        return out[0].strip(), olang or "auto"

    return run


LOADERS = {"faster-whisper": load_faster_whisper, "funasr": load_funasr, "qwen": load_qwen, "omni": load_omni}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True, choices=sorted(MODELS))
    ap.add_argument("--audio", required=True)
    ap.add_argument("--language", default="auto")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    files = collect(args.audio)
    if not files:
        sys.exit("no audio files found")
    t_load = time.time()
    with PeakRss() as mem:
        run = LOADERS[MODELS[args.model]](args.model, args.language)
        load_seconds = time.time() - t_load
        with open(args.out, "a", encoding="utf-8") as out:
            for f in files:
                secs = audio_seconds(f)
                t0 = time.time()
                text, lang = run(f)
                wall = time.time() - t0
                rec = {
                    "model": args.model,
                    "file": str(f),
                    "text": text,
                    "language_hint": args.language,
                    "language_detected": lang,
                    "seconds_audio": round(secs, 3),
                    "seconds_wall": round(wall, 3),
                    "load_seconds": round(load_seconds, 2),
                    "peak_rss_mb": round(mem.peak / 1e6),
                }
                out.write(json.dumps(rec, ensure_ascii=False) + "\n")
                out.flush()
                print(json.dumps(rec, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
