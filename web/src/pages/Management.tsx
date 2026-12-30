import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Bot,
  Pause,
  Play,
  CheckCircle2,
  UserRound,
  AlertCircle,
  CalendarClock,
  Activity,
  Search,
  ArrowUpRight,
} from 'lucide-react'
import {
  channelIds,
  channels,
  type Channel,
  postStatus,
  statusNames,
  useWorkspace,
  dayShift,
  dateText,
  sameDay,
  clock,
  stages,
} from '../shared'
import { Empty, Logo, PostRow } from '../components/Elements'
import { guides } from '../channelGuides'

export function Posts() {
  const { state } = useWorkspace()
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const [account, setAccount] = useState('')
  const posts = state.posts
    .filter(
      (p) =>
        [p.title, p.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
        p.targets.some(
          (t) => (!account || account === t.accountId) && (!filter || filter === t.status),
        ),
    )
    .sort((a, b) => b.at - a.at)
  return (
    <section className="panel table-panel">
      <div className="toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            placeholder="搜索标题或正文"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="筛选状态" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">全部状态</option>
          {Object.entries(statusNames).map(([id, name]) => (
            <option value={id} key={id}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="筛选账号" value={account} onChange={(e) => setAccount(e.target.value)}>
          <option value="">全部账号</option>
          {state.accounts.map((a) => (
            <option value={a.id} key={a.id}>
              {channels[a.channel].name} · {a.name}
            </option>
          ))}
        </select>
      </div>
      <p className="muted">
        共 {posts.length} 条内容 · 多账号任务优先显示需处理的状态，点击查看单独回执
      </p>
      {posts.map((p) => (
        <PostRow key={p.id} post={p} />
      ))}
      {!posts.length && <Empty>没有匹配的内容</Empty>}
    </section>
  )
}

export function Calendar() {
  const { state, open } = useWorkspace()
  const [day, setDay] = useState(Date.now())
  const now = Date.now()
  const start = dayShift(day, -((new Date(day).getDay() + 6) % 7))
  const list = (d: number) =>
    state.posts
      .filter((p) => postStatus(p) !== 'draft' && sameDay(p.at, d))
      .sort((a, b) => a.at - b.at)
  const posts = list(day)
  return (
    <section className="panel table-panel">
      <div className="section-head">
        <h2>
          {dateText(start)} – {dateText(dayShift(start, 6))}
        </h2>
        <div className="horizontal">
          <button className="icon" aria-label="上一周" onClick={() => setDay(dayShift(day, -7))}>
            <ChevronLeft size={18} />
          </button>
          <button className="secondary small" onClick={() => setDay(now)}>
            今天
          </button>
          <button className="icon" aria-label="下一周" onClick={() => setDay(dayShift(day, 7))}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="week">
        {['一', '二', '三', '四', '五', '六', '日'].map((wk, i) => {
          const d = dayShift(start, i)
          const count = list(d).length
          return (
            <button key={i} aria-pressed={sameDay(day, d)} onClick={() => setDay(d)}>
              <span>周{wk}</span>
              <b>{new Date(d).getDate()}</b>
              <small>{count ? count + ' 条' : '–'}</small>
            </button>
          )
        })}
      </div>
      <div className="section-head">
        <h3>{dateText(day, true)} 排期</h3>
        {(sameDay(day, now) || day > now) && (
          <button className="text-button" onClick={() => open({ type: 'compose', day })}>
            <Plus size={15} />
            添加排期
          </button>
        )}
      </div>
      {posts.map((p) => (
        <PostRow key={p.id} post={p} compact />
      ))}
      {!posts.length && <Empty>当天暂无发布计划</Empty>}
    </section>
  )
}
export function Accounts() {
  const { state, open } = useWorkspace()
  const [filter, setFilter] = useState<Channel | ''>('')
  return (
    <>
      <div className="toolbar">
        <select
          aria-label="筛选渠道"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Channel | '')}
        >
          <option value="">全部渠道</option>
          {channelIds.map((c) => (
            <option key={c} value={c}>
              {channels[c].name}
            </option>
          ))}
        </select>
        <span className="muted">
          {state.accounts.filter((a) => a.active).length} / {state.accounts.length} 个账号已模拟连接
        </span>
      </div>
      <div className="account-grid">
        {state.accounts
          .filter((a) => !filter || a.channel === filter)
          .map((a) => {
            const c = channels[a.channel]
            return (
              <section className="panel account" key={a.id}>
                <div className="horizontal">
                  <Logo id={a.channel} size={37} />
                  <div>
                    <h3>{c.name}</h3>
                    <small>{a.name}</small>
                  </div>
                </div>
                <div className="section-head">
                  <span className={'badge ' + (a.active ? 'sent' : 'blocked')}>
                    <i />
                    {a.active ? '已连接' : '需重连'}
                  </span>
                  <small>{c.mode === 'direct' ? '模拟直发' : '后台确认'}</small>
                </div>
                <p>{c.guidance}</p>
                <div className="section-head wrap">
                  <button
                    className="text-button guide-link"
                    aria-label={a.name + ' 运营 SOP'}
                    onClick={() => open({ type: 'guide', accountId: a.id })}
                  >
                    运营 SOP <ChevronRight size={14} />
                  </button>
                  {import.meta.env.MODE !== 'public-demo' && (
                    <a href={c.url} target="_blank" rel="noreferrer">
                      官方后台 <ExternalLink size={14} />
                    </a>
                  )}
                  <button
                    className="secondary small"
                    onClick={() => open({ type: 'account', account: a })}
                  >
                    管理账号
                  </button>
                </div>
              </section>
            )
          })}
      </div>
      <p className="muted">
        这里只保存演示账号的显示名与连接状态。
        {import.meta.env.MODE === 'public-demo'
          ? '请使用虚构信息，所有账号均为模拟。'
          : '打开官方后台后，请独立登录并核对当前身份。'}
      </p>
    </>
  )
}
export function Leads() {
  const { state, submit, open, busy } = useWorkspace()
  const [stage, setStage] = useState('')
  const [q, setQ] = useState('')
  const leads = state.leads.filter(
    (l) =>
      (!stage || l.stage === stage) &&
      (l.name + l.note).toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <section className="panel table-panel">
      <div className="toolbar">
        <label className="search-field">
          <Search size={17} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索姓名或备注" />
        </label>
        <select aria-label="筛选跟进阶段" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">全部阶段</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <p className="muted">共 {leads.length} 条线索 · 手动登记，可追溯来源账号与内容</p>
      {leads.map((l) => {
        const a = state.accounts.find((a) => a.id === l.source)!
        return (
          <div className="lead" key={l.id}>
            <span className="tile blue">
              <UserRound size={18} />
            </span>
            <div>
              <h3>{l.name}</h3>
              <small>{l.note || '暂无备注'}</small>
            </div>
            <div>
              <span className="horizontal">
                <Logo id={a.channel} size={19} />
                {a.name}
              </span>
              {l.postId && (
                <button
                  className="text-button small"
                  onClick={() => open({ type: 'detail', id: l.postId! })}
                >
                  查看来源内容
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>
            <select
              disabled={busy}
              aria-label={l.name + ' 跟进阶段'}
              value={l.stage}
              onChange={(e) =>
                submit(
                  { type: 'stage', id: l.id, stage: e.target.value as typeof l.stage },
                  '跟进阶段已更新',
                )
              }
            >
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        )
      })}
      {!leads.length && <Empty>没有匹配的线索</Empty>}
    </section>
  )
}
export function Agent() {
  const { state, submit, busy, open } = useWorkspace()
  return (
    <>
      <section className="panel table-panel">
        <div className="section-head">
          <h2 className="horizontal">
            <Bot size={22} />
            发布 Agent
          </h2>
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              submit(
                { type: 'agent', running: !state.running },
                state.running ? '调度已暂停' : '调度已恢复',
              )
            }
          >
            {state.running ? (
              <>
                <Pause size={15} />
                暂停调度
              </>
            ) : (
              <>
                <Play size={15} />
                恢复调度
              </>
            )}
          </button>
        </div>
        <p className="notice">
          {state.running
            ? '运行中，每 5 秒检查一次本地队列。'
            : '调度已暂停，恢复后会继续执行到期任务。'}
          本地规则只生成文案和模拟回执，不会向平台发帖。
        </p>
        <h3>各渠道运营 SOP</h3>
        {channelIds.map((c) => (
          <button
            className="policy"
            key={c}
            aria-label={channels[c].name + ' 运营 SOP'}
            onClick={() =>
              open({ type: 'guide', accountId: state.accounts.find((a) => a.channel === c)!.id })
            }
          >
            <Logo id={c} />
            <b>{channels[c].name}</b>
            <span>
              {guides[c].format} · {guides[c].desk}
            </span>
            <small>
              {channels[c].mode === 'manual' ? '后台确认' : '模拟直发'} <ChevronRight size={14} />
            </small>
          </button>
        ))}
      </section>
      <section className="panel table-panel">
        <h2>运行记录</h2>
        {state.events.map((ev, i) => {
          const Icon =
            ev.kind === 'alert'
              ? AlertCircle
              : ev.kind === 'publish'
                ? CheckCircle2
                : ev.kind === 'write'
                  ? CalendarClock
                  : Activity
          return (
            <div className="event" key={i}>
              <Icon size={18} />
              <div>
                <b>{ev.title}</b>
                <small>{ev.detail}</small>
              </div>
              <small>
                {dateText(ev.time)} {clock(ev.time)}
              </small>
              {ev.postId && (
                <button
                  className="icon"
                  aria-label="查看关联内容"
                  onClick={() => open({ type: 'detail', id: ev.postId! })}
                >
                  <ChevronRight size={16} />
                </button>
              )}
            </div>
          )
        })}
      </section>
    </>
  )
}
