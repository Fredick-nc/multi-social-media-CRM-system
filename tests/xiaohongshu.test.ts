import assert from 'node:assert/strict'
import { test } from 'node:test'
import { extract, noteIdOf, parseNumber } from '../src/channels/xiaohongshu/metrics.ts'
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
