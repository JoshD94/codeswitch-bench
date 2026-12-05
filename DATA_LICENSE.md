# Data and audio terms

The code in this repository is MIT licensed (`LICENSE`). The task sentences and key lists in `tasks/` and the transcripts and grades in `results/` are released under the same MIT terms.

Audio is provided for research and evaluation use only:

- `audio/tts/` and `web/public/audio/tts/` were generated with ElevenLabs (`eleven_v4`). `audio/tts-openai/` was generated with OpenAI text-to-speech through the Vercel AI Gateway. These clips remain subject to the respective providers' terms of use.
- Human recordings were made by members of the team, who consented to their publication as part of this benchmark. They are kept out of git (`audio/human/` is gitignored); `scripts/pull_human.py` fetches them from the project's storage.

If you are a rights holder and want a clip removed, open an issue.
