import * as React from 'react'

const SRC = '/video/explainer.mp4'
const POSTERS = ['/video/explainer-poster.jpg', '/video/explainer.jpg', '/video/poster.jpg', '/video/explainer-poster.png', '/video/explainer.png', '/video/explainer-poster.webp']

async function exists(url: string, kind: string) {
  try {
    const r = await fetch(url, { method: 'HEAD', cache: 'no-store' })
    return r.ok && (r.headers.get('content-type') ?? '').startsWith(kind)
  } catch {
    return false
  }
}

export function ExplainerVideo() {
  const [state, setState] = React.useState<{ poster?: string } | null>(null)
  React.useEffect(() => {
    let live = true
    exists(SRC, 'video').then(async (ok) => {
      if (!ok || !live) return
      for (const p of POSTERS) {
        if (await exists(p, 'image')) {
          if (live) setState({ poster: p })
          return
        }
      }
      if (live) setState({})
    })
    return () => {
      live = false
    }
  }, [])
  if (!state) return null
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-line pt-5">
      <h2 className="text-[15px] font-medium text-ink">How the benchmark works</h2>
      <div className="max-w-[960px] overflow-hidden rounded-card border border-line bg-black">
        <video className="block aspect-video w-full" src={SRC} poster={state.poster} controls playsInline preload="metadata" />
      </div>
    </section>
  )
}
