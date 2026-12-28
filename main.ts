import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import express from 'express'
import { repository } from './src/agent/state.ts'
import { api } from './src/api/routes.ts'

if (process.argv.includes('--xhs-observation')) {
  const { importDetail } = await import('./src/channels/xiaohongshu/records.ts')
  await importDetail(process.argv.includes('--target'))
} else if (process.argv.includes('--xhs-dashboard')) {
  const { xhsDashboard } = await import('./src/api/xiaohongshu.ts')
  xhsDashboard().listen(4312, '127.0.0.1', () =>
    console.log('小红书笔记监控 http://127.0.0.1:4312/xiaohongshu'),
  )
} else if (process.argv.includes('--xiaohongshu')) {
  const { runSession } = await import('./src/channels/xiaohongshu/session.ts')
  try {
    await runSession()
  } catch {
    console.error('小红书助手未启动或已中断，请检查网络和专用窗口是否在使用。')
    process.exitCode = 1
  }
} else {
  const port = Number(process.env.PORT ?? 4310)
  const memory = process.argv.includes('--memory')
  if (!memory) mkdirSync('data/private', { recursive: true, mode: 0o700 })
  const db = repository(memory ? ':memory:' : 'data/private/orbit.sqlite')
  const app = api(db)
  if (process.argv.includes('--dev')) {
    const { createServer } = await import('vite')
    const vite = await createServer({
      root: resolve('web'),
      server: {
        middlewareMode: true,
        hmr: false,
        fs: { allow: ['web', 'src/shared', 'node_modules'].map((path) => resolve(path)) },
      },
    })
    app.use(vite.middlewares)
  } else {
    app.use(express.static('web/dist'))
  }
  const run = () => {
    try {
      db.run(Date.now())
    } catch {
      console.error('调度未完成，下个周期将重试')
    }
  }
  run()
  const timer = setInterval(run, 5000)
  const server = app.listen(port, '127.0.0.1', () =>
    console.log('Orbit 演示 http://127.0.0.1:' + port),
  )
  function shutdown() {
    clearInterval(timer)
    server.close(() => {
      db.close()
      process.exit(0)
    })
  }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}
