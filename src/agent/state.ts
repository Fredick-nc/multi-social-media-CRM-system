import { DatabaseSync } from 'node:sqlite'
import { demo } from '../../data/demo.ts'
import { apply } from './agent.ts'
import { tick } from './executor.ts'
import type { State, Command } from '../shared/domain.ts'

export class Conflict extends Error {}

// One private demo workspace. Compare-and-swap protects concurrent tabs and ticks.
export function repository(file: string, now = Date.now()) {
  const db = new DatabaseSync(file)
  db.exec(
    'CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, body TEXT NOT NULL)',
  )
  db.prepare('INSERT OR IGNORE INTO workspace VALUES (1,1,?)').run(JSON.stringify(demo(now)))
  const query = db.prepare('SELECT body FROM workspace WHERE id=1')
  const save = db.prepare('UPDATE workspace SET version=?,body=? WHERE id=1 AND version=?')
  function read(): State {
    return JSON.parse(query.get()!.body as string)
  }
  function commit(state: State) {
    const version = state.version++
    if (!save.run(state.version, JSON.stringify(state), version).changes) throw new Conflict()
    return state
  }
  return {
    read,
    close: () => db.close(),
    execute(version: number, cmd: Command, now: number) {
      const state = read()
      if (state.version !== version) throw new Conflict()
      apply(state, cmd, now)
      return commit(state)
    },
    run(now: number) {
      const state = read()
      return tick(state, now) ? commit(state) : state
    },
  }
}
