export const DEFAULT_MAX_WIDTH = 1600
export const MIN_MAX_WIDTH = 800
export const MAX_MAX_WIDTH = 4000

/** 一次编辑的结果：输入框文本、应生效的宽度、当前输入是否合法 */
export type EditResult = { text: string; applied: number; valid: boolean }

/** 校验用户输入：只接受纯数字且在允许范围内，否则返回 undefined */
export function parseMaxWidth(input: string): number | undefined {
  const text = input.trim()
  if (!/^\d+$/.test(text)) return undefined
  const value = Number(text)
  if (value < MIN_MAX_WIDTH || value > MAX_MAX_WIDTH) return undefined
  return value
}

/** 持久化值的兜底：范围外或非有限数一律回落到默认值，避免 0 宽把界面压没 */
export function clampStoredWidth(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MAX_WIDTH
  return parseMaxWidth(String(Math.trunc(value))) ?? DEFAULT_MAX_WIDTH
}

/** 编辑中每次输入：合法立即生效，非法回到本次编辑开始前的值 */
export function applyEdit(raw: string, sessionStart: number): EditResult {
  const value = parseMaxWidth(raw)
  if (value === undefined) return { text: raw, applied: sessionStart, valid: false }
  return { text: raw, applied: value, valid: true }
}

/** 提交（回车或失焦）：非法输入把输入框恢复成编辑开始前的值 */
export function finishEdit(raw: string, sessionStart: number): EditResult {
  const value = parseMaxWidth(raw)
  if (value === undefined) return { text: String(sessionStart), applied: sessionStart, valid: false }
  return { text: String(value), applied: value, valid: true }
}

/** 把宽度写进 CSS 变量，界面上立即生效 */
export function applyMaxWidth(width: number): void {
  document.documentElement.style.setProperty("--wide-timeline-max", `${width}px`)
}
