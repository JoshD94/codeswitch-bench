import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Search as SearchIcon } from 'react-feather'
import { TooltipProvider } from '@/components/ui/tooltip'
import { EmptyState } from '@/components/ui/empty-state'
import { StoreProvider } from '@/app/store'
import { Shell } from '@/app/Shell'
import { Leaderboard } from '@/pages/Leaderboard'
import { HumanVsTts } from '@/pages/HumanVsTts'
import { HeatmapPage } from '@/pages/HeatmapPage'
import { ModelPage } from '@/pages/ModelPage'
import { Examples } from '@/pages/Examples'
import { Method } from '@/pages/Method'
import { HardCases } from '@/pages/HardCases'
import { Explorer } from '@/pages/Explorer'
import { Paper } from '@/pages/Paper'

const PaperReport = lazy(() => import('@/pages/PaperReport'))

export default function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<StoreProvider><Shell /></StoreProvider>}>
            <Route index element={<Leaderboard />} />
            <Route path="human-vs-tts" element={<HumanVsTts />} />
            <Route path="heatmap" element={<HeatmapPage />} />
            <Route path="models/:id" element={<ModelPage />} />
            <Route path="examples" element={<Examples />} />
            <Route path="hard-cases" element={<HardCases />} />
            <Route path="explorer" element={<Explorer />} />
            <Route path="method" element={<Method />} />
            <Route path="paper" element={<Paper />} />
            <Route path="*" element={<EmptyState icon={SearchIcon} title="Page not found" className="py-24" />} />
          </Route>
          <Route path="paper/report" element={<Suspense fallback={null}><PaperReport /></Suspense>} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  )
}
