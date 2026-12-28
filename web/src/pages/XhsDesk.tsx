import { useEffect, useState } from 'react'
import { ArrowLeft, ExternalLink, Clock3, RefreshCw } from 'lucide-react'
import type { Observation, Metrics } from '../../../src/channels/xiaohongshu/metrics'
import { dateText, clock, number } from '../shared'
import { Logo } from '../components/Elements'
import '../styles/xhs.css'

const indicators: [keyof Metrics, string][] = [
  ['impressions', '曝光'],
  ['views', '观看'],
  ['likes', '点赞'],
  ['comments', '评论'],
  ['saves', '收藏'],
  ['shares', '分享'],
]
const format = (n: number | null | undefined, unit = '') => (n == null ? '—' : number(n) + unit)
const stamp = (t: number) => dateText(t, true) + ' ' + clock(t)
export default function XhsDesk() {
  const [rows, setRows] = useState<Observation[]>([])
  const [id, setId] = useState('')
  const [status, setStatus] = useState('正在读取本机记录…')
  async function load() {
    try {
      const res = await fetch('/api/xhs/observations')
      if (!res.ok) throw Error()
      const data: Observation[] = await res.json()
      setRows(data)
      setStatus(data.length ? '' : '还没有笔记快照')
    } catch {
      setStatus('无法读取快照，请检查本机监控服务')
    }
  }
  useEffect(() => {
    document.title = '小红书笔记监控 · Orbit CRM'
    load()
    const timer = setInterval(load, 30000)
    return () => clearInterval(timer)
  }, [])
  const notes = [...new Map(rows.map((r) => [r.noteId, r.account])).entries()]
  const history = rows.filter((r) => r.noteId === (id || rows[0]?.noteId))
  const [latest, prev] = history
  const account = latest?.account
  const detail = history.find((s) => s.detail)?.detail
  const official = 'https://creator.xiaohongshu.com/statistics/'
  return (
    <div className="xhs-desk">
      <div className="section-head">
        <a href="http://127.0.0.1:4310/#stats">
          <ArrowLeft size={15} />
          Orbit 工作台
        </a>
        <a href={official + 'data-analysis'} target="_blank" rel="noreferrer">
          官方内容分析
          <ExternalLink size={14} />
        </a>
      </div>
      <header>
        <Logo id="red" size={35} />
        <h1>小红书笔记监控</h1>
        <button className="secondary small" onClick={load}>
          <RefreshCw size={14} />
          重读快照
        </button>
      </header>
      {status && (
        <p role="status" className="notice">
          {status}
        </p>
      )}
      {latest && (
        <>
          <section className="panel xhs-primary">
            <div className="section-head wrap">
              <h2>
                {account}{' '}
                <small>
                  创作服务平台 · {latest.source === 'creator-detail' ? '笔记详情' : '内容分析'}
                </small>
              </h2>
              {notes.length > 1 && (
                <select
                  value={latest.noteId}
                  aria-label="选择笔记"
                  onChange={(e) => setId(e.target.value)}
                >
                  {notes.map(([key, name]) => (
                    <option key={key} value={key}>
                      {name} · {key.slice(-8)}
                    </option>
                  ))}
                </select>
              )}
              <a
                href={official + 'note-detail?noteId=' + latest.noteId}
                target="_blank"
                rel="noreferrer"
              >
                核对原始数据 <ExternalLink size={14} />
              </a>
            </div>
            <p className="muted">
              发布于 {detail?.published ?? '—'}　·　作品 ID {latest.noteId}
            </p>
            <div className="xhs-values">
              {indicators.map(([key, label]) => {
                const v = latest.data[key],
                  last = prev?.data[key]
                const diff = v != null && last != null ? v - last : null
                return (
                  <div key={key}>
                    <span>{label}</span>
                    <strong>{format(v)}</strong>
                    <small>
                      {v == null
                        ? '平台暂未提供'
                        : diff == null
                          ? '首次可比值'
                          : '较上次 ' + (diff > 0 ? '+' : '') + number(diff)}
                    </small>
                  </div>
                )
              })}
            </div>
            <div className="horizontal wrap xhs-detail">
              <span>
                封面点击率　<b>{format(latest.detail?.ctr, '%')}</b>
              </span>
              <span>
                平均观看时长　<b>{format(latest.detail?.seconds, ' 秒')}</b>
              </span>
              <span>
                涨粉　<b>{format(latest.detail?.followers)}</b>
              </span>
            </div>
          </section>
          <section className="panel">
            <div className="section-head wrap">
              <h2>采集记录</h2>
              <small className="horizontal">
                <Clock3 size={14} />
                本机时间 · {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </small>
            </div>
            <div className="xhs-history">
              <table>
                <thead>
                  <tr>
                    <th>记录时间</th>
                    {indicators.map(([key, name]) => (
                      <th key={key}>{name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((r, i) => (
                    <tr key={i}>
                      <td>{stamp(r.observedAt)}</td>
                      {indicators.map(([key]) => (
                        <td key={key}>{format(r.data[key])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="notice">
              平台基础数据更新至 {latest.detail?.updated ?? '未知时间'}
              ，观看和互动以采集时页面显示为准。此页每 30 秒重读本机记录，不会主动访问小红书。
            </p>
          </section>
        </>
      )}
    </div>
  )
}
