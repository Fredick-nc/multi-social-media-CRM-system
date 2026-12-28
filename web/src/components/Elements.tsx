import { useRef, useEffect, type ReactNode } from 'react'
import { ChevronRight, X, Inbox } from 'lucide-react'
import {
  channels,
  type Channel,
  type Status,
  statusNames,
  type Post,
  useWorkspace,
  postStatus,
  clock,
  dateText,
} from '../shared'

export function Logo({ id, size = 26 }: { id: Channel; size?: number }) {
  const colors = {
    red: '#ff2249',
    douyin: '#121217',
    mp: '#12b667',
    wx: '#fc8614',
    tiktok: '#111118',
    facebook: '#1877f2',
    x: '#101113',
  }
  const note =
    'M15 5h4a5.9 5.9 0 0 0 5 5.3v4a10 10 0 0 1-5-1.8v7a6.8 6.8 0 1 1-8-6.8v4.1a2.8 2.8 0 1 0 4 2.7Z'
  return (
    <svg
      role="img"
      aria-label={channels[id].name}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="logo"
      fill="white"
    >
      <rect width="32" height="32" rx={id === 'facebook' ? 16 : 8.8} fill={colors[id]} />
      {id === 'red' ? (
        <text
          x="16"
          y="19.7"
          textAnchor="middle"
          fontWeight="900"
          fontFamily="PingFang SC,sans-serif"
          fontSize="9.6"
          letterSpacing="-.7"
        >
          小红书
        </text>
      ) : id === 'mp' ? (
        <>
          <path d="M5 15.5a9 7.7 0 1 1 3.7 6.2l-3 1.5 1-3.4A7.5 7.5 0 0 1 5 15.5" />
          <path
            stroke={colors.mp}
            strokeWidth="1.2"
            d="M28 19a7.4 6.4 0 1 0-3.5 5.6l2.8 1.1-.8-2.7a7 7 0 0 0 1.5-4"
          />
          {[
            [11, 14],
            [17, 14],
            [18, 18],
            [23, 18],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="1" fill={colors.mp} />
          ))}
        </>
      ) : id === 'wx' ? (
        <path
          d="M16 16C12 6 3 9 6 17s7 9 10-1 13-10 10-1-7 10-10 1Z"
          stroke="white"
          strokeWidth="3"
          fill="none"
          transform="rotate(-26 16 16)"
        />
      ) : id === 'facebook' ? (
        <path d="M18.7 32V20h4l.7-4.7h-4.7v-2.7c0-1.4.7-2.5 2.7-2.5h2.3V6a25 25 0 0 0-3.6-.3c-3.9 0-6.4 2.4-6.4 6.6v3H9.5V20h4.2v12Z" />
      ) : id === 'x' ? (
        <path
          fillRule="evenodd"
          d="M6 6h6.3l5.1 6.8L23 6h2l-6.7 8.1L26 26h-6.2l-5.6-7.9L7.7 26H5.6l7.7-9.3Zm3 1.6 11.6 16.8h2.3L11.5 7.6Z"
        />
      ) : (
        <>
          <path d={note} fill="#25f4ee" transform="translate(-1 -1)" />
          <path d={note} fill="#fe2c55" transform="translate(1 1)" />
          <path d={note} />
        </>
      )}
    </svg>
  )
}
export function Dialog({
  title,
  children,
  wide = false,
  dirty = false,
}: {
  title: string
  children: ReactNode
  wide?: boolean
  dirty?: boolean
}) {
  const { open } = useWorkspace()
  const ref = useRef<HTMLDialogElement>(null)
  function dismiss() {
    if (!dirty || window.confirm('尚有未保存的内容，确认放弃修改并关闭？')) open(null)
  }
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="dialog-frame">
        <div className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon" aria-label="关闭" onClick={dismiss}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={30} />
      {children}
    </div>
  )
}
export function Badge({ status }: { status: Status }) {
  return (
    <span className={'badge ' + status}>
      <i />
      {statusNames[status]}
    </span>
  )
}
export function PostRow({ post: p, compact = false }: { post: Post; compact?: boolean }) {
  const { state, open } = useWorkspace()
  const status = postStatus(p)
  const ids = p.targets.map((t) => state.accounts.find((a) => a.id === t.accountId)!.channel)
  const selected = Array.from(new Set(ids))
  return (
    <button
      className={'post-row ' + (compact ? 'compact' : '')}
      onClick={() =>
        open(status === 'draft' ? { type: 'compose', post: p } : { type: 'detail', id: p.id })
      }
    >
      <span className="time">
        {!compact && <small>{dateText(p.at)} </small>}
        {clock(p.at)}
      </span>
      <span className="subject">
        <img src={'/images/' + p.cover + '.jpg'} alt="" />
        <b>{p.title}</b>
      </span>
      <span className="logos">
        {selected.slice(0, 3).map((id) => (
          <Logo id={id} key={id} size={21} />
        ))}
        {ids.length > Math.min(3, selected.length) && (
          <small>+{ids.length - Math.min(3, selected.length)}</small>
        )}
      </span>
      <Badge status={status} />
      <ChevronRight size={15} className="arrow" />
    </button>
  )
}
