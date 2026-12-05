import { Link, useLocation } from 'react-router-dom'
import { useStore } from './store'
import { pct } from './results'

const RUBRIC_URL = 'https://github.com/JoshD94/codeswitch-bench/blob/main/eval/rubric.md'

export function About() {
  const { data } = useStore()
  const { search } = useLocation()
  const verdict = data?.agreement?.haiku_vs_opus?.verdict_after_guard
  const items = [
    {
      title: 'Sentences',
      body: '1,250 code-switched sentences, 250 per language across Indonesian, Korean, Mandarin, Spanish and Japanese, 50 per sentence type. Mostly work talk: meetings, invoices, deadlines.',
    },
    {
      title: 'Voices',
      body: 'Every sentence is read by ElevenLabs eleven_v4 (Sarah and Eric) and by OpenAI gpt-4o-mini-tts, with human recordings where available. The OpenAI voice checks that scores hold on a second synthetic source, since ElevenLabs Scribe may be advantaged on ElevenLabs audio.',
    },
    {
      title: 'Grading',
      body: 'Strict passes when the transcript keeps every key phrase in an accepted spelling. Lenient also accepts katakana or hangul loanwords. Adjudicated adds lenient fails that Claude Haiku passes under a written rubric, with the evidence checked in code.',
    },
    {
      title: 'Language hint',
      body: 'Each model runs twice: once with no hint and once told the foreign language. The leaderboard defaults to no hint, ElevenLabs voice and strict scoring. Whiskers and intervals are 95% Wilson intervals.',
    },
  ]
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-line pt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-medium text-ink">About this benchmark</h2>
        <span className="flex gap-4 text-[12.5px]">
          <Link to={{ pathname: '/method', search }} className="text-ink-muted underline-offset-2 hover:text-ink hover:underline">
            Full method
          </Link>
          <a href={RUBRIC_URL} target="_blank" rel="noreferrer" className="text-ink-muted underline-offset-2 hover:text-ink hover:underline">
            Grading rubric
          </a>
        </span>
      </div>
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 min-[1280px]:grid-cols-4">
        {items.map((i) => (
          <div key={i.title} className="grid content-start gap-1.5">
            <h3 className="text-[13px] font-medium text-ink">{i.title}</h3>
            <p className="text-[12.5px] leading-relaxed text-ink-muted">{i.body}</p>
          </div>
        ))}
      </div>
      {verdict ? (
        <p className="text-[12px] text-ink-muted">
          Adjudication check: {pct(verdict.agreement, 0)} verdict agreement with a separate Claude Opus pass on {verdict.n} stratified rows, Cohen's kappa {verdict.kappa?.toFixed(2)}.
        </p>
      ) : null}
    </section>
  )
}
