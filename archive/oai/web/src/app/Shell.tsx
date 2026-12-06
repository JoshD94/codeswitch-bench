import * as React from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, BarChart2, BookOpen, Grid, List, MessageSquare, Mic } from 'react-feather'
import { cn } from '@/lib/ad'
import { useMediaQuery } from '@/lib/ad-hooks'
import { ThemeSwitch, type ThemeChoice } from '@/components/ui/theme-switch'
import { Pill } from '@/components/ui/status'
import { MobileTab, MobileTabBar } from '@/components/ui/mobile-tab-bar'
import { updatedLabel } from './results'
import { useStore } from './store'

const NAV = [
  { to: '/', label: 'Leaderboard', short: 'Ranking', icon: BarChart2 },
  { to: '/human-vs-tts', label: 'Human vs TTS', short: 'Voices', icon: Mic },
  { to: '/heatmap', label: 'Heatmap', short: 'Heatmap', icon: Grid },
  { to: '/examples', label: 'Examples', short: 'Examples', icon: MessageSquare },
  { to: '/hard-cases', label: 'Hard cases', short: 'Hard', icon: AlertTriangle },
  { to: '/explorer', label: 'Explorer', short: 'Explore', icon: List },
  { to: '/method', label: 'Method', short: 'Method', icon: BookOpen },
]

function readTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem('cs-theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

function applyTheme(t: 'light' | 'dark') {
  const root = document.documentElement
  root.classList.toggle('light', t === 'light')
  root.classList.toggle('dark', t === 'dark')
  root.style.colorScheme = t
}

function Wordmark() {
  const { search } = useLocation()
  return (
    <NavLink to={{ pathname: '/', search }} className="flex shrink-0 items-center gap-2 text-[19px] font-medium tracking-[-0.03em] text-ink">
      <span aria-hidden className="flex h-4 items-end gap-[2px]">
        <span className="h-2 w-[3px] rounded-full bg-ink" />
        <span className="h-4 w-[3px] rounded-full bg-open" />
        <span className="h-3 w-[3px] rounded-full bg-ink" />
        <span className="h-1.5 w-[3px] rounded-full bg-open" />
      </span>
      <span>
        codeswitch<span className="text-ink-muted">bench</span>
      </span>
    </NavLink>
  )
}

export function Shell() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(readTheme)
  const phone = useMediaQuery('(max-width: 767.98px)')
  const { data } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  React.useEffect(() => {
    applyTheme(theme)
  }, [theme])
  React.useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  const onTheme = (v: ThemeChoice) => {
    const t = v === 'light' ? 'light' : 'dark'
    applyTheme(t)
    setTheme(t)
    try {
      localStorage.setItem('cs-theme', t)
    } catch {
      return
    }
  }
  const active = (to: string) => (to === '/' ? location.pathname === '/' || location.pathname.startsWith('/models') : location.pathname.startsWith(to))
  return (
    <div className="min-h-dvh bg-page text-body text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-8 px-4 md:px-7">
          <Wordmark />
          {phone ? null : (
            <nav className="flex h-full min-w-0 items-stretch gap-6">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={{ pathname: n.to, search: location.search }}
                  className={cn(
                    'inline-flex items-center whitespace-nowrap border-b text-[13px] transition-colors',
                    active(n.to) ? 'border-ink text-ink' : 'border-transparent text-ink-muted hover:text-ink',
                  )}
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-3">
            {data?.preview ? <Pill>Preview data</Pill> : data ? <span className="hidden whitespace-nowrap text-[12px] text-ink-muted sm:inline">{updatedLabel(data.generatedAt)}</span> : null}
            <ThemeSwitch value={theme} onValueChange={onTheme} system={false} iconOnly />
          </div>
        </div>
      </header>
      <main className={cn('mx-auto max-w-[1440px] px-4 md:px-7', phone ? 'pb-28' : 'pb-10')}>
        <Outlet />
      </main>
      <footer className={cn('mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-4 text-[12px] text-ink-muted md:px-7', phone && 'mb-24')}>
        <span>CodeSwitch Bench · speech-to-text on code-switched speech</span>
        <a className="hover:text-ink" href="https://github.com/JoshD94/codeswitch-bench" target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
      </footer>
      {phone ? (
        <MobileTabBar aria-label="Pages">
          {NAV.map((n) => (
            <MobileTab key={n.to} icon={n.icon} label={n.short} active={active(n.to)} onClick={() => navigate({ pathname: n.to, search: location.search })} />
          ))}
        </MobileTabBar>
      ) : null}
    </div>
  )
}
