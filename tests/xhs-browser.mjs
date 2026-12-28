// Offline fixture only. The test browser never contacts the platform.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import {
  inspect,
  showQr,
  requireAccount,
  creatorOrigin,
} from '../src/channels/xiaohongshu/browser.ts'
import { fillDraft } from '../src/channels/xiaohongshu/session.ts'
import { observe } from '../src/channels/xiaohongshu/metrics.ts'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const page = await b.newPage()
  page.setDefaultTimeout(1800)
  await page.route('**/*', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html lang="zh-CN"><body>fixture</body></html>' }),
  )
  await page.goto(creatorOrigin + '/login')
  await page.setContent(
    '<p>短信登录</p><img class="css-wemwzq" style="width:64px;height:64px;cursor:pointer" onclick="document.querySelector(\'p\').textContent=\'扫码登录\'">',
  )
  assert.equal(await inspect(page), 'sms')
  await showQr(page)
  assert.equal(await inspect(page), 'qr')
  await page.setContent('<div>安全限制</div><p>IP at risk. 300012</p>')
  assert.equal(await inspect(page), 'blocked')
  await assert.rejects(() => requireAccount(page, '运营'))
  await page.goto(creatorOrigin + '/fixture')
  const header = '<header><span>运营</span></header><nav><a>发布笔记</a><a>笔记管理</a></nav>'
  await page.setContent(
    header +
      '<input placeholder="标题"><div contenteditable="true"></div><button onclick="document.body.innerText=\'sent\'">发布</button>',
  )
  await assert.rejects(() => fillDraft(page, '其他账号', { title: '测试', body: '草稿' }))
  await fillDraft(page, '运营', { title: '测试', body: '草稿' })
  assert.equal(await page.getByPlaceholder('标题').inputValue(), '测试')
  await assert.rejects(() => fillDraft(page, '运营', { title: '测试', body: '新草稿' }))
  assert.equal(await page.locator('[contenteditable]').innerText(), '草稿')
  const id = '0123456789abcdef01234567'
  await page.setContent(
    header +
      '<table><thead><tr><th>笔记</th><th>曝光量</th><th>收藏</th></tr></thead><tbody><tr><td><a href="https://www.xiaohongshu.com/explore/' +
      id +
      '">我的笔记</a></td><td>1,150</td><td>0</td></tr></tbody></table>',
  )
  const observation = await observe(page, '运营', id)
  assert.equal(observation.data.impressions, 1150)
  assert.equal(observation.data.saves, 0)
  await assert.rejects(() => observe(page, '运营', 'ffffffffffffffffffffffff'))
  await page.goto(creatorOrigin + '/statistics/note-detail?noteId=' + id)
  await page.setContent(
    header +
      '<div>2026-01-02 09:10</div><div>数据更新至01-08 23:00</div><div class="data-row"><div class="block-container"><div class="des">曝光数</div><div class="content">48</div></div><div class="block-container"><div class="des">观看数</div><div class="content">7</div></div></div>',
  )
  const detail = await observe(page, '运营', id)
  assert.equal(detail.data.views, 7)
  assert.equal(detail.detail.updated, '01-08 23:00')
  assert.equal(detail.detail.published, '2026-01-02 09:10')
  await assert.rejects(() => observe(page, '运营', 'ffffffffffffffffffffffff'))
  console.log(
    'PASS offline XHS fixtures: SMS, QR, block, account guard, no overwrite, ID-bound metrics',
  )
} finally {
  await b.close()
}
