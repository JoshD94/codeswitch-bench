import * as React from 'react'
import { MessageSquare } from 'react-feather'
import { cn } from '@/lib/ad'
import { useMediaQuery } from '@/lib/ad-hooks'
import { Card } from '@/components/ui/card'
import { Search } from '@/components/ui/search'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { MobileSheet } from '@/components/ui/mobile-sheet'
import { useStore } from '@/app/store'
import { FiltersButton } from '@/app/filters'
import { CATEGORY_SHORT, VOICE_IDS, passed, type Example, type Filters, type Results, type Voice } from '@/app/results'

const VOICE_SHORT: Record<Voice, string> = { tts: 'ElevenLabs', 'tts-openai': 'OpenAI', human: 'Human' }
import { Highlight, PageHeader, PassDot } from '@/app/ui'

const allForms = (e: Example) => e.keys.flatMap((k) => [k.text, ...k.accept])
const allLenient = (e: Example) => e.keys.flatMap((k) => [k.text, ...k.accept, ...k.acceptTranslit])

function runsFor(e: Example, voice: Voice, f: Filters) {
  return e.runs.filter((r) => r.voice === voice && (!f.hints.length || f.hints.includes(r.hint)))
}

function Detail({ example, data, filters }: { example: Example; data: Results; filters: Filters }) {
  const [voice, setVoice] = React.useState<Voice>(filters.voices.length === 1 ? filters.voices[0] : example.runs.some((r) => r.voice === 'human') ? 'human' : 'tts')
  const lang = data.languages.find((l) => l.id === example.lang)?.name
  const runs = runsFor(example, voice, filters)
    .map((r) => ({ run: r, model: data.models.find((m) => m.id === r.model) }))
    .sort((a, b) => Number(passed(b.run, filters.scoring)) - Number(passed(a.run, filters.scoring)))
  const terms = filters.scoring === 'strict' ? allForms(example) : allLenient(example)
  return (
    <div className="grid gap-3">
      <p className="text-title font-medium text-ink">
        <Highlight text={example.text} terms={example.keys.map((k) => k.text)} />
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-ink-muted">
        <span>{lang}</span>
        <span>
          {example.category} · {CATEGORY_SHORT[example.category]}
        </span>
        {example.keys.map((k) => (
          <span key={k.text}>
            <span className="text-ink">{k.text}</span> = {k.gloss}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-body text-ink-muted tabular-nums">
          {runs.filter((r) => passed(r.run, filters.scoring)).length} of {runs.length} models pass
        </span>
        <Segmented
          aria-label="Voice"
          value={voice}
          onValueChange={setVoice}
          options={VOICE_IDS.filter((v) => v === voice || example.runs.some((r) => r.voice === v)).map((v) => ({ value: v, label: VOICE_SHORT[v] }))}
        />
      </div>
      <ul className="grid gap-1">
        {runs.map(({ run, model }) => (
          <li key={run.model} className="grid grid-cols-[8px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 rounded-item bg-fill px-3 py-2 md:grid-cols-[8px_minmax(0,148px)_minmax(0,1fr)]">
            <PassDot pass={passed(run, filters.scoring)} />
            <span className="truncate text-ink-muted">{model?.name}</span>
            <span className="col-start-2 min-w-0 break-words text-ink md:col-start-3 md:row-start-1">
              <Highlight text={run.transcript} terms={terms} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Examples() {
  const { data, filters } = useStore()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const [q, setQ] = React.useState('')
  const [selected, setSelected] = React.useState<string | null>(null)
  const [sheet, setSheet] = React.useState(false)
  const list = React.useMemo(() => {
    if (!data) return []
    const needle = q.trim().toLowerCase()
    return data.examples.filter(
      (e) =>
        (!filters.langs.length || filters.langs.includes(e.lang)) &&
        (!filters.cats.length || filters.cats.includes(e.category)) &&
        (!needle || e.text.toLowerCase().includes(needle) || e.keys.some((k) => k.gloss.toLowerCase().includes(needle))),
    )
  }, [data, filters, q])
  const voice: Voice = filters.voices.length === 1 ? filters.voices[0] : data?.examples.some((e) => e.runs.some((r) => r.voice === 'human')) ? 'human' : 'tts'
  const current = list.find((e) => e.id === selected) ?? (phone ? undefined : list[0])
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title="Examples">
        {phone ? null : <Search value={q} onValueChange={setQ} placeholder="Search sentences" wrapperClassName="w-60" />}
        <FiltersButton />
      </PageHeader>
      {phone ? <Search value={q} onValueChange={setQ} placeholder="Search sentences" wrapperClassName="w-full" /> : null}
      <div className="grid items-start gap-gap md:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <Card inset="nest" className="grid gap-1 md:sticky md:top-16 md:max-h-[calc(100dvh-88px)] md:overflow-y-auto">
          {!data ? (
            Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[60px] rounded-item" />)
          ) : list.length ? (
            list.map((e) => {
              const runs = runsFor(e, voice, filters)
              const pass = runs.filter((r) => passed(r, filters.scoring)).length
              const on = current?.id === e.id
              return (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setSelected(e.id)
                    if (phone) setSheet(true)
                  }}
                  className={cn(
                    'grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-item px-3 py-2 text-left',
                    on ? 'bg-fill-strong' : 'hover:bg-fill focus-visible:bg-fill',
                  )}
                >
                  <span className="grid min-w-0 gap-0.5">
                    <span className="truncate text-ink">
                      <Highlight text={e.text} terms={e.keys.map((k) => k.text)} />
                    </span>
                    <span className="truncate text-small text-ink-muted">
                      {data.languages.find((l) => l.id === e.lang)?.name} · {e.category} · {CATEGORY_SHORT[e.category]}
                    </span>
                  </span>
                  <span className="text-body tabular-nums text-ink-muted">
                    {pass}/{runs.length}
                  </span>
                </button>
              )
            })
          ) : (
            <EmptyState icon={MessageSquare} title="No sentences match" />
          )}
        </Card>
        {phone ? (
          <MobileSheet open={sheet} onOpenChange={setSheet} title="Transcripts" detents={[0.92]}>
            {current && data ? <Detail key={`${current.id}-${voice}`} example={current} data={data} filters={filters} /> : null}
          </MobileSheet>
        ) : (
          <Card className="min-h-40">
            {current && data ? (
              <Detail key={`${current.id}-${voice}`} example={current} data={data} filters={filters} />
            ) : data ? (
              <EmptyState icon={MessageSquare} title="Pick a sentence" />
            ) : (
              <div className="grid gap-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                {Array.from({ length: 10 }, (_, i) => (
                  <Skeleton key={i} className="h-9" />
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
