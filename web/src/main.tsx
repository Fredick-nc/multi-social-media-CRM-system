import { createRoot } from 'react-dom/client'
import { useEffect, useState, useRef } from 'react'
import {
  CalendarDays,
  ChevronDown,
  ChevronsUpDown,
  Search,
  Bell,
  Plus,
  Menu,
  CircleHelp,
  Settings2,
  Bot,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import {
  Context,
  pages,
  pending,
  request,
  type Workspace,
  type State,
  type Page,
  type Modal,
} from './shared'
import XhsDesk from './pages/XhsDesk'
import Dialogs from './components/Dialogs'
import { Overview } from './pages/Overview'
import Analytics from './pages/Analytics'
import { Agent, Accounts, Leads, Posts, Calendar } from './pages/Management'
import './style.css'

function currentPage(): Page {
  const page = location.hash.slice(1)
  return Object.hasOwn(pages, page) ? (page as Page) : 'overview'
}

function App() {
  const [state, setState] = useState<State | null>(null)
  const [page, setPage] = useState<Page>(currentPage)
  const [modal, open] = useState<Modal | null>(null)
  const [period, setPeriod] = useState(7)
  const [message, notify] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [mini, setMini] = useState(false)
  const lock = useRef(false)
  function go(next: Page) {
    location.hash = next
    setPage(next)
    setDrawer(false)
    open(null)
    window.scrollTo(0, 0)
  }
  async function refresh() {
    try {
      const next = await request<State>('workspace')
      setState((prev) => (prev && prev.version > next.version ? prev : next))
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }
  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, 5000)
    function navigate() {
      setPage(currentPage())
      open(null)
      setDrawer(false)
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key === 'Escape') setDrawer(false)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open((old) => old ?? { type: 'search' })
      }
    }
    window.addEventListener('keydown', shortcut)
    window.addEventListener('hashchange', navigate)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', shortcut)
    }
  }, [])
  useEffect(() => {
    document.title = pages[page].label + ' · Orbit CRM'
  }, [page])
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => notify(''), 3200)
      return () => clearTimeout(timer)
    }
  }, [message])
  useEffect(() => {
    if (!modal || !message) return
    const el = document.createElement('div')
    el.className = 'toast'
    el.setAttribute('role', 'status')
    el.textContent = message
    document.querySelector('dialog')?.appendChild(el)
    return () => el.remove()
  }, [message, modal])
  if (!state)
    return (
      <div className="loading">
        {offline ? (
          <>
            <p>无法连接本地服务</p>
            <button className="secondary" onClick={refresh}>
              重试
            </button>
          </>
        ) : (
          '正在打开工作空间…'
        )}
      </div>
    )
  const submit: Workspace['submit'] = async (command, msg) => {
    if (lock.current) return null
    lock.current = true
    setBusy(true)
    try {
      const result = await request<State>('commands', { command, version: state.version })
      setState((prev) => (prev && prev.version > result.version ? prev : result))
      notify(msg)
      return result
    } catch (e) {
      notify(e instanceof Error ? e.message : '无法保存，请重试')
      await refresh()
      return null
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const todo = pending(state)
  function navigation(keys: Page[]) {
    return keys.map((key) => {
      const { icon: Icon, label } = pages[key]
      return (
        <button
          className="nav-item"
          key={key}
          title={label}
          aria-current={page === key ? 'page' : undefined}
          onClick={() => go(key)}
        >
          <Icon size={19} />
          <span>{label}</span>
          {key === 'leads' && todo.leads.length > 0 && <small>{todo.leads.length}</small>}
        </button>
      )
    })
  }
  function popup(next: Modal) {
    setDrawer(false)
    open(next)
  }
  const isStats = page === 'overview' || page === 'stats'
  return (
    <Context.Provider value={{ state, go, open, submit, busy, notify, period, setPeriod }}>
      <div className={'app' + (mini ? ' mini' : '') + (drawer ? ' expanded' : '')}>
        {drawer && (
          <button aria-label="关闭导航" className="scrim" onClick={() => setDrawer(false)} />
        )}
        <aside>
          <div className="brand">
            <img src="/mark.svg" alt="Orbit" /> <span>Orbit</span> <sup>CRM</sup>
            <button
              className="icon collapse"
              title={mini ? '展开导航' : '折叠导航'}
              onClick={() => setMini(!mini)}
            >
              {mini ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
          </div>
          <button className="studio" onClick={() => popup({ type: 'profile' })} title="山野工作室">
            <img src="/images/mountain.jpg" alt="" />
            <span>山野工作室</span>
            <ChevronsUpDown size={15} />
          </button>
          <nav>
            <h5>工作台</h5>
            {navigation(['overview', 'posts', 'calendar', 'stats', 'leads'])}
            <h5>管理</h5>
            {navigation(['accounts', 'agent'])}
            {import.meta.env.MODE !== 'public-demo' && (
              <a href="http://127.0.0.1:4312/xiaohongshu" className="nav-item" title="小红书监控">
                <img src="/mark.svg" alt="" width="19" />
                <span>小红书监控</span>
              </a>
            )}
          </nav>
          <div className="side-bottom">
            <button className="agent-link" onClick={() => go('agent')}>
              <Bot size={18} />
              <span>发布 Agent</span>
              <small className={state.running ? 'positive' : 'negative'}>
                <i />
                {state.running ? '运行中' : '已暂停'}
              </small>
            </button>
            <button className="nav-item" title="使用指南" onClick={() => popup({ type: 'help' })}>
              <CircleHelp size={18} />
              <span>使用指南</span>
            </button>
            <button
              className="user"
              onClick={() => popup({ type: 'profile' })}
              title="我的工作空间"
            >
              <img src="/images/avatar.jpg" alt="" />
              <div>
                <b>林序</b>
                <small>管理员 · 演示空间</small>
              </div>
              <Settings2 size={17} />
            </button>
          </div>
        </aside>
        <main>
          <header>
            <button className="icon mobile" aria-label="展开菜单" onClick={() => setDrawer(true)}>
              <Menu size={22} />
            </button>
            <h1>{pages[page].label}</h1>
            <span className="demo-tag" title="演示空间仅使用虚构数据，不会真实发布">
              {import.meta.env.MODE === 'public-demo' ? '独立演示' : '演示'}
            </span>
            <div className="header-actions">
              <button
                className="icon search"
                title="快速搜索 ⌘ K"
                aria-label="快速搜索"
                onClick={() => open({ type: 'search' })}
              >
                <Search size={17} />
                <span>搜索内容或渠道账号</span>
                <kbd>⌘ K</kbd>
              </button>
              <button
                className="icon bell"
                title="查看待办"
                aria-label="查看待办"
                onClick={() => open({ type: 'todo' })}
              >
                <Bell size={20} />
                {(todo.count > 0 || !state.running) && <i />}
              </button>
              <span className="divider" />
              {isStats && (
                <label className="period select-wrap">
                  <CalendarDays size={16} />
                  <select
                    aria-label="报表时间范围"
                    value={period}
                    onChange={(e) => setPeriod(+e.target.value)}
                  >
                    {[7, 14, 30].map((n) => (
                      <option key={n} value={n}>
                        近 {n} 天
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
              )}
              <button
                className="primary new"
                aria-label={
                  page === 'accounts' ? '添加账号' : page === 'leads' ? '登记线索' : '新建内容'
                }
                onClick={() =>
                  open({
                    type: page === 'accounts' ? 'account' : page === 'leads' ? 'lead' : 'compose',
                  })
                }
              >
                <Plus size={18} />
                <span>
                  {page === 'accounts' ? '添加账号' : page === 'leads' ? '登记线索' : '新建内容'}
                </span>
              </button>
            </div>
          </header>
          {offline && (
            <div role="alert" className="error">
              与本地服务断开，正在尝试重新连接…
            </div>
          )}
          {page === 'overview' ? (
            <Overview />
          ) : page === 'stats' ? (
            <Analytics details />
          ) : page === 'accounts' ? (
            <Accounts />
          ) : page === 'agent' ? (
            <Agent />
          ) : page === 'calendar' ? (
            <Calendar />
          ) : page === 'leads' ? (
            <Leads />
          ) : (
            <Posts />
          )}
          <footer>
            {import.meta.env.MODE === 'public-demo'
              ? '虚构数据 · 修改仅在当前标签页保存 · 不会真实发布'
              : '本地演示 · 数据与发布结果均为模拟'}
          </footer>
        </main>
        {modal && <Dialogs modal={modal} />}
        {message && !modal && (
          <div className="toast" role="status">
            {message}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  import.meta.env.MODE !== 'public-demo' && location.pathname === '/xiaohongshu' ? (
    <XhsDesk />
  ) : (
    <App />
  ),
)
