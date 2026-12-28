import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../src/agent/agent.ts'
import { tick } from '../src/agent/executor.ts'
import { demo } from '../data/demo.ts'
import { repository, Conflict } from '../src/agent/state.ts'
import type { Draft } from '../src/shared/domain.ts'
const now = new Date(2026, 10, 8, 8).getTime()
const input: Draft = {
  action: 'schedule',
  title: '一份稿',
  body: '主文',
  cover: 'lake',
  at: now + 60000,
  targets: ['red', 'x', 'tiktok'].map((accountId) => ({ accountId, copy: '文案' })),
}

test('pause, resume, manual completion, disconnected account, no duplicate send', () => {
  const s = demo(now)
  apply(s, { type: 'post', input }, now)
  const p = s.posts[0]
  apply(s, { type: 'agent', running: false }, now)
  assert.equal(tick(s, now + 70000), false)
  assert.ok(p.targets.every((t) => t.status === 'queued'))
  apply(s, { type: 'agent', running: true }, now + 70000)
  assert.deepEqual(
    p.targets.map((t) => t.status),
    ['manual', 'sent', 'blocked'],
  )
  const receipt = p.targets[1].receipt
  const complete = { type: 'task', action: 'complete', id: p.id, accountId: 'red' } as const
  apply(s, complete, now + 70001)
  assert.throws(() => apply(s, complete, now + 70002))
  const retry = { type: 'task', action: 'retry', id: p.id, accountId: 'tiktok' } as const
  assert.throws(() => apply(s, retry, now + 70003))
  apply(
    s,
    { type: 'account', id: 'tiktok', channel: 'tiktok', name: '新昵称', active: true },
    now + 70004,
  )
  apply(s, retry, now + 70005)
  assert.equal(p.targets[2].status, 'manual')
  assert.equal(tick(s, now + 70006), false)
  assert.equal(p.targets[1].receipt, receipt)
})

test('one cancellation leaves the rest scheduled and a stale tab cannot submit twice', () => {
  const db = repository(':memory:', now)
  const state = db.execute(1, { type: 'post', input }, now)
  const id = state.posts[0].id
  assert.throws(() => db.execute(1, { type: 'post', input }, now), Conflict)
  db.execute(2, { type: 'task', id, accountId: 'red', action: 'cancel' }, now)
  const result = db.run(now + 60000)
  assert.deepEqual(
    result.posts[0].targets.map((t) => t.status),
    ['cancelled', 'sent', 'blocked'],
  )
  assert.equal(db.run(now + 61000).version, result.version)
  db.close()
})

test('draft can be edited until confirmation, bad schedules and duplicate accounts rejected', () => {
  const s = demo(now)
  apply(s, { type: 'post', input: { ...input, action: 'draft' } }, now)
  const id = s.posts[0].id
  assert.equal(tick(s, now + 60001), false)
  assert.throws(() => apply(s, { type: 'post', input: { ...input, id } }, now + 60000))
  assert.throws(() =>
    apply(
      s,
      { type: 'post', input: { ...input, id, targets: [...input.targets, input.targets[0]] } },
      now,
    ),
  )
  apply(s, { type: 'post', input: { ...input, id, action: 'now' } }, now)
  assert.throws(() => apply(s, { type: 'post', input: { ...input, id } }, now))
})

test('a lead belongs to the exact completed account and content', () => {
  const s = demo(now)
  const cmd = { type: 'lead', name: 'Kai', note: 'test', postId: 'summit', source: 'red' } as const
  assert.throws(() => apply(s, { ...cmd, source: 'mp' }, now))
  apply(s, cmd, now)
  apply(s, { type: 'stage', id: s.leads[0].id, stage: '沟通中' }, now)
  assert.equal(s.leads[0].stage, '沟通中')
})
