import {
  channels,
  channelIds,
  stages,
  covers,
  type State,
  type Command,
  type Post,
  type Target,
  type Channel,
} from '../shared/domain.ts'
import { localModel, type CopyModel } from '../models/adapter.ts'
import { requireThat, field, Invalid } from '../utils/validate.ts'
import { record } from './memory.ts'
import { tick } from './executor.ts'

export function adapt(
  title: string,
  body: string,
  channel: Channel,
  model: CopyModel = localModel,
) {
  requireThat(channelIds.includes(channel), '未知渠道')
  return model.adapt(channel, field(title, 100), field(body, 4000))
}

export function apply(s: State, cmd: Command, now: number) {
  requireThat(cmd && typeof cmd === 'object', '指令不能为空')
  switch (cmd.type) {
    case 'agent':
      requireThat(typeof cmd.running === 'boolean', '状态无效')
      s.running = cmd.running
      record(s, now, 'user', cmd.running ? '已恢复发布 Agent' : '已暂停发布 Agent', '本地调度')
      break
    case 'account': {
      const name = field(cmd.name, 40)
      requireThat(
        channelIds.includes(cmd.channel) && typeof cmd.active === 'boolean',
        '账号配置无效',
      )
      requireThat(
        !s.accounts.some((a) => a.channel === cmd.channel && a.name === name && a.id !== cmd.id),
        '此渠道下的账号名称已存在',
      )
      if (cmd.id !== undefined) {
        const a = s.accounts.find((a) => a.id === cmd.id)
        requireThat(a && a.channel === cmd.channel, '无法修改账号所属渠道')
        Object.assign(a, { name, active: cmd.active })
      } else
        s.accounts.push({
          id: globalThis.crypto.randomUUID(),
          name,
          channel: cmd.channel,
          active: cmd.active,
        })
      record(
        s,
        now,
        'user',
        cmd.active ? '已保存演示账号' : '演示账号已断开',
        channels[cmd.channel].name + ' · ' + name,
      )
      break
    }
    case 'post': {
      const input = cmd.input
      requireThat(
        input &&
          ['draft', 'schedule', 'now'].includes(input.action) &&
          covers.includes(input.cover),
        '内容配置无效',
      )
      const draft = input.action === 'draft'
      const title = field(input.title, 100)
      const body = field(input.body, 4000, draft)
      requireThat(
        Array.isArray(input.targets) &&
          input.targets.length > 0 &&
          input.targets.length <= s.accounts.length,
        '请选择渠道账号',
      )
      const accounts = new Set<string>()
      const targets = input.targets.map((t): Target => {
        const account = s.accounts.find((a) => a.id === t?.accountId)
        requireThat(account && !accounts.has(account.id), '账号无效或重复')
        accounts.add(account.id)
        return {
          accountId: account.id,
          copy: field(t.copy, 5000, draft),
          status: draft ? 'draft' : 'queued',
        }
      })
      const at = input.action === 'schedule' ? input.at : now
      requireThat(
        Number.isSafeInteger(at) &&
          at <= 8640000000000000 &&
          (input.action !== 'schedule' || at > now),
        '请选择未来的发布时间',
      )
      const old = s.posts.find((p) => p.id === input.id)
      if (input.id !== undefined)
        requireThat(old && old.targets.every((t) => t.status === 'draft'), '只能修改草稿')
      const post: Post = {
        id: old?.id ?? globalThis.crypto.randomUUID(),
        at,
        cover: input.cover,
        title,
        body,
        targets,
      }
      if (old) Object.assign(old, post)
      else s.posts.unshift(post)
      record(
        s,
        now,
        draft ? 'write' : 'publish',
        draft ? '草稿已保存' : '已加入发布计划',
        title,
        post.id,
      )
      break
    }
    case 'task': {
      const p = s.posts.find((p) => p.id === cmd.id)
      const t = p?.targets.find((t) => t.accountId === cmd.accountId)
      const a = s.accounts.find((a) => a.id === cmd.accountId)
      requireThat(p && t && a, '任务不存在')
      if (cmd.action === 'cancel') {
        requireThat(['queued', 'blocked', 'manual'].includes(t.status), '此任务无法取消')
        t.status = 'cancelled'
      } else if (cmd.action === 'retry') {
        requireThat(t.status === 'blocked' && a.active, '请先重新连接该账号')
        t.status = 'queued'
      } else {
        requireThat(
          cmd.action === 'complete' && t.status === 'manual' && a.active,
          '请检查确认状态及账号连接',
        )
        t.status = 'sent'
        t.doneAt = now
        t.receipt = 'manual-demo-' + globalThis.crypto.randomUUID()
      }
      record(
        s,
        now,
        'user',
        { cancel: '已取消投递', complete: '已人工确认演示结果', retry: '已重新排队' }[cmd.action],
        a.name + ' · ' + p.title,
        p.id,
      )
      break
    }
    case 'lead': {
      const source = field(cmd.source, 80)
      requireThat(
        s.accounts.some((a) => a.id === source),
        '请选择来源账号',
      )
      if (cmd.postId !== undefined)
        requireThat(
          s.posts.some(
            (p) =>
              p.id === cmd.postId &&
              p.targets.some((t) => t.accountId === source && t.status === 'sent'),
          ),
          '关联内容尚未在此账号完成发布',
        )
      s.leads.unshift({
        id: globalThis.crypto.randomUUID(),
        name: field(cmd.name, 40),
        note: field(cmd.note, 500, true),
        postId: cmd.postId,
        source,
        stage: '待跟进',
        updated: now,
      })
      break
    }
    case 'stage': {
      const lead = s.leads.find((l) => l.id === cmd.id)
      requireThat(lead && stages.includes(cmd.stage), '线索或跟进状态无效')
      lead.stage = cmd.stage
      lead.updated = now
      break
    }
    default:
      throw new Invalid('未知指令')
  }
  tick(s, now)
}
