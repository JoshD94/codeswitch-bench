import { Card, CardHeader, MetricCard } from '@/components/ui/card'
import { Table, TBody, TD, TH, THead, TRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useMediaQuery } from '@/lib/ad-hooks'
import { useStore } from '@/app/store'
import { money, pct } from '@/app/results'
import { AccessTag, Highlight, PageHeader, TileRow } from '@/app/ui'

const RUBRIC_URL = 'https://github.com/JoshD94/codeswitch-bench/blob/main/eval/rubric.md'

const SHOWCASE: Record<string, string> = { '1a': 'es', '1b': 'ja', '2a': 'id', '2b': 'ko', '3': 'zh' }

const GRADING = [
  { title: 'Strict pass', body: 'The transcript contains the key phrase in an accepted spelling: native script or standard romanization. Translating the word into English fails.' },
  { title: 'Lenient pass', body: 'Also accepts a loanword written in katakana or hangul (ミーティング, 미팅), which is normal in Japanese and Korean.' },
  { title: 'Adjudicated pass', body: 'Also accepts a lenient fail when Claude Haiku, following a written rubric, finds the key phrase written another valid way and a code check confirms the evidence is in the transcript. It can only turn a fail into a pass.' },
  { title: 'Mixed error rate', body: 'Character errors for Mandarin and Japanese, word errors for the rest, over the whole clip. A secondary number.' },
  { title: 'Language hint', body: 'Every model runs twice: once told the foreign language, once with no hint.' },
]

export function Method() {
  const { data } = useStore()
  const phone = useMediaQuery('(max-width: 767.98px)')
  const verdict = data?.agreement?.haiku_vs_opus?.verdict_after_guard
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-gap">
      <PageHeader title="Method" />
      <TileRow>
        <MetricCard label="Sentences" value="1,250" />
        <MetricCard label="Languages" value={data?.languages.length ?? 5} />
        <MetricCard label="Categories" value={data?.categories.length ?? 5} />
        <MetricCard label="Voices per sentence" value={3} />
        <MetricCard label="Models" value={data?.models.length ?? 18} />
      </TileRow>
      <Card>
        <CardHeader title="Categories" />
        <ul className="mt-1 grid gap-1">
          {(data?.categories ?? Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: '' }))).map((c) => {
            const ex = data?.examples.find((e) => e.category === c.id && e.lang === SHOWCASE[c.id])
            return (
              <li key={c.id} className="grid gap-x-4 gap-y-1 rounded-item bg-fill px-3 py-2.5 md:grid-cols-[40px_minmax(0,300px)_minmax(0,1fr)]">
                {data ? (
                  <>
                    <span className="font-semibold tabular-nums text-ink">{c.id}</span>
                    <span className="text-ink">{c.name}</span>
                    {ex ? (
                      <span className="min-w-0 text-ink">
                        <Highlight text={ex.text} terms={ex.keys.map((k) => k.text)} />
                        <span className="text-ink-muted"> · {ex.keys.map((k) => `${k.text} = ${k.gloss}`).join(', ')}</span>
                      </span>
                    ) : null}
                  </>
                ) : (
                  <Skeleton className="h-5 md:col-span-3" onFill />
                )}
              </li>
            )
          })}
        </ul>
      </Card>
      <div className="grid gap-gap lg:grid-cols-2">
        <Card>
          <CardHeader title="Grading" />
          <ul className="mt-1 grid gap-1">
            {GRADING.map((g) => (
              <li key={g.title} className="grid gap-0.5 rounded-item bg-fill px-3 py-2.5">
                <span className="font-medium text-ink">{g.title}</span>
                <span className="text-ink-muted">{g.body}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Data" />
          <ul className="mt-1 grid gap-1">
            <li className="grid gap-0.5 rounded-item bg-fill px-3 py-2.5">
              <span className="font-medium text-ink">250 sentences per language</span>
              <span className="text-ink-muted">50 per category, mostly work talk: meetings, invoices, deadlines. Indonesian, Korean, Mandarin, Spanish and Japanese.</span>
            </li>
            <li className="grid gap-0.5 rounded-item bg-fill px-3 py-2.5">
              <span className="font-medium text-ink">Two recordings each</span>
              <span className="text-ink-muted">A bilingual speaker reads every sentence, and a TTS voice reads the same text.</span>
            </li>
            <li className="grid gap-0.5 rounded-item bg-fill px-3 py-2.5">
              <span className="font-medium text-ink">Two AI voices</span>
              <span className="text-ink-muted">
                Every sentence is also read by two text-to-speech engines: ElevenLabs eleven_v4 (voices Sarah and Eric) and OpenAI gpt-4o-mini-tts (two voices, assigned to the same sentence ids). ElevenLabs Scribe could be advantaged on audio made by
                ElevenLabs, so the OpenAI voice checks whether each model's score holds on a second synthetic source. The leaderboard defaults to the ElevenLabs voice; pick OpenAI voice under Voice, or compare by Voice, to see both.
              </span>
            </li>
            <li className="grid gap-0.5 rounded-item bg-fill px-3 py-2.5">
              <span className="font-medium text-ink">Graded by code</span>
              <span className="text-ink-muted">Each key phrase has a list of accepted spellings written with the sentence. Strict and lenient scores use code only; the adjudicated score adds the rubric review below.</span>
            </li>
          </ul>
        </Card>
      </div>
      <Card>
        <CardHeader title="Adjudicated score" />
        <div className="mt-1 grid gap-1">
          <p className="rounded-item bg-fill px-3 py-2.5 text-ink-muted">
            The leaderboard defaults to <span className="font-medium text-ink">Strict</span>. Switch Scoring to Adjudicated to count rows that code failed but Claude Haiku passed under the{' '}
            <a className="text-ink underline underline-offset-2" href={RUBRIC_URL} target="_blank" rel="noreferrer">
              grading rubric
            </a>
            . Haiku only sees rows that already failed lenient scoring, must quote the matching text, and any pass that needs a new spelling is confirmed by Claude Opus.
          </p>
          {verdict ? (
            <p className="rounded-item bg-fill px-3 py-2.5 text-ink-muted">
              Checked against a separate Claude Opus pass on {verdict.n} rows stratified by language and sentence type: <span className="font-medium text-ink">{pct(verdict.agreement, 0)} verdict agreement</span>, Cohen's kappa{' '}
              <span className="font-medium text-ink">{verdict.kappa?.toFixed(2)}</span>.
            </p>
          ) : null}
        </div>
      </Card>
      <Card inset="nest" className="w-full lg:w-fit">
        <CardHeader title="Models" className="px-3" />
        <Table>
          <THead>
            <tr>
              <TH>Model</TH>
              {phone ? null : <TH>Maker</TH>}
              <TH>Weights</TH>
              <TH align="right">Clips</TH>
              <TH align="right">Cost / hour</TH>
            </tr>
          </THead>
          <TBody>
            {(data?.models ?? []).map((m) => (
              <TRow key={m.id}>
                <TD maxWidth={phone ? 140 : 380}>
                  {m.name}
                  {m.note ? <span className="ml-2 whitespace-nowrap text-[11.5px] text-ink-muted">{m.note}</span> : null}
                </TD>
                {phone ? null : <TD className="text-ink-muted">{m.vendor}</TD>}
                <TD>
                  <AccessTag access={m.access} />
                </TD>
                <TD align="right" className="text-ink-muted">
                  {m.clips?.toLocaleString() ?? '–'}
                </TD>
                <TD align="right" className={m.costPerHour == null ? 'text-ink-muted' : undefined}>
                  {money(m.costPerHour, m)}
                </TD>
              </TRow>
            ))}
          </TBody>
        </Table>
      </Card>
    </div>
  )
}
