import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, type Page } from 'playwright'

export const creatorOrigin = 'https://creator.xiaohongshu.com'
export const privateDirectory = resolve('data/private/xiaohongshu')
export function isCreator(page: Page) {
  return new URL(page.url()).origin === creatorOrigin
}

export async function launchCreator() {
  const directory = resolve(privateDirectory, 'chrome')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const context = await chromium.launchPersistentContext(directory, {
    channel: 'chrome',
    headless: false,
    viewport: null,
  })
  const page =
    context.pages().find(isCreator) ??
    context.pages().find((p) => p.url() === 'about:blank') ??
    (await context.newPage())
  page.setDefaultTimeout(6000)
  if (!isCreator(page))
    await page.goto(creatorOrigin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.bringToFront()
  return { context, page }
}

export const accessLabels = {
  unknown: '尚未确认创作者身份',
  outside: '当前页面不在小红书创作服务平台',
  blocked: '遇到安全限制或验证，请在官方页面处理',
  sms: '等待登录，可在官方窗口切换扫码',
  qr: '等待使用小红书 App 扫码',
  expired: '登录二维码已过期，请在官方页面重新获取',
  workspace: '已识别创作后台，执行前仍需核对账号',
  closed: '官方页面已关闭',
}

export async function inspect(page: Page): Promise<keyof typeof accessLabels> {
  if (page.isClosed()) return 'closed'
  if (!isCreator(page)) return 'outside'
  // Probe only visible access indicators. No cookies, private endpoints or QR content.
  const visible = (re: RegExp) =>
    page
      .getByText(re)
      .filter({ visible: true })
      .count()
      .then((n) => n > 0)
  if (await visible(/安全限制|IP at risk|300012|完成安全验证|滑块验证|行为验证/i)) return 'blocked'
  if (await visible(/二维码.{0,5}(失效|过期)/)) return 'expired'
  if (await visible(/^短信登录$/)) return 'sms'
  if (await visible(/扫码登录|扫码登陆|打开小红书.*扫|请使用小红书.*扫/)) return 'qr'
  if (new URL(page.url()).pathname.startsWith('/login')) return 'unknown'
  if ((await visible(/^发布笔记$/)) && (await visible(/^(笔记管理|数据看板|数据中心)$/)))
    return 'workspace'
  return 'unknown'
}

export async function showQr(page: Page) {
  if ((await inspect(page)) !== 'sms') return
  const toggle = page.locator('img.css-wemwzq:visible')
  if (
    (await toggle.count()) !== 1 ||
    !(await toggle.evaluate((el) => getComputedStyle(el).cursor === 'pointer'))
  )
    throw new Error('无法确定扫码入口，请在官方页面手动切换')
  await toggle.click()
}

export async function requireAccount(page: Page, account: string) {
  if (!account.trim() || (await inspect(page)) !== 'workspace')
    throw new Error('请先在官方页面完成登录与验证')
  const header = page.locator('header, [role="banner"], nav, aside, .user-info, .user-name')
  const names = header.getByText(account, { exact: true }).filter({ visible: true })
  if ((await names.count()) !== 1) throw new Error('未能从导航区唯一核对目标账号，已停止')
}

export async function navigate(
  page: Page,
  entry: '发布笔记' | '笔记管理' | '数据看板' | '数据中心' | '内容分析',
  account: string,
) {
  await requireAccount(page, account)
  const link = page
    .locator('nav,aside,[role="navigation"],.d-new-menu,.publish-video')
    .getByText(entry, { exact: true })
    .filter({ visible: true })
  if ((await link.count()) !== 1) throw new Error('未找到唯一导航项，请在官方窗口打开相应页面')
  await link.click()
}
