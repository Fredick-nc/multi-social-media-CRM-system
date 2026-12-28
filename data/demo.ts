import {
  channelIds,
  type State,
  type Post,
  type Cover,
  type Channel,
} from '../src/shared/domain.ts'
import { localModel } from '../src/models/adapter.ts'

export function demo(now: number): State {
  const names = [
    '山野生活志',
    '山野日记',
    '山野来信',
    '山野工作室',
    'Into The Wild',
    'Wild Studio',
    '@wild_notes',
  ]
  const accounts = channelIds.map((channel, i) => ({
    channel,
    id: channel,
    active: channel !== 'tiktok',
    name: names[i],
  }))
  function time(day: number, h: number, m = 0) {
    const d = new Date(now)
    d.setDate(d.getDate() + day)
    return d.setHours(h, m, 0, 0)
  }
  function post(
    id: string,
    title: string,
    body: string,
    cover: Cover,
    at: number,
    ids: Channel[],
    draft = false,
  ): Post {
    return {
      id,
      title,
      body,
      cover,
      at,
      targets: ids.map((channel, i) => {
        const target = { accountId: channel, copy: localModel.adapt(channel, title, body) }
        if (draft) return { ...target, status: 'draft' }
        if (at > now) return { ...target, status: 'queued' }
        if (channel === 'mp' && id === 'letter') return { ...target, status: 'manual' }
        return {
          ...target,
          status: 'sent',
          doneAt: at,
          receipt: 'sample-' + id + channel,
          views: 14768 - i * 3489,
          reactions: 983 - i * 231,
        }
      }),
    }
  }
  const posts = [
    post(
      'hike',
      '周末逃离城市，去山野徒步',
      '出发前查好天气，装好水和路餐。我们从林间小路出发，在午后走到了山顶。',
      'trail',
      time(0, 9, 30),
      ['red', 'douyin', 'wx'],
    ),
    post(
      'camp',
      '第一次露营，装备怎么选？',
      '从借一顶帐篷开始。挑一个离家近的营地，先试一晚，再决定哪些装备值得买。',
      'tent',
      time(0, 12),
      ['douyin', 'facebook'],
    ),
    post(
      'lake',
      '藏在山谷里的湖畔小屋',
      '清晨的湖面没有一丝风，坐在门口就能看见远山的倒影。',
      'lake',
      time(0, 16, 30),
      ['red', 'mp'],
    ),
    post(
      'coffee',
      '在山里，认真冲一杯咖啡',
      '折叠滤杯、手磨和一小包豆子，就是我的户外咖啡角。',
      'coffee',
      time(0, 20),
      ['wx', 'x'],
    ),
    post(
      'letter',
      '山野来信 Vol.12｜冬日漫游指南',
      '沿着林间步道走一段，带上一壶热茶，把冬日留给阳光。',
      'forest',
      time(-1, 19),
      ['mp'],
    ),
    post(
      'summit',
      '日落之前，抵达雪山脚下',
      '从山脚出发，沿着雪线记录这次日落。',
      'mountain',
      time(-2, 18),
      ['red', 'douyin', 'x'],
    ),
    post(
      'pack',
      '下次徒步，我会带上这五件小物',
      '头灯、纸质地图、水壶、手套和雨衣。',
      'trail',
      time(1, 10),
      ['red', 'douyin'],
    ),
    post('green', '森林里的自然课堂', '观察脚下的苔藓和头顶的树冠。', 'forest', time(2, 15), [
      'mp',
      'facebook',
    ]),
    post(
      'dawn',
      '在湖边等第一缕晨光',
      '薄雾散开前，天空慢慢亮起来。',
      'lake',
      now,
      ['red', 'x'],
      true,
    ),
  ]
  return {
    version: 1,
    running: true,
    accounts,
    posts,
    leads: [
      {
        id: 'l1',
        name: '周予',
        source: 'red',
        postId: 'summit',
        note: '咨询雪山路线和小团名额',
        stage: '待跟进',
        updated: now - 1800000,
      },
      {
        id: 'l2',
        name: '陈小北',
        source: 'douyin',
        postId: 'summit',
        note: '希望了解拍摄合作报价',
        stage: '待跟进',
        updated: now - 3600000,
      },
      {
        id: 'l3',
        name: '林溪',
        source: 'x',
        postId: 'summit',
        note: '已发送活动日程',
        stage: '沟通中',
        updated: now - 86400000,
      },
    ],
    events: [
      { time: now - 120000, kind: 'alert', title: 'TikTok 需要重新连接', detail: 'Into The Wild' },
      { time: now - 600000, kind: 'stats', title: '已生成渠道摘要', detail: '7 个渠道 · 示例数据' },
      {
        time: time(-1, 19),
        kind: 'alert',
        title: '等待后台确认',
        detail: '微信公众号 · 山野来信',
        postId: 'letter',
      },
    ],
  }
}
