import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardHeader } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { useStore } from '@/app/store'
import { FiltersButton } from '@/app/filters'
import { CATEGORY_SHORT, score, writeFilters, type Filters, type Results } from '@/app/results'
import { Heatmap, PageHeader } from '@/app/ui'

const LANGS = ['id', 'ko', 'zh', 'es', 'ja'].map((k) => ({ key: k, label: k }))
const CATS = ['1a', '1b', '2a', '2b', '3'].map((k) => ({ key: k, label: k }))

export function ModelHeatmap({ data, filters, model, mode = 'rate', onCell }: { data: Results | null; filters: Filters; model?: string; mode?: 'rate' | 'gap'; onCell?: (lang: string, cat: string) => void }) {
  const f = { ...filters, langs: [], cats: [] }
  const rows = data ? data.languages.map((l) => ({ key: l.id, label: l.name })) : LANGS
  const cols = data ? data.categories.map((c) => ({ key: c.id, label: c.id, title: CATEGORY_SHORT[c.id] ?? c.name })) : CATS
  const val = (scope: { lang?: string; category?: string }) => {
    if (!data) return NaN
    if (mode === 'rate') return score(data.cells, f, { model, ...scope }).rate
    return score(data.cells, f, { model, ...scope, voice: 'tts' }).rate - score(data.cells, f, { model, ...scope, voice: 'human' }).rate
  }
  return (
    <Heatmap
      rows={rows}
      cols={cols}
      mode={mode}
      loading={!data}
      value={(lang, category) => val({ lang, category })}
      rowTotal={(lang) => val({ lang })}
      colTotal={(category) => val({ category })}
      onCell={onCell}
    />
  )
}

export function HeatmapPage() {
  const { data, filters } = useStore()
  const navigate = useNavigate()
  const [model, setModel] = React.useState('all')
  const options = React.useMemo(
    () => [{ value: 'all', label: 'All models' }, ...(data?.models ?? []).map((m) => ({ value: m.id, label: m.name }))],
    [data],
  )
  const open = (lang: string, cat: string) => {
    navigate({ pathname: '/examples', search: writeFilters({ ...filters, langs: [lang], cats: [cat] }).toString() })
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title="Language × category">
        <Select value={model} onValueChange={setModel} options={options} align="end" />
        <FiltersButton />
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-gap xl:grid-cols-2">
        <Card>
          <CardHeader title={filters.voices.length !== 1 ? 'Accuracy, both voices' : filters.voices[0] === 'tts' ? 'Accuracy, AI voice' : 'Accuracy, human speaker'} />
          <div className="mt-2">
            <ModelHeatmap data={data} filters={filters} model={model === 'all' ? undefined : model} onCell={open} />
          </div>
        </Card>
        <Card>
          <CardHeader title="TTS gain over human voice" />
          <div className="mt-2">
            <ModelHeatmap data={data} filters={filters} model={model === 'all' ? undefined : model} mode="gap" onCell={open} />
          </div>
        </Card>
      </div>
    </div>
  )
}
