#!/usr/bin/env bash
cd ~/Documents/projects/codeswitch-bench-worktrees/oai
L=~/Documents/projects/codeswitch-bench-worktrees/logs
n=0
while pgrep -f "adapters_extra.py --models (groq|google)" >/dev/null; do
  sleep 30; n=$((n+1))
  [ $((n % 20)) -eq 0 ] && python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1
done
python3 $L/sync.py "Add tts-openai STT rows" >> $L/sync.log 2>&1
echo "final $(date)" >> $L/sync.log
