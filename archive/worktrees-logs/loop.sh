#!/usr/bin/env bash
cd ~/Documents/projects/codeswitch-bench-worktrees/oai
L=~/Documents/projects/codeswitch-bench-worktrees/logs
alive() { pgrep -f "$1" >/dev/null; }
n=0
waitfor() {
  while alive "$1"; do
    sleep 20; n=$((n+1))
    if [ $((n % 30)) -eq 0 ]; then python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1; fi
    if ! alive "google-chirp-3" && [ ! -e $L/.google2 ]; then
      touch $L/.google2
      ~/.local/bin/uv run --no-project --with httpx --with mutagen --with google-auth --with requests python eval/adapters_extra.py --models google-chirp-3 --sources tts-openai --hints none --concurrency 3 --retries 8 --max-cost 100 > $L/google-chirp-3.pass2.log 2>&1 &
    fi
  done
}
waitfor "run_all.sh|adapters_extra.py.*(google-chirp-3|--sources tts --hints)"
echo "pass1 done $(date)" >> $L/sync.log
python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1
PY=~/Documents/projects/codeswitch-bench/.venv/bin/python
for m in gpt-transcribe gpt-4o-transcribe gemini-3.5-transcribe assemblyai-stt-3.7 mai-transcribe-2 voxtral-mini-transcribe-3 grok-stt elevenlabs-scribe-v3 deepgram-nova-3; do
  $PY eval/run_api.py --models $m --sources tts-openai --hints none --concurrency 4 > $L/$m.pass2.log 2>&1 &
done
for m in speechmatics-melia-1 gladia-solaria-1; do
  $PY eval/adapters_extra.py --models $m --sources tts-openai --hints none --concurrency 4 --max-cost 100 > $L/$m.pass2.log 2>&1 &
done
$PY eval/adapters_extra.py --models soniox-stt-async --sources tts-openai --hints none --concurrency 3 --retries 8 --max-cost 100 > $L/soniox.pass2.log 2>&1 &
$PY eval/adapters_extra.py --models soniox-stt-async --sources tts --hints none lang --langs ja es --concurrency 2 --retries 8 --max-cost 100 > $L/soniox-addon.pass2.log 2>&1 &
~/.local/bin/uv run --no-project --with httpx --with mutagen --with google-auth --with requests python eval/adapters_extra.py --models google-chirp-3 --sources tts-openai --hints none --concurrency 2 --retries 8 --max-cost 100 > $L/google-chirp-3.pass3.log 2>&1 &
waitfor "eval/(run_api|adapters_extra)\.py.*(transcribe|stt-3|nova|scribe|speechmatics|gladia|soniox|chirp)"
echo "pass2 done $(date)" >> $L/sync.log
python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1
touch $L/.pass2-done
waitfor "groq-whisper"
echo "groq done $(date)" >> $L/sync.log
python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1
touch $L/.all-done
