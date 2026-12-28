export interface Brief {
  topic: string
  reader: string
  facts: string
  goal: '收藏' | '讨论'
}

export const sampleBrief: Brief = {
  topic: '雨天徒步收包',
  reader: '第一次雨天徒步的人',
  facts:
    '雨衣放在背包顶层，伸手就能拿到。\n备用衣物分装在防水袋里。\n包底留一个空袋，回程装湿袜子。',
  goal: '收藏',
}

// No inference or claims beyond the supplied lines. Suggestions are not publish commands.
export function createDraft(brief: Brief) {
  const topic = brief.topic.trim()
  const reader = brief.reader.trim()
  const points = [
    ...new Set(
      brief.facts
        .split(/\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ]
  if (!topic || !reader) throw Error('请填写选题和目标读者')
  if (topic.length > 12 || reader.length > 40 || brief.facts.length > 2000)
    throw Error('请精简选题、读者或素材')
  if (points.length < 2 || points.length > 7) throw Error('请分行填写 2 至 7 条不同的事实')
  const list = brief.goal === '收藏'
  const titles = [topic + '的' + points.length + '个细节', topic + '，你会怎么做？', '聊聊' + topic]
  if (!list) titles.reverse()
  const intro = list
    ? '给' + reader + '的一份' + topic + '清单，可以逐条对照。'
    : '想和' + reader + '聊聊' + topic + '。'
  const paragraphs = points.map((p, i) => (list ? i + 1 + ' · ' + p : p))
  const ending = list ? '需要时可以收藏这份清单。' : '如果只能留下一条，你会选哪条？为什么？'
  return {
    titles,
    body: [intro, ...paragraphs, ending].join('\n\n'),
    cover:
      '竖版 3:4 · 主标题「' +
      topic +
      '」 · ' +
      (list ? points.length + ' 个要点' : '用提问引出讨论'),
    frames: points.map((p, i) => '图 ' + (i + 2) + ' · ' + p),
  }
}
