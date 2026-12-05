import { FileText } from 'react-feather'

export function Paper() {
  return (
    <div className="grid min-h-[calc(100dvh-180px)] place-items-center py-16">
      <div className="grid max-w-[420px] justify-items-center gap-3 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-fill text-ink-muted [&_svg]:size-5">
          <FileText />
        </span>
        <h1 className="text-[22px] font-medium tracking-[-0.01em] text-ink md:text-[26px]">Paper</h1>
        <p className="text-[13px] text-ink-muted">Coming soon. The write-up of the benchmark, its method and its findings will be published here.</p>
      </div>
    </div>
  )
}
