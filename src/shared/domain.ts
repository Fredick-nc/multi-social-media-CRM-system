export const channels = {
  red: {
    name: '小红书',
    mode: 'manual',
    url: 'https://creator.xiaohongshu.com/',
    guidance: '用具体体验做标题，正文给出可以收藏的清单，准备竖版封面。',
    ending: '你还想看哪些细节？欢迎留言。',
  },
  douyin: {
    name: '抖音',
    mode: 'direct',
    url: 'https://creator.douyin.com/',
    guidance: '视频开头先呈现结果，用短句做字幕，结尾保留一个提问。',
    ending: '下一条想看什么？评论区见。',
  },
  mp: {
    name: '微信公众号',
    mode: 'manual',
    url: 'https://mp.weixin.qq.com/',
    guidance: '首段说明读者收获，用小标题分段，发布前校对摘要和配图。',
    ending: '欢迎在文末留言，分享你的经验。',
  },
  wx: {
    name: '微信视频号',
    mode: 'manual',
    url: 'https://channels.weixin.qq.com/',
    guidance: '从真实场景切入，口播补充背景，选一帧主题清楚的封面。',
    ending: '转给想一起出发的朋友吧。',
  },
  tiktok: {
    name: 'TikTok',
    mode: 'manual',
    url: 'https://www.tiktok.com/tiktokstudio',
    guidance: '准备竖版短片，核对字幕语言、音乐授权、隐私和互动选项。',
    ending: 'What would you try first?',
  },
  facebook: {
    name: 'Facebook',
    mode: 'direct',
    url: 'https://business.facebook.com/',
    guidance: '面向主页社群补足背景，配一张主图，邀请读者讨论。',
    ending: 'Share your experience in the comments.',
  },
  x: {
    name: 'X',
    mode: 'direct',
    url: 'https://x.com/compose/post',
    guidance: '第一句说清观点，保留一个行动建议，超长内容拆分后再发。',
    ending: '',
  },
} as const
export type Channel = keyof typeof channels
export const channelIds = Object.keys(channels) as Channel[]
export const covers = ['lake', 'trail', 'tent', 'forest', 'coffee', 'mountain'] as const
export type Cover = (typeof covers)[number]
export const stages = ['待跟进', '沟通中', '已成交', '已关闭'] as const
export type Stage = (typeof stages)[number]
export type Status = 'draft' | 'queued' | 'manual' | 'blocked' | 'sent' | 'cancelled'
export const statusNames: Record<Status, string> = {
  draft: '草稿',
  queued: '已排期',
  manual: '待确认',
  blocked: '需重连',
  sent: '已发布',
  cancelled: '已取消',
}
export interface Account {
  id: string
  channel: Channel
  name: string
  active: boolean
}
export interface Target {
  accountId: string
  copy: string
  status: Status
  receipt?: string
  doneAt?: number
  views?: number
  reactions?: number
}
export interface Post {
  id: string
  title: string
  body: string
  cover: Cover
  at: number
  targets: Target[]
}
export interface Lead {
  id: string
  name: string
  source: string
  postId?: string
  note: string
  stage: Stage
  updated: number
}
export interface Activity {
  time: number
  title: string
  detail: string
  kind: 'publish' | 'write' | 'alert' | 'stats' | 'user'
  postId?: string
}
export interface State {
  version: number
  running: boolean
  accounts: Account[]
  posts: Post[]
  leads: Lead[]
  events: Activity[]
}
export interface Draft {
  id?: string
  title: string
  body: string
  cover: Cover
  at: number
  targets: Pick<Target, 'accountId' | 'copy'>[]
  action: 'draft' | 'schedule' | 'now'
}
export type Command =
  | { type: 'post'; input: Draft }
  | { type: 'task'; id: string; accountId: string; action: 'complete' | 'retry' | 'cancel' }
  | { type: 'account'; id?: string; name: string; channel: Channel; active: boolean }
  | { type: 'agent'; running: boolean }
  | { type: 'lead'; name: string; source: string; postId?: string; note: string }
  | { type: 'stage'; id: string; stage: Stage }
export function postStatus(p: Post): Status {
  for (const status of ['blocked', 'manual', 'queued', 'draft', 'sent', 'cancelled'] as const) {
    if (p.targets.some((t) => t.status === status)) return status
  }
  return 'draft'
}
