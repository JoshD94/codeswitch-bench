import * as React from 'react'
import { cn } from '@/lib/ad'
import { useElementWidth } from '@/lib/ad-hooks'
import { pct, type Model, type Score } from './results'

export interface BarSeries {
  key: string
  label: string
  color: string
}

export interface BarDatum {
  model: Model
  total: Score
  parts: Score[]
}

const TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1]
const AXIS = 36
const PAD = 14

function fmt(v: number) {
  return Number.isFinite(v) ? (v * 100).toFixed(1) : '–'
}

function Tip({ d, series, scoring }: { d: BarDatum; series: BarSeries[] | null; scoring: string }) {
  return (
    <div className="grid min-w-52 gap-2 text-small">
      <div className="grid gap-0.5">
        <span className="text-body font-medium text-ink">{d.model.name}</span>
        <span className="text-ink-muted">
          {d.model.vendor} · {d.model.access === 'open' ? 'Open weights' : 'Closed'}
        </span>
        {d.model.note ? <span className="text-ink-muted">{d.model.note}, not ranked</span> : null}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        <span className="text-ink-muted">Accuracy ({scoring})</span>
        <span className="text-right font-medium text-ink">{pct(d.total.rate)}</span>
        <span className="text-ink-muted">95% CI</span>
        <span className="text-right text-ink">
          {fmt(d.total.lo)}–{fmt(d.total.hi)}
        </span>
        <span className="text-ink-muted">Rows</span>
        <span className="text-right text-ink">{d.total.n.toLocaleString()}</span>
        <span className="text-ink-muted">Mixed error rate</span>
        <span className="text-right text-ink">{pct(d.total.mer)}</span>
      </div>
      {series ? (
        <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-2 gap-y-1 border-t border-line pt-2 tabular-nums">
          {series.map((s, i) => (
            <React.Fragment key={s.key}>
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              <span className="text-ink-muted">{s.label}</span>
              <span className="text-right font-medium text-ink">{pct(d.parts[i]?.rate)}</span>
              <span className="text-right text-ink-muted">n {d.parts[i]?.n.toLocaleString() ?? 0}</span>
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function ModelBars({
  data,
  series,
  height = 420,
  scoring,
  onOpen,
  loading,
}: {
  data: BarDatum[]
  series: BarSeries[] | null
  height?: number
  scoring: string
  onOpen?: (m: Model) => void
  loading?: boolean
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = React.useState<number | null>(null)
  const [sx, setSx] = React.useState(0)
  const k = series?.length ?? 1
  const count = Math.max(1, data.length)
  const minSlot = series ? Math.max(68, k * 12 + 16) : 64
  const avail = Math.max(0, width - AXIS)
  const plotW = Math.max(avail, count * minSlot)
  const slot = plotW / count
  const barW = series ? Math.min(20, (slot * 0.78) / k) : Math.min(46, slot * 0.56)
  const labelH = 52
  const shown = hover != null && data[hover] ? data[hover] : null
  const tipLeft = hover != null ? AXIS + (hover + 0.5) * slot - sx : 0
  const tipSide = tipLeft > width / 2 ? 'left' : 'right'
  return (
    <div ref={ref} className="relative w-full">
      <div className="overflow-x-auto overflow-y-hidden pb-1" onPointerLeave={() => setHover(null)} onScroll={(e) => setSx(e.currentTarget.scrollLeft)}>
        <div className="relative" style={{ width: AXIS + plotW, height: PAD + height + labelH }}>
          {TICKS.map((t) => (
            <div key={t} className="pointer-events-none absolute left-0 right-0 flex items-center" style={{ top: PAD + height - t * height, transform: 'translateY(-50%)' }}>
              <span className="w-[28px] text-right text-[11px] tabular-nums text-ink-muted">{t * 100}</span>
              <span className={cn('ml-2 h-0 flex-1 border-t', t === 0 ? 'border-solid border-fill-strong' : 'border-dotted border-fill-strong')} />
            </div>
          ))}
          <div className="absolute" style={{ top: PAD, left: AXIS, width: plotW, height }}>
            {data.map((d, i) => {
              const parts = series ? d.parts : [d.total]
              const on = hover === i
              return (
                <button
                  key={d.model.id}
                  type="button"
                  aria-label={`${d.model.name} ${pct(d.total.rate)}`}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => onOpen?.(d.model)}
                  className={cn('absolute top-0 flex h-full cursor-pointer items-end justify-center rounded-t-item transition-colors duration-150', on ? 'bg-fill/70' : 'bg-transparent')}
                  style={{ left: i * slot, width: slot, gap: series ? 2 : 0 }}
                >
                  {parts.map((p, j) => {
                    const v = Number.isFinite(p.rate) ? p.rate : 0
                    const color = series ? series[j].color : d.model.access === 'open' ? 'var(--cs-open)' : 'var(--cs-closed)'
                    const lo = Number.isFinite(p.lo) ? p.lo : v
                    const hi = Number.isFinite(p.hi) ? p.hi : v
                    return (
                      <span key={j} className="relative block h-full" style={{ width: barW }}>
                        {!series && !loading && Number.isFinite(p.rate) ? (
                          <span
                            className="absolute left-1/2 w-px -translate-x-1/2 bg-ink-muted/70 transition-[bottom,height] duration-500 ease-ad"
                            style={{ bottom: `${lo * 100}%`, height: `${(hi - lo) * 100}%` }}
                          />
                        ) : null}
                        <span
                          className={cn('absolute bottom-0 left-0 right-0 rounded-t-small transition-[height,opacity] duration-500 ease-ad', loading && 'animate-ad-pulse')}
                          style={{
                            height: loading ? `${30 + ((i * 37) % 50)}%` : `${v * 100}%`,
                            background: loading ? 'var(--ad-fill-strong)' : color,
                            opacity: hover == null || on ? 1 : 0.6,
                          }}
                        />
                        {!loading && Number.isFinite(p.rate) && (!series || barW >= 16) ? (
                          <span
                            className={cn(
                              'absolute left-1/2 -translate-x-1/2 whitespace-nowrap tabular-nums text-ink transition-[bottom] duration-500 ease-ad',
                              series ? 'text-[10px] text-ink-muted' : 'text-[12px] font-medium',
                            )}
                            style={{ bottom: `calc(${(series ? v : Math.max(v, hi)) * 100}% + 4px)` }}
                          >
                            {series ? Math.round(v * 100) : fmt(v)}
                          </span>
                        ) : null}
                      </span>
                    )
                  })}
                </button>
              )
            })}
          </div>
          <div className="absolute" style={{ left: AXIS, top: PAD + height + 8, width: plotW }}>
            {data.map((d, i) => (
              <span
                key={d.model.id}
                className={cn(
                  'absolute text-[11.5px] leading-tight transition-colors',
                  hover === i ? 'text-ink' : 'text-ink-muted',
                  'line-clamp-3 px-1 text-center',
                )}
                style={{ left: i * slot, width: slot }}
              >
                {loading ? '' : d.model.note ? `${d.model.name} (${(d.model.clips ?? 0).toLocaleString()} clips)` : d.model.name}
              </span>
            ))}
          </div>
        </div>
      </div>
      {shown && !loading ? (
        <div
          className="pointer-events-none absolute z-20 rounded-item bg-pop px-3 py-2.5 shadow-raised"
          style={{ top: 12, left: tipSide === 'right' ? Math.min(tipLeft + slot / 2 + 8, width - 240) : undefined, right: tipSide === 'left' ? Math.max(8, width - tipLeft + slot / 2 + 8) : undefined }}
        >
          <Tip d={shown} series={series} scoring={scoring} />
        </div>
      ) : null}
    </div>
  )
}
