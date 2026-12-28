import type { Page } from 'playwright'
import { requireAccount, creatorOrigin } from './browser.ts'

const labels = {
  views: ['观看量', '观看数', '阅读量', '阅读数', '播放量', '播放数', '观看'],
  impressions: ['曝光量', '曝光数', '曝光'],
  likes: ['点赞', '点赞量', '点赞数'],
  saves: ['收藏', '收藏数', '收藏量'],
  comments: ['评论', '评论数', '评论量'],
  shares: ['分享', '分享数', '分享量'],
} as const
type Key = keyof typeof labels
export type Metrics = Record<Key, number | null>
export type Observation = {
  account: string
  noteId: string
  observedAt: number
  data: Metrics
  source: 'creator-table' | 'creator-detail'
  detail?: {
    ctr: number | null
    seconds: number | null
    followers: number | null
    updated: string | null
    published: string | null
  }
}
export interface TableRow {
  headings: string[]
  cells: string[]
  links: string[]
}
export function parseNumber(text: string) {
  const value = text.trim()
  // Abbreviated and missing values are not exact counts.
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return null
  const n = Number(value.replaceAll(',', ''))
  return Number.isSafeInteger(n) ? n : null
}
export function isNoteId(id: string) {
  return /^[a-f0-9]{24}$/i.test(id)
}
export function noteIdOf(href: string) {
  try {
    const url = new URL(href, creatorOrigin)
    if (
      !['https://www.xiaohongshu.com', 'https://xiaohongshu.com', creatorOrigin].includes(
        url.origin,
      )
    )
      return null
    const id =
      url.pathname.match(/^\/(?:explore|discovery\/item)\/([a-f\d]{24})\/?$/i)?.[1] ??
      (url.origin === creatorOrigin
        ? (url.searchParams.get('noteId') ?? url.searchParams.get('note_id'))
        : null)
    return id && isNoteId(id) ? id.toLowerCase() : null
  } catch {
    return null
  }
}
export function extract(rows: TableRow[], noteId: string): Metrics {
  if (!isNoteId(noteId)) throw new Error('笔记 ID 格式无效')
  const matches = rows.filter((row) =>
    row.links.some((href) => noteIdOf(href) === noteId.toLowerCase()),
  )
  if (matches.length !== 1) throw new Error('未能唯一定位笔记，请核对作品链接和当前可见列表')
  const row = matches[0]
  if (row.cells.length !== row.headings.length) throw new Error('表格列无法对齐，已停止')
  const data = {} as Metrics
  for (const key of Object.keys(labels) as Key[]) {
    const cols = row.headings.flatMap((name, i) =>
      (labels[key] as readonly string[]).includes(name.trim()) ? [i] : [],
    )
    data[key] = cols.length === 1 ? parseNumber(row.cells[cols[0]]) : null
  }
  if (Object.values(data).every((n) => n === null))
    throw new Error('本页没有可核实的数字，暂不写入')
  return data
}
export async function observe(page: Page, account: string, noteId: string): Promise<Observation> {
  await requireAccount(page, account)
  if (new URL(page.url()).pathname === '/statistics/note-detail') {
    const url = page.url()
    if (noteIdOf(url) !== noteId.toLowerCase()) throw new Error('作品详情与目标不符')
    const cards = await page
      .locator('.data-row .block-container:visible')
      .evaluateAll((nodes) =>
        nodes.map((n) => [
          n.querySelector<HTMLElement>('.des')?.innerText.trim() ?? '',
          n.querySelector<HTMLElement>('.content')?.innerText.trim() ?? '',
        ]),
      )
    const updates = await page.getByText(/^数据更新至\d{2}-\d{2} \d{2}:\d{2}$/).allInnerTexts()
    const times = await page.getByText(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/).allInnerTexts()
    await requireAccount(page, account)
    if (page.url() !== url) throw new Error('采集过程中页面已变化')
    return detailObservation(
      account,
      url,
      cards,
      updates[0]?.replace('数据更新至', '') ?? null,
      times.length === 1 ? times[0] : null,
    )
  }
  // Extract only visible columns and published note links. Never persist href parameters.
  const rows = await page.locator('table:visible').evaluateAll((tables) =>
    tables.flatMap((table) => {
      const headings = Array.from(table.querySelectorAll<HTMLElement>('thead th')).map(
        (th) => th.innerText,
      )
      return Array.from(table.querySelectorAll('tbody tr'))
        .filter((tr) => tr.getClientRects().length > 0)
        .map((tr) => ({
          headings,
          cells: Array.from(tr.querySelectorAll<HTMLElement>('td')).map((td) => td.innerText),
          links: Array.from(tr.querySelectorAll<HTMLAnchorElement>('a[href]'))
            .filter((a) => a.getClientRects().length > 0)
            .map((a) => a.href),
        }))
    }),
  )
  const data = extract(rows, noteId)
  await requireAccount(page, account)
  return {
    account,
    noteId: noteId.toLowerCase(),
    observedAt: Date.now(),
    data,
    source: 'creator-table',
  }
}

export function detailObservation(
  account: string,
  url: string,
  cards: string[][],
  updated: string | null,
  published: string | null,
): Observation {
  const page = new URL(url)
  const noteId = noteIdOf(url)
  if (
    page.origin !== creatorOrigin ||
    page.pathname !== '/statistics/note-detail' ||
    !noteId ||
    !account.trim()
  )
    throw new Error('需要笔记详情页和账号')
  const cells = new Map<string, string>()
  for (const [label, value] of cards) {
    if (cells.has(label)) throw new Error('指标标签重复')
    cells.set(label, value)
  }
  const data: Metrics = {
    impressions: parseNumber(cells.get('曝光数') ?? ''),
    views: parseNumber(cells.get('观看数') ?? ''),
    likes: parseNumber(cells.get('点赞数') ?? ''),
    comments: parseNumber(cells.get('评论数') ?? ''),
    saves: parseNumber(cells.get('收藏数') ?? ''),
    shares: parseNumber(cells.get('分享数') ?? ''),
  }
  // New notes can show real-time counts before the daily impressions report.
  const partial =
    /^[-—]+$/.test(cells.get('曝光数') ?? '') &&
    [data.likes, data.comments, data.saves, data.shares].every((n) => n !== null)
  if (data.views === null || (data.impressions === null && !partial))
    throw new Error('详情尚未就绪，未记录')
  const unit = (key: string, pattern: RegExp) => {
    const match = cells.get(key)?.match(pattern)
    return match ? Number(match[1]) : null
  }
  return {
    account,
    noteId,
    data,
    source: 'creator-detail',
    observedAt: Date.now(),
    detail: {
      ctr: unit('封面点击率', /^(\d+(?:\.\d+)?)%$/),
      seconds: unit('平均观看时长', /^(\d+(?:\.\d+)?)秒$/),
      followers: parseNumber(cells.get('涨粉数') ?? ''),
      updated,
      published,
    },
  }
}
