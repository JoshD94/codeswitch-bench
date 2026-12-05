import * as React from 'react'
import { Pause, Play } from 'react-feather'
import { cn } from '@/lib/ad'

interface PlayerState {
  url: string | null
  playing: boolean
  loading: boolean
  time: number
  duration: number
  failed: boolean
}

let state: PlayerState = { url: null, playing: false, loading: false, time: 0, duration: 0, failed: false }
const listeners = new Set<() => void>()
let el: HTMLAudioElement | null = null

function set(patch: Partial<PlayerState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function audio() {
  if (el) return el
  el = document.createElement('audio')
  el.preload = 'none'
  el.setAttribute('playsinline', '')
  el.setAttribute('data-cs-player', '')
  el.style.display = 'none'
  document.body.appendChild(el)
  const a = el
  a.addEventListener('timeupdate', () => set({ time: a.currentTime }))
  a.addEventListener('durationchange', () => set({ duration: Number.isFinite(a.duration) ? a.duration : 0 }))
  a.addEventListener('loadedmetadata', () => set({ duration: Number.isFinite(a.duration) ? a.duration : 0 }))
  a.addEventListener('playing', () => set({ playing: true, loading: false, failed: false }))
  a.addEventListener('waiting', () => set({ loading: true }))
  a.addEventListener('pause', () => set({ playing: false, loading: false }))
  a.addEventListener('ended', () => set({ playing: false, loading: false, time: 0 }))
  a.addEventListener('error', () => set({ playing: false, loading: false, failed: true }))
  return a
}

export function toggleClip(url: string) {
  const a = audio()
  if (state.url === url) {
    if (a.paused) {
      set({ loading: true })
      a.play().catch(() => set({ playing: false, loading: false }))
    } else a.pause()
    return
  }
  a.pause()
  a.src = url
  set({ url, playing: false, loading: true, time: 0, duration: 0, failed: false })
  a.play().catch(() => set({ playing: false, loading: false }))
}

export function seekClip(url: string, t: number) {
  if (state.url !== url || !el) return
  el.currentTime = t
  set({ time: t })
}

export function stopClip() {
  el?.pause()
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function usePlayer() {
  return React.useSyncExternalStore(subscribe, () => state)
}

const clock = (s: number) => {
  if (!Number.isFinite(s) || s <= 0) return '0:00'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

export interface ClipSource {
  key: string
  label: string
  url: string | null
}

export function PlayButton({ url, label, size = 'md', className }: { url: string; label: string; size?: 'sm' | 'md'; className?: string }) {
  const p = usePlayer()
  const mine = p.url === url
  const on = mine && (p.playing || p.loading)
  return (
    <button
      type="button"
      aria-label={on ? `Pause ${label}` : `Play ${label}`}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation()
        toggleClip(url)
      }}
      className={cn(
        'grid shrink-0 cursor-pointer place-items-center rounded-full transition-[background-color,transform] duration-150 active:scale-[0.94] touch-manipulation',
        size === 'md' ? 'size-10 [&_svg]:size-4' : 'size-8 [&_svg]:size-3.5',
        on ? 'bg-ink text-page' : 'bg-fill-strong text-ink hover:bg-ink hover:text-page',
        className,
      )}
    >
      {mine && p.loading && !p.playing ? <span className="size-3 animate-spin rounded-full border-2 border-current border-r-transparent" /> : on ? <Pause /> : <Play className="translate-x-[1px]" />}
    </button>
  )
}

export function ClipPlayer({ sources, value, onValueChange, title }: { sources: ClipSource[]; value: string; onValueChange: (key: string) => void; title?: string }) {
  const p = usePlayer()
  const current = sources.find((s) => s.key === value && s.url) ?? sources.find((s) => s.url)
  const url = current?.url ?? null
  const mine = !!url && p.url === url
  const time = mine ? p.time : 0
  const duration = mine ? p.duration : 0
  const progress = duration ? Math.min(1, time / duration) : 0
  return (
    <div className="grid gap-3 rounded-card border border-line bg-surface p-3">
      <div className="flex items-center gap-3">
        {url ? <PlayButton url={url} label={`${current?.label ?? ''} ${title ?? ''}`.trim()} /> : <span className="size-10 shrink-0 rounded-full bg-fill" />}
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="relative h-5">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-fill-strong">
              <div className="h-full bg-ink" style={{ width: `${progress * 100}%` }} />
            </div>
            <div
              className={cn('pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow-thumb transition-opacity', mine ? 'opacity-100' : 'opacity-0')}
              style={{ left: `${progress * 100}%` }}
            />
            <input
              type="range"
              aria-label="Seek"
              min={0}
              max={duration || 1}
              step={0.01}
              value={time}
              disabled={!mine || !duration}
              onChange={(e) => url && seekClip(url, Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
          <div className="flex justify-between text-[11.5px] tabular-nums text-ink-muted">
            <span>{clock(time)}</span>
            <span>{mine && p.failed ? 'Could not load' : clock(duration)}</span>
          </div>
        </div>
      </div>
      {sources.length > 1 ? (
        <div role="radiogroup" aria-label="Voice source" className="flex flex-wrap gap-1.5">
          {sources.map((s) => (
            <button
              key={s.key}
              type="button"
              role="radio"
              aria-checked={s.key === current?.key}
              disabled={!s.url}
              onClick={() => {
                if (!s.url) return
                if (mine && p.playing) toggleClip(s.url)
                onValueChange(s.key)
              }}
              className={cn(
                'inline-flex h-7 cursor-pointer items-center rounded-control border px-2.5 text-[12.5px] transition-colors disabled:cursor-default disabled:opacity-40',
                s.key === current?.key ? 'border-fill-strong bg-fill-strong text-ink' : 'border-line text-ink-muted hover:text-ink',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
