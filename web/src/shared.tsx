import { createContext, useContext } from 'react'
import {
  LayoutDashboard,
  CalendarDays,
  Files,
  ChartNoAxesCombined,
  UsersRound,
  PanelsTopLeft,
  Bot,
} from 'lucide-react'
import {
  type Command,
  type State,
  type Post,
  type Account,
  type Channel,
} from '../../src/shared/domain'
export * from '../../src/shared/domain'
export const pages = {
  overview: { label: '运营概览', icon: LayoutDashboard },
  posts: { label: '内容管理', icon: Files },
  calendar: { label: '发布日历', icon: CalendarDays },
  stats: { label: '数据分析', icon: ChartNoAxesCombined },
  leads: { label: '客户线索', icon: UsersRound },
  accounts: { label: '渠道账号', icon: PanelsTopLeft },
  agent: { label: 'Agent 中心', icon: Bot },
}
export type Page = keyof typeof pages
export type Modal =
  | { type: 'compose'; post?: Post; day?: number; accountId?: string }
  | { type: 'guide'; accountId: string }
  | { type: 'detail'; id: string }
  | { type: 'account'; account?: Account; channel?: Channel }
  | { type: 'lead'; postId?: string; source?: string }
  | { type: 'help' | 'todo' | 'search' | 'profile' }
export interface Workspace {
  state: State
  open: (modal: Modal | null) => void
  go: (page: Page) => void
  notify: (msg: string) => void
  submit: (cmd: Command, msg: string) => Promise<State | null>
  busy: boolean
  period: number
  setPeriod: (num: number) => void
}
export const Context = createContext<Workspace | null>(null)
export const useWorkspace = () => useContext(Context)!
export function pending(s: State) {
  const manual = s.posts.filter((p) => p.targets.some((t) => t.status === 'manual'))
  const reconnect = s.accounts.filter((a) => !a.active)
  const retry = s.posts.filter((p) =>
    p.targets.some(
      (t) => t.status === 'blocked' && s.accounts.find((a) => a.id === t.accountId)?.active,
    ),
  )
  const leads = s.leads.filter((l) => l.stage === '待跟进')
  return {
    manual,
    reconnect,
    retry,
    leads,
    count: manual.length + reconnect.length + retry.length + leads.length,
  }
}
export const number = (n: number) => n.toLocaleString('en-US')
const pad = (n: number) => String(n).padStart(2, '0')
export function dateText(at: number, full = false) {
  const d = new Date(at)
  return (
    (full ? d.getFullYear() + '-' : '') +
    pad(d.getMonth() + 1) +
    (full ? '-' : '/') +
    pad(d.getDate())
  )
}
export function clock(at: number) {
  const d = new Date(at)
  return pad(d.getHours()) + ':' + pad(d.getMinutes())
}
export function dayShift(at: number, num: number) {
  const d = new Date(at)
  return d.setDate(d.getDate() + num)
}
export function sameDay(x: number, y: number) {
  return dateText(x, true) === dateText(y, true)
}
export async function request<T>(path: string, body?: unknown): Promise<T> {
  if (import.meta.env.MODE === 'public-demo') {
    const { demoRequest } = await import('./demo')
    return demoRequest(path, body) as T
  }
  const res = await fetch(
    '/api/' + path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
