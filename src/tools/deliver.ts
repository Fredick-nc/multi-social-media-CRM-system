import { channels, type Account, type Target } from '../shared/domain.ts'
export const deliver = {
  name: 'simulate_delivery',
  description: '只模拟已确认内容的单账号投递，不发送网络请求',
  schema: { required: ['postId', 'target', 'account', 'now'] },
  run(postId: string, target: Target, account: Account, now: number): Target {
    if (target.status !== 'queued' || account.id !== target.accountId || !target.copy.trim())
      throw Error('目标无效')
    if (!account.active) return { ...target, status: 'blocked' }
    if (channels[account.channel].mode === 'manual') return { ...target, status: 'manual' }
    return { ...target, status: 'sent', doneAt: now, receipt: 'demo-' + postId + '-' + account.id }
  },
}
