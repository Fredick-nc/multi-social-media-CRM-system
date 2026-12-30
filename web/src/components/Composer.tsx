import { useState } from 'react'
import { Check, Sparkles, CalendarClock, Send, ArrowLeft } from 'lucide-react'
import {
  channels,
  covers,
  useWorkspace,
  type Post,
  type Draft,
  type Cover,
  request,
  clock,
  dateText,
  sameDay,
} from '../shared'
import { Dialog, Logo } from './Elements'
import { Creation } from './Creation'
import { Preflight } from './ChannelGuide'
import type { Brief } from '../../../src/shared/creation'

const labels = ['湖畔', '徒步', '露营', '森林', '咖啡', '雪山']

export function Composer({
  post,
  day,
  accountId,
}: {
  post?: Post
  day?: number
  accountId?: string
}) {
  const { open, submit, state, busy } = useWorkspace()
  const [brief, setBrief] = useState<Brief>({ topic: '', reader: '', facts: '', goal: '收藏' })
  const [title, setTitle] = useState(post?.title ?? '')
  const [body, setBody] = useState(post?.body ?? '')
  const [cover, setCover] = useState<Cover>(post?.cover ?? 'lake')
  const initialAccounts = post?.targets.map((t) => t.accountId) ?? (accountId ? [accountId] : [])
  const [selected, setSelected] = useState(initialAccounts)
  const [copies, setCopies] = useState<Record<string, string>>(
    Object.fromEntries(post?.targets.map((t) => [t.accountId, t.copy]) ?? []),
  )
  const [original, setOriginal] = useState([title, body])
  const [review, setReview] = useState(false)
  const initialTime =
    day && !sameDay(day, Date.now()) ? new Date(day).setHours(10, 0, 0, 0) : Date.now() + 3600000
  const [schedule, setSchedule] = useState(!!day)
  const [when, setWhen] = useState(dateText(initialTime, true) + 'T' + clock(initialTime))
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)
  const targets = state.accounts.filter((a) => selected.includes(a.id))
  const changed = original[0] !== title || original[1] !== body
  function validate(draft = false) {
    if (!title.trim()) setError('请填写内容标题')
    else if (!draft && !body.trim()) setError('请填写正文，再生成各渠道的文案')
    else if (!selected.length) setError('请至少选择一个渠道账号')
    else {
      setError('')
      return true
    }
    return false
  }
  async function generate() {
    if (!validate()) return
    setGenerating(true)
    try {
      const variants = await Promise.all(
        targets.map(async (a) => {
          const text =
            (!changed && copies[a.id]) ||
            (await request<{ copy: string }>('variants', { title, body, channel: a.channel })).copy
          return [a.id, text]
        }),
      )
      setCopies(Object.fromEntries(variants))
      setOriginal([title, body])
      setReview(true)
    } catch {
      setError('文案生成失败，请检查本地服务后重试')
    } finally {
      setGenerating(false)
    }
  }
  async function save(action: Draft['action']) {
    if (!validate(action === 'draft')) return
    const at = new Date(when).getTime()
    if (action === 'schedule' && (!Number.isFinite(at) || at <= Date.now())) {
      setError('请选择未来的发布时间')
      return
    }
    const input: Draft = {
      id: post?.id,
      title,
      body,
      cover,
      at: action === 'schedule' ? at : Date.now(),
      action,
      targets: targets.map((a) => ({ accountId: a.id, copy: changed ? '' : (copies[a.id] ?? '') })),
    }
    if (action !== 'draft' && input.targets.some((t) => !t.copy.trim())) {
      setError('每个账号都需要填写发布文案')
      return
    }
    const result = await submit(
      { type: 'post', input },
      action === 'draft' ? '已保存到内容管理' : '已提交本地发布计划',
    )
    if (result)
      open(action === 'draft' ? null : { type: 'detail', id: post?.id ?? result.posts[0].id })
  }
  const dirty =
    Boolean(brief.topic || brief.reader || brief.facts) ||
    title !== (post?.title ?? '') ||
    body !== (post?.body ?? '') ||
    cover !== (post?.cover ?? 'lake') ||
    targets.length !== initialAccounts.length ||
    targets.some(
      (a) =>
        !initialAccounts.includes(a.id) ||
        (post?.targets.find((t) => t.accountId === a.id)?.copy ?? '') !== (copies[a.id] ?? ''),
    )
  return (
    <Dialog dirty={dirty} title={review ? '确认渠道版本' : post ? '编辑草稿' : '新建内容'} wide>
      <div className="dialog-body form-stack" key={String(review)}>
        {!review ? (
          <fieldset disabled={generating || busy} className="form-stack">
            <Creation
              brief={brief}
              onChange={setBrief}
              replacing={Boolean(title || body)}
              apply={(heading, text) => {
                setTitle(heading)
                setBody(text)
                setError('')
              }}
            />
            <label>
              内容标题
              <input
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给这篇内容起个标题"
              />
            </label>
            <label>
              正文
              <textarea
                rows={5}
                value={body}
                maxLength={4000}
                onChange={(e) => setBody(e.target.value)}
                placeholder="写下内容，下一步可为不同账号分别调整…"
              />
            </label>
            <div>
              <h4>演示封面</h4>
              <div className="covers">
                {covers.map((c, i) => (
                  <button
                    aria-label={labels[i]}
                    key={c}
                    aria-pressed={c === cover}
                    onClick={() => setCover(c)}
                  >
                    <img alt="" src={'/images/' + c + '.jpg'} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h4>
                渠道账号 <small>已选 {targets.length} 个</small>
              </h4>
              <div className="targets">
                {state.accounts.map((a) => (
                  <button
                    key={a.id}
                    aria-pressed={selected.includes(a.id)}
                    onClick={() =>
                      setSelected((prev) =>
                        prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id],
                      )
                    }
                  >
                    <Logo id={a.channel} size={23} />
                    <div>
                      {channels[a.channel].name}
                      <small>
                        {a.name}
                        {a.active ? '' : ' · 需重连'}
                      </small>
                    </div>
                    {selected.includes(a.id) && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>
            {changed && Object.keys(copies).length > 0 && (
              <small>母稿已改动，继续或保存时将替换旧渠道版本。</small>
            )}
          </fieldset>
        ) : (
          <>
            <p className="notice">
              本地规则生成，可逐条修改。演示不会上传素材或真实发帖。
              {!state.running && ' 发布 Agent 已暂停，恢复后才会处理任务。'}
            </p>
            {targets.map((a) => (
              <div key={a.id} className="variant">
                <h4>
                  <Logo id={a.channel} size={21} />
                  {channels[a.channel].name} · {a.name}
                  <small>
                    {!a.active
                      ? '需重连'
                      : channels[a.channel].mode === 'direct'
                        ? '模拟直发'
                        : '后台确认'}
                  </small>
                </h4>
                <p className="muted">{channels[a.channel].guidance}</p>
                <textarea
                  aria-label={a.name + ' 文案'}
                  maxLength={5000}
                  rows={Math.min(10, Math.max(4, copies[a.id].split('\n').length))}
                  value={copies[a.id]}
                  onChange={(e) => setCopies({ ...copies, [a.id]: e.target.value })}
                />
                <Preflight
                  key={JSON.stringify([copies[a.id], schedule && when])}
                  channel={a.channel}
                />
              </div>
            ))}
            <div className="horizontal wrap">
              <button
                className="secondary"
                aria-pressed={!schedule}
                onClick={() => setSchedule(false)}
              >
                <Send size={16} />
                立即处理
              </button>
              <button
                className="secondary"
                aria-pressed={schedule}
                onClick={() => setSchedule(true)}
              >
                <CalendarClock size={17} />
                定时发布
              </button>
              {schedule && (
                <input
                  type="datetime-local"
                  aria-label="发布时间"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                />
              )}
            </div>
            {schedule && (
              <small>按本机时区 {Intl.DateTimeFormat().resolvedOptions().timeZone} 执行</small>
            )}
          </>
        )}
      </div>
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
      <div className="dialog-actions">
        {review && (
          <button
            className="text-button back"
            onClick={() => {
              setReview(false)
              setError('')
            }}
          >
            <ArrowLeft size={16} />
            返回
          </button>
        )}
        <button disabled={busy || generating} className="secondary" onClick={() => save('draft')}>
          保存草稿
        </button>
        {review ? (
          <button
            disabled={busy}
            className="primary"
            onClick={() => save(schedule ? 'schedule' : 'now')}
          >
            {schedule ? '确认排期' : '确认模拟发布'}
          </button>
        ) : (
          <button className="primary" disabled={busy || generating} onClick={generate}>
            <Sparkles size={16} />
            {generating ? '生成中…' : '生成渠道版本'}
          </button>
        )}
      </div>
    </Dialog>
  )
}
