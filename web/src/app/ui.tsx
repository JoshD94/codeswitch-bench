import * as React from 'react'
import { cn } from '@/lib/ad'
import { useMediaQuery } from '@/lib/ad-hooks'
import { FilterButton, FilterChecks, FilterPick } from '@/components/ui/filter-button'
import { Pill } from '@/components/ui/status'
import { Tooltip } from '@/components/ui/tooltip'
import { Skeleton } from '@/components/ui/skeleton'
import { filterCount, pct, pts, type Access, type Filters, type Results, type Scoring, type VoiceFilter } from './results'
import { useStore } from './store'

export function PageHeader({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-control items-center justify-between gap-3">
      <h1 className="min-w-0 truncate text-heading font-semibold text-ink">{title}</h1>
      {children ? <div className="flex shrink-0 items-center gap-2">{children}</div> : null}
    </div>
  )
}

export function FilterMenu({ voice = true, data }: { voice?: boolean; data: Results | null }) {
  const { filters, defaults, setFilters } = useStore()
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch })
  const count = filterCount(voice ? filters : { ...filters, voice: defaults.voice }, defaults)
  return (
    <FilterButton
      count={count}
      onClear={() => setFilters(voice ? defaults : { ...defaults, voice: filters.voice })}
    >
      <FilterChecks
        label="Language"
        value={filters.langs}
        onValueChange={(langs) => set({ langs })}
        options={(data?.languages ?? []).map((l) => ({ value: l.id, label: l.name }))}
      />
      <FilterChecks
        label="Category"
        value={filters.cats}
        onValueChange={(cats) => set({ cats })}
        options={(data?.categories ?? []).map((c) => ({ value: c.id, label: c.id }))}
      />
      {voice ? (
        <FilterPick<VoiceFilter>
          label="Voice"
          value={filters.voice}
          onValueChange={(v) => set({ voice: v })}
          options={[
            { value: 'human', label: 'Human' },
            { value: 'tts', label: 'TTS' },
            { value: 'both', label: 'Both' },
          ]}
        />
      ) : null}
      <FilterPick<'off' | 'on'>
        label="Language hint"
        value={filters.hint ? 'on' : 'off'}
        onValueChange={(v) => set({ hint: v === 'on' })}
        options={[
          { value: 'off', label: 'No hint' },
          { value: 'on', label: 'With hint' },
        ]}
      />
      <FilterPick<Scoring>
        label="Scoring"
        value={filters.scoring}
        onValueChange={(v) => set({ scoring: v })}
        options={[
          { value: 'strict', label: 'Strict' },
          { value: 'lenient', label: 'Lenient' },
        ]}
      />
    </FilterButton>
  )
}

export function TileRow({ children }: { children: React.ReactNode }) {
  return <div className="-mx-4 flex gap-gap overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">{children}</div>
}

export function AccessTag({ access }: { access: Access }) {
  return (
    <Pill tone="neutral" className="min-w-14 justify-center">
      {access === 'open' ? 'Open' : 'Closed'}
    </Pill>
  )
}

export function PassDot({ pass, className }: { pass: boolean; className?: string }) {
  return (
    <span
      aria-label={pass ? 'Pass' : 'Fail'}
      className={cn('inline-block size-2 shrink-0 rounded-full', pass ? 'bg-success' : 'bg-danger', className)}
    />
  )
}

export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const parts = React.useMemo(() => {
    const found = terms
      .filter(Boolean)
      .map((t) => {
        const i = text.toLowerCase().indexOf(t.toLowerCase())
        return i >= 0 ? { start: i, end: i + t.length } : null
      })
      .filter((x): x is { start: number; end: number } => !!x)
      .sort((a, b) => a.start - b.start || b.end - a.end)
    const merged: { start: number; end: number }[] = []
    for (const f of found) {
      const last = merged[merged.length - 1]
      if (last && f.start < last.end) last.end = Math.max(last.end, f.end)
      else merged.push({ ...f })
    }
    const out: { text: string; mark: boolean }[] = []
    let at = 0
    for (const m of merged) {
      if (m.start > at) out.push({ text: text.slice(at, m.start), mark: false })
      out.push({ text: text.slice(m.start, m.end), mark: true })
      at = m.end
    }
    if (at < text.length) out.push({ text: text.slice(at), mark: false })
    return out
  }, [text, terms])
  return (
    <>
      {parts.map((p, i) =>
        p.mark ? (
          <mark key={i} className="rounded-small bg-brand-soft px-0.5 text-brand-soft-ink">
            {p.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{p.text}</React.Fragment>
        ),
      )}
    </>
  )
}

export function PassBar({ value, width = 120 }: { value: number; width?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="h-1.5 rounded-small bg-fill" style={{ width }}>
        <span className="block h-full rounded-small bg-chart-2" style={{ width: `${Math.max(0, value) * 100}%` }} />
      </span>
      <span className="w-12 text-right tabular-nums text-ink">{pct(value)}</span>
    </span>
  )
}

export function VoiceLegend({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3 text-small text-ink-muted', className)}>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-chart-1" />
        Human
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-chart-3" />
        TTS
      </span>
    </span>
  )
}

export interface DumbbellRow {
  key: string
  label: React.ReactNode
  human: number
  tts: number
  onClick?: () => void
}

const TICKS = [0, 0.25, 0.5, 0.75, 1]

export function Dumbbell({ rows, labelWidth = 180, loading }: { rows: DumbbellRow[]; labelWidth?: number; loading?: boolean }) {
  const narrow = useMediaQuery('(max-width: 767.98px)')
  const ticks = narrow ? [0, 0.5, 1] : TICKS
  const cols = `minmax(0,${labelWidth}px) minmax(0,1fr) 56px`
  return (
    <div className="grid gap-px">
      {rows.map((r) => {
        const waiting = !Number.isFinite(r.human)
        const lo = waiting ? r.tts : Math.min(r.human, r.tts)
        const hi = waiting ? r.tts : Math.max(r.human, r.tts)
        const Row = r.onClick ? 'button' : 'div'
        return (
          <Row
            key={r.key}
            type={r.onClick ? 'button' : undefined}
            onClick={r.onClick}
            className={cn(
              'grid h-row w-full items-center gap-3 rounded-item px-2.5 text-left text-body',
              r.onClick && 'cursor-pointer hover:bg-fill focus-visible:bg-fill',
            )}
            style={{ gridTemplateColumns: cols }}
          >
            <span className="truncate text-ink">{r.label}</span>
            <span className="relative h-full">
              {loading ? (
                <Skeleton className="absolute top-1/2 h-2 w-3/5 -translate-y-1/2" />
              ) : (
                <>
                  <span
                    className="absolute top-1/2 h-1 -translate-y-1/2 rounded-small bg-fill-strong"
                    style={{ left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }}
                  />
                  {waiting ? null : (
                    <Tooltip content={`Human ${pct(r.human)}`}>
                      <span
                        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-1 shadow-thumb"
                        style={{ left: `${r.human * 100}%` }}
                      />
                    </Tooltip>
                  )}
                  <Tooltip content={`TTS ${pct(r.tts)}`}>
                    <span
                      className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-3 shadow-thumb"
                      style={{ left: `${r.tts * 100}%` }}
                    />
                  </Tooltip>
                </>
              )}
            </span>
            <span className={cn('text-right tabular-nums text-ink', loading && 'text-transparent')}>{waiting && !loading ? 'Awaiting' : pts(r.tts - r.human)}</span>
          </Row>
        )
      })}
      <div className="grid items-center gap-3 px-2.5 pt-1 text-small text-ink-muted" style={{ gridTemplateColumns: cols }}>
        <span />
        <span className="relative h-4">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute tabular-nums"
              style={{ left: `${t * 100}%`, transform: t === 0 ? 'none' : t === 1 ? 'translateX(-100%)' : 'translateX(-50%)' }}
            >
              {t * 100}%
            </span>
          ))}
        </span>
        <span className="text-right">pts</span>
      </div>
    </div>
  )
}

export function heatColor(v: number) {
  if (!Number.isFinite(v)) return { background: 'var(--ad-fill)', color: 'var(--ad-ink-muted)' }
  const k = Math.round(Math.min(1, Math.max(0, (v - 0.2) / 0.8)) * 100)
  return {
    background: `color-mix(in oklab, var(--ad-brand) ${k}%, var(--ad-fill))`,
    color: k > 55 ? '#ffffff' : 'var(--ad-ink)',
  }
}

export function gapColor(v: number) {
  if (!Number.isFinite(v)) return { background: 'var(--ad-fill)', color: 'var(--ad-ink-muted)' }
  const k = Math.round(Math.min(1, Math.max(0, v / 0.3)) * 100)
  return {
    background: `color-mix(in oklab, var(--ad-brand) ${k}%, var(--ad-fill))`,
    color: k > 55 ? '#ffffff' : 'var(--ad-ink)',
  }
}

export interface HeatmapProps {
  rows: { key: string; label: string }[]
  cols: { key: string; label: string; title?: string }[]
  value: (row: string, col: string) => number
  rowTotal?: (row: string) => number
  colTotal?: (col: string) => number
  mode?: 'rate' | 'gap'
  onCell?: (row: string, col: string) => void
  loading?: boolean
}

export function Heatmap({ rows, cols, value, rowTotal, colTotal, mode = 'rate', onCell, loading }: HeatmapProps) {
  const color = mode === 'rate' ? heatColor : gapColor
  const fmt = (v: number) => (mode === 'rate' ? pct(v, 0) : pts(v))
  const grid = `minmax(76px,112px) repeat(${cols.length}, minmax(52px,1fr))${rowTotal ? ' minmax(52px,1fr)' : ''}`
  const cell = 'grid h-10 place-items-center rounded-item text-body font-medium tabular-nums'
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[440px] gap-1" style={{ gridTemplateColumns: grid }}>
        <span />
        {cols.map((c) => (
          <Tooltip key={c.key} content={c.title ?? c.label}>
            <span className="grid h-7 place-items-center text-small text-ink-muted">{c.label}</span>
          </Tooltip>
        ))}
        {rowTotal ? <span className="grid h-7 place-items-center text-small text-ink-muted">All</span> : null}
        {rows.map((r) => (
          <React.Fragment key={r.key}>
            <span className="flex h-10 items-center truncate text-body text-ink">{r.label}</span>
            {cols.map((c) => {
              const v = value(r.key, c.key)
              const style = loading ? undefined : color(v)
              const Comp = onCell ? 'button' : 'span'
              return (
                <Comp
                  key={c.key}
                  type={onCell ? 'button' : undefined}
                  onClick={onCell ? () => onCell(r.key, c.key) : undefined}
                  aria-label={`${r.label}, ${c.label}: ${fmt(v)}`}
                  className={cn(cell, loading && 'animate-ad-pulse bg-fill', onCell && 'ad-press cursor-pointer active:scale-[0.97]')}
                  style={style}
                >
                  {loading ? null : fmt(v)}
                </Comp>
              )
            })}
            {rowTotal ? (
              <span className={cn(cell, 'bg-fill text-ink', loading && 'animate-ad-pulse text-transparent')}>{fmt(rowTotal(r.key))}</span>
            ) : null}
          </React.Fragment>
        ))}
        {colTotal ? (
          <>
            <span className="flex h-10 items-center text-body text-ink-muted">All</span>
            {cols.map((c) => (
              <span key={c.key} className={cn(cell, 'bg-fill text-ink', loading && 'animate-ad-pulse text-transparent')}>
                {fmt(colTotal(c.key))}
              </span>
            ))}
            {rowTotal ? <span /> : null}
          </>
        ) : null}
      </div>
    </div>
  )
}
