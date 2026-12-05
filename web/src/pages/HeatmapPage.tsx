import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'react-feather'
import { cn } from '@/lib/ad'
import { useMediaQuery } from '@/lib/ad-hooks'
import { Skeleton } from '@/components/ui/skeleton'
import { useStore } from '@/app/store'
import { FiltersButton, filterSummary } from '@/app/filters'
import { CATEGORY_SHORT, CAT_IDS, LANG_IDS, LANG_SHORT, hasAdjudicated, pct, rank, score, type Filters, type Results, type Scope, type Score } from '@/app/results'
import { Heatmap, TextTabs, heatColor } from '@/app/ui'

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

type Layout = 'lang' | 'cat' | 'both'
type Col = { key: string; lang?: string; cat?: string; label: string; group?: string }
type RowSpec = { key: string; model?: string; label: string }
type Tip = { row: RowSpec; col: Col; rect: DOMRect; touch: boolean }

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'lang', label: 'Language' },
  { value: 'cat', label: 'Sentence type' },
  { value: 'both', label: 'Language × type' },
]

const ALL_COL: Col = { key: 'all', label: 'All' }

const SCORING_LABEL = { strict: 'Strict', lenient: 'Lenient', adjudicated: 'Adjudicated' } as const

function readLayout(): Layout {
  try {
    const v = localStorage.getItem('cs-heat-layout')
    return v === 'cat' || v === 'both' ? v : 'lang'
  } catch {
    return 'lang'
  }
}

function scopeOf(row: RowSpec, col: Col): Scope {
  return { model: row.model, lang: col.lang, category: col.cat }
}

function TipCard({ tip, data, filters, onOpen }: { tip: Tip; data: Results; filters: Filters; onOpen: () => void }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState({ w: 280, h: 230 })
  React.useLayoutEffect(() => {
    const el = ref.current
    if (el) setSize((s) => (s.w === el.offsetWidth && s.h === el.offsetHeight ? s : { w: el.offsetWidth, h: el.offsetHeight }))
  }, [tip])
  const scope = scopeOf(tip.row, tip.col)
  const main = score(data.cells, filters, scope)
  const modes = (['strict', 'lenient', ...(hasAdjudicated(data) ? ['adjudicated' as const] : [])] as const).map((m) => ({ m, s: score(data.cells, { ...filters, scoring: m }, scope) }))
  const vw = window.innerWidth
  const left = Math.min(Math.max(8, tip.rect.left + tip.rect.width / 2 - size.w / 2), vw - size.w - 8)
  const above = tip.rect.top - size.h - 10 > 64
  const top = above ? tip.rect.top - size.h - 8 : tip.rect.bottom + 8
  const lang = tip.col.lang ? LANG_SHORT[tip.col.lang] : filters.langs.length ? filters.langs.map((l) => LANG_SHORT[l]).join(', ') : 'All languages'
  const cat = tip.col.cat ? `${tip.col.cat} · ${CATEGORY_SHORT[tip.col.cat]}` : filters.cats.length ? filters.cats.join(', ') : 'All sentence types'
  return (
    <div
      ref={ref}
      role="tooltip"
      className={cn('fixed z-50 grid w-[280px] gap-2.5 rounded-item bg-pop px-3.5 py-3 text-small shadow-raised', tip.touch ? 'pointer-events-auto' : 'pointer-events-none')}
      style={{ left, top }}
    >
      <div className="grid gap-0.5">
        <span className="text-body font-medium text-ink">{tip.row.label}</span>
        <span className="text-ink-muted">
          {lang} · {cat}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[22px] font-medium tabular-nums leading-none text-ink">{pct(main.rate)}</span>
        <span className="text-ink-muted">{SCORING_LABEL[filters.scoring]} accuracy</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-line pt-2 tabular-nums">
        <span className="text-ink-muted">Rows</span>
        <span className="text-right text-ink">{main.n.toLocaleString()}</span>
        <span className="text-ink-muted">95% CI</span>
        <span className="text-right text-ink">{main.n ? `${(main.lo * 100).toFixed(1)}–${(main.hi * 100).toFixed(1)}%` : '–'}</span>
        {modes.map(({ m, s }) => (
          <React.Fragment key={m}>
            <span className={cn(m === filters.scoring ? 'text-ink' : 'text-ink-muted')}>{SCORING_LABEL[m]}</span>
            <span className={cn('text-right', m === filters.scoring ? 'font-medium text-ink' : 'text-ink')}>{pct(s.rate)}</span>
          </React.Fragment>
        ))}
      </div>
      {tip.touch ? (
        <button type="button" onClick={onOpen} className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-control bg-fill-strong text-[12.5px] text-ink [&_svg]:size-3.5">
          Open in Explorer
          <ArrowRight />
        </button>
      ) : (
        <span className="text-ink-muted">Click to open these clips in Explorer</span>
      )}
    </div>
  )
}

function Legend() {
  const stops = [0.2, 0.4, 0.6, 0.8, 1]
  return (
    <div className="flex items-center gap-2 text-[12px] text-ink-muted">
      <span>Accuracy</span>
      <span className="flex overflow-hidden rounded-small">
        {stops.map((v) => (
          <span key={v} className="h-3 w-7" style={{ background: heatColor(v).background }} />
        ))}
      </span>
      <span className="tabular-nums">≤20% to 100%</span>
    </div>
  )
}

export function HeatmapPage() {
  const { data, filters } = useStore()
  const navigate = useNavigate()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const [layout, setLayoutState] = React.useState<Layout>(readLayout)
  const [tip, setTip] = React.useState<Tip | null>(null)
  const touchRef = React.useRef(false)
  const setLayout = (l: Layout) => {
    setLayoutState(l)
    setTip(null)
    try {
      localStorage.setItem('cs-heat-layout', l)
    } catch {
      return
    }
  }
  const langs = React.useMemo(() => (filters.langs.length ? LANG_IDS.filter((l) => filters.langs.includes(l)) : LANG_IDS), [filters.langs])
  const cats = React.useMemo(() => (filters.cats.length ? CAT_IDS.filter((c) => filters.cats.includes(c)) : CAT_IDS), [filters.cats])
  const cols = React.useMemo<Col[]>(() => {
    if (layout === 'lang') return langs.map((l) => ({ key: l, lang: l, label: phone ? l.toUpperCase() : LANG_SHORT[l] }))
    if (layout === 'cat') return cats.map((c) => ({ key: c, cat: c, label: phone ? c : `${c} ${CATEGORY_SHORT[c]}` }))
    return langs.flatMap((l) => cats.map((c) => ({ key: `${l}-${c}`, lang: l, cat: c, label: c, group: LANG_SHORT[l] })))
  }, [layout, langs, cats, phone])
  const rows = React.useMemo<RowSpec[]>(() => (data ? [...rank(data, filters).map((r) => ({ key: r.model.id, model: r.model.id, label: r.model.name })), { key: 'all', label: 'All models' }] : []), [data, filters])
  const grid = React.useMemo(() => {
    if (!data) return new Map<string, Score>()
    const m = new Map<string, Score>()
    for (const r of rows) for (const c of [...cols, ALL_COL]) m.set(`${r.key}|${c.key}`, score(data.cells, filters, scopeOf(r, c)))
    return m
  }, [data, filters, rows, cols])
  React.useEffect(() => {
    if (!tip) return
    const close = () => setTip(null)
    window.addEventListener('scroll', close, { passive: true })
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [tip])
  React.useEffect(() => {
    if (!tip?.touch) return
    const close = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (!t.closest('[role="tooltip"]') && !t.closest('[data-heat-cell]')) setTip(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [tip])
  const open = (row: RowSpec, col: Col) => {
    const q = new URLSearchParams()
    if (col.lang) q.set('lang', col.lang)
    else if (filters.langs.length === 1) q.set('lang', filters.langs[0])
    if (col.cat) q.set('cat', col.cat)
    else if (filters.cats.length === 1) q.set('cat', filters.cats[0])
    if (row.model) q.set('model', row.model)
    if (filters.scoring === 'adjudicated') q.set('score', 'adjudicated')
    if (filters.voices.length === 1 && filters.voices[0] === 'tts-openai') q.set('voice', 'openai')
    if (filters.hints.length === 1 && filters.hints[0]) q.set('hint', 'on')
    navigate({ pathname: '/explorer', search: q.toString() })
  }
  const allCols = [...cols, ALL_COL]
  const labelW = phone ? 132 : layout === 'both' ? 200 : 240
  const minCell = layout === 'both' ? 40 : phone ? 56 : 72
  const template = `${labelW}px repeat(${cols.length}, minmax(${minCell}px, 1fr)) minmax(${minCell}px, 1fr)`
  const minWidth = labelW + allCols.length * (minCell + 3) + 12
  const cellH = layout === 'both' ? 'h-9' : 'h-11'
  const groups = layout === 'both' ? langs : []
  const cellProps = (row: RowSpec, col: Col) => ({
    'data-heat-cell': '',
    onPointerDown: (e: React.PointerEvent) => {
      touchRef.current = e.pointerType !== 'mouse'
    },
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      if (!touchRef.current) setTip({ row, col, rect: e.currentTarget.getBoundingClientRect(), touch: false })
    },
    onMouseLeave: () => {
      if (!touchRef.current) setTip(null)
    },
    onFocus: (e: React.FocusEvent<HTMLElement>) => {
      if (!touchRef.current) setTip({ row, col, rect: e.currentTarget.getBoundingClientRect(), touch: false })
    },
    onBlur: () => {
      if (!touchRef.current) setTip(null)
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null)
    },
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      if (touchRef.current) {
        const same = tip && tip.row.key === row.key && tip.col.key === col.key
        setTip(same ? null : { row, col, rect: e.currentTarget.getBoundingClientRect(), touch: true })
      } else open(row, col)
    },
  })
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-5 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-[22px] font-medium leading-tight tracking-[-0.01em] text-ink md:text-[26px]">Heatmap</h1>
          <p className="max-w-[720px] text-[13px] text-ink-muted">Key-phrase accuracy for every model, split by language and sentence type ({SCORING_LABEL[filters.scoring].toLowerCase()} scoring). Hover or tap a cell for its interval and scoring breakdown.</p>
        </div>
        <FiltersButton />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-[12px] text-ink-muted">Columns</span>
          <TextTabs aria-label="Columns" value={layout} onValueChange={setLayout} options={LAYOUTS} />
        </div>
        <Legend />
      </div>
      <p className="-mt-2 text-[12px] text-ink-muted">{data ? filterSummary(filters, (id) => LANG_SHORT[id] ?? id) : ' '}</p>
      <div className="overflow-x-auto overscroll-x-contain rounded-card border border-line bg-surface p-1.5 md:p-2">
        <div className="grid gap-[3px]" style={{ gridTemplateColumns: template, minWidth }}>
          {groups.length ? (
            <>
              <span className="sticky left-0 z-10 bg-surface" />
              {groups.map((g) => (
                <span key={g} className="flex h-7 items-end justify-center border-b border-line pb-1 text-[12px] font-medium text-ink" style={{ gridColumn: `span ${cats.length}` }}>
                  {LANG_SHORT[g]}
                </span>
              ))}
              <span />
            </>
          ) : null}
          <span className="sticky left-0 z-10 bg-surface" />
          {allCols.map((c) => (
            <span key={c.key} title={c.cat ? CATEGORY_SHORT[c.cat] : undefined} className={cn('flex h-8 items-center justify-center truncate px-1 text-center text-[12px] text-ink-muted', c.key === 'all' && 'font-medium text-ink')}>
              {c.label}
            </span>
          ))}
          {!data
            ? Array.from({ length: 10 }, (_, i) => (
                <React.Fragment key={i}>
                  <span className="sticky left-0 z-10 flex h-11 items-center bg-surface pr-3">
                    <Skeleton className="h-3 w-32" />
                  </span>
                  {allCols.map((c) => (
                    <span key={c.key} className={cn(cellH, 'animate-ad-pulse rounded-item bg-fill')} />
                  ))}
                </React.Fragment>
              ))
            : rows.map((r) => (
                <React.Fragment key={r.key}>
                  <span className={cn('sticky left-0 z-10 flex items-center truncate bg-surface pr-3 text-[13px]', cellH, r.key === 'all' ? 'font-medium text-ink' : 'text-ink')}>
                    <span className="truncate">{r.label}</span>
                  </span>
                  {allCols.map((c) => {
                    const v = grid.get(`${r.key}|${c.key}`)
                    const rate = v && v.n ? v.rate : NaN
                    const on = tip && tip.row.key === r.key && tip.col.key === c.key
                    return (
                      <button
                        key={c.key}
                        type="button"
                        aria-label={`${r.label}, ${c.group ? `${c.group} ` : ''}${c.label}: ${pct(rate)}`}
                        {...cellProps(r, c)}
                        className={cn(
                          'grid cursor-pointer place-items-center rounded-item text-[12.5px] font-medium tabular-nums outline-none transition-[box-shadow] touch-manipulation',
                          cellH,
                          on ? 'ring-2 ring-ink ring-offset-1 ring-offset-surface' : 'focus-visible:ring-2 focus-visible:ring-ink',
                          r.key === 'all' && 'mt-1',
                          c.key === 'all' && 'ml-1',
                        )}
                        style={heatColor(rate)}
                      >
                        {Number.isFinite(rate) ? `${Math.round(rate * 100)}` : '–'}
                      </button>
                    )
                  })}
                </React.Fragment>
              ))}
        </div>
      </div>
      <p className="text-[12px] text-ink-muted">Cells show accuracy in percent. Models with a coverage note ran on fewer clips; their cells use the rows they have.</p>
      {tip && data ? <TipCard tip={tip} data={data} filters={filters} onOpen={() => open(tip.row, tip.col)} /> : null}
    </div>
  )
}
