import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { privateDirectory } from './browser.ts'
import { detailObservation, type Observation, isNoteId } from './metrics.ts'

export function saveObservation(sample: Observation, dir = privateDirectory) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  appendFileSync(join(dir, 'metrics.jsonl'), JSON.stringify(sample) + '\n', { mode: 0o600 })
}

export function observations(dir = privateDirectory): Observation[] {
  const file = join(dir, 'metrics.jsonl')
  if (!existsSync(file)) return []
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .slice(-2000)
    .map((line) => {
      const s = JSON.parse(line) as Observation
      if (!isNoteId(s.noteId) || !s.account || !Number.isSafeInteger(s.observedAt))
        throw new Error('无效快照')
      return s
    })
    .sort((a, b) => b.observedAt - a.observedAt)
}

interface Identity {
  account: string
  url: string
  title: string
  managerTime: string
  published: string
  visibility: string
}

// A scheduled check must match both official pages and the private, time-limited target.
export function verifyTarget(actual: Identity, target: Identity & { until: string }, now: number) {
  if (!(Date.parse(target.until) >= now)) throw Error('监控已到期或截止时间无效')
  if (target.visibility !== '仅自己可见' || actual.visibility !== target.visibility)
    throw Error('无法确认仅自己可见，停止采集')
  for (const key of ['account', 'url', 'title', 'managerTime', 'published'] as const) {
    if (typeof actual[key] !== 'string' || !actual[key].trim() || actual[key] !== target[key])
      throw Error('与监控目标不符，未记录')
  }
}

// Receives visible metrics observed in the user's normal browser. Session data never crosses profiles.
export async function importDetail(targeted = false) {
  let input = ''
  for await (const chunk of process.stdin) {
    input += chunk
    if (input.length > 12000) throw new Error('输入过长')
  }
  const payload = JSON.parse(input)
  if (targeted) {
    const target = JSON.parse(readFileSync(join(privateDirectory, 'test-note.json'), 'utf8'))
    verifyTarget(payload, target, Date.now())
  }
  const { account, url, cards, updated, published } = payload
  if (
    !Array.isArray(cards) ||
    typeof account !== 'string' ||
    account.length > 64 ||
    (updated !== null &&
      (typeof updated !== 'string' || !/^\d{2}-\d{2} \d{2}:\d{2}$/.test(updated))) ||
    typeof published !== 'string' ||
    !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(published)
  )
    throw new Error('输入格式不完整')
  const s = detailObservation(account, url, cards, updated, published)
  saveObservation(s)
  console.log('已记录官方详情页快照', s.data)
}
