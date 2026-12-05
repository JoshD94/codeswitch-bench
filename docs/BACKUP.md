# Backup

Everything that is not in this repo lives in the private Cloudflare R2 bucket
`codeswitch-bench-backup` on Joshua's personal Cloudflare account.

- `latest/` holds the newest copy; each run also keeps a copy under a
  `YYYY-MM-DDTHHMM/` prefix (New York time).
- `MANIFEST.txt` lists every archive with its sha256 and size, then every file
  inside each archive.

| Archive | Contents |
| --- | --- |
| `audio-tts.tar.zst` | `audio/tts` (Gemini TTS clips + manifest) |
| `audio-tts-openai.tar.zst` | `audio/tts-openai` (OpenAI TTS clips) |
| `human-originals.tar.zst` | Original recordings from Vercel Blob `human/` |
| `human-wav.tar.zst` | 16 kHz mono WAVs and per-clip JSON made by `scripts/pull_human.py` |
| `staging.tar.zst` | `codeswitch-bench-staging` (writeup, human QA, plans, task drafts) |
| `uncommitted-results.tar.zst` | Uncommitted work from every worktree (status, patch, files), `~/.cache/codeswitch-runs`, deli `~/codeswitch-local` results, bench logs and clips |
| `codeswitch-bench.bundle` | `git bundle --all` of the repo, every branch |

Not backed up: `.env` files and API keys, `node_modules`, `.venv`, Hugging Face
model weights (re-downloadable).

## Restore

```sh
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
for f in MANIFEST.txt codeswitch-bench.bundle audio-tts.tar.zst audio-tts-openai.tar.zst human-originals.tar.zst human-wav.tar.zst staging.tar.zst uncommitted-results.tar.zst; do
  npx wrangler@4 r2 object get "codeswitch-bench-backup/latest/$f" --file "$f" --remote
done
head -12 MANIFEST.txt
sha256sum *.zst *.bundle
git clone codeswitch-bench.bundle codeswitch-bench
mkdir -p codeswitch-bench/audio/human
zstd -dc audio-tts-openai.tar.zst | tar -C codeswitch-bench -xf -
zstd -dc human-wav.tar.zst | tar -C codeswitch-bench/audio/human -xf -
zstd -dc staging.tar.zst | tar -xf -
```

## Secrets

Recreate `.env` from the vendor consoles: `AI_GATEWAY_API_KEY`,
`DEEPGRAM_API_KEY`, `SONIOX_API_KEY`, `ELEVENLABS_API_KEY`, `OPENAI_API_KEY`,
`MODAL_TOKEN_ID`, `MODAL_TOKEN_SECRET`, `BLOB_READ_WRITE_TOKEN`,
`SPEECHMATICS_API_KEY`, `GLADIA_API_KEY`, `GLADIA_BASE_URL`,
`GOOGLE_APPLICATION_CREDENTIALS`, `GCP_PROJECT`, `GROQ_API_KEY`.
`recorder/.env.local` comes from `vercel env pull`.
