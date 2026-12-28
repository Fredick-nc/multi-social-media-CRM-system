import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { api } from '../src/api/routes.ts'
import { repository } from '../src/agent/state.ts'
test('workspace API validates requests, isolates local requests and rejects stale changes', async (t) => {
  const db = repository(':memory:')
  const server = api(db).listen(0, '127.0.0.1')
  t.after(() => {
    server.close()
    db.close()
  })
  await once(server, 'listening')
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const url = 'http://127.0.0.1:' + address.port + '/api/'
  function post(payload: unknown, endpoint = 'commands', origin?: string) {
    return fetch(url + endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}) },
      body: JSON.stringify(payload),
    })
  }
  const initial = await (await fetch(url + 'workspace')).json()
  assert.equal(initial.accounts.length, 7)
  const command = {
    type: 'account',
    channel: 'x',
    name: '第二账号',
    active: true,
    password: 'ignore-me',
  }
  const body = { version: initial.version, command }
  assert.equal((await post(body, 'commands', 'https://example.org')).status, 403)
  assert.equal(
    (await post({ version: initial.version, command: { type: 'post', input: null } })).status,
    400,
  )
  const res = await post(body)
  assert.equal(res.status, 200)
  const data = await res.json()
  assert.equal(data.accounts.length, 8)
  assert.equal(data.accounts.at(-1).password, undefined)
  assert.equal((await post(body)).status, 409)
  assert.equal((await post({ ...body, version: data.version })).status, 400)
  assert.equal((await post({ title: '标题', body: '正文', channel: 'mp' }, 'variants')).status, 200)
  assert.equal(
    (await post({ title: '标题', body: '正文', channel: 'unknown' }, 'variants')).status,
    400,
  )
})
