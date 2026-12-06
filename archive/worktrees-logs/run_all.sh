#!/usr/bin/env bash
cd ~/Documents/projects/codeswitch-bench-worktrees/oai
PY=~/Documents/projects/codeswitch-bench/.venv/bin/python
L=~/Documents/projects/codeswitch-bench-worktrees/logs
for m in gpt-transcribe gpt-4o-transcribe gemini-3.5-transcribe assemblyai-stt-3.7 mai-transcribe-2 voxtral-mini-transcribe-3 grok-stt elevenlabs-scribe-v3 deepgram-nova-3; do
  ( for lang in ko id zh ja es; do $PY eval/run_api.py --models $m --sources tts-openai --hints none --langs $lang --concurrency 8; done ) > $L/$m.log 2>&1 &
done
for m in speechmatics-melia-1 gladia-solaria-1 google-chirp-3 soniox-stt-async; do
  $PY eval/adapters_extra.py --models $m --sources tts-openai --hints none --concurrency 8 --max-cost 100 > $L/$m.log 2>&1 &
done
$PY eval/adapters_extra.py --models groq-whisper-large-v3-turbo --sources tts-openai --hints none --concurrency 2 --rpm 18 --max-cost 100 > $L/groq-whisper-large-v3-turbo.log 2>&1 &
wait
