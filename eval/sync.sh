#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/.."
interval="${1:-900}"
export GIT_AUTHOR_NAME="Joshua Dirga" GIT_COMMITTER_NAME="Joshua Dirga" GIT_AUTHOR_EMAIL="123490950+JoshD94@users.noreply.github.com" GIT_COMMITTER_EMAIL="123490950+JoshD94@users.noreply.github.com"
while true; do
  mkdir -p results/tmp
  uv run python eval/grade.py > results/tmp/grade.log 2>&1 || true
  git add eval pyproject.toml uv.lock results/raw results/summary.json results/graded.jsonl 2>/dev/null
  git commit -q -m "Update API model results $(date +%H:%M)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || true
  pids=$(pgrep -f "^[^ ]*[.]venv/bin/python eval/run_api[.]py" || true)
  [ -n "$pids" ] && kill -STOP $pids
  git pull -q --rebase --autostash || git rebase --abort
  [ -n "$pids" ] && kill -CONT $pids
  ~/.local/bin/personal git push -q || true
  echo "synced $(date +%H:%M:%S) $(git log -1 --format=%h)"
  sleep "$interval"
done
