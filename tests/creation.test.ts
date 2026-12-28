import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDraft, sampleBrief } from '../src/shared/creation.ts'
import { localModel } from '../src/models/adapter.ts'

test('brief produces an editable title selection and one frame per unique fact', () => {
  const draft = createDraft({ ...sampleBrief, facts: '先整理\n\n先整理\n再打包' })
  assert.equal(draft.titles.length, 3)
  assert.equal(draft.frames.length, 2)
  assert.match(draft.body, /2 · 再打包/)
  assert.ok(draft.titles.every((t) => t.length <= 20))
  assert.ok(!draft.body.includes('竖版'))
  const discussion = createDraft({ ...sampleBrief, goal: '讨论' })
  assert.notEqual(discussion.body, draft.body)
  assert.ok(localModel.adapt('red', discussion.titles[0], discussion.body).endsWith('为什么？'))
})
test('missing evidence cannot produce a draft', () => {
  for (const facts of ['', '一次', '重复\n重复', '1\n2\n3\n4\n5\n6\n7\n8'])
    assert.throws(() => createDraft({ ...sampleBrief, facts }))
})
