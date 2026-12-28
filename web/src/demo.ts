import { demo } from '../../data/demo'
import { apply, adapt } from '../../src/agent/agent'
import { tick } from '../../src/agent/executor'
import type { State, Command, Channel } from '../../src/shared/domain'

// This module is only loaded by the public build. Each tab owns its demo.
const key = 'orbit.demo.v1'
function seed(): State {
  try {
    const entry = sessionStorage.getItem(key)
    if (entry) {
      const value = JSON.parse(entry)
      if (
        Number.isInteger(value.version) &&
        Array.isArray(value.posts) &&
        Array.isArray(value.leads) &&
        Array.isArray(value.accounts) &&
        Array.isArray(value.events)
      )
        return value
    }
  } catch {
    // Storage may be disabled. The demo also works in memory.
  }
  return demo(Date.now())
}
let current = seed()
function commit(next: State) {
  next.version++
  current = next
  try {
    sessionStorage.setItem(key, JSON.stringify(next))
  } catch {
    // Keep active edits in memory, even without browser storage.
  }
}
export function demoRequest(path: string, body?: unknown) {
  if (path === 'variants') {
    const { title, body: text, channel } = body as { title: string; body: string; channel: Channel }
    return { copy: adapt(title, text, channel) }
  }
  const next = structuredClone(current)
  if (path === 'commands') {
    const { version, command } = body as { version: number; command: Command }
    if (version !== current.version) throw Error('演示数据已更新，请核对后重试')
    apply(next, command, Date.now())
    commit(next)
  } else if (path === 'workspace') {
    if (tick(next, Date.now())) commit(next)
  } else throw Error('未知演示操作')
  return current
}
