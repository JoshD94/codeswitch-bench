import * as React from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Search as SearchIcon } from 'react-feather'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, MetricCard } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Segmented } from '@/components/ui/segmented'
import { useMediaQuery } from '@/lib/ad-hooks'
import { useStore } from '@/app/store'
import { FiltersButton } from '@/app/filters'
import { CATEGORY_SHORT, money, pct, pts, rank, score, writeFilters } from '@/app/results'
import { AccessTag, Dumbbell, VoiceLegend, type DumbbellRow, TileRow } from '@/app/ui'
import { ModelHeatmap } from './HeatmapPage'

export function ModelPage() {
  const { id } = useParams()
  const { data, filters } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const [by, setBy] = React.useState<'lang' | 'cat'>('lang')
  const model = data?.models.find((m) => m.id === id)
  const ranked = React.useMemo(() => (data ? rank(data, { ...filters, access: [] }) : []), [data, filters])
  const me = ranked.find((r) => r.model.id === id)
  const rows = React.useCallback(
    (kind: 'lang' | 'cat'): DumbbellRow[] => {
      if (!data || !id) return Array.from({ length: 5 }, (_, i) => ({ key: String(i), label: ' ', human: 0.5, tts: 0.6 }))
      const list = kind === 'lang' ? data.languages.map((l) => ({ key: l.id, label: l.name })) : data.categories.map((c) => ({ key: c.id, label: `${c.id} · ${CATEGORY_SHORT[c.id] ?? c.name}` }))
      return list.map((x) => {
        const scope = kind === 'lang' ? { lang: x.key } : { category: x.key }
        return {
          ...x,
          human: score(data.cells, filters, { model: id, voice: 'human', ...scope }).rate,
          tts: score(data.cells, filters, { model: id, voice: 'tts', ...scope }).rate,
        }
      })
    },
    [data, filters, id],
  )
  if (data && !model) return <EmptyState icon={SearchIcon} title="No model with that name" className="py-24" />
  const loading = !data
  const back = (
    <Button variant="ghost" icon aria-label="Back to leaderboard" onClick={() => navigate({ pathname: '/', search: location.search })}>
      <ArrowLeft />
    </Button>
  )
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <div className="flex min-h-control items-center gap-2">
        {back}
        <h1 className="min-w-0 truncate text-heading font-semibold text-ink">{model?.name ?? ' '}</h1>
        {model ? <AccessTag access={model.access} /> : null}
        <div className="ml-auto">
          <FiltersButton />
        </div>
      </div>
      <TileRow>
        <MetricCard label="Pass rate" value={me ? pct(me.score.rate) : '00.0%'} loading={loading} />
        <MetricCard label={`Rank of ${ranked.filter((r) => r.rank > 0).length || 18}`} value={me ? me.rank || 'Unranked' : 0} loading={loading} />
        <MetricCard label="TTS gain" value={me ? `${pts(me.tts - me.human)} pts` : '+00.0 pts'} loading={loading} />
        <MetricCard label="MER" value={me ? pct(me.score.mer) : '00.0%'} loading={loading} />
        <MetricCard label={model?.vendor ? `Cost / hour · ${model.vendor}` : 'Cost / hour'} value={model ? money(model.costPerHour, model) : '$0.00'} loading={loading} />
      </TileRow>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-gap xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader title="Language × category" />
        <div className="mt-2">
          <ModelHeatmap
            data={data}
            filters={filters}
            model={id}
            onCell={(lang, cat) => {
              navigate({ pathname: '/examples', search: writeFilters({ ...filters, langs: [lang], cats: [cat] }).toString() })
            }}
          />
        </div>
      </Card>
      <Card>
        <CardHeader
          title="Human vs TTS"
          action={
            <Segmented
              aria-label="Group by"
              value={by}
              onValueChange={setBy}
              options={[
                { value: 'lang', label: 'Language' },
                { value: 'cat', label: 'Category' },
              ]}
            />
          }
        />
        <VoiceLegend className="mb-1 mt-2" />
        <div className="-mx-2.5">
          <Dumbbell rows={rows(by)} labelWidth={phone ? 104 : 170} loading={loading} />
        </div>
      </Card>
      </div>
    </div>
  )
}
