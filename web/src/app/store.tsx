import * as React from 'react'
import { DEFAULT_FILTERS, defaultVoice, type Filters, type Results } from './results'

interface Store {
  data: Results | null
  error: boolean
  filters: Filters
  defaults: Filters
  setFilters: (f: Filters) => void
}

const Ctx = React.createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = React.useState<Results | null>(null)
  const [error, setError] = React.useState(false)
  const [filters, setFilters] = React.useState<Filters>(DEFAULT_FILTERS)
  const [defaults, setDefaults] = React.useState<Filters>(DEFAULT_FILTERS)
  React.useEffect(() => {
    fetch('/results.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Results) => {
        setData(d)
        const next = { ...DEFAULT_FILTERS, voice: defaultVoice(d) }
        setDefaults(next)
        setFilters((f) => (f === DEFAULT_FILTERS ? next : f))
      })
      .catch(() => setError(true))
  }, [])
  const value = React.useMemo(() => ({ data, error, filters, defaults, setFilters }), [data, error, filters, defaults])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = React.useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
