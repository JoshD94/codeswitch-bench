import json
import os
import time
from pathlib import Path

import modal

app = modal.App("codeswitch-bench-stt")

image = (
    modal.Image.from_registry("nvidia/cuda:12.4.1-cudnn-runtime-ubuntu22.04", add_python="3.12")
    .apt_install("ffmpeg", "libsndfile1")
    .pip_install("torch==2.14.1", index_url="https://download.pytorch.org/whl/cu126")
    .pip_install("torch==2.14.1", "qwen-asr", "faster-whisper", "soundfile", "librosa", "huggingface_hub[hf_transfer]", extra_index_url="https://download.pytorch.org/whl/cu126")
    .env({"HF_HUB_ENABLE_HF_TRANSFER": "1", "HF_HOME": "/hf"})
    .run_commands("python -c \"from huggingface_hub import snapshot_download as s; s('Qwen/Qwen3-ASR-1.7B'); s('Systran/faster-whisper-large-v3')\"")
    .apt_install("build-essential")
    .pip_install("torch==2.14.1", "funasr==1.4.29", "modelscope", "tiktoken", extra_index_url="https://download.pytorch.org/whl/cu126")
    .run_commands("pip install --no-deps torchaudio==2.11.0 --index-url https://download.pytorch.org/whl/cu126")
    .run_commands("python -c \"from huggingface_hub import snapshot_download as s; s('mobiuslabsgmbh/faster-whisper-large-v3-turbo')\"")
    .add_local_file(Path(__file__).with_name("bench_run.py"), "/root/bench_run.py")
)

omni_image = (
    modal.Image.from_registry("nvidia/cuda:12.4.1-cudnn-runtime-ubuntu22.04", add_python="3.12")
    .apt_install("ffmpeg", "libsndfile1", "build-essential", "clang", "cmake", "libboost-all-dev", "zlib1g-dev", "libbz2-dev", "liblzma-dev")
    .pip_install("omnilingual-asr", "soundfile")
    .run_commands("pip install --no-deps torchaudio==2.8.0 'numpy>=2'")
    .env({"HF_HOME": "/hf", "FAIRSEQ2_CACHE_DIR": "/fs2"})
    .run_commands("python -c \"from omnilingual_asr.models.inference.pipeline import ASRInferencePipeline as P; P(model_card='omniASR_CTC_300M', device='cpu')\"")
    .add_local_file(Path(__file__).with_name("bench_run.py"), "/root/bench_run.py")
)

FUNASR_IDS = {"fun-asr-mlt-nano": "FunAudioLLM/Fun-ASR-MLT-Nano-2512", "sensevoice-small": "FunAudioLLM/SenseVoiceSmall", "paraformer-zh": "funasr/paraformer-zh"}
QWEN_IDS = {"qwen3-asr-0.6b": "Qwen/Qwen3-ASR-0.6B", "qwen3-asr-1.7b": "Qwen/Qwen3-ASR-1.7B"}
WHISPER_IDS = {"whisper-large-v3": "large-v3", "whisper-large-v3-turbo": "mobiuslabsgmbh/faster-whisper-large-v3-turbo"}
QWEN_LANGS = {"zh": "Chinese", "en": "English", "id": "Indonesian", "ja": "Japanese", "ko": "Korean", "es": "Spanish"}


@app.cls(image=image, gpu="L4", timeout=3600, max_containers=10, scaledown_window=120)
class Transcriber:
    model: str = modal.parameter()

    @modal.enter()
    def load(self):
        if self.model.startswith("qwen3-asr"):
            import torch
            from qwen_asr import Qwen3ASRModel

            self.m = Qwen3ASRModel.from_pretrained(QWEN_IDS[self.model], dtype=torch.float32, device_map="cuda:0", max_inference_batch_size=1, max_new_tokens=512)
        elif self.model in FUNASR_IDS:
            from funasr import AutoModel
            from huggingface_hub import snapshot_download

            if self.model == "fun-asr-mlt-nano":
                import sys

                local = snapshot_download("FunAudioLLM/Fun-ASR-MLT-Nano-2512")
                sys.path.insert(0, local)
                self.m = AutoModel(model=local, trust_remote_code=True, remote_code=str(Path(local) / "model.py"), device="cuda:0", disable_update=True)
            else:
                self.m = AutoModel(model=FUNASR_IDS[self.model], hub="hf", device="cuda:0", disable_update=True)
        else:
            from faster_whisper import WhisperModel

            self.m = WhisperModel(WHISPER_IDS[self.model], device="cuda", compute_type="float16")

    @modal.method()
    def transcribe(self, item):
        import sys
        import tempfile

        sys.path.insert(0, "/root")
        from bench_run import decode

        key, data, suffix, language = item
        f = tempfile.NamedTemporaryFile(suffix=suffix, delete=False)
        f.write(data)
        f.close()
        wav = decode(f.name)
        secs = len(wav) / 16000
        t0 = time.time()
        text, err = "", None
        try:
            if self.model.startswith("qwen3-asr"):
                res = self.m.transcribe(audio=(wav, 16000), language=QWEN_LANGS.get(language) if language else None)
                text = res[0].text.strip()
            elif self.model == "fun-asr-mlt-nano":
                res = self.m.generate(input=[f.name], cache={}, batch_size=1, itn=True)
                text = res[0]["text"]
            elif self.model == "sensevoice-small":
                from funasr.utils.postprocess_utils import rich_transcription_postprocess

                res = self.m.generate(input=f.name, language="auto", use_itn=True, batch_size_s=60)
                text = rich_transcription_postprocess(res[0]["text"])
            elif self.model == "paraformer-zh":
                res = self.m.generate(input=f.name, batch_size_s=300)
                text = res[0]["text"]
            else:
                segs, _ = self.m.transcribe(wav, language=language, beam_size=5, vad_filter=False)
                text = "".join(s.text for s in segs).strip()
        except Exception as e:
            err = f"{type(e).__name__}: {e}"[:500]
        os.unlink(f.name)
        return key, text, round(secs, 3), round(time.time() - t0, 3), err


@app.cls(image=omni_image, gpu="L4", timeout=3600, max_containers=10, scaledown_window=120)
class OmniTranscriber:
    model: str = modal.parameter()

    @modal.enter()
    def load(self):
        from omnilingual_asr.models.inference.pipeline import ASRInferencePipeline

        self.m = ASRInferencePipeline(model_card="omniASR_CTC_300M", device="cuda")

    @modal.method()
    def transcribe(self, item):
        import tempfile

        import soundfile as sf

        key, data, suffix, language = item
        f = tempfile.NamedTemporaryFile(suffix=suffix, delete=False)
        f.write(data)
        f.close()
        info = sf.info(f.name)
        secs = info.frames / info.samplerate
        t0 = time.time()
        text, err = "", None
        try:
            import sys

            sys.path.insert(0, "/root")
            from bench_run import decode

            text = self.m.transcribe([{"waveform": decode(f.name), "sample_rate": 16000}], batch_size=1)[0].strip()
        except Exception as e:
            err = f"{type(e).__name__}: {e}"[:500]
        os.unlink(f.name)
        return key, text, round(secs, 3), round(time.time() - t0, 3), err


@app.local_entrypoint()
def main(model: str, root: str, out: str, hints: str = "none", sources: str = "tts,human", wait_until: float = 0, retry_errors: bool = False, limit: int = 0):
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from bench_run import find_audio, hint_language, load_tasks, order_key, read_done

    rootp, outp = Path(root), Path(out)
    outp.parent.mkdir(parents=True, exist_ok=True)
    tasks = sorted(load_tasks(rootp), key=order_key)
    hint_list = hints.split(",")
    source_list = sources.split(",")
    tr = OmniTranscriber(model=model) if model.startswith("omnilingual") else Transcriber(model=model)
    done = read_done(outp, retry_errors)
    print(f"{model}: {len(done)} rows already done", flush=True)
    while True:
        items = []
        for hint in hint_list:
            for t in tasks:
                for source in source_list:
                    if (t["id"], source, hint) in done:
                        continue
                    p = find_audio(rootp, source, t)
                    if p:
                        items.append(((t["id"], source, hint), p.read_bytes(), p.suffix, hint_language(t, hint)))
        if limit:
            items = items[:limit]
        for key, text, secs, wall, err in tr.transcribe.map(items, order_outputs=False):
            rec = {"id": key[0], "model": model, "source": key[1], "hint": key[2], "text": text,
                   "seconds_audio": secs, "seconds_wall": wall, "error": err}
            with open(outp, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec, ensure_ascii=False) + "\n")
            done.add(tuple(key))
        missing = sum(1 for hint in hint_list for t in tasks if (t["id"], source_list[0], hint) not in done)
        print(f"{time.strftime('%H:%M:%S')} pass +{len(items)} rows, {source_list[0]} missing {missing}", flush=True)
        if missing == 0 or limit or time.time() > wait_until:
            break
        if not items:
            time.sleep(30)
