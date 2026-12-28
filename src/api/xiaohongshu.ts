import express from 'express'
import { resolve } from 'node:path'
import { observations } from '../channels/xiaohongshu/records.ts'

export function xhsDashboard(directory?: string) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    const host = req.get('host') ?? ''
    if (
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      (req.get('origin') && req.get('origin') !== 'http://' + host)
    ) {
      res.sendStatus(403)
      return
    }
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    })
    next()
  })
  app.get('/api/xhs/observations', (_req, res) => {
    try {
      res.json(observations(directory))
    } catch {
      res.status(500).json({ error: '本地快照不可读' })
    }
  })
  app.get('/', (_req, res) => res.redirect('/xiaohongshu'))
  app.get('/xiaohongshu', (_req, res) => res.sendFile(resolve('web/dist/index.html')))
  app.use('/assets', express.static('web/dist/assets'))
  app.get('/mark.svg', (_req, res) => res.sendFile(resolve('web/dist/mark.svg')))
  return app
}
