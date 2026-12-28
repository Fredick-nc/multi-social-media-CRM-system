import type { Activity, State } from '../shared/domain.ts'
export function record(
  s: State,
  time: number,
  kind: Activity['kind'],
  title: string,
  detail: string,
  postId?: string,
) {
  s.events.unshift({ time, kind, title, detail, postId })
  s.events.length = Math.min(200, s.events.length)
}
