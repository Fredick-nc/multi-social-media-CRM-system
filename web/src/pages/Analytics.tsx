import { useState, useId } from 'react'
import {
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Heart,
  UserRoundPlus,
  Send,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { dateText, dayShift, channels, type Channel, number, useWorkspace } from '../shared'
import { Logo } from '../components/Elements'

const metrics = [
  {
    label: '总曝光量',
    icon: Eye,
    color: '#009f7f',
    values: [12840, 18630, 15120, 26740, 21680, 32760, 29380],
    last: [8240, 13130, 12090, 17260, 15840, 21620, 23010],
  },
  {
    label: '总互动量',
    icon: Heart,
    color: '#327af4',
    values: [1143, 1932, 1432, 1909, 1620, 2587, 2237],
    last: [1310, 1197, 1560, 1330, 1482, 1989, 1873],
  },
  {
    label: '新增粉丝',
    icon: UserRoundPlus,
    color: '#db7a1b',
    values: [329, 275, 450, 352, 578, 472, 520],
    last: [247, 320, 296, 393, 431, 380, 464],
  },
  {
    label: '发布内容',
    icon: Send,
    color: '#118aad',
    values: [3, 7, 4, 5, 3, 6, 4],
    last: [5, 6, 4, 7, 4, 3, 5],
  },
]
const rank: [Channel, number][] = [
  ['red', 0.304],
  ['douyin', 0.241],
  ['wx', 0.162],
  ['mp', 0.124],
  ['tiktok', 0.081],
  ['facebook', 0.055],
  ['x', 0.033],
]
const sum = (v: number[]) => v.reduce((n, x) => n + x, 0)
function series(metric: (typeof metrics)[number], period: number) {
  const older = Array.from({ length: 46 }, (_, i) =>
    Math.round(metric.last[i % 7] * (0.76 + 0.25 * Math.sin(i * 4.9) + i * 0.004)),
  )
  const data = [...older, ...metric.last, ...metric.values]
  return { values: data.slice(-period), last: data.slice(-period * 2, -period) }
}
function curve(data: number[], w: number, h: number, max: number, padding = 0) {
  const points = data.map((v, i) => [
    (i * w) / (data.length - 1),
    padding + (h - padding) * (1 - v / max),
  ])
  return points.reduce((d, [x, y], i) => {
    if (!i) return 'M0 ' + y
    const [prev, py] = points[i - 1],
      dx = (x - prev) * 0.41
    return d + ' C' + (prev + dx) + ' ' + py + ' ' + (x - dx) + ' ' + y + ' ' + x + ' ' + y
  }, '')
}
function Spark({ data, color }: { data: number[]; color: string }) {
  const id = useId()
  const min = Math.min(...data) * 0.78
  const path = curve(
    data.map((v) => v - min),
    112,
    46,
    Math.max(...data) - min,
    3,
  )
  return (
    <svg aria-hidden="true" className="spark" viewBox="0 0 112 46" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".2" />
          <stop offset="1" stopColor={color} stopOpacity=".01" />
        </linearGradient>
      </defs>
      <path d={path + ' V46 H0Z'} fill={'url(#' + id + ')'} />
      <path
        d={path}
        stroke={color}
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
    </svg>
  )
}
function Trend({ values, last }: { values: number[]; last: number[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const id = useId()
  const period = values.length
  const max = Math.max(...values, ...last)
  const step = 10 ** Math.floor(Math.log10(max / 4))
  const top = Math.ceil(max / 4 / step) * step * 4
  const now = Date.now()
  const dates = values.map((_, i) => dateText(dayShift(now, i - period + 1)))
  const path = curve(values, 600, 200, top)
  const active = hover !== null && hover < period ? hover : null
  return (
    <>
      <div className="legend">
        <span>
          <i />
          本期
        </span>
        <span>
          <i />
          上期
        </span>
        <b className={period === 7 ? 'last-reading compact-reading' : 'last-reading'}>
          {dates[period - 1]} · {number(values[period - 1])}
        </b>
      </div>
      <div
        className="plot"
        onMouseLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const { x, width } = e.currentTarget.getBoundingClientRect()
          setHover(
            Math.max(0, Math.min(period - 1, Math.round(((e.clientX - x) * (period - 1)) / width))),
          )
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <div className="gridline" key={i} style={{ top: i * 25 + '%' }}>
            <span>{number((top * (4 - i)) / 4)}</span>
          </div>
        ))}
        <svg
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          role="img"
          aria-label={'本期每日数据 ' + values.join('，') + '。上期 ' + last.join('，')}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#17ba92" stopOpacity=".21" />
              <stop offset="1" stopColor="#17ba92" stopOpacity=".012" />
            </linearGradient>
          </defs>
          <path d={path + 'V200H0Z'} fill={'url(#' + id + ')'} />
          <path
            d={curve(last, 600, 200, top)}
            fill="none"
            stroke="#85abcf"
            strokeDasharray="5 6"
            strokeLinecap="round"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={path}
            fill="none"
            stroke="#00a781"
            strokeWidth="2.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {values.map((v, i) => {
          const left = (i * 100) / (period - 1) + '%'
          return (
            <div key={i} className="axis" style={{ left }}>
              {(period === 7 || active === i || i === period - 1) && (
                <i style={{ top: 100 - (v / top) * 100 + '%' }} />
              )}
              {active === null && period === 7 && i === period - 1 && (
                <b
                  aria-hidden="true"
                  className="latest"
                  style={{ top: 100 - (v / top) * 100 + '%' }}
                >
                  {number(v)}
                </b>
              )}
              {(i === period - 1 ||
                period === 7 ||
                (i % (period === 14 ? 2 : 5) === 0 && i < period - 2)) && <span>{dates[i]}</span>}
              {active === i && (
                <div className="tooltip" style={i > period / 2 ? { right: 8 } : { left: 8 }}>
                  {dates[i]}
                  <br />
                  本期　{number(v)}
                  <br />
                  上期　{number(last[i])}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
export default function Analytics({ details = false }: { details?: boolean }) {
  const { period, open, state } = useWorkspace()
  const [metric, setMetric] = useState(0)
  const current = series(metrics[metric], period)
  const total = sum(current.values)
  const weights = rank.map(([, n], i) => n * (1 + Math.sin((i + 1) * (metric + period / 7)) * 0.12))
  const counts = weights.map((w) => Math.round((w / sum(weights)) * total))
  counts[0] += total - sum(counts)
  const rows = rank.map(([id], i) => ({ id, value: counts[i] })).sort((a, b) => b.value - a.value)
  return (
    <>
      <div className="kpis">
        {metrics.map((m, i) => {
          const s = series(m, period)
          const t = sum(s.values),
            pct = 100 * (t / sum(s.last) - 1)
          const Arrow = pct < 0 ? ArrowDownRight : ArrowUpRight
          return (
            <button
              className="panel kpi"
              key={m.label}
              onClick={() => setMetric(i)}
              aria-pressed={i === metric}
            >
              <span className="k-label">
                <span className="tile" style={{ backgroundColor: m.color + '21', color: m.color }}>
                  <m.icon size={20} />
                </span>
                {m.label}
              </span>
              <strong>{number(t)}</strong>
              <span className="change">
                <span className={pct < 0 ? 'negative' : 'positive'}>
                  <Arrow size={14} strokeWidth={2.4} />
                  {Math.abs(pct).toFixed(1)}%
                </span>
                较上期
              </span>
              <Spark color={m.color} data={s.values} />
            </button>
          )
        })}
      </div>
      <div className="columns analytics">
        <section className="panel trend">
          <div className="section-head">
            <h2>数据趋势</h2>
            <label className="select-wrap">
              <select
                aria-label="趋势指标"
                value={metric}
                onChange={(e) => setMetric(+e.target.value)}
              >
                {metrics.map((m, i) => (
                  <option value={i} key={i}>
                    {m.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          <Trend {...current} />
        </section>
        <section className="panel rank">
          <div className="section-head">
            <h2>渠道排行</h2>
            <span className="muted">{metrics[metric].label}</span>
          </div>
          <div className="ranking">
            {rows.map(({ id, value }) => {
              const account = state.accounts.find((a) => a.channel === id)!
              return (
                <button
                  key={id}
                  onClick={() => open({ type: 'account', account })}
                  title={'查看 ' + channels[id].name + ' 示例账号'}
                >
                  <Logo id={id} size={23} />
                  <span>{channels[id].name}</span>
                  <span className="bar">
                    <i style={{ width: (value / rows[0].value) * 100 + '%' }} />
                  </span>
                  <b>{number(value)}</b>
                </button>
              )
            })}
          </div>
        </section>
      </div>
      {details && (
        <section className="panel table-panel">
          <div className="section-head">
            <h2>发布结果</h2>
            <span className="muted">全部时间 · 按账号</span>
          </div>
          <p className="notice">
            上方为独立的历史示例报表，比较最近 {period} 天与前 {period}{' '}
            天。下方为本地记录，新投递没有真实曝光或互动数据。
          </p>
          {state.posts.flatMap((p) =>
            p.targets
              .filter((t) => t.status === 'sent')
              .map((t) => {
                const a = state.accounts.find((a) => a.id === t.accountId)!
                return (
                  <button
                    key={p.id + a.id}
                    className="result-row"
                    onClick={() => open({ type: 'detail', id: p.id })}
                  >
                    <Logo id={a.channel} />
                    <b>{p.title}</b>
                    <span>曝光 {t.views === undefined ? '—' : number(t.views)}</span>
                    <span>互动 {t.reactions === undefined ? '—' : number(t.reactions)}</span>
                    <ChevronRight size={15} />
                  </button>
                )
              }),
          )}
        </section>
      )}
    </>
  )
}
