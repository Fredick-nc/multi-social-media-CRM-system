import { useState } from 'react'
import { ChevronDown, ExternalLink, Plus } from 'lucide-react'
import { guides } from '../channelGuides'
import { channels, type Channel, useWorkspace } from '../shared'
import { Dialog, Logo } from './Elements'

const sections = { publish: '发布流程', manage: '日常管理', review: '数据复盘' }
type Section = keyof typeof sections

function Review({ channel }: { channel: Channel }) {
  const guide = guides[channel]
  return (
    <div className="guide-review">
      <h4>建议跟踪</h4>
      <div className="guide-metrics">
        {guide.metrics.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <p>{guide.review}</p>
      <small>以账号后台可见字段为准。记录数据更新时间，缺失值留空。</small>
    </div>
  )
}

export function ChannelGuide({ accountId }: { accountId: string }) {
  const { state, open } = useWorkspace()
  const [selected, setSelected] = useState(accountId)
  const [section, setSection] = useState<Section>('publish')
  const account = state.accounts.find((a) => a.id === selected)!
  const channel = account.channel
  const guide = guides[channel]
  const platform = channels[channel]
  const steps = section === 'publish' ? [...guide.prepare, ...guide.publish] : guide.manage
  return (
    <Dialog title="渠道运营 SOP" wide>
      <div className="dialog-body form-stack guide-body">
        <div className="guide-heading">
          <Logo id={channel} size={40} />
          <div>
            <h3>
              {platform.name} · {guide.format}
            </h3>
            <small>{guide.desk}</small>
          </div>
          <select
            aria-label="切换渠道账号"
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {state.accounts.map((a) => (
              <option value={a.id} key={a.id}>
                {channels[a.channel].name} · {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="guide-sections" role="group" aria-label="操作阶段">
          {(Object.keys(sections) as Section[]).map((s) => (
            <button key={s} aria-pressed={s === section} onClick={() => setSection(s)}>
              {sections[s]}
            </button>
          ))}
        </div>
        {section === 'review' ? (
          <Review channel={channel} />
        ) : (
          <ol className="guide-steps">
            {steps.map(([title, text]) => (
              <li key={title}>
                <b>{title}</b>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        )}
        <p className="notice">{guide.caution}</p>
        <small>这是操作指南。工作台只演练发布，不会向平台发送内容。</small>
      </div>
      <div className="dialog-actions">
        {import.meta.env.MODE !== 'public-demo' && (
          <a className="back" href={platform.url} target="_blank" rel="noreferrer">
            官方后台 <ExternalLink size={14} />
          </a>
        )}
        {account.active ? (
          <button
            className="primary"
            onClick={() => open({ type: 'compose', accountId: selected })}
          >
            <Plus size={16} />
            为此账号新建内容
          </button>
        ) : (
          <button className="secondary" onClick={() => open({ type: 'account', account })}>
            管理未连接账号
          </button>
        )}
      </div>
    </Dialog>
  )
}

// Ephemeral checks are scoped to one account and one version, never to a publication receipt.
export function Preflight({ channel }: { channel: Channel }) {
  const guide = guides[channel]
  const [checked, setChecked] = useState<string[]>([])
  return (
    <details className="guide-inline">
      <summary>
        <ChevronDown size={15} /> 发布前检查
        <small>
          {checked.length} / {guide.prepare.length}
        </small>
      </summary>
      {guide.prepare.map(([title, text]) => (
        <label key={title}>
          <input
            type="checkbox"
            checked={checked.includes(title)}
            onChange={(e) =>
              setChecked(
                e.target.checked ? [...checked, title] : checked.filter((s) => s !== title),
              )
            }
          />
          <span>
            {title}
            <small>{text}</small>
          </span>
        </label>
      ))}
      <p className="notice">{guide.caution}</p>
      <small>仅供本次核对，修改文案、调整排期或返回母稿后重置。</small>
    </details>
  )
}

export function FollowUp({ channel, sent }: { channel: Channel; sent: boolean }) {
  const guide = guides[channel]
  return (
    <details className="guide-inline">
      <summary>
        <ChevronDown size={15} /> {sent ? '复盘指标' : '发布与核验'}
      </summary>
      {sent ? (
        <Review channel={channel} />
      ) : (
        <>
          {guide.publish.map(([title, instruction]) => (
            <p key={title}>{instruction}</p>
          ))}
          <p className="notice">{guide.caution}</p>
        </>
      )}
    </details>
  )
}
