import * as React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Table, TBody, TD, TH, THead, TRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useMediaQuery } from '@/lib/ad-hooks'
import { useStore } from '@/app/store'
import { CATEGORY_SHORT, CAT_IDS, DEFAULT_VOICES, LANG_IDS, LANG_SHORT, VOICE_IDS, VOICE_LABEL, expectedClips, money, pct, rank, score, voiceCoverage, type Compare, type Scope, type Voice } from '@/app/results'
import { ModelBars, type BarDatum, type BarSeries } from '@/app/ModelBars'
import { FilterPanel, FiltersButton } from '@/app/filters'
import { AccessTag, TextTabs } from '@/app/ui'
import { About } from '@/app/About'

const PALETTE = ['var(--cs-s1)', 'var(--cs-s2)', 'var(--cs-s3)', 'var(--cs-s4)', 'var(--cs-s5)']

const COMPARE_OPTIONS: { value: Compare; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'voice', label: 'Voice' },
  { value: 'lang', label: 'Language' },
  { value: 'category', label: 'Sentence type' },
  { value: 'hint', label: 'Hint' },
]

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  )
}

export function Leaderboard() {
  const { data, filters, setFilters } = useStore()
  const navigate = useNavigate()
  const { search } = useLocation()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const wide = useMediaQuery('(min-width: 1100px)')
  const ranked = React.useMemo(() => (data ? rank(data, filters) : []), [data, filters])
  const allSeries = React.useMemo<(BarSeries & { scope: Scope })[] | null>(() => {
    const c = filters.compare
    if (c === 'none') return null
    const pick = <T,>(sel: T[], all: readonly T[]) => (sel.length ? sel : [...all])
    if (c === 'voice') {
      const sel = filters.voices.length === DEFAULT_VOICES.length && filters.voices.every((v) => DEFAULT_VOICES.includes(v)) ? [] : filters.voices
      return pick(sel, VOICE_IDS).map((v, i) => ({ key: v, label: VOICE_LABEL[v], color: PALETTE[i], scope: { voice: v } }))
    }
    if (c === 'lang') return pick(filters.langs, LANG_IDS).map((l, i) => ({ key: l, label: data?.languages.find((x) => x.id === l)?.name ?? LANG_SHORT[l], color: PALETTE[i], scope: { lang: l } }))
    if (c === 'category') return pick(filters.cats, CAT_IDS).map((k, i) => ({ key: k, label: `${k} ${CATEGORY_SHORT[k]}`, color: PALETTE[i], scope: { category: k } }))
    return pick(filters.hints, [false, true]).map((h, i) => ({ key: String(h), label: h ? 'Hint given' : 'No hint', color: PALETTE[i], scope: { hint: h } }))
  }, [filters, data])
  const series = React.useMemo(() => {
    if (!allSeries || !data) return allSeries
    const live = allSeries.filter((s) => score(data.cells, filters, s.scope).n > 0)
    return live.length ? live.map((s, i) => ({ ...s, color: PALETTE[i] })) : null
  }, [allSeries, data, filters])
  const missing = allSeries && series ? allSeries.filter((s) => !series.some((x) => x.key === s.key)) : []
  const bars = React.useMemo<BarDatum[]>(
    () =>
      data
        ? ranked.map((r) => ({
            model: r.model,
            total: r.score,
            parts: series ? series.map((s) => score(data.cells, filters, { model: r.model.id, ...s.scope })) : [],
          }))
        : [],
    [data, ranked, series, filters],
  )
  const loading = !data
  const skeleton: BarDatum[] = React.useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        model: { id: String(i), name: '', vendor: '', access: 'closed', costPerHour: null },
        total: { rate: NaN, mer: NaN, n: 0, pass: 0, lo: NaN, hi: NaN },
        parts: [],
      })),
    [],
  )
  const hasPartial = ranked.some((r) => r.rank === 0)
  const open = (id: string) => navigate({ pathname: `/models/${id}`, search })
  const scoringLabel = filters.scoring === 'strict' ? 'strict' : filters.scoring === 'lenient' ? 'lenient' : 'adjudicated'
  const shownVoices: Voice[] = filters.compare === 'voice' ? ((series ?? []).map((s) => s.key) as Voice[]) : filters.voices.length ? filters.voices : VOICE_IDS
  const oa = shownVoices.includes('tts-openai') ? voiceCoverage(data, 'tts-openai') : null
  const oaInfo = data?.voices?.find((v) => v.id === 'tts-openai')
  const legend = series ?? [
    { label: 'Closed', color: 'var(--cs-closed)' },
    { label: 'Open weights', color: 'var(--cs-open)' },
  ]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:min-h-[calc(100dvh-56px)] min-[1100px]:grid-cols-[minmax(0,1fr)_300px]">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6 py-6 min-[1100px]:pr-8">
        {wide ? null : <div className="flex justify-end"><FiltersButton /></div>}
        <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[12px] text-ink-muted">Compare by</span>
              <TextTabs aria-label="Compare by" value={filters.compare} onValueChange={(compare) => setFilters({ ...filters, compare })} options={COMPARE_OPTIONS} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Legend items={legend} />
              {missing.length ? <span className="text-[12px] text-ink-muted">No rows yet: {missing.map((m) => m.label).join(', ')}</span> : null}
            </div>
          </div>
          {oa && oa.partial ? (
            <p className="text-[12px] text-ink-muted">
              OpenAI voice still running: {oa.clips.toLocaleString()} of {oa.full.toLocaleString()} no-hint clips graded so far, {oa.done} of {oa.models} models on it complete. Hover a bar for its row count.
            </p>
          ) : null}
          {data && !bars.length ? (
            <div className="grid h-[360px] place-items-center rounded-card border border-dashed border-line text-[13px] text-ink-muted">No graded rows match these filters</div>
          ) : (
            <ModelBars data={loading ? skeleton : bars} series={series} height={phone ? 300 : 420} scoring={scoringLabel} loading={loading} onOpen={(m) => open(m.id)} />
          )}
        </section>
        <section className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-line pt-5">
          <h2 className="text-[15px] font-medium text-ink">Ranking</h2>
          <div className="-mx-2.5 overflow-x-auto">
            <Table>
              <THead>
                <tr>
                  <TH align="right" width={36}>#</TH>
                  <TH>Model</TH>
                  {phone ? null : <TH>Weights</TH>}
                  <TH align="right">Accuracy</TH>
                  {phone ? null : <TH align="right">95% CI</TH>}
                  {phone ? null : <TH align="right">Rows</TH>}
                  {phone ? null : <TH align="right">Mixed error</TH>}
                  {phone ? null : <TH align="right">Cost / hour</TH>}
                </tr>
              </THead>
              <TBody>
                {loading
                  ? Array.from({ length: 8 }, (_, i) => (
                      <tr key={i} className="h-row">
                        <TD><Skeleton className="ml-auto h-3 w-4" /></TD>
                        <TD><Skeleton className="h-3 w-36" /></TD>
                        <TD><Skeleton className="ml-auto h-3 w-12" /></TD>
                      </tr>
                    ))
                  : ranked.map((r) => (
                      <TRow key={r.model.id} onActivate={() => open(r.model.id)}>
                        <TD align="right" className="text-ink-muted">{r.rank || '–'}</TD>
                        <TD maxWidth={phone ? 180 : 280}>
                          <span className="inline-flex items-center gap-2">
                            <span className="size-2 shrink-0 rounded-full" style={{ background: r.model.access === 'open' ? 'var(--cs-open)' : 'var(--cs-closed)' }} />
                            {r.model.name}
                            {r.model.note ? <span className="whitespace-nowrap text-[11.5px] text-ink-muted">{phone ? `${(r.model.clips ?? 0).toLocaleString()} clips` : r.model.note}</span> : null}
                            {oa && oaInfo && filters.compare !== 'voice' && (r.model.voiceClips?.['tts-openai'] ?? 0) < expectedClips(r.model, oaInfo) ? (
                              <span className="whitespace-nowrap text-[11.5px] text-ink-muted">
                                OpenAI {(r.model.voiceClips?.['tts-openai'] ?? 0).toLocaleString()}/{expectedClips(r.model, oaInfo).toLocaleString()}
                              </span>
                            ) : null}
                          </span>
                        </TD>
                        {phone ? null : (
                          <TD>
                            <AccessTag access={r.model.access} />
                          </TD>
                        )}
                        <TD align="right" className="font-medium">{pct(r.score.rate)}</TD>
                        {phone ? null : (
                          <TD align="right" className="text-ink-muted">
                            {(r.score.lo * 100).toFixed(1)}–{(r.score.hi * 100).toFixed(1)}
                          </TD>
                        )}
                        {phone ? null : <TD align="right" className="text-ink-muted">{r.score.n.toLocaleString()}</TD>}
                        {phone ? null : <TD align="right">{pct(r.score.mer)}</TD>}
                        {phone ? null : <TD align="right" className={r.model.costPerHour == null ? 'text-ink-muted' : undefined}>{money(r.model.costPerHour, r.model)}</TD>}
                      </TRow>
                    ))}
              </TBody>
            </Table>
          </div>
          {hasPartial ? (
            <p className="text-[12px] text-ink-muted">Models with a coverage note ran on fewer clips than the full 1,250, so they are listed after the ranked models and not given a rank.</p>
          ) : null}
        </section>
        <About />
      </div>
      {wide ? (
        <aside className="border-l border-line">
          <div className="sticky top-14 max-h-[calc(100dvh-56px)] overflow-y-auto py-6 pl-6">
            <FilterPanel />
          </div>
        </aside>
      ) : null}
    </div>
  )
}
