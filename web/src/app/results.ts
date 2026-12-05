export type Voice = 'human' | 'tts'
export type Access = 'open' | 'closed'

export interface Language {
  id: string
  name: string
}

export interface Category {
  id: string
  name: string
}

export interface Model {
  id: string
  name: string
  vendor: string
  access: Access
  costPerHour: number | null
  rows?: number
  humanRows?: number
  ttsRows?: number
}

export interface Cell {
  model: string
  lang: string
  category: string
  voice: Voice
  hint: boolean
  n: number
  strict: number
  lenient: number
  mer: number
}

export interface ExampleKey {
  text: string
  accept: string[]
  acceptTranslit: string[]
  gloss: string
}

export interface Run {
  model: string
  voice: Voice
  hint: boolean
  transcript: string
  strict: boolean
  lenient: boolean
}

export interface Example {
  id: string
  lang: string
  category: string
  text: string
  keys: ExampleKey[]
  runs: Run[]
}

export interface Results {
  schemaVersion: number
  preview: boolean
  generatedAt: string
  languages: Language[]
  categories: Category[]
  models: Model[]
  cells: Cell[]
  examples: Example[]
}

export type VoiceFilter = Voice | 'both'
export type Scoring = 'strict' | 'lenient'

export interface Filters {
  langs: string[]
  cats: string[]
  voice: VoiceFilter
  hint: boolean
  scoring: Scoring
}

export const DEFAULT_FILTERS: Filters = { langs: [], cats: [], voice: 'human', hint: false, scoring: 'strict' }

export function filterCount(f: Filters, defaults: Filters = DEFAULT_FILTERS) {
  return (
    (f.langs.length ? 1 : 0) +
    (f.cats.length ? 1 : 0) +
    (f.voice !== defaults.voice ? 1 : 0) +
    (f.hint !== defaults.hint ? 1 : 0) +
    (f.scoring !== defaults.scoring ? 1 : 0)
  )
}

export interface Score {
  rate: number
  mer: number
  n: number
}

export interface Scope {
  model?: string
  lang?: string
  category?: string
  voice?: VoiceFilter
}

export function score(cells: Cell[], f: Filters, scope: Scope = {}): Score {
  const voice = scope.voice ?? f.voice
  let pass = 0
  let n = 0
  let mer = 0
  for (const c of cells) {
    if (scope.model && c.model !== scope.model) continue
    if (scope.lang ? c.lang !== scope.lang : f.langs.length && !f.langs.includes(c.lang)) continue
    if (scope.category ? c.category !== scope.category : f.cats.length && !f.cats.includes(c.category)) continue
    if (voice !== 'both' && c.voice !== voice) continue
    if (c.hint !== f.hint) continue
    pass += f.scoring === 'strict' ? c.strict : c.lenient
    mer += c.mer * c.n
    n += c.n
  }
  return n ? { rate: pass / n, mer: mer / n, n } : { rate: NaN, mer: NaN, n: 0 }
}

export interface Ranked {
  model: Model
  rank: number
  score: Score
  human: number
  tts: number
}

export function rank(data: Results, f: Filters): Ranked[] {
  return data.models
    .map((model) => ({
      model,
      rank: 0,
      score: score(data.cells, f, { model: model.id }),
      human: score(data.cells, f, { model: model.id, voice: 'human' }).rate,
      tts: score(data.cells, f, { model: model.id, voice: 'tts' }).rate,
    }))
    .sort((a, b) => b.score.rate - a.score.rate)
    .map((r, i) => ({ ...r, rank: i + 1 }))
}

export const pct = (v: number, digits = 1) => (Number.isFinite(v) ? `${(v * 100).toFixed(digits)}%` : '–')
export const pts = (v: number) => (Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)}` : '–')
export const money = (v: number | null) => (v == null ? 'Self-hosted' : `$${v.toFixed(2)}`)

export const CATEGORY_SHORT: Record<string, string> = {
  '1a': 'EN + foreign word',
  '1b': 'EN + untranslatable',
  '2a': 'Foreign + EN word',
  '2b': 'Foreign + EN loanword',
  '3': 'Clause switch',
}

export function passed(run: Run, scoring: Scoring) {
  return scoring === 'strict' ? run.strict : run.lenient
}

export function defaultVoice(data: Results): VoiceFilter {
  const have = data.models.filter((m) => (m.humanRows ?? 0) >= 200).length
  return data.models.length && have * 2 >= data.models.length ? 'human' : 'tts'
}

const ET = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZoneName: 'short',
})

export function updatedLabel(iso: string) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `Updated ${ET.format(d).replace(',', '').replace(' at', '')}`
}
