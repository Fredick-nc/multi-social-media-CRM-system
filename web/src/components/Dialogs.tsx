import { useState } from 'react'
import { ChevronRight, Copy, ExternalLink, Plus, Search } from 'lucide-react'
import {
  channelIds,
  channels,
  clock,
  dateText,
  number,
  postStatus,
  useWorkspace,
  type Account,
  type Modal,
  type Channel,
} from '../shared'
import { Dialog, Logo, Badge, PostRow, Empty } from './Elements'
import { Composer } from './Composer'
import { ChannelGuide, FollowUp } from './ChannelGuide'
import { guides } from '../channelGuides'
import { Tasks } from '../pages/Overview'

function Detail({ id }: { id: string }) {
  const { state, submit, busy, open, notify } = useWorkspace()
  const post = state.posts.find((p) => p.id === id)!
  const [cancel, setCancel] = useState('')
  return (
    <Dialog title="发布详情" wide>
      <div className="dialog-body form-stack">
        <div className="summary">
          <img src={'/images/' + post.cover + '.jpg'} alt="" />
          <div>
            <h3>{post.title}</h3>
            <small>
              {dateText(post.at, true)} {clock(post.at)} · {post.targets.length} 个账号 · 本地演示
            </small>
          </div>
        </div>
        {postStatus(post) === 'draft' && (
          <button className="secondary" onClick={() => open({ type: 'compose', post })}>
            编辑草稿
          </button>
        )}
        {post.targets.map((t) => {
          const a = state.accounts.find((a) => a.id === t.accountId)!
          const c = channels[a.channel]
          const task = (action: 'cancel' | 'complete' | 'retry') =>
            submit({ type: 'task', id, action, accountId: a.id }, '演示任务已更新')
          return (
            <article className="variant" key={a.id}>
              <h4>
                <Logo id={a.channel} size={21} />
                {c.name} · {a.name}
                <Badge status={t.status} />
              </h4>
              <p className="copy">{t.copy || post.body || '正文暂未填写'}</p>
              {t.status === 'manual' && (
                <p className="notice">模拟确认仅用于演练，不会发布到任何平台。</p>
              )}
              {t.status === 'queued' && (
                <small>
                  {!state.running
                    ? '发布 Agent 已暂停'
                    : c.mode === 'direct'
                      ? '到点后模拟发布'
                      : '到点后提醒前往后台确认'}
                </small>
              )}
              {t.status === 'sent' && (
                <div className="receipt">
                  演示回执　{t.receipt}
                  <br />
                  曝光 {t.views === undefined ? '—' : number(t.views)}　互动{' '}
                  {t.reactions === undefined ? '—' : number(t.reactions)}
                </div>
              )}
              {t.status !== 'cancelled' && (
                <FollowUp channel={a.channel} sent={t.status === 'sent'} />
              )}
              <div className="horizontal wrap">
                {t.copy && (
                  <button
                    className="text-button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(t.copy)
                        notify('文案已复制')
                      } catch {
                        notify('无法访问剪贴板，请选中文案复制')
                      }
                    }}
                  >
                    <Copy size={14} />
                    复制文案
                  </button>
                )}
                {import.meta.env.MODE !== 'public-demo' &&
                  (t.status === 'manual' || t.status === 'blocked') && (
                    <a href={c.url} target="_blank" rel="noreferrer">
                      官方后台 <ExternalLink size={14} />
                    </a>
                  )}
                {t.status === 'manual' && a.active && (
                  <button
                    disabled={busy}
                    className="secondary small"
                    onClick={() => task('complete')}
                  >
                    模拟确认完成
                  </button>
                )}
                {t.status === 'blocked' && a.active && (
                  <button disabled={busy} className="secondary small" onClick={() => task('retry')}>
                    重试此账号
                  </button>
                )}
                {['blocked', 'manual'].includes(t.status) && !a.active && (
                  <button
                    className="secondary small"
                    disabled={busy}
                    onClick={() =>
                      submit({ type: 'account', ...a, active: true }, '演示账号已重连')
                    }
                  >
                    模拟重连
                  </button>
                )}
                {t.status === 'sent' && (
                  <button
                    className="secondary small"
                    onClick={() => open({ type: 'lead', postId: post.id, source: a.id })}
                  >
                    <Plus size={14} />
                    登记线索
                  </button>
                )}
                {['queued', 'manual', 'blocked'].includes(t.status) && (
                  <button
                    className="text-button danger"
                    disabled={busy}
                    onClick={() => (cancel === a.id ? task('cancel') : setCancel(a.id))}
                  >
                    {cancel === a.id ? '确认取消此账号' : '取消投递'}
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </Dialog>
  )
}
function AccountDialog({ account: a, channel: initial }: { account?: Account; channel?: Channel }) {
  const { submit, busy, open } = useWorkspace()
  const [channel, setChannel] = useState(a?.channel ?? initial ?? 'red')
  const [name, setName] = useState(a?.name ?? '')
  const c = channels[channel]
  async function save(active: boolean) {
    if (
      await submit(
        { type: 'account', channel, name, id: a?.id, active },
        active ? '已保存演示账号' : '已断开演示连接',
      )
    )
      open(null)
  }
  return (
    <Dialog title={a ? '管理账号' : '添加账号'}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(true)
        }}
      >
        <div className="dialog-body form-stack">
          <div className="notice">只保存本地演示信息。请勿填写密码、令牌或 Cookie。</div>
          <label>
            渠道平台
            <select
              value={channel}
              disabled={!!a}
              onChange={(e) => setChannel(e.target.value as Channel)}
            >
              {channelIds.map((id) => (
                <option key={id} value={id}>
                  {channels[id].name}
                </option>
              ))}
            </select>
          </label>
          <label>
            账号显示名
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="用于区分同一平台的多个账号"
              required
              maxLength={40}
            />
          </label>
          <div className="variant">
            <h4>
              <Logo id={channel} />
              {c.name} · {c.mode === 'manual' ? '后台确认' : '模拟直发'}
            </h4>
            <p>{c.guidance}</p>
            <p className="notice">{guides[channel].caution}</p>
            <div className="horizontal wrap">
              {a && name === a.name && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => open({ type: 'guide', accountId: a.id })}
                >
                  运营 SOP <ChevronRight size={14} />
                </button>
              )}
              {import.meta.env.MODE !== 'public-demo' && (
                <a href={c.url} target="_blank" rel="noreferrer">
                  打开官方后台 <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="dialog-actions">
          {a?.active && (
            <button
              className="text-button danger back"
              type="button"
              disabled={busy}
              onClick={() => save(false)}
            >
              断开模拟连接
            </button>
          )}
          <button className="primary" type="submit" disabled={busy}>
            {a ? (a.active ? '保存修改' : '模拟重连') : '添加演示账号'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
function LeadDialog({ source, postId }: { source?: string; postId?: string }) {
  const { state, open, submit, busy } = useWorkspace()
  const [account, setAccount] = useState(source ?? state.accounts[0].id)
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  return (
    <Dialog title="登记线索">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (
            await submit({ type: 'lead', name, source: account, postId, note }, '已添加至客户线索')
          )
            open(null)
        }}
      >
        <div className="dialog-body form-stack">
          <label>
            姓名或昵称
            <input
              required
              maxLength={40}
              placeholder="请用演示昵称"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            来源账号
            <select
              disabled={!!postId}
              value={account}
              onChange={(e) => setAccount(e.target.value)}
            >
              {state.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {channels[a.channel].name} · {a.name}
                </option>
              ))}
            </select>
          </label>
          {postId && <small>来源内容 · {state.posts.find((p) => p.id === postId)?.title}</small>}
          <label>
            跟进备注
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        </div>
        <div className="dialog-actions">
          <button className="primary" disabled={busy}>
            保存线索
          </button>
        </div>
      </form>
    </Dialog>
  )
}
function Find() {
  const { state, open } = useWorkspace()
  const [query, setQuery] = useState('')
  const text = query.trim().toLowerCase()
  const posts = state.posts.filter((p) => (p.title + p.body).toLowerCase().includes(text))
  const accounts = state.accounts.filter((a) =>
    (a.name + channels[a.channel].name).toLowerCase().includes(text),
  )
  return (
    <Dialog title="快速搜索" wide>
      <div className="dialog-body form-stack">
        <label className="search-field">
          <Search size={18} />
          <input
            placeholder="搜索内容或渠道账号"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </label>
        {!posts.length && !accounts.length && <Empty>暂无搜索结果</Empty>}
        {posts.map((p) => (
          <PostRow post={p} key={p.id} />
        ))}
        {accounts.map((a) => (
          <button
            className="horizontal"
            key={a.id}
            onClick={() => open({ type: 'account', account: a })}
          >
            <Logo id={a.channel} />
            {a.name}
            <ChevronRight size={15} />
          </button>
        ))}
      </div>
    </Dialog>
  )
}
export default function Dialogs({ modal: m }: { modal: Modal }) {
  const { go } = useWorkspace()
  switch (m.type) {
    case 'guide':
      return <ChannelGuide accountId={m.accountId} />
    case 'compose':
      return <Composer post={m.post} day={m.day} accountId={m.accountId} />
    case 'detail':
      return <Detail id={m.id} />
    case 'account':
      return <AccountDialog account={m.account} channel={m.channel} />
    case 'lead':
      return <LeadDialog source={m.source} postId={m.postId} />
    case 'todo':
      return (
        <Dialog title="待处理事项">
          <div className="dialog-body">
            <Tasks expanded />
          </div>
        </Dialog>
      )
    case 'search':
      return <Find />
    case 'profile':
      return (
        <Dialog title="我的工作空间">
          <div className="dialog-body form-stack">
            <h3>山野工作室 · 林序</h3>
            <p>管理员 · 本机演示空间</p>
            <p className="notice">当前为单用户原型。工作空间与身份为示例，尚未接入真实登录。</p>
            <button className="secondary" onClick={() => go('accounts')}>
              管理渠道账号
            </button>
            <button className="secondary" onClick={() => go('agent')}>
              管理发布策略与调度
            </button>
          </div>
        </Dialog>
      )
    case 'help':
      return (
        <Dialog title="使用指南">
          <div className="dialog-body form-stack">
            <h3>1　添加渠道</h3>
            <p>
              同一个平台可添加多个演示账号。在「渠道账号」打开「运营
              SOP」，查看发布流程、日常管理和复盘指标，也可以为该账号新建内容。
            </p>
            <h3>2　安排发布</h3>
            <p>
              新建内容，选择账号，分别调整文案。确认后可立即演练或按本机时间排期。
              {import.meta.env.MODE === 'public-demo'
                ? '演示调度仅在标签页打开时运行。'
                : '保持本地服务运行即可调度。'}
            </p>
            <h3>3　处理待办</h3>
            <p>需要确认的任务可复制文案，再模拟登记结果。重连失效账号后，从待办里重试单条任务。</p>
            <h3>4　查看结果</h3>
            <p>概览使用独立示例报表。点击内容查看逐账号回执，登记线索并在客户线索中更新阶段。</p>
          </div>
        </Dialog>
      )
  }
}
