import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tools } from '../src/tools/index.ts'
import { channelIds, channels, type Target } from '../src/shared/domain.ts'
import { adapt } from '../src/agent/agent.ts'

test('adapter respects injected model, validates channels and preserves copy', () => {
  assert.equal(
    adapt(' test ', ' body ', 'red', { adapt: (c, h, t) => [c, h, t].join('/') }),
    'red/test/body',
  )
  assert.throws(() => adapt('test', 'body', 'invalid' as 'x'))
  const texts = channelIds.map((c) => adapt('标题', '原文', c))
  assert.ok(texts.every((t) => t.includes('原文')))
  assert.equal(new Set(texts).size, 7)
})

test('delivery tool only handles the selected queued account', () => {
  const t: Target = { accountId: 'a', status: 'queued', copy: 'copy' }
  for (const channel of channelIds) {
    const a = { id: 'a', channel, name: '演示', active: true }
    const result = tools.deliver.run('p', t, a, 100)
    assert.equal(result.status, channels[channel].mode === 'direct' ? 'sent' : 'manual')
    assert.throws(() => tools.deliver.run('p', result, a, 101))
    assert.throws(() => tools.deliver.run('p', t, { ...a, id: 'other' }, 102))
    assert.equal(tools.deliver.run('p', t, { ...a, active: false }, 103).status, 'blocked')
  }
})
