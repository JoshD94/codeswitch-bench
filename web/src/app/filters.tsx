import * as React from 'react'
import { RotateCcw, Sliders } from 'react-feather'
import { cn } from '@/lib/ad'
import { Sheet } from '@/components/ui/sheet'
import { useStore } from './store'
import { ACCESS_IDS, CAT_IDS, CATEGORY_SHORT, DEFAULT_FILTERS, LANG_IDS, LANG_SHORT, VOICE_IDS, VOICE_LABEL, filterCount, hasAdjudicated, voiceCoverage, type Filters, type Scoring } from './results'

function Chip({ on, onClick, children, dot }: { on: boolean; onClick: () => void; children: React.ReactNode; dot?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-control border px-2.5 text-[12.5px] transition-[background-color,border-color,color] duration-150 active:scale-[0.97]',
        on ? 'border-fill-strong bg-fill-strong text-ink' : 'border-line text-ink-muted hover:border-fill-strong hover:text-ink',
      )}
    >
      {dot ? <span className={cn('size-2 rounded-full transition-opacity', on ? 'opacity-100' : 'opacity-40')} style={{ background: dot }} /> : null}
      {children}
    </button>
  )
}

function Group({ title, hint, onAll, children }: { title: string; hint?: string; onAll?: () => void; children: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <div className="flex h-5 items-center justify-between gap-2">
        <h3 className="text-[12px] font-semibold text-ink">
          {title}
          {hint ? <span className="ml-1.5 font-normal text-ink-muted">{hint}</span> : null}
        </h3>
        {onAll ? (
          <button type="button" onClick={onAll} className="cursor-pointer text-[11.5px] text-ink-muted hover:text-ink">
            All
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </section>
  )
}

function toggle<T>(current: T[], all: readonly T[], v: T): T[] {
  const on = current.length ? current : [...all]
  const next = on.includes(v) ? on.filter((x) => x !== v) : [...on, v]
  if (!next.length) return current
  return next.length === all.length ? [] : all.filter((x) => next.includes(x))
}

const isOn = <T,>(list: T[], v: T) => !list.length || list.includes(v)

export function FilterPanel({ className }: { className?: string }) {
  const { data, filters, setFilters } = useStore()
  const set = (patch: Partial<Filters>) => setFilters({ ...filters, ...patch })
  const adjudicated = hasAdjudicated(data)
  const count = filterCount(filters)
  const hints = filters.hints.length ? filters.hints : [false, true]
  const scorings: { value: Scoring; label: string }[] = [
    { value: 'strict', label: 'Strict' },
    { value: 'lenient', label: 'Lenient' },
    ...(adjudicated ? [{ value: 'adjudicated' as const, label: 'Adjudicated' }] : []),
  ]
  return (
    <div className={cn('grid content-start gap-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-medium text-ink">
          Filters
          {count ? <span className="ml-2 text-[12px] font-normal tabular-nums text-ink-muted">{count} active</span> : null}
        </h2>
        <button
          type="button"
          disabled={!count && filters.compare === 'none'}
          onClick={() => setFilters(DEFAULT_FILTERS)}
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-control px-2 text-[12px] text-ink-muted hover:bg-fill hover:text-ink disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent [&_svg]:size-3.5"
        >
          <RotateCcw />
          Reset
        </button>
      </div>
      <Group title="Weights" onAll={filters.access.length ? () => set({ access: [] }) : undefined}>
        {ACCESS_IDS.map((a) => (
          <Chip key={a} on={isOn(filters.access, a)} dot={a === 'open' ? 'var(--cs-open)' : 'var(--cs-closed)'} onClick={() => set({ access: toggle(filters.access, ACCESS_IDS, a) })}>
            {a === 'open' ? 'Open' : 'Closed'}
          </Chip>
        ))}
      </Group>
      <Group title="Language" onAll={filters.langs.length ? () => set({ langs: [] }) : undefined}>
        {LANG_IDS.map((l) => (
          <Chip key={l} on={isOn(filters.langs, l)} onClick={() => set({ langs: toggle(filters.langs, LANG_IDS, l) })}>
            {data?.languages.find((x) => x.id === l)?.name ?? LANG_SHORT[l]}
          </Chip>
        ))}
      </Group>
      <Group title="Sentence type" onAll={filters.cats.length ? () => set({ cats: [] }) : undefined}>
        {CAT_IDS.map((c) => (
          <Chip key={c} on={isOn(filters.cats, c)} onClick={() => set({ cats: toggle(filters.cats, CAT_IDS, c) })}>
            <span className="tabular-nums text-ink-muted">{c}</span>
            {CATEGORY_SHORT[c]}
          </Chip>
        ))}
      </Group>
      <Group title="Voice" onAll={filters.voices.length ? () => set({ voices: [] }) : undefined}>
        {VOICE_IDS.map((v) => {
          const cov = voiceCoverage(data, v)
          return (
            <Chip key={v} on={isOn(filters.voices, v)} onClick={() => set({ voices: toggle(filters.voices, VOICE_IDS, v) })}>
              {VOICE_LABEL[v]}
              {v === 'tts-openai' && cov && cov.partial ? <span className="tabular-nums text-ink-muted">{cov.label}</span> : null}
            </Chip>
          )
        })}
      </Group>
      <Group title="Language hint">
        {[false, true].map((h) => (
          <Chip key={String(h)} on={hints.includes(h)} onClick={() => set({ hints: toggle(filters.hints, [false, true], h) })}>
            {h ? 'Hint given' : 'No hint'}
          </Chip>
        ))}
      </Group>
      <Group title="Scoring">
        {scorings.map((s) => (
          <Chip key={s.value} on={filters.scoring === s.value} onClick={() => set({ scoring: s.value })}>
            {s.label}
          </Chip>
        ))}
      </Group>
    </div>
  )
}

export function FiltersButton({ className }: { className?: string }) {
  const { filters } = useStore()
  const [open, setOpen] = React.useState(false)
  const count = filterCount(filters)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex h-8 cursor-pointer items-center gap-2 rounded-control border border-line px-3 text-[12.5px] text-ink hover:bg-fill [&_svg]:size-3.5',
          className,
        )}
      >
        <Sliders />
        Filters
        {count ? <span className="grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10.5px] font-semibold text-brand-ink">{count}</span> : null}
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Filters" className="sm:w-[360px]">
        <FilterPanel className="[&>div:first-child>h2]:hidden" />
      </Sheet>
    </>
  )
}

export function filterSummary(f: Filters, langName: (id: string) => string) {
  const parts: string[] = []
  if (f.access.length) parts.push(f.access[0] === 'open' ? 'Open weights' : 'Closed')
  parts.push(f.langs.length ? f.langs.map(langName).join(', ') : 'All languages')
  parts.push(f.cats.length ? f.cats.join(', ') : 'All sentence types')
  parts.push(f.voices.length ? f.voices.map((v) => VOICE_LABEL[v]).join(' + ') : 'All voices')
  parts.push(f.hints.length ? (f.hints[0] ? 'Hint given' : 'No hint') : 'With and without hint')
  return parts.join(' · ')
}
