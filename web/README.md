# CodeSwitch Bench site

Static results site: leaderboard, human vs TTS gap, language × category heatmap, model pages, examples browser and method. Vite + React + TypeScript, styled with Alora Design (design.alorawork.com). Deployed on Vercel (project `codeswitch-bench`, root directory `web`).

## Commands

```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
npm run dummy -- ~/Documents/projects/codeswitch-bench-staging
```

`npm run dummy` rebuilds `public/results.json` with seeded fake scores around real task sentences. Real runs replace that file; while `preview` is `true` the header shows a "Preview data" pill.

## `public/results.json`

One JSON object. Rates are computed in the browser from counts, so the runner only writes raw tallies.

| Field | Type | Meaning |
| --- | --- | --- |
| `schemaVersion` | `1` | Bump on breaking changes |
| `preview` | boolean | `true` for dummy data; shows the pill |
| `generatedAt` | ISO 8601 string | When the runner wrote the file |
| `languages` | `{ id, name }[]` | `id` is `id`, `ko`, `zh`, `es`, `ja` |
| `categories` | `{ id, name }[]` | `id` is `1a`, `1b`, `2a`, `2b`, `3` |
| `models` | `Model[]` | Every model in the run |
| `cells` | `Cell[]` | One row per model × language × category × voice × hint |
| `examples` | `Example[]` | Sentences shown in the examples browser, with every model's transcript |

`Model`

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Stable slug, used in URLs (`/models/<id>`) |
| `name` | string | Display name |
| `vendor` | string | Maker |
| `access` | `"open"` \| `"closed"` | Open weights or API only |
| `costPerHour` | number \| null | USD per hour of audio at list price; `null` for self-hosted |

`Cell`

| Field | Type | Meaning |
| --- | --- | --- |
| `model` | string | `Model.id` |
| `lang` | string | Language id |
| `category` | string | Category id |
| `voice` | `"human"` \| `"tts"` | Which recording |
| `hint` | boolean | Model was told the foreign language |
| `n` | integer | Clips graded (50 when complete) |
| `strict` | integer | Clips whose transcript contains every key in an `accept` form |
| `lenient` | integer | Clips passing with `accept` or `accept_translit` forms (≥ `strict`) |
| `mer` | number | Mean mixed error rate over the `n` clips, 0–1 |

`Example`

| Field | Type | Meaning |
| --- | --- | --- |
| `id`, `lang`, `category`, `text` | string | Copied from the task file |
| `keys` | `{ text, accept, acceptTranslit, gloss }[]` | From the task file (`accept_translit` renamed) |
| `runs` | `Run[]` | One per model × voice × hint |

`Run`: `{ model, voice, hint, transcript, strict, lenient }`, with `strict` and `lenient` as booleans.

Shown numbers: pass rate is `sum(strict or lenient) / sum(n)` over the cells the filter selects; MER is the `n`-weighted mean; TTS gain is TTS pass rate minus human pass rate in points.
