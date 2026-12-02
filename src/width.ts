export const DEFAULT_MAX_WIDTH = 1600
export const MIN_MAX_WIDTH = 800
export const MAX_MAX_WIDTH = 4000

/** 校验用户输入：只接受纯数字且在允许范围内，否则返回 undefined */
export function parseMaxWidth(input: string): number | undefined {
  const text = input.trim()
  if (!/^\d+$/.test(text)) return undefined
  const value = Number(text)
  if (value < MIN_MAX_WIDTH || value > MAX_MAX_WIDTH) return undefined
  return value
}

/** 把宽度写进 CSS 变量，界面上立即生效 */
export function applyMaxWidth(width: number): void {
  document.documentElement.style.setProperty("--wide-timeline-max", `${width}px`)
}
