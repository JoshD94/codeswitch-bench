import * as React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Card, CardHeader, MetricCard } from '@/components/ui/card'
import { Segmented } from '@/components/ui/segmented'
import { useMediaQuery } from '@/lib/ad-hooks'
import { useStore } from '@/app/store'
import { FiltersButton } from '@/app/filters'
import { CATEGORY_SHORT, pts, rank, score } from '@/app/results'
import { Dumbbell, PageHeader, VoiceLegend, type DumbbellRow, TileRow } from '@/app/ui'

const PLACEHOLDER: DumbbellRow[] = Array.from({ length: 18 }, (_, i) => ({ key: String(i), label: ' ', human: 0.5, tts: 0.6 }))

export function HumanVsTts() {
  const { data, filters } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const [sort, setSort] = React.useState<'gap' | 'human'>('gap')
  const loading = !data
  const models = React.useMemo<DumbbellRow[]>(() => {
    if (!data) return PLACEHOLDER
    return rank(data, filters)
      .map((r) => ({ key: r.model.id, label: r.model.name, human: r.human, tts: r.tts, onClick: () => navigate({ pathname: `/models/${r.model.id}`, search: location.search }) }))
      .sort((a, b) => (sort === 'gap' ? b.tts - b.human - (a.tts - a.human) : b.human - a.human))
  }, [data, filters, sort, navigate, location.search])
  const byCategory = React.useMemo<DumbbellRow[]>(
    () =>
      data
        ? data.categories.map((c) => ({
            key: c.id,
            label: `${c.id} · ${CATEGORY_SHORT[c.id] ?? c.name}`,
            human: score(data.cells, filters, { category: c.id, voice: 'human' }).rate,
            tts: score(data.cells, filters, { category: c.id, voice: 'tts' }).rate,
          }))
        : PLACEHOLDER.slice(0, 5),
    [data, filters],
  )
  const byLanguage = React.useMemo<DumbbellRow[]>(
    () =>
      data
        ? data.languages.map((l) => ({
            key: l.id,
            label: l.name,
            human: score(data.cells, filters, { lang: l.id, voice: 'human' }).rate,
            tts: score(data.cells, filters, { lang: l.id, voice: 'tts' }).rate,
          }))
        : PLACEHOLDER.slice(0, 5),
    [data, filters],
  )
  const human = data ? score(data.cells, filters, { voice: 'human' }).rate : NaN
  const tts = data ? score(data.cells, filters, { voice: 'tts' }).rate : NaN
  const everyone = data ? models.every((m) => m.tts > m.human) : false
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title={everyone ? 'Every model scores higher on TTS than on real voices' : 'Human voice vs TTS'}>
        <FiltersButton />
      </PageHeader>
      <TileRow>
        <MetricCard label="Human voice" value={loading ? '00.0%' : Number.isFinite(human) ? `${(human * 100).toFixed(1)}%` : 'Awaiting recordings'} loading={loading} />
        <MetricCard label="ElevenLabs voice" value={loading ? '00.0%' : `${(tts * 100).toFixed(1)}%`} loading={loading} />
        <MetricCard label="Gap" value={loading ? '+00.0 pts' : Number.isFinite(human) ? `${pts(tts - human)} pts` : 'Awaiting'} loading={loading} />
      </TileRow>
      <Card>
        <CardHeader
          title="By model"
          action={
            <div className="flex items-center gap-3">
              {phone ? null : <VoiceLegend />}
              <Segmented
                aria-label="Sort"
                value={sort}
                onValueChange={setSort}
                options={[
                  { value: 'gap', label: 'Gap' },
                  { value: 'human', label: 'Human' },
                ]}
              />
            </div>
          }
        />
        {phone ? <VoiceLegend className="mb-2" /> : null}
        <div className="-mx-2.5 mt-1">
          <Dumbbell rows={models} labelWidth={phone ? 104 : 200} loading={loading} />
        </div>
      </Card>
      <div className="grid gap-gap lg:grid-cols-2">
        <Card>
          <CardHeader title="By category" action={phone ? null : <VoiceLegend />} />
          <div className="-mx-2.5 mt-1">
            <Dumbbell rows={byCategory} labelWidth={phone ? 104 : 180} loading={loading} />
          </div>
        </Card>
        <Card>
          <CardHeader title="By language" action={phone ? null : <VoiceLegend />} />
          <div className="-mx-2.5 mt-1">
            <Dumbbell rows={byLanguage} labelWidth={phone ? 104 : 180} loading={loading} />
          </div>
        </Card>
      </div>
    </div>
  )
}
