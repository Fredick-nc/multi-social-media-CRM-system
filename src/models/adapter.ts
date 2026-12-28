import { channels, type Channel } from '../shared/domain.ts'
export interface CopyModel {
  adapt(channel: Channel, title: string, body: string): string
}
// Deterministic preview. No content leaves the device.
export const localModel: CopyModel = {
  adapt(channel, title, body) {
    const text = body.trim()
    const heading = title.trim()
    const closing = /[?？]$|可以收藏这份清单。$/.test(text) ? '' : channels[channel].ending
    if (channel === 'x') return [heading, text].filter(Boolean).join(' — ')
    if (channel === 'mp') return [heading, text, closing].filter(Boolean).join('\n\n')
    if (channel === 'red') return [heading, text, closing].filter(Boolean).join('\n\n')
    const separator = channel === 'facebook' ? '\n\n' : '\n'
    return [heading, text, closing].filter(Boolean).join(separator)
  },
}
