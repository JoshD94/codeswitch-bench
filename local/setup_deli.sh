export PATH=$HOME/.local/bin:$PATH
export HF_HOME=$HOME/codeswitch-local/hf
cd $HOME/codeswitch-local
uv venv --python 3.12 .venv
uv pip install -p .venv --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match torch torchaudio faster-whisper funasr modelscope huggingface_hub datasets soundfile librosa psutil numpy 2>&1 | tail -5
uv venv --python 3.12 .venv-qwen
uv pip install -p .venv-qwen --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match torch torchaudio qwen-asr soundfile librosa psutil huggingface_hub 2>&1 | tail -5
uv venv --python 3.12 .venv-omni
uv pip install -p .venv-omni omnilingual-asr soundfile psutil 2>&1 | tail -5
