import { cpSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = join(web, '..', 'audio', 'tts')
const to = join(web, 'public', 'audio', 'tts')

if (existsSync(from)) {
  cpSync(from, to, { recursive: true, filter: (src) => !src.endsWith('.jsonl') })
  console.log(`copied ${from} -> ${to}`)
} else {
  console.log(`no audio at ${from}`)
}
