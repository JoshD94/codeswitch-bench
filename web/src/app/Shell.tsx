import * as React from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart2, BookOpen, Grid, MessageSquare, Mic } from 'react-feather'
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
  return (
    <NavLink to="/" className="flex shrink-0 items-center gap-2 rounded-item text-title font-semibold tracking-[-0.01em] text-ink">
      <span aria-hidden className="flex h-4 items-end gap-[2px]">
        <span className="h-2 w-[3px] rounded-full bg-chart-3" />
        <span className="h-4 w-[3px] rounded-full bg-chart-1" />
        <span className="h-3 w-[3px] rounded-full bg-chart-3" />
        <span className="h-1.5 w-[3px] rounded-full bg-chart-1" />
      </span>
      CodeSwitch Bench
    </NavLink>
  )
}

export function Shell() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>(readTheme)
  const phone = useMediaQuery('(max-width: 767.98px)')
  const { data } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  React.useEffect(() => applyTheme(theme), [theme])
  React.useEffect(() => window.scrollTo(0, 0), [location.pathname])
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
      <header className="sticky top-0 z-30 bg-page">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-4 md:px-6">
          <Wordmark />
          {phone ? null : (
            <nav className="flex min-w-0 items-center gap-1">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={cn(
                    'inline-flex h-item items-center gap-2 whitespace-nowrap rounded-control px-2.5 text-body ad-press active:scale-[0.97] [&_svg]:size-4',
                    active(n.to) ? 'bg-fill-strong font-medium text-ink' : 'text-ink-muted hover:bg-fill hover:text-ink',
                  )}
                >
                  <n.icon />
                  {n.label}
                </NavLink>
              ))}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            {data?.preview ? <Pill>Preview data</Pill> : data ? <span className="hidden whitespace-nowrap text-small text-ink-muted sm:inline">{updatedLabel(data.generatedAt)}</span> : null}
            <ThemeSwitch value={theme} onValueChange={onTheme} system={false} iconOnly />
          </div>
        </div>
      </header>
      <main className={cn('mx-auto max-w-[1280px] px-4 pt-2 md:px-6', phone ? 'pb-28' : 'pb-10')}>
        <Outlet />
      </main>
      {phone ? (
        <MobileTabBar aria-label="Pages">
          {NAV.map((n) => (
            <MobileTab key={n.to} icon={n.icon} label={n.short} active={active(n.to)} onClick={() => navigate(n.to)} />
          ))}
        </MobileTabBar>
      ) : null}
    </div>
  )
}
