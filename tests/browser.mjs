// Test the built UI against an isolated in-memory workspace, never the user's database.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { chromium } from 'playwright'
import express from 'express'
import { repository } from '../src/agent/state.ts'
import { api } from '../src/api/routes.ts'

const demo = process.argv.includes('--demo')
const db = demo ? null : repository(':memory:')
const app = db ? api(db) : express()
app.use(express.static(demo ? 'dist/orbit-public' : 'web/dist'))
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  const errors = []
  if (demo)
    page.on('request', (req) => {
      if (!req.url().startsWith(url + '/') || req.url().includes('/api/') || req.method() !== 'GET')
        errors.push(req.url())
    })
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(4500)
  const exact = (name) => page.getByRole('button', { name, exact: true })
  const nav = (name) => page.locator('nav').getByText(name, { exact: true }).click()
  const close = () => exact('关闭').click()
  const modal = page.getByRole('dialog')
  const visible = async (text) =>
    page.getByText(text, { exact: true }).first().waitFor({ state: 'visible' })
  const screenshot = async (name) => {
    if (process.env.CAPTURE === '1')
      await page.screenshot({
        path: 'design/' + name + '.png',
        animations: 'disabled',
        fullPage: name === 'mobile',
      })
  }
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: /今日排期/ }).waitFor()
  if (demo) {
    await visible('独立演示')
    assert.equal(await page.getByText('小红书监控').count(), 0)
    assert.equal(await page.locator('a[href^="http"]').count(), 0)
  }
  async function tryCreation() {
    await exact('新建内容').click()
    await modal.getByText('创作助手', { exact: false }).first().click()
    await exact('试用示例').click()
    await exact('生成初稿').click()
    await exact('雨天徒步收包，你会怎么做？').click()
    await modal.getByText(/配图建议/).click()
    assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth))
    await exact('采用初稿').click()
    assert.equal(await page.getByLabel('内容标题').inputValue(), '雨天徒步收包，你会怎么做？')
    assert.match(await page.getByLabel('正文').inputValue(), /防水袋/)
    page.once('dialog', (d) => d.accept())
    await close()
    await modal.waitFor({ state: 'hidden' })
  }
  await screenshot('overview')
  await page.setViewportSize({ width: 390, height: 844 })
  await screenshot('mobile')
  await page.setViewportSize({ width: 1440, height: 960 })
  const flows = [
    ['red', '小红书', '仅自己可见', '处理评论', '封面点击率'],
    ['douyin', '抖音', '审核中', '巡检作品', '完播率'],
    ['mp', '微信公众号', '群发通知', '检查发表记录', '阅读人数'],
    ['wx', '微信视频号', '视频号助手', '巡检动态', '转发'],
    ['tiktok', 'TikTok', 'Direct Post', '分语言回复', '受众地区'],
    ['facebook', 'Facebook', '公共主页', '分派咨询', '链接点击'],
    ['x', 'X', '串帖', '检查串帖完整性', '引用'],
  ]
  await nav('Agent 中心')
  for (const [id, name, warning, action, metric] of flows) {
    await exact(name + ' 运营 SOP').click()
    const selector = modal.getByLabel('切换渠道账号')
    assert.equal(await selector.inputValue(), id)
    assert.match(await modal.innerText(), new RegExp(warning))
    if (demo) assert.equal(await modal.locator('a').count(), 0)
    if (id === 'mp') await screenshot('guide')
    await exact('日常管理').click()
    await visible(action)
    await exact('数据复盘').click()
    await visible(metric)
    if (id === 'tiktok') await visible('管理未连接账号')
    await close()
  }
  await nav('运营概览')
  await tryCreation()
  await exact('新建内容').click()
  await page.getByLabel('内容标题').fill('周末，去湖边看一场日落')
  await page.getByLabel('正文').fill('带上相机和一杯热茶，在长椅上等最后一束光。')
  await modal.getByText('山野日记').click()
  await modal.getByText('山野生活志').click()
  await exact('生成渠道版本').click()
  await modal.getByText('确认渠道版本').waitFor()
  await screenshot('compose')
  const checks = modal.locator('.guide-inline')
  await checks.first().locator('summary').click()
  await checks.last().locator('summary').click()
  const firstCheck = checks.first().getByRole('checkbox').first()
  const otherCheck = checks.last().getByRole('checkbox').first()
  await firstCheck.check()
  assert.equal(await otherCheck.isChecked(), false)
  await otherCheck.check()
  await modal.getByLabel('山野生活志 文案').fill('小红书新版本')
  await checks.first().locator('summary').click()
  assert.equal(await firstCheck.isChecked(), false)
  assert.equal(await otherCheck.isChecked(), true)
  await exact('定时发布').click()
  await checks.last().locator('summary').click()
  assert.equal(await otherCheck.isChecked(), false)
  page.once('dialog', (d) => d.dismiss())
  await page.keyboard.press('Escape')
  await modal.getByText('确认渠道版本').waitFor()
  page.once('dialog', (d) => d.accept())
  await close()
  await modal.waitFor({ state: 'hidden' })
  await page.getByLabel('报表时间范围').selectOption('30')
  await page.getByLabel('趋势指标').selectOption('1')
  await exact('查看待办').click()
  await modal.getByText('账号需重新连接').click()
  await exact('模拟重连').click()
  await modal.waitFor({ state: 'hidden' })
  await nav('渠道账号')
  await exact('添加账号').click()
  await page.getByLabel('账号显示名').fill('山野小号')
  await exact('添加演示账号').click()
  await visible('山野小号')
  await exact('山野小号 运营 SOP').click()
  await exact('为此账号新建内容').click()
  await visible('已选 1 个')
  assert.match(await modal.locator('.targets [aria-pressed="true"]').innerText(), /山野小号/)
  await close()
  await exact('添加账号').click()
  const longAccount = '测试用长账号'.repeat(6)
  await page.getByLabel('账号显示名').fill(longAccount)
  await exact('添加演示账号').click()
  await visible(longAccount)
  await nav('运营概览')
  await exact('新建内容').click()
  await exact('生成渠道版本').click()
  await visible('请填写内容标题')
  await page.getByLabel('内容标题').fill('春日预告')
  await page.getByLabel('正文').fill('一起去看春天的花。')
  await modal.getByText('山野小号').click()
  await modal.getByText('山野日记').click()
  await exact('生成渠道版本').click()
  await page.getByLabel('山野小号 文案').fill('小红书定制版本')
  await exact('保存草稿').click()
  await modal.waitFor({ state: 'hidden' })
  await page.reload()
  await nav('内容管理')
  await page.getByText('春日预告').first().click()
  await exact('生成渠道版本').click()
  assert.equal(await page.getByLabel('山野小号 文案').inputValue(), '小红书定制版本')
  await exact('确认模拟发布').click()
  await modal.getByText('待确认', { exact: true }).waitFor()
  await modal.getByText('已发布', { exact: true }).waitFor()
  await modal.getByText('发布与核验').click()
  await modal.getByText(/分析详情记录笔记 ID/).waitFor()
  await exact('模拟确认完成').click()
  await modal.getByText('待确认', { exact: true }).waitFor({ state: 'hidden' })
  await modal.getByText('封面点击率', { exact: true }).waitFor()
  await modal.getByText('登记线索', { exact: true }).first().click()
  await page.getByLabel('姓名或昵称').fill('访客一')
  await exact('保存线索').click()
  await modal.waitFor({ state: 'hidden' })
  await nav('客户线索')
  await page.getByLabel('访客一 跟进阶段').selectOption({ label: '沟通中' })
  await page.waitForFunction(
    () => document.querySelector('[aria-label="访客一 跟进阶段"]').value === '沟通中',
  )
  await page.reload()
  assert.equal(await page.getByLabel('访客一 跟进阶段').inputValue(), '沟通中')
  await page.getByText('查看来源内容').first().click()
  await modal.getByText('春日预告', { exact: true }).waitFor()
  await close()
  await nav('Agent 中心')
  await exact('暂停调度').click()
  await exact('恢复调度').click()
  await visible('暂停调度')
  await nav('发布日历')
  await exact('下一周').click()
  await exact('添加排期').click()
  await page.getByLabel('内容标题').fill('下周的直播')
  await page.getByLabel('正文').fill('露营装备的选择')
  await modal.getByText('山野日记').click()
  await exact('生成渠道版本').click()
  await exact('确认排期').click()
  await modal.getByText('已排期', { exact: true }).waitFor()
  await exact('取消投递').click()
  await exact('确认取消此账号').click()
  await modal.getByText('已取消', { exact: true }).waitFor()
  await close()
  await nav('数据分析')
  await visible('发布结果')
  await nav('运营概览')
  await exact('快速搜索').click()
  await page.getByPlaceholder('搜索内容或渠道账号').fill('000----')
  await visible('暂无搜索结果')
  await page.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })
  console.log(
    'PASS desktop: account, validation, custom draft, dispatch, CRM attribution, scheduler, calendar, search',
  )
  for (const width of [1190, 1060, 1024, 910, 390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of ['overview', 'posts', 'calendar', 'stats', 'leads', 'accounts', 'agent']) {
      await page.goto(url + '/#' + route)
      await page.waitForTimeout(90)
      const scroll = await page.evaluate(() => document.documentElement.scrollWidth)
      assert.ok(scroll <= width, route + ' overflows at ' + width + ' by ' + (scroll - width))
      if (route === 'agent') {
        await exact('微信视频号 运营 SOP').click()
        await modal.getByLabel('切换渠道账号').selectOption('mp')
        await visible('单独确认群发通知')
        for (const section of ['发布流程', '日常管理', '数据复盘']) {
          await exact(section).click()
          assert.ok(
            await modal.locator('.dialog-body').evaluate((el) => el.scrollWidth <= el.clientWidth),
            section + ' overflows at ' + width,
          )
        }
        await close()
      }
      if (route === 'accounts' && width === 320) {
        await exact(longAccount + ' 运营 SOP').click()
        assert.ok(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth))
        await modal.getByLabel('切换渠道账号').selectOption('mp')
        await exact('为此账号新建内容').click()
        assert.match(await modal.locator('.targets [aria-pressed="true"]').innerText(), /山野来信/)
        await close()
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await tryCreation()
  await exact('展开菜单').click()
  await nav('运营概览')
  await exact('新建内容').click()
  await page.getByLabel('内容标题').fill('周末，去湖边看一场日落')
  await page.getByLabel('正文').fill('带上相机和一杯热茶，在长椅上等最后一束光。')
  await modal.getByText('山野日记').click()
  await modal.getByText('山野生活志').click()
  await exact('生成渠道版本').click()
  await modal.getByText('确认渠道版本').waitFor()
  await exact('确认模拟发布').click()
  await modal.getByText('已发布', { exact: true }).waitFor()
  await exact('模拟确认完成').click()
  await modal.getByText('待确认', { exact: true }).waitFor({ state: 'hidden' })
  await close()
  assert.deepEqual(errors, [])
  console.log(
    'PASS responsive: 7 routes × 6 widths, channel guides, preflight isolation, mobile compose and manual confirmation',
  )
} finally {
  await browser?.close()
  server.close()
  db?.close()
}
