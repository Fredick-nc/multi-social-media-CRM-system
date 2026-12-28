import { useState } from 'react'
import { Sparkles, ChevronDown } from 'lucide-react'
import { createDraft, sampleBrief, type Brief } from '../../../src/shared/creation'

export function Creation({
  brief,
  onChange,
  apply,
  replacing,
}: {
  brief: Brief
  onChange: (brief: Brief) => void
  apply: (title: string, body: string) => void
  replacing: boolean
}) {
  const [expanded, expand] = useState(false)
  const [preview, show] = useState<ReturnType<typeof createDraft>>()
  const [selected, select] = useState(0)
  const [error, warn] = useState('')
  function change(patch: Partial<Brief>) {
    onChange({ ...brief, ...patch })
    warn('')
    show(undefined)
    select(0)
  }
  function generate() {
    try {
      show(createDraft(brief))
    } catch (e) {
      warn((e as Error).message)
    }
  }
  return (
    <section className="creation">
      <button
        className="creation-toggle"
        aria-expanded={expanded}
        onClick={() => expand(!expanded)}
      >
        <Sparkles size={16} /> 创作助手 <small>用素材生成初稿</small>
        <ChevronDown size={16} />
      </button>
      {expanded && (
        <div className="creation-fields">
          <div className="section-head wrap">
            <small>本地模板 · 只使用你提供的事实</small>
            {!brief.reader && !brief.topic && !brief.facts && (
              <button className="text-button" onClick={() => change(sampleBrief)}>
                试用示例
              </button>
            )}
          </div>
          <div className="creation-inputs">
            <label>
              选题
              <input
                maxLength={12}
                placeholder="例如，雨天徒步收包"
                value={brief.topic}
                onChange={(e) => change({ topic: e.target.value })}
              />
            </label>
            <label>
              目标读者
              <input
                maxLength={40}
                placeholder="写给谁看"
                value={brief.reader}
                onChange={(e) => change({ reader: e.target.value })}
              />
            </label>
            <label>
              创作目标
              <select
                value={brief.goal}
                onChange={(e) => change({ goal: e.target.value as Brief['goal'] })}
              >
                <option value="收藏">实用清单</option>
                <option value="讨论">引发讨论</option>
              </select>
            </label>
          </div>
          <label>
            已核实的素材
            <textarea
              rows={3}
              placeholder="每行一个要点，共 2 至 7 条。请勿输入个人信息。"
              maxLength={2000}
              value={brief.facts}
              onChange={(e) => change({ facts: e.target.value })}
            />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {!preview ? (
            <button onClick={generate} className="secondary small">
              生成初稿
            </button>
          ) : (
            <div className="creation-result">
              <h4>选一个标题</h4>
              <div className="horizontal wrap">
                {preview.titles.map((s, i) => (
                  <button
                    key={s}
                    className="secondary small"
                    aria-pressed={selected === i}
                    onClick={() => select(i)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <p>{preview.body}</p>
              <details>
                <summary>配图建议 · 共 {preview.frames.length + 1} 张</summary>
                <p>{[preview.cover, ...preview.frames].join('\n')}</p>
              </details>
              <button
                className="primary small"
                onClick={() => {
                  if (replacing && !window.confirm('将替换当前标题和正文，继续吗？')) return
                  apply(preview.titles[selected], preview.body)
                  expand(false)
                }}
              >
                采用初稿
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
