import { FileText } from 'react-feather'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function Paper() {
  const { search } = useLocation()

  return (
    <div className="grid min-h-[calc(100dvh-180px)] place-items-center py-16">
      <div className="grid max-w-[420px] justify-items-center gap-3 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-fill text-ink-muted [&_svg]:size-5">
          <FileText />
        </span>
        <h1 className="text-[22px] font-medium tracking-[-0.01em] text-ink md:text-[26px]">Paper</h1>
        <p className="text-[13px] text-ink-muted">Read about the benchmark, its method and its findings.</p>
        <Button asChild variant="primary" className="mt-2 focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-page">
          <Link to={{ pathname: '/paper/report', search }}>Read the report</Link>
        </Button>
      </div>
    </div>
  )
}
