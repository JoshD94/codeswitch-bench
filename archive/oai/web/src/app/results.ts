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
  clips?: number
  fullClips?: number
  partial?: boolean
  note?: string | null
  priceNote?: string | null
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
  adjudicated?: number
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
  adjudicated?: boolean
}

export interface Example {
  id: string
  lang: string
  category: string
  text: string
  keys: ExampleKey[]
  runs: Run[]
}

export interface AgreementStat {
  n: number
  agreement: number
  kappa: number | null
}

export interface Agreement {
  rubric: string
  sample: { n: number }
  haiku_vs_opus: { raters: string[]; verdict_after_guard: AgreementStat; label_after_guard?: AgreementStat }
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
  agreement?: Agreement | null
}

export type Scoring = 'strict' | 'lenient' | 'adjudicated'
export type Compare = 'none' | 'voice' | 'lang' | 'category' | 'hint'

export interface Filters {
  access: Access[]
  langs: string[]
  cats: string[]
  voices: Voice[]
  hints: boolean[]
  scoring: Scoring
  compare: Compare
}

export const DEFAULT_FILTERS: Filters = { access: [], langs: [], cats: [], voices: [], hints: [false], scoring: 'strict', compare: 'none' }

export const ACCESS_IDS: Access[] = ['closed', 'open']
export const LANG_IDS = ['id', 'ko', 'zh', 'es', 'ja']
export const CAT_IDS = ['1a', '1b', '2a', '2b', '3']
export const VOICE_IDS: Voice[] = ['human', 'tts']
const SCORINGS: Scoring[] = ['strict', 'lenient', 'adjudicated']
const COMPARES: Compare[] = ['none', 'voice', 'lang', 'category', 'hint']

function list<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  if (!raw) return []
  const out = raw.split(',').filter((x): x is T => (allowed as readonly string[]).includes(x))
  return out.length === allowed.length ? [] : Array.from(new Set(out))
}

export function parseFilters(q: URLSearchParams): Filters {
  const hint = q.get('hint')
  const scoring = q.get('score') as Scoring | null
  const compare = q.get('compare') as Compare | null
  return {
    access: list(q.get('weights'), ACCESS_IDS),
    langs: list(q.get('lang'), LANG_IDS),
    cats: list(q.get('cat'), CAT_IDS),
    voices: list(q.get('voice'), VOICE_IDS),
    hints: hint === 'on' ? [true] : hint === 'both' ? [] : [false],
    scoring: scoring && SCORINGS.includes(scoring) ? scoring : 'strict',
    compare: compare && COMPARES.includes(compare) ? compare : 'none',
  }
}

export function writeFilters(f: Filters, base: URLSearchParams = new URLSearchParams()) {
  const q = new URLSearchParams(base)
  const put = (k: string, v: string | null) => (v ? q.set(k, v) : q.delete(k))
  put('weights', f.access.join(','))
  put('lang', f.langs.join(','))
  put('cat', f.cats.join(','))
  put('voice', f.voices.join(','))
  put('hint', f.hints.length === 0 ? 'both' : f.hints[0] ? 'on' : null)
  put('score', f.scoring === 'strict' ? null : f.scoring)
  put('compare', f.compare === 'none' ? null : f.compare)
  return q
}

export function filterCount(f: Filters) {
  return (
    (f.access.length ? 1 : 0) +
    (f.langs.length ? 1 : 0) +
    (f.cats.length ? 1 : 0) +
    (f.voices.length ? 1 : 0) +
    (f.hints.length === 1 && !f.hints[0] ? 0 : 1) +
    (f.scoring !== 'strict' ? 1 : 0)
  )
}

export function hasAdjudicated(data: Results | null) {
  return !!data && data.cells.some((c) => typeof c.adjudicated === 'number')
}

export interface Score {
  rate: number
  mer: number
  n: number
  pass: number
  lo: number
  hi: number
}

export interface Scope {
  model?: string
  lang?: string
  category?: string
  voice?: Voice
  hint?: boolean
  access?: Access
}

const EMPTY: Score = { rate: NaN, mer: NaN, n: 0, pass: 0, lo: NaN, hi: NaN }

export function wilson(pass: number, n: number) {
  if (!n) return [NaN, NaN] as const
  const z = 1.96
  const p = pass / n
  const d = 1 + (z * z) / n
  const c = (p + (z * z) / (2 * n)) / d
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d
  return [Math.max(0, c - h), Math.min(1, c + h)] as const
}

function passes(c: Cell, scoring: Scoring) {
  if (scoring === 'adjudicated') return typeof c.adjudicated === 'number' ? c.adjudicated : c.lenient
  return scoring === 'strict' ? c.strict : c.lenient
}

export function score(cells: Cell[], f: Filters, scope: Scope = {}): Score {
  let pass = 0
  let n = 0
  let mer = 0
  for (const c of cells) {
    if (scope.model && c.model !== scope.model) continue
    if (scope.lang ? c.lang !== scope.lang : f.langs.length && !f.langs.includes(c.lang)) continue
    if (scope.category ? c.category !== scope.category : f.cats.length && !f.cats.includes(c.category)) continue
    if (scope.voice ? c.voice !== scope.voice : f.voices.length && !f.voices.includes(c.voice)) continue
    if (scope.hint !== undefined ? c.hint !== scope.hint : f.hints.length && !f.hints.includes(c.hint)) continue
    pass += passes(c, f.scoring)
    mer += c.mer * c.n
    n += c.n
  }
  if (!n) return EMPTY
  const [lo, hi] = wilson(pass, n)
  return { rate: pass / n, mer: mer / n, n, pass, lo, hi }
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
    .filter((model) => !f.access.length || f.access.includes(model.access))
    .map((model) => ({
      model,
      rank: 0,
      score: score(data.cells, f, { model: model.id }),
      human: score(data.cells, f, { model: model.id, voice: 'human' }).rate,
      tts: score(data.cells, f, { model: model.id, voice: 'tts' }).rate,
    }))
    .filter((r) => r.score.n > 0)
    .sort((a, b) => Number(!!a.model.partial) - Number(!!b.model.partial) || b.score.rate - a.score.rate)
    .map((r, i) => ({ ...r, rank: r.model.partial ? 0 : i + 1 }))
}

export const pct = (v: number, digits = 1) => (Number.isFinite(v) ? `${(v * 100).toFixed(digits)}%` : '–')
export const pts = (v: number) => (Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)}` : '–')
export const money = (v: number | null, model?: Model) => (v != null ? `$${v.toFixed(2)}` : model?.priceNote ? model.priceNote : model && model.access === 'closed' ? '–' : 'Self-hosted')

export const CATEGORY_SHORT: Record<string, string> = {
  '1a': 'EN + foreign word',
  '1b': 'EN + untranslatable',
  '2a': 'Foreign + EN word',
  '2b': 'Foreign + EN loanword',
  '3': 'Clause switch',
}

export function passed(run: Run, scoring: Scoring) {
  if (scoring === 'adjudicated') return run.adjudicated ?? run.lenient
  return scoring === 'strict' ? run.strict : run.lenient
}

export const LANG_SHORT: Record<string, string> = { id: 'Indonesian', ko: 'Korean', zh: 'Mandarin', es: 'Spanish', ja: 'Japanese' }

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
