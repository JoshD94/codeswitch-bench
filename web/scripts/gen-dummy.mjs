import fs from 'node:fs'
import path from 'node:path'

const tasksDir = process.argv[2]
const out = process.argv[3] ?? 'public/results.json'
if (!tasksDir) {
  console.error('usage: node scripts/gen-dummy.mjs <tasks-dir> [out]')
  process.exit(1)
}

let seed = 20261205
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand())
const sigmoid = (x) => 1 / (1 + Math.exp(-x))
const binom = (n, p) => {
  let k = 0
  for (let i = 0; i < n; i++) if (rand() < p) k++
  return k
}

const languages = [
  { id: 'id', name: 'Indonesian' },
  { id: 'ko', name: 'Korean' },
  { id: 'zh', name: 'Mandarin' },
  { id: 'es', name: 'Spanish' },
  { id: 'ja', name: 'Japanese' },
]
const categories = [
  { id: '1a', name: 'English sentence, one random foreign word' },
  { id: '1b', name: 'English sentence, one foreign word with no English equivalent' },
  { id: '2a', name: 'Foreign sentence, one random English word' },
  { id: '2b', name: 'Foreign sentence, one English loanword' },
  { id: '3', name: 'Clause switch' },
]

const models = [
  ['elevenlabs-scribe', 'ElevenLabs Scribe', 'ElevenLabs', 'closed', 0.4, 2.0],
  ['openai-gpt-transcribe', 'OpenAI gpt-transcribe', 'OpenAI', 'closed', 0.36, 2.1],
  ['gemini-3-5-transcribe', 'Gemini 3.5 Transcribe', 'Google', 'closed', 0.12, 2.2],
  ['deepgram-nova-3', 'Deepgram Nova-3', 'Deepgram', 'closed', 0.26, 1.3],
  ['assemblyai', 'AssemblyAI', 'AssemblyAI', 'closed', 0.15, 1.4],
  ['azure-mai-transcribe-2', 'Azure MAI-Transcribe-2', 'Microsoft', 'closed', 0.36, 1.6],
  ['mistral-voxtral', 'Mistral Voxtral', 'Mistral', 'closed', 0.06, 1.2],
  ['xai-grok-stt', 'xAI Grok STT', 'xAI', 'closed', 0.1, 1.1],
  ['speechmatics', 'Speechmatics', 'Speechmatics', 'closed', 0.24, 1.7],
  ['soniox', 'Soniox', 'Soniox', 'closed', 0.1, 1.8],
  ['whisper-large-v3', 'Whisper large-v3', 'OpenAI', 'open', null, 1.0],
  ['whisper-large-v3-turbo', 'Whisper large-v3-turbo', 'OpenAI', 'open', null, 0.8],
  ['qwen3-asr-1.7b', 'Qwen3-ASR 1.7B', 'Alibaba Qwen', 'open', null, 1.1],
  ['qwen3-asr-0.6b', 'Qwen3-ASR 0.6B', 'Alibaba Qwen', 'open', null, 0.6],
  ['fun-asr-mlt-nano', 'Fun-ASR-MLT-Nano', 'Alibaba FunAudioLLM', 'open', null, 0.3],
  ['sensevoice-small', 'SenseVoice Small', 'Alibaba FunAudioLLM', 'open', null, 0.4],
  ['paraformer-zh', 'Paraformer-zh', 'Alibaba FunAudioLLM', 'open', null, 0.2],
  ['omnilingual-ctc-300m', 'Omnilingual CTC 300M', 'Meta', 'open', null, -0.4],
].map(([id, name, vendor, access, costPerHour, ability]) => ({ id, name, vendor, access, costPerHour, ability }))

const support = {
  'paraformer-zh': { zh: 0.6, id: -2.6, ko: -2.8, es: -2.4, ja: -2.8 },
  'sensevoice-small': { zh: 0.4, ja: 0.2, ko: 0.2, id: -1.8, es: -1.6 },
  'fun-asr-mlt-nano': { zh: 0.4 },
  'qwen3-asr-1.7b': { zh: 0.6 },
  'qwen3-asr-0.6b': { zh: 0.5 },
}
const langAdj = { es: 0.45, id: 0.2, zh: -0.05, ko: -0.35, ja: -0.3 }
const catAdj = { '1a': -0.95, '1b': -0.35, '2a': -0.85, '2b': 0.55, '3': -0.1 }

const traits = Object.fromEntries(
  models.map((m) => [
    m.id,
    {
      ttsGap: 0.45 + rand() * 0.75 + (m.access === 'open' ? 0.15 : 0),
      hintGain: 0.1 + rand() * 0.35,
      noise: Object.fromEntries(languages.flatMap((l) => categories.map((c) => [`${l.id}-${c.id}`, gauss() * 0.25]))),
    },
  ]),
)

const prob = (m, lang, cat, voice, hint) => {
  const t = traits[m.id]
  let x = m.ability + (langAdj[lang] ?? 0) + (support[m.id]?.[lang] ?? 0) + catAdj[cat] + t.noise[`${lang}-${cat}`]
  if (voice === 'tts') x += t.ttsGap
  if (hint) x += cat === '1a' || cat === '1b' ? -0.12 : t.hintGain
  const strict = sigmoid(x)
  const loan = (lang === 'ja' || lang === 'ko') && (cat === '2a' || cat === '2b')
  const lenient = strict + (1 - strict) * (loan ? 0.5 : 0.03)
  return { strict, lenient }
}

const cells = []
for (const m of models)
  for (const l of languages)
    for (const c of categories)
      for (const voice of ['human', 'tts'])
        for (const hint of [false, true]) {
          const p = prob(m, l.id, c.id, voice, hint)
          const n = 50
          const strict = binom(n, p.strict)
          const extra = binom(n - strict, (p.lenient - p.strict) / Math.max(1e-6, 1 - p.strict))
          const mer = Math.max(0.01, 0.03 + (1 - p.strict) * 0.2 + gauss() * 0.012)
          cells.push({ model: m.id, lang: l.id, category: c.id, voice, hint, n, strict, lenient: strict + extra, mer: Number(mer.toFixed(4)) })
        }

const tasks = Object.fromEntries(
  languages.map((l) => [
    l.id,
    fs.readFileSync(path.join(tasksDir, `${l.id}.jsonl`), 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s)),
  ]),
)

const mangle = (word) => {
  const latin = /^[\p{Script=Latin}\s'-]+$/u.test(word)
  if (!latin) return null
  const swaps = [
    [/ll/g, 'y'], [/v/g, 'b'], [/j/g, 'h'], [/ñ/g, 'n'], [/z/g, 's'], [/qu/g, 'k'], [/e$/g, 'ay'], [/ny/g, 'ni'], [/c/g, 'k'],
  ]
  let w = word.toLowerCase()
  for (const [a, b] of swaps) if (a.test(w)) { w = w.replace(a, b); break }
  return w === word.toLowerCase() ? `${w.slice(0, -1)}h` : w
}
const glossOf = (k) => k.gloss.split(/[,/(;]/)[0].trim()

const failForm = (task, key, lang) => {
  const englishKey = task.category === '2a' || task.category === '2b'
  if (englishKey) {
    if (key.accept_translit.length && rand() < 0.55) return { text: key.accept_translit[0], lenient: true }
    return { text: mangle(key.text) ?? key.text.slice(0, -1), lenient: false }
  }
  if (rand() < 0.55) return { text: glossOf(key), lenient: false }
  const m = mangle(key.text)
  if (m) return { text: m, lenient: false }
  if (key.accept_translit.length && rand() < 0.5) return { text: key.accept_translit[0], lenient: true }
  return { text: lang === 'zh' || lang === 'ja' || lang === 'ko' ? glossOf(key) : '', lenient: false }
}

const examples = []
for (const l of languages)
  for (const c of categories) {
    const pool = tasks[l.id].filter((t) => t.category === c.id)
    const chosen = [pool[0], pool[Math.floor(pool.length / 2) + Math.floor(rand() * 10)]]
    for (const task of chosen) {
      const runs = []
      for (const m of models)
        for (const voice of ['human', 'tts'])
          for (const hint of [false, true]) {
            const p = prob(m, l.id, c.id, voice, hint)
            let transcript = task.text
            let strict = true
            let lenient = true
            for (const key of task.keys) {
              if (rand() < p.strict) continue
              const f = failForm(task, key, l.id)
              if (task.text.startsWith(key.text) && f.text) f.text = f.text[0].toUpperCase() + f.text.slice(1)
              transcript = transcript.replace(key.text, f.text).replace(/\s{2,}/g, ' ')
              strict = false
              lenient = lenient && f.lenient
            }
            runs.push({ model: m.id, voice, hint, transcript, strict, lenient: strict || lenient })
          }
      examples.push({
        id: task.id,
        lang: task.lang,
        category: task.category,
        text: task.text,
        keys: task.keys.map((k) => ({ text: k.text, accept: k.accept, acceptTranslit: k.accept_translit, gloss: k.gloss })),
        runs,
      })
    }
  }

const result = {
  schemaVersion: 1,
  preview: true,
  generatedAt: '2026-12-05T17:00:00Z',
  languages,
  categories,
  models: models.map(({ id, name, vendor, access, costPerHour }) => ({ id, name, vendor, access, costPerHour })),
  cells,
  examples,
}
fs.writeFileSync(out, JSON.stringify(result))
console.log(`${out}: ${cells.length} cells, ${examples.length} examples, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`)
