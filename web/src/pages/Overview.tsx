import {
  ChevronRight,
  ClipboardCheck,
  Unplug,
  UserRoundPlus,
  RefreshCw,
  CircleCheck,
  Bot,
} from 'lucide-react'
import { useWorkspace, channels, pending, postStatus, sameDay, dateText } from '../shared'
import { PostRow, Empty } from '../components/Elements'
import Analytics from './Analytics'

export function Tasks({ expanded = false }: { expanded?: boolean }) {
  const { state, go, open } = useWorkspace()
  const { manual, reconnect, retry, leads, count } = pending(state)
  return (
    <div className="todos">
      {(expanded ? manual : manual.slice(0, 1)).map((item) => (
        <button
          key={item.id}
          onClick={() =>
            !expanded && manual.length > 1
              ? open({ type: 'todo' })
              : open({ type: 'detail', id: item.id })
          }
        >
          <span className="tile amber">
            <ClipboardCheck size={19} />
          </span>
          <span>
            <b>内容待确认</b>
            <small>{item.title}</small>
          </span>
          <strong>{expanded ? 1 : manual.length}</strong>
          <ChevronRight size={16} />
        </button>
      ))}
      {(expanded ? reconnect : reconnect.slice(0, 1)).map((item) => (
        <button
          key={item.id}
          onClick={() =>
            !expanded && reconnect.length > 1
              ? open({ type: 'todo' })
              : open({ type: 'account', account: item })
          }
        >
          <span className="tile red">
            <Unplug size={18} />
          </span>
          <span>
            <b>账号需重新连接</b>
            <small>
              {channels[item.channel].name} · {item.name}
            </small>
          </span>
          <strong>{expanded ? 1 : reconnect.length}</strong>
          <ChevronRight size={16} />
        </button>
      ))}
      {(expanded ? retry : retry.slice(0, 1)).map((item) => (
        <button
          key={item.id}
          onClick={() =>
            !expanded && retry.length > 1
              ? open({ type: 'todo' })
              : open({ type: 'detail', id: item.id })
          }
        >
          <span className="tile amber">
            <RefreshCw size={18} />
          </span>
          <span>
            <b>任务可重试</b>
            <small>{item.title}</small>
          </span>
          <strong>{expanded ? 1 : retry.length}</strong>
          <ChevronRight size={16} />
        </button>
      ))}
      {leads.length > 0 && (
        <button onClick={() => go('leads')}>
          <span className="tile blue">
            <UserRoundPlus size={18} />
          </span>
          <span>
            <b>新线索待跟进</b>
            <small>
              {leads
                .slice(0, 2)
                .map((l) => l.name)
                .join('、')}
            </small>
          </span>
          <strong>{leads.length}</strong>
          <ChevronRight size={16} />
        </button>
      )}
      {!state.running && (
        <button onClick={() => go('agent')}>
          <span className="tile amber">
            <Bot size={18} />
          </span>
          <b>发布 Agent 已暂停</b>
          <i />
          <ChevronRight size={16} />
        </button>
      )}
      {!count && state.running && (
        <div className="empty">
          <CircleCheck />
          所有待办已完成
        </div>
      )}
    </div>
  )
}
export function Overview() {
  const { state, go, open } = useWorkspace()
  const today = Date.now()
  const posts = state.posts
    .filter((p) => sameDay(p.at, today) && !['draft', 'cancelled'].includes(postStatus(p)))
    .sort((a, b) => a.at - b.at)
  return (
    <>
      <Analytics />
      <div className="columns lower">
        <section className="panel schedule">
          <div className="section-head">
            <h2>
              今日排期 <span className="small-date">{dateText(today)}</span>
            </h2>
            <button className="text-button" onClick={() => go('calendar')}>
              查看日历 <ChevronRight size={15} />
            </button>
          </div>
          {posts.length ? (
            posts.map((p) => <PostRow key={p.id} post={p} compact />)
          ) : (
            <Empty>
              今天还没有排期
              <button className="secondary" onClick={() => open({ type: 'compose' })}>
                新建内容
              </button>
            </Empty>
          )}
        </section>
        <section className="panel tasks">
          <div className="section-head">
            <h2>
              待处理事项{' '}
              <span className="counter">{pending(state).count + Number(!state.running)}</span>
            </h2>
            <button className="text-button" onClick={() => go('agent')}>
              Agent 中心 <ChevronRight size={15} />
            </button>
          </div>
          <Tasks />
        </section>
      </div>
    </>
  )
}
