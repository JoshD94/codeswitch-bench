export PATH=$HOME/.local/bin:$PATH
export HF_HOME=$HOME/codeswitch-local/hf
export MODELSCOPE_CACHE=$HOME/codeswitch-local/ms
cd $HOME/codeswitch-local
mkdir -p results
for m in "$@"; do
  case $m in qwen*) py=.venv-qwen;; omni*) py=.venv-omni;; *) py=.venv;; esac
  rm -f results/smoke_$m.jsonl
  echo "=== $m"
  $py/bin/python transcribe_local.py --model $m --audio clips/smoke --out results/smoke_$m.jsonl 2>&1 | grep -v Warning | tail -25
done
