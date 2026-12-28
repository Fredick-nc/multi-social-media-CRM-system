import { tools } from '../tools/index.ts'
import { record } from './memory.ts'
import { channels, type State } from '../shared/domain.ts'

// A tick commits at most 40 local transitions. Completed targets are never replayed.
export function tick(s: State, now: number) {
  if (!s.running) return false
  let count = 0
  for (const p of s.posts) {
    if (p.at > now) continue
    for (const t of p.targets) {
      if (t.status !== 'queued') continue
      const account = s.accounts.find((a) => a.id === t.accountId)!
      Object.assign(t, tools.deliver.run(p.id, t, account, now))
      const sent = t.receipt !== undefined
      record(
        s,
        now,
        sent ? 'publish' : 'alert',
        sent ? '模拟发布完成' : !account.active ? '账号需要重新连接' : '等待后台确认',
        channels[account.channel].name + ' · ' + p.title,
        p.id,
      )
      if (++count >= 40) return true
    }
  }
  return count > 0
}
