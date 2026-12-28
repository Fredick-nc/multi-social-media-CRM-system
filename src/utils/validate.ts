export class Invalid extends Error {}
export function requireThat(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Invalid(message)
}
export function field(value: unknown, max: number, allowEmpty = false) {
  requireThat(
    typeof value === 'string' && value.trim().length <= max && (allowEmpty || value.trim()),
    '请检查必填项与字数限制',
  )
  return value.trim()
}
