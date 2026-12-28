import { saveObservation } from './records.ts'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { Page } from 'playwright'
import {
  accessLabels,
  inspect,
  launchCreator,
  navigate,
  privateDirectory,
  requireAccount,
  showQr,
} from './browser.ts'
import { isNoteId, observe } from './metrics.ts'

// Only fill the two blank editorial fields. Upload, declarations and submission are separate decisions.
export async function fillDraft(
  page: Page,
  account: string,
  content: { title: string; body: string },
) {
  await requireAccount(page, account)
  if (
    typeof content?.title !== 'string' ||
    !content.title.trim() ||
    typeof content.body !== 'string' ||
    !content.body.trim()
  )
    throw new Error('标题和正文均需填写')
  const title = page.getByPlaceholder(/标题/).filter({ visible: true })
  const body = page.locator('[contenteditable="true"]:visible')
  if ((await title.count()) !== 1 || (await body.count()) !== 1)
    throw new Error('未唯一识别标题和正文，请检查编辑页和所需素材')
  if ((await title.inputValue()).trim() || (await body.innerText()).trim())
    throw new Error('已有未保存内容，未覆盖')
  await title.fill(content.title)
  await requireAccount(page, account)
  if ((await body.innerText()).trim()) throw new Error('正文已变化，未覆盖')
  await body.fill(content.body)
  if (
    (await title.inputValue()) !== content.title ||
    (await body.innerText()).trim() !== content.body.trim()
  )
    throw new Error('编辑器回读不一致，请人工核对')
  await requireAccount(page, account)
}

export async function runSession() {
  const { context, page } = await launchCreator()
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  let account = ''
  let timer: ReturnType<typeof setTimeout> | undefined
  let busy = false
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  context.on('close', () => {
    stop()
    terminal.close()
  })
  const read = async (noteId: string) => {
    if (!isNoteId(noteId)) throw new Error('请提供 24 位作品 ID')
    const snapshot = await observe(page, account, noteId)
    saveObservation(snapshot)
    console.log('已记录本机快照', new Date(snapshot.observedAt).toLocaleString(), snapshot.data)
  }
  function schedule(noteId: string, sourceUrl: string) {
    timer = setTimeout(
      async () => {
        if (busy || page.isClosed() || page.url() !== sourceUrl) {
          stop()
          console.log('页面发生变化，监控已暂停')
          return
        }
        busy = true
        try {
          await requireAccount(page, account)
          if (await page.locator('input[type=file], [contenteditable=true]').count())
            throw new Error('编辑页禁止刷新')
          await page.reload({ waitUntil: 'domcontentloaded' })
          await page
            .locator('table tbody tr:visible, .data-row .block-container .content:visible')
            .first()
            .waitFor()
          if (page.url() !== sourceUrl) throw new Error('页面已跳转')
          await read(noteId)
          if (timer) schedule(noteId, sourceUrl)
        } catch {
          stop()
          console.log('无法复核账号、页面或数据，监控已暂停')
        } finally {
          busy = false
        }
      },
      30 * 60 * 1000,
    )
  }
  console.log(
    'Orbit 小红书本地助手。命令：status、qr、account 昵称、发布笔记、笔记管理、数据看板、内容分析、fill、read 作品ID、watch 作品ID、stop。不会自动点击发布。',
  )
  for await (const line of terminal) {
    const [cmd, ...args] = line.trim().split(/\s+/)
    const value = args.join(' ')
    if (cmd === 'stop') {
      stop()
      console.log('已停止监控')
      continue
    }
    if (busy) {
      console.log('监控采集中，请稍后再操作')
      continue
    }
    if (cmd === 'status') {
      console.log(accessLabels[await inspect(page)])
      continue
    }
    if (timer) {
      console.log('请先输入 stop 停止监控')
      continue
    }
    busy = true
    try {
      switch (cmd) {
        case 'qr':
          await showQr(page)
          console.log('请查看官方窗口。若遇到安全限制，请停止操作。')
          break
        case 'account':
          account = ''
          await requireAccount(page, value)
          account = value
          console.log('已核对显示名。请人工确认实际身份。')
          break
        case '发布笔记':
        case '笔记管理':
        case '数据看板':
        case '数据中心':
        case '内容分析':
          await navigate(page, cmd, account)
          break
        case 'fill': {
          const content = JSON.parse(readFileSync(join(privateDirectory, 'draft.json'), 'utf8'))
          await fillDraft(page, account, content)
          console.log('已填入正文和标题，尚未发布，请核对素材、声明和可见范围。')
          break
        }
        case 'read':
        case 'watch':
          await read(value)
          if (cmd === 'watch') {
            if (await page.locator('input[type=file], [contenteditable=true]').count())
              throw new Error('编辑页禁止刷新')
            schedule(value, page.url())
            console.log('仅在本进程及本页面保持运行时每 30 分钟复核，stop 停止。')
          }
          break
        default:
          console.log('请使用上方列出的命令。')
      }
    } catch (e) {
      if (
        e instanceof Error &&
        e.name === 'Error' &&
        !('code' in e) &&
        e.message.length < 90 &&
        !e.message.includes('http')
      )
        console.log(e.message)
      else console.log('操作未完成，请核对文件与官方窗口状态。')
    } finally {
      busy = false
    }
  }
  stop()
}
