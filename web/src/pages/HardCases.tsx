import * as React from 'react'
import { AlertTriangle } from 'react-feather'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import { useStore } from '@/app/store'
import { CATEGORY_SHORT } from '@/app/results'
import { Highlight, PageHeader, PassDot, TextTabs } from '@/app/ui'

type HardCase = {
  id: string
  lang: string
  category: string
  text: string
  keys: { text: string; gloss: string | null }[]
  position: string
  domain: string
  fail_share: number
  failed: number
  models: number
  wrong: { model: string; text: string; label: string | null }[]
  wispr: { text: string; pass: boolean } | null
}

type HardData = { rule: string; models: number; cases: HardCase[] }

const LANG_NAMES: Record<string, string> = { id: 'Indonesian', ko: 'Korean', zh: 'Mandarin', es: 'Spanish', ja: 'Japanese' }

function CaseCard({ c, modelName }: { c: HardCase; modelName: (id: string) => string }) {
  const terms = c.keys.map((k) => k.text)
  return (
    <Card className="grid gap-3">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 break-words text-title font-medium text-ink">
          <Highlight text={c.text} terms={terms} />
        </p>
        <span className="shrink-0 text-title font-medium tabular-nums text-ink">{Math.round(c.fail_share * 100)}%</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-ink-muted">
        <span>{LANG_NAMES[c.lang] ?? c.lang}</span>
        <span>
          {c.category} · {CATEGORY_SHORT[c.category]}
        </span>
        {c.keys.map((k) => (
          <span key={k.text}>
            <span className="text-ink">{k.text}</span>
            {k.gloss ? ` = ${k.gloss}` : null}
          </span>
        ))}
        <span className="tabular-nums">
          {c.failed} of {c.models} models fail
        </span>
      </div>
      <ul className="grid gap-1">
        {c.wrong.map((w) => (
          <li key={w.model} className="grid grid-cols-[8px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 rounded-item bg-fill px-3 py-2 md:grid-cols-[8px_minmax(0,148px)_minmax(0,1fr)]">
            <PassDot pass={false} />
            <span className="truncate text-ink-muted">{modelName(w.model)}</span>
            <span className="col-start-2 min-w-0 break-words text-ink md:col-start-3 md:row-start-1">{w.text}</span>
          </li>
        ))}
        {c.wispr ? (
          <li className="grid grid-cols-[8px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 rounded-item bg-fill-strong px-3 py-2 md:grid-cols-[8px_minmax(0,148px)_minmax(0,1fr)]">
            <PassDot pass={c.wispr.pass} />
            <span className="truncate text-ink-muted">Wispr Flow</span>
            <span className="col-start-2 min-w-0 break-words text-ink md:col-start-3 md:row-start-1">{c.wispr.text}</span>
          </li>
        ) : null}
      </ul>
    </Card>
  )
}

export function HardCases() {
  const { data } = useStore()
  const [hard, setHard] = React.useState<HardData | null>(null)
  const [failed, setFailed] = React.useState(false)
  const [lang, setLang] = React.useState('all')
  React.useEffect(() => {
    fetch('/hard_cases.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setHard)
      .catch(() => setFailed(true))
  }, [])
  const modelName = React.useCallback((id: string) => data?.models.find((m) => m.id === id.replace(/\./g, '-'))?.name ?? id, [data])
  const langs = hard ? [...new Set(hard.cases.map((c) => c.lang))] : []
  const list = hard ? hard.cases.filter((c) => lang === 'all' || c.lang === lang) : []
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title="Hard cases" />
      <p className="max-w-3xl text-body text-ink-muted">
        The 10 sentences per language that the most models get wrong on TTS audio with no language hint, two per category. These are the sentences we
        record with human voices.{hard ? ` Fail share is out of ${hard.models} models.` : null}
      </p>
      <TextTabs
        aria-label="Language"
        value={lang}
        onValueChange={setLang}
        options={[{ value: 'all', label: 'All' }, ...langs.map((l) => ({ value: l, label: LANG_NAMES[l] ?? l }))]}
      />
      {failed ? (
        <EmptyState icon={AlertTriangle} title="Hard cases did not load" />
      ) : !hard ? (
        Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-48 rounded-card" />)
      ) : (
        <div className="grid gap-gap">
          {list.map((c) => (
            <CaseCard key={c.id} c={c} modelName={modelName} />
          ))}
        </div>
      )}
    </div>
  )
}
