import express, { type ErrorRequestHandler } from 'express'
import { Conflict, type repository } from '../agent/state.ts'
import { adapt } from '../agent/agent.ts'
import { Invalid, requireThat } from '../utils/validate.ts'
export function api(db: ReturnType<typeof repository>) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    const host = req.get('host') ?? ''
    if (
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      (req.get('origin') && req.get('origin') !== 'http://' + host)
    ) {
      res.status(403).json({ error: '仅允许本地同源操作' })
      return
    }
    res.set('X-Content-Type-Options', 'nosniff')
    next()
  })
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store')
      if (req.method !== 'GET' && !req.is('application/json')) {
        res.status(415).json({ error: '请使用 JSON 请求' })
        return
      }
      next()
    },
    express.json({ limit: '512kb' }),
  )
  app.get('/api/workspace', (_req, res) => res.json(db.read()))
  app.post('/api/commands', (req, res) => {
    requireThat(Number.isInteger(req.body?.version), '缺少工作区版本')
    res.json(db.execute(req.body.version, req.body.command, Date.now()))
  })
  app.post('/api/variants', (req, res) => {
    const { title, body, channel } = req.body ?? {}
    res.json({ copy: adapt(title, body, channel) })
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: '接口不存在' }))
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof Conflict) res.status(409).json({ error: '数据已更新，请核对后重试' })
    else if (error instanceof Invalid) res.status(400).json({ error: error.message })
    else if (error.status === 413) res.status(413).json({ error: '内容过长' })
    else if (error.status === 400) res.status(400).json({ error: '请求格式不正确' })
    else {
      console.error('workspace operation failed')
      res.status(500).json({ error: '本地服务暂时不可用' })
    }
  }
  app.use(onError)
  return app
}
