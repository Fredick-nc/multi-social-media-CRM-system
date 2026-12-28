import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extract, noteIdOf, parseNumber } from '../src/channels/xiaohongshu/metrics.ts'
import { verifyTarget } from '../src/channels/xiaohongshu/records.ts'
const target = '0123456789abcdef01234567'
const row = {
  headings: ['笔记', '曝光量', '观看量', '点赞', '收藏', '评论', '分享'],
  cells: ['同名笔记', '20,600', '1.2万', '81', '0', '—', '19'],
  links: ['https://www.xiaohongshu.com/explore/' + target + '?ignore=1'],
}
test('XHS counts keep missing and abbreviated values separate from zero', () => {
  assert.equal(parseNumber('--'), null)
  assert.equal(parseNumber('20,000'), 20000)
  assert.equal(parseNumber('1.2万'), null)
  assert.deepEqual(extract([row], target), {
    views: null,
    impressions: 20600,
    likes: 81,
    saves: 0,
    comments: null,
    shares: 19,
  })
})
test('XHS attribution rejects titles alone, lookalike domains, duplicates and misaligned columns', () => {
  assert.equal(noteIdOf('https://www.xiaohongshu.com.example.com/explore/' + target), null)
  assert.equal(noteIdOf('https://www.xiaohongshu.com/discovery/item/' + target), target)
  assert.throws(() => extract([{ ...row, links: [] }], target))
  assert.throws(() => extract([row, row], target))
  assert.throws(() => extract([{ ...row, headings: ['不明表头'] }], target))
  assert.throws(() => extract([{ ...row, cells: row.cells.map(() => '—') }], target))
})

import { detailObservation } from '../src/channels/xiaohongshu/metrics.ts'
import { xhsDashboard } from '../src/api/xiaohongshu.ts'
import { once } from 'node:events'
test('XHS detail cards retain precision, reject missing exposure and bind the canonical detail ID', () => {
  const url = 'https://creator.xiaohongshu.com/statistics/note-detail?noteId=' + target
  const cards = [
    ['曝光数', '1000'],
    ['观看数', '210'],
    ['平均观看时长', '7.6秒'],
    ['封面点击率', '19.7%'],
    ['涨粉数', '0'],
  ]
  const record = detailObservation('测试账号', url, cards, null, null)
  assert.equal(record.noteId, target)
  assert.equal(record.detail?.seconds, 7.6)
  assert.equal(record.detail?.ctr, 19.7)
  assert.equal(record.detail?.followers, 0)
  assert.equal(record.data.comments, null)
  assert.throws(() => detailObservation('测试账号', url, cards.slice(1), null, null))
  assert.throws(() =>
    detailObservation('测试账号', url.replace('note-detail', 'other'), cards, null, null),
  )
})
test('new notes retain real zeros when platform daily figures are pending', () => {
  const url = 'https://creator.xiaohongshu.com/statistics/note-detail?noteId=' + target
  const counts = ['观看数', '点赞数', '评论数', '收藏数', '分享数'].map((key) => [key, '0'])
  const read = (cards: string[][]) =>
    detailObservation('演示', url, cards, null, '2026-01-01 08:00')
  const record = read([['曝光数', '-'], ...counts])
  assert.equal(record.data.views, 0)
  assert.equal(record.data.impressions, null)
  assert.equal(record.detail?.updated, null)
  assert.throws(() => read([['曝光数', '-'], ...counts.slice(1)]))
  assert.throws(() => read([['曝光数', '未知'], ...counts]))
  assert.throws(() => read([['曝光数', '-'], ...counts, counts[0]]))
})
test('private schedule refuses mismatches on either page, unknown visibility or expiration', () => {
  const pinned = {
    account: '演示',
    url: 'https://creator.xiaohongshu.com/statistics/note-detail?noteId=' + target,
    title: '虚构标题',
    managerTime: '2026-01-01 09:00',
    published: '2026-01-01 08:00',
    visibility: '仅自己可见',
    until: '2026-01-04T08:00:00Z',
  }
  const now = Date.parse('2026-01-02T08:00:00Z')
  verifyTarget(pinned, pinned, now)
  for (const key of ['account', 'url', 'title', 'managerTime', 'published', 'visibility'])
    assert.throws(() => verifyTarget({ ...pinned, [key]: '不符' }, pinned, now))
  assert.throws(() => verifyTarget(pinned, pinned, Date.parse(pinned.until) + 1))
  assert.throws(() => verifyTarget(pinned, { ...pinned, until: '无效' }, now))
})
test('read-only dashboard has no cross-origin or private directory access', async (t) => {
  const server = xhsDashboard('tests/no-private-data').listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
  })
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const root = 'http://127.0.0.1:' + address.port
  const path = root + '/api/xhs/observations'
  assert.deepEqual(await (await fetch(path)).json(), [])
  assert.equal((await fetch(path, { headers: { origin: 'https://example.org' } })).status, 403)
  assert.equal((await fetch(path, { method: 'POST' })).status, 404)
  assert.equal((await fetch(root + '/data/private/xiaohongshu/metrics.jsonl')).status, 404)
})
