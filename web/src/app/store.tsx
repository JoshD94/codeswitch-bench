import * as React from 'react'
import { useSearchParams } from 'react-router-dom'
import { DEFAULT_FILTERS, parseFilters, writeFilters, type Filters, type Results } from './results'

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
  const [params, setParams] = useSearchParams()
  const key = params.toString()
  const filters = React.useMemo(() => parseFilters(new URLSearchParams(key)), [key])
  const setFilters = React.useCallback((f: Filters) => setParams((p) => writeFilters(f, p), { replace: true }), [setParams])
  React.useEffect(() => {
    fetch('/results.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Results) => setData(d))
      .catch(() => setError(true))
  }, [])
  const value = React.useMemo(() => ({ data, error, filters, defaults: DEFAULT_FILTERS, setFilters }), [data, error, filters, setFilters])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = React.useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
