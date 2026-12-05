import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'react-feather'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, MetricCard } from '@/components/ui/card'
import { Table, TBody, TD, TH, THead, TRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Pill } from '@/components/ui/status'
import { useMediaQuery } from '@/lib/ad-hooks'
import { useStore } from '@/app/store'
import { CATEGORY_SHORT, money, pct, pts, rank, score } from '@/app/results'
import { AccessTag, Dumbbell, FilterMenu, PageHeader, PassBar, TileRow, VoiceLegend, type DumbbellRow } from '@/app/ui'

export function Leaderboard() {
  const { data, filters } = useStore()
  const navigate = useNavigate()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const ranked = React.useMemo(() => (data ? rank(data, filters) : []), [data, filters])
  const best = ranked[0]
  const bestOpen = ranked.find((r) => r.model.access === 'open')
  const gap = data ? score(data.cells, filters, { voice: 'tts' }).rate - score(data.cells, filters, { voice: 'human' }).rate : NaN
  const loading = !data
  const rows = loading ? Array.from({ length: 18 }, () => null) : ranked
  const byCategory: DumbbellRow[] = data
    ? data.categories.map((c) => ({
        key: c.id,
        label: `${c.id} · ${CATEGORY_SHORT[c.id] ?? c.name}`,
        human: score(data.cells, filters, { category: c.id, voice: 'human' }).rate,
        tts: score(data.cells, filters, { category: c.id, voice: 'tts' }).rate,
      }))
    : Array.from({ length: 5 }, (_, i) => ({ key: String(i), label: ' ', human: 0.5, tts: 0.6 }))
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title="Leaderboard">
        {data && filters.voice === 'tts' && !Number.isFinite(gap) ? <Pill>TTS voice · human recordings pending</Pill> : null}
        <FilterMenu data={data} />
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-gap xl:grid-cols-[auto_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-gap">
          <TileRow>
            <MetricCard label={best ? `Top · ${best.model.name}` : 'Top model'} value={best ? pct(best.score.rate) : '00.0%'} loading={loading} />
            <MetricCard label={bestOpen ? `Top open · ${bestOpen.model.name}` : 'Top open model'} value={bestOpen ? pct(bestOpen.score.rate) : '00.0%'} loading={loading} />
          </TileRow>
          <Card inset="nest" className="w-full">
            <Table>
              <THead>
                <tr>
                  <TH align="right" width={36}>#</TH>
                  <TH>Model</TH>
                  {phone ? null : <TH>Weights</TH>}
                  <TH>Key phrase pass rate</TH>
                  {phone ? null : <TH align="right">TTS gain</TH>}
                  {phone ? null : <TH align="right">MER</TH>}
                  {phone ? null : <TH align="right">Cost / hour</TH>}
                </tr>
              </THead>
              <TBody>
                {rows.map((r, i) =>
                  r ? (
                    <TRow key={r.model.id} onActivate={() => navigate(`/models/${r.model.id}`)}>
                      <TD align="right" className="text-ink-muted">{r.rank}</TD>
                      <TD maxWidth={phone ? 128 : 260}>
                        {r.model.name}
                        {r.model.rows && r.model.rows < 2400 ? <span className="ml-1.5 text-small text-ink-muted">{r.model.rows.toLocaleString()} rows</span> : null}
                      </TD>
                      {phone ? null : (
                        <TD>
                          <AccessTag access={r.model.access} />
                        </TD>
                      )}
                      <TD>
                        <PassBar value={r.score.rate} width={phone ? 64 : 160} />
                      </TD>
                      {phone ? null : <TD align="right">{pts(r.tts - r.human)}</TD>}
                      {phone ? null : <TD align="right">{pct(r.score.mer)}</TD>}
                      {phone ? null : <TD align="right" className={r.model.costPerHour == null ? 'text-ink-muted' : undefined}>{money(r.model.costPerHour)}</TD>}
                    </TRow>
                  ) : (
                    <tr key={i} className="h-row">
                      <TD><Skeleton className="ml-auto h-3 w-4" /></TD>
                      <TD><Skeleton className="h-3 w-36" /></TD>
                      {phone ? null : <TD><Skeleton className="h-6 w-14" /></TD>}
                      <TD><Skeleton className="h-3" style={{ width: phone ? 116 : 212 }} /></TD>
                      {phone ? null : <TD><Skeleton className="ml-auto h-3 w-10" /></TD>}
                      {phone ? null : <TD><Skeleton className="ml-auto h-3 w-10" /></TD>}
                      {phone ? null : <TD><Skeleton className="ml-auto h-3 w-16" /></TD>}
                    </tr>
                  ),
                )}
              </TBody>
            </Table>
          </Card>
        </div>
        <Card className="grid gap-3 xl:sticky xl:top-16">
          <CardHeader
            title="Human voice vs TTS"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/human-vs-tts')}>
                By model
                <ArrowRight />
              </Button>
            }
          />
          <MetricCard className="max-w-[320px]" variant="hero" label="TTS over human voice" value={loading ? '+00.0 pts' : Number.isFinite(gap) ? `${pts(gap)} pts` : 'Awaiting'} fitTo="+00.0 pts" loading={loading} />
          <VoiceLegend />
          <div className="-mx-2.5">
            <Dumbbell rows={byCategory} labelWidth={phone ? 104 : 172} loading={loading} />
          </div>
        </Card>
      </div>
    </div>
  )
}
