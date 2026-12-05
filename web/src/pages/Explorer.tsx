import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, Pause, Play, Search as SearchIcon } from 'react-feather'
import { cn } from '@/lib/ad'
import { useMediaQuery } from '@/lib/ad-hooks'
import { Card } from '@/components/ui/card'
import { Search } from '@/components/ui/search'
import { Select } from '@/components/ui/select'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { MobileSheet } from '@/components/ui/mobile-sheet'
import { CATEGORY_SHORT, CAT_IDS, LANG_IDS, LANG_SHORT } from '@/app/results'
import { Highlight, PageHeader, PassDot } from '@/app/ui'

type Hint = 'none' | 'lang'
type Score = 'strict' | 'adjudicated'
type Src = 'tts' | 'tts-openai'
type IndexRow = [string, string, string[], string, string, string?, string?, number?]
type Index = { models: { id: string; name: string }[]; tasks: IndexRow[] }
type Runs = ([string, string | null] | null)[]
type Detail = { keys: { text: string; gloss: string | null; accept: string[] }[]; none: Runs; lang: Runs; oa_none?: Runs; oa_lang?: Runs }
type Chunk = Record<string, Detail>

type Task = { id: string; lang: string; cat: string; text: string; keys: string[]; codes: Record<Src, Record<Hint, string>>; oaAudio: boolean; hay: string }

const SRC_LABEL: Record<Src, string> = { tts: 'ElevenLabs', 'tts-openai': 'OpenAI' }
const SRC_OPTIONS = (['tts', 'tts-openai'] as Src[]).map((v) => ({ value: v, label: SRC_LABEL[v] }))
const runsOf = (d: Detail | undefined, src: Src, hint: Hint) => (d ? (src === 'tts' ? d[hint] : d[hint === 'none' ? 'oa_none' : 'oa_lang']) : undefined)

const chunkCache = new Map<string, Promise<Chunk>>()

function loadChunk(lang: string) {
  let p = chunkCache.get(lang)
  if (!p) {
    p = fetch(`/explorer-data/${lang}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    p.catch(() => chunkCache.delete(lang))
    chunkCache.set(lang, p)
  }
  return p
}

function useChunk(lang: string | undefined) {
  const [state, setState] = React.useState<{ lang: string; data: Chunk | null; failed: boolean } | null>(null)
  React.useEffect(() => {
    if (!lang) return
    let live = true
    loadChunk(lang)
      .then((data) => live && setState({ lang, data, failed: false }))
      .catch(() => live && setState({ lang, data: null, failed: true }))
    return () => {
      live = false
    }
  }, [lang])
  return state && state.lang === lang ? state : null
}

const audioUrl = (t: Task, src: Src) => `/audio/${src}/${t.lang}/${t.id}.mp3`

const passOf = (c: string, score: Score) => (score === 'strict' ? c === '1' || c === '3' : c === '2' || c === '3')

function tally(code: string, score: Score) {
  let pass = 0
  let n = 0
  for (const c of code) {
    if (c === '-') continue
    n++
    if (passOf(c, score)) pass++
  }
  return { pass, n }
}

function useWindowRange(ref: React.RefObject<HTMLDivElement | null>, count: number, rowH: number) {
  const [range, setRange] = React.useState<[number, number]>([0, 30])
  React.useEffect(() => {
    let frame = 0
    const measure = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      const first = Math.max(0, Math.floor(-top / rowH) - 10)
      const last = Math.min(count, Math.ceil((window.innerHeight - top) / rowH) + 10)
      setRange((r) => (r[0] === first && r[1] === last ? r : [first, Math.max(first, last)]))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ref, count, rowH])
  return range
}

function DetailView({
  task,
  index,
  hint,
  setHint,
  src,
  setSrc,
  score,
}: {
  task: Task
  index: Index
  hint: Hint
  setHint: (h: Hint) => void
  src: Src
  setSrc: (s: Src) => void
  score: Score
}) {
  const chunk = useChunk(task.lang)
  const detail = chunk?.data?.[task.id]
  const terms = detail ? detail.keys.flatMap((k) => [k.text, ...k.accept]) : task.keys
  const code = task.codes[src][hint]
  const runs = runsOf(detail, src, hint)
  const rows = index.models
    .map((m, i) => ({ model: m, code: code[i] ?? '-', run: runs?.[i] ?? null }))
    .filter((r) => r.code !== '-')
    .sort((a, b) => Number(passOf(b.code, score)) - Number(passOf(a.code, score)))
  const { pass, n } = tally(code, score)
  return (
    <div className="grid gap-3">
      <p className="break-words text-title font-medium text-ink">
        <Highlight text={task.text} terms={task.keys} />
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-ink-muted">
        <span className="tabular-nums text-ink">{task.id}</span>
        <span>{LANG_SHORT[task.lang] ?? task.lang}</span>
        <span>
          {task.cat} · {CATEGORY_SHORT[task.cat]}
        </span>
        {(detail?.keys ?? task.keys.map((text) => ({ text, gloss: null }))).map((k) => (
          <span key={k.text}>
            <span className="text-ink">{k.text}</span>
            {k.gloss ? ` = ${k.gloss}` : null}
          </span>
        ))}
      </div>
      <div className="grid gap-1.5">
        {(['tts', 'tts-openai'] as Src[]).map((v) => (
          <div key={v} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-2">
            <span className="text-small text-ink-muted">{SRC_LABEL[v]}</span>
            {v === 'tts' || task.oaAudio ? (
              <audio key={`${task.id}-${v}`} controls preload="none" src={audioUrl(task, v)} className="h-10 w-full" />
            ) : (
              <span className="text-small text-ink-muted">Audio not generated yet</span>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-body tabular-nums text-ink-muted">
          {n ? `${pass} of ${n} models pass · ${score === 'strict' ? 'strict' : 'adjudicated'}` : `No ${SRC_LABEL[src]} transcripts yet`}
        </span>
        <Segmented aria-label="Voice" value={src} onValueChange={setSrc} options={SRC_OPTIONS} />
        <Segmented
          aria-label="Language hint"
          value={hint}
          onValueChange={setHint}
          options={[
            { value: 'none', label: 'No hint' },
            { value: 'lang', label: 'Lang hint' },
          ]}
        />
      </div>
      {chunk?.failed ? (
        <EmptyState icon={AlertTriangle} title="Transcripts did not load" />
      ) : (
        <ul className="grid gap-1">
          {rows.map(({ model, code: c, run }) => (
            <li
              key={model.id}
              className="grid grid-cols-[28px_minmax(0,1fr)] items-start gap-x-3 gap-y-0.5 rounded-item bg-fill px-3 py-2 md:grid-cols-[28px_minmax(0,148px)_minmax(0,1fr)]"
            >
              <span className="flex h-[1.45em] items-center gap-1" title={`Strict ${passOf(c, 'strict') ? 'pass' : 'fail'} · Adjudicated ${passOf(c, 'adjudicated') ? 'pass' : 'fail'}`}>
                <PassDot pass={passOf(c, 'strict')} />
                <PassDot pass={passOf(c, 'adjudicated')} className="ring-1 ring-ink-muted/40" />
              </span>
              <span className="truncate text-ink-muted">{model.name}</span>
              <span className="col-start-2 min-w-0 break-words text-ink md:col-start-3 md:row-start-1">
                {run ? (
                  <>
                    <Highlight text={run[0]} terms={terms} />
                    {run[1] && !passOf(c, 'adjudicated') ? <span className="ml-2 text-small text-ink-muted">{run[1]}</span> : null}
                  </>
                ) : chunk ? (
                  <span className="text-ink-muted">No transcript</span>
                ) : (
                  <Skeleton className="h-4 w-3/4" />
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-small text-ink-muted">Left dot strict, right dot adjudicated.</p>
    </div>
  )
}

function Row({
  task,
  top,
  height,
  selected,
  playing,
  score,
  hint,
  src,
  model,
  onSelect,
  onPlay,
}: {
  task: Task
  top: number
  height: number
  selected: boolean
  playing: Src | null
  score: Score
  hint: Hint
  src: Src
  model: number
  onSelect: (id: string) => void
  onPlay: (t: Task, src: Src) => void
}) {
  const code = task.codes[src][hint]
  const { pass, n } = tally(code, score)
  const mc = model >= 0 ? (code[model] ?? '-') : null
  return (
    <div className="absolute inset-x-0 flex items-center gap-1 px-1" style={{ top, height }}>
      <div className="flex shrink-0 items-center rounded-control border border-line" role="group" aria-label={`Play ${task.id}`}>
        {(['tts', 'tts-openai'] as Src[]).map((v) => (
          <button
            key={v}
            type="button"
            disabled={v === 'tts-openai' && !task.oaAudio}
            aria-label={playing === v ? `Pause ${SRC_LABEL[v]} ${task.id}` : `Play ${SRC_LABEL[v]} ${task.id}`}
            title={`${SRC_LABEL[v]} voice`}
            onClick={() => onPlay(task, v)}
            className={cn(
              'flex h-8 w-9 cursor-pointer flex-col items-center justify-center gap-px text-ink hover:bg-fill focus-visible:bg-fill disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent [&_svg]:size-[12px]',
              v === 'tts' ? 'rounded-l-control' : 'rounded-r-control border-l border-line',
              playing === v && 'bg-fill-strong',
            )}
          >
            {playing === v ? <Pause /> : <Play />}
            <span className="text-[9.5px] leading-none text-ink-muted">{v === 'tts' ? 'EL' : 'OA'}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(task.id)}
        className={cn(
          'grid h-full min-w-0 flex-1 cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-item px-3 text-left',
          selected ? 'bg-fill-strong' : 'hover:bg-fill focus-visible:bg-fill',
        )}
      >
        <span className="grid min-w-0 gap-0.5">
          <span className="truncate text-ink">
            <Highlight text={task.text} terms={task.keys} />
          </span>
          <span className="truncate text-small text-ink-muted">
            <span className="tabular-nums">{task.id}</span> · {LANG_SHORT[task.lang]} · {CATEGORY_SHORT[task.cat]} · {task.keys.join(', ')}
          </span>
        </span>
        <span className="flex items-center gap-2 text-body tabular-nums text-ink-muted">
          {mc && mc !== '-' ? <PassDot pass={passOf(mc, score)} /> : null}
          {n ? `${pass}/${n}` : '–'}
        </span>
      </button>
    </div>
  )
}

const RESULT_OPTIONS = [
  { value: 'any', label: 'Any result' },
  { value: 'pass', label: 'Model passes' },
  { value: 'fail', label: 'Model fails' },
  { value: 'allfail', label: 'Failed by all' },
  { value: 'allpass', label: 'Passed by all' },
]

export function Explorer() {
  const phone = useMediaQuery('(max-width: 767.98px)')
  const [params, setParams] = useSearchParams()
  const [index, setIndex] = React.useState<Index | null>(null)
  const [failed, setFailed] = React.useState(false)
  const [playing, setPlaying] = React.useState<{ id: string; src: Src } | null>(null)
  const [sheet, setSheet] = React.useState(false)
  const audio = React.useRef<HTMLAudioElement>(null)
  const audioId = React.useRef<{ id: string; src: Src } | null>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    fetch('/explorer-data/index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setIndex)
      .catch(() => setFailed(true))
  }, [])

  const one = (k: string, allowed: readonly string[]) => {
    const v = params.get(k)
    return v && allowed.includes(v) ? v : 'all'
  }
  const lang = one('lang', LANG_IDS)
  const cat = one('cat', CAT_IDS)
  const hint: Hint = params.get('hint') === 'on' ? 'lang' : 'none'
  const src: Src = params.get('voice') === 'openai' ? 'tts-openai' : 'tts'
  const score: Score = params.get('score') === 'adjudicated' ? 'adjudicated' : 'strict'
  const modelId = params.get('model') ?? 'all'
  const result = RESULT_OPTIONS.some((o) => o.value === params.get('result')) ? (params.get('result') as string) : 'any'
  const q = params.get('q') ?? ''
  const selected = params.get('id')

  const put = React.useCallback(
    (patch: Record<string, string | null>) =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p)
          for (const [k, v] of Object.entries(patch)) {
            if (v === null) next.delete(k)
            else next.set(k, v)
          }
          return next
        },
        { replace: true },
      ),
    [setParams],
  )
  const setSrc = React.useCallback((v: Src) => put({ voice: v === 'tts-openai' ? 'openai' : null }), [put])

  const tasks = React.useMemo<Task[]>(
    () =>
      index?.tasks.map(([id, text, keys, none, hinted, oaNone, oaHinted, oaAudio]) => {
        const [l, c] = id.split('-')
        return {
          id,
          lang: l,
          cat: c,
          text,
          keys,
          codes: { tts: { none, lang: hinted }, 'tts-openai': { none: oaNone ?? '', lang: oaHinted ?? '' } },
          oaAudio: !!oaAudio,
          hay: `${id} ${text} ${keys.join(' ')}`.toLowerCase(),
        }
      }) ?? [],
    [index],
  )
  const model = index ? index.models.findIndex((m) => m.id === modelId) : -1

  const list = React.useMemo(() => {
    const needle = q.trim().toLowerCase()
    return tasks.filter((t) => {
      if (lang !== 'all' && t.lang !== lang) return false
      if (cat !== 'all' && t.cat !== cat) return false
      if (needle && !t.hay.includes(needle)) return false
      const code = t.codes[src][hint]
      if (result === 'allfail' || result === 'allpass') {
        const { pass, n } = tally(code, score)
        if (!n) return false
        if (result === 'allfail' ? pass !== 0 : pass !== n) return false
      }
      if (model >= 0) {
        const c = code[model] ?? '-'
        if (c === '-') return false
        if (result === 'pass' && !passOf(c, score)) return false
        if (result === 'fail' && passOf(c, score)) return false
      }
      return true
    })
  }, [tasks, lang, cat, q, hint, src, score, result, model])

  const rowH = phone ? 64 : 60
  const [start, end] = useWindowRange(listRef, list.length, rowH)
  const current = tasks.find((t) => t.id === selected) ?? (phone ? undefined : list[0])

  const onPlay = React.useCallback(
    (t: Task, v: Src) => {
      const el = audio.current
      if (!el) return
      if (playing?.id === t.id && playing.src === v && !el.paused) {
        el.pause()
        return
      }
      const url = audioUrl(t, v)
      if (!el.src.endsWith(url)) el.src = url
      audioId.current = { id: t.id, src: v }
      el.currentTime = 0
      el.play().catch(() => setPlaying(null))
    },
    [playing],
  )
  const onSelect = React.useCallback(
    (id: string) => {
      put({ id })
      if (phone) setSheet(true)
    },
    [put, phone],
  )

  const langOptions = [{ value: 'all', label: 'All languages' }, ...LANG_IDS.map((l) => ({ value: l, label: LANG_SHORT[l] }))]
  const catOptions = [{ value: 'all', label: 'All categories' }, ...CAT_IDS.map((c) => ({ value: c, label: `${c} · ${CATEGORY_SHORT[c]}` }))]
  const modelOptions = [{ value: 'all', label: 'Any model' }, ...(index?.models.map((m) => ({ value: m.id, label: m.name })) ?? [])]
  const resultOptions = RESULT_OPTIONS.map((o) => ({ ...o, disabled: (o.value === 'pass' || o.value === 'fail') && model < 0 }))

  const detail = current && index ? <DetailView key={current.id} task={current} index={index} hint={hint} setHint={(h) => put({ hint: h === 'lang' ? 'on' : null })} src={src} setSrc={setSrc} score={score} /> : null

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <audio ref={audio} preload="none" onPlaying={() => setPlaying(audioId.current)} onEnded={() => setPlaying(null)} onPause={() => setPlaying(null)} className="hidden" />
      <PageHeader title="Explorer">
        <span className="text-body tabular-nums text-ink-muted">
          {index ? `${list.length.toLocaleString()} of ${tasks.length.toLocaleString()}` : null}
        </span>
      </PageHeader>
      <div className="flex flex-wrap items-center gap-2">
        <Search value={q} onValueChange={(v) => put({ q: v || null })} placeholder="Search sentence, key, id" wrapperClassName="w-full md:w-64" />
        <Select aria-label="Language" value={lang} onValueChange={(v) => put({ lang: v === 'all' ? null : v })} options={langOptions} />
        <Select aria-label="Category" value={cat} onValueChange={(v) => put({ cat: v === 'all' ? null : v })} options={catOptions} />
        <Select aria-label="Model" value={model >= 0 ? modelId : 'all'} onValueChange={(v) => put({ model: v === 'all' ? null : v, ...(v === 'all' && (result === 'pass' || result === 'fail') ? { result: null } : {}) })} options={modelOptions} />
        <Select aria-label="Result" value={result} onValueChange={(v) => put({ result: v === 'any' ? null : v })} options={resultOptions} />
        <Segmented
          aria-label="Scoring"
          value={score}
          onValueChange={(v) => put({ score: v === 'strict' ? null : v })}
          options={[
            { value: 'strict', label: 'Strict' },
            { value: 'adjudicated', label: 'Adjudicated' },
          ]}
        />
        <Segmented aria-label="Voice" value={src} onValueChange={setSrc} options={SRC_OPTIONS} />
        <Segmented
          aria-label="Language hint"
          value={hint}
          onValueChange={(v) => put({ hint: v === 'lang' ? 'on' : null })}
          options={[
            { value: 'none', label: 'No hint' },
            { value: 'lang', label: 'Lang hint' },
          ]}
        />
      </div>
      <p className="text-small text-ink-muted">AI voice audio, every task. EL and OA play the ElevenLabs and OpenAI voice. Count is models passing on the chosen voice, scoring and hint.</p>
      {failed ? (
        <EmptyState icon={AlertTriangle} title="Explorer data did not load" />
      ) : (
        <div className="grid items-start gap-gap md:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
          <div>
            {!index ? (
              <div className="grid gap-1">
                {Array.from({ length: 10 }, (_, i) => (
                  <Skeleton key={i} className="h-[56px] rounded-item" />
                ))}
              </div>
            ) : list.length ? (
              <div ref={listRef} className="relative" style={{ height: list.length * rowH }}>
                {list.slice(start, end).map((t, i) => (
                  <Row
                    key={t.id}
                    task={t}
                    top={(start + i) * rowH}
                    height={rowH - 4}
                    selected={current?.id === t.id}
                    playing={playing?.id === t.id ? playing.src : null}
                    score={score}
                    hint={hint}
                    src={src}
                    model={model}
                    onSelect={onSelect}
                    onPlay={onPlay}
                  />
                ))}
              </div>
            ) : (
              <EmptyState icon={SearchIcon} title="No tasks match" />
            )}
          </div>
          {phone ? (
            <MobileSheet open={sheet} onOpenChange={setSheet} title="Transcripts" detents={[0.92]}>
              {detail}
            </MobileSheet>
          ) : (
            <Card className="min-h-40 md:sticky md:top-16 md:max-h-[calc(100dvh-88px)] md:overflow-y-auto">{detail ?? (index ? <EmptyState icon={SearchIcon} title="Pick a task" /> : <Skeleton className="h-40" />)}</Card>
          )}
        </div>
      )}
    </div>
  )
}
