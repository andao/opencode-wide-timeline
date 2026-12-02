import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import {
  DEFAULT_MAX_WIDTH,
  MAX_MAX_WIDTH,
  MIN_MAX_WIDTH,
  applyEdit,
  clampStoredWidth,
  finishEdit,
  parseMaxWidth,
} from "../src/width.ts"

test("接受范围内的整数", () => {
  assert.equal(parseMaxWidth("1600"), 1600)
  assert.equal(parseMaxWidth(String(MIN_MAX_WIDTH)), MIN_MAX_WIDTH)
  assert.equal(parseMaxWidth(String(MAX_MAX_WIDTH)), MAX_MAX_WIDTH)
  assert.equal(parseMaxWidth("  1200  "), 1200)
})

test("拒绝带单位、小数、空值和负数", () => {
  for (const input of ["1600px", "16.5", "", "   ", "-100", "abc", "1e3"]) {
    assert.equal(parseMaxWidth(input), undefined, input)
  }
})

test("拒绝越界值", () => {
  assert.equal(parseMaxWidth("799"), undefined)
  assert.equal(parseMaxWidth("4001"), undefined)
  assert.equal(parseMaxWidth("0"), undefined)
  assert.equal(parseMaxWidth("99999"), undefined)
})

test("默认值在范围内", () => {
  assert.ok(DEFAULT_MAX_WIDTH >= MIN_MAX_WIDTH && DEFAULT_MAX_WIDTH <= MAX_MAX_WIDTH)
})

test("逐字输入超范围值时，最终回滚到编辑前的值", () => {
  // 模拟用户清空后逐字输入 15000：中途 "1500" 合法，但最终 "15000" 非法
  let result = { text: "", applied: 1600, valid: true }
  for (const digit of "15000") {
    result = applyEdit(result.text + digit, 1600)
  }

  assert.equal(result.valid, false)
  assert.equal(result.applied, 1600, "非法的最终输入不能把原值改成中途的 1500")
})

test("编辑过程中合法输入立即生效", () => {
  assert.deepEqual(applyEdit("2000", 1600), { text: "2000", applied: 2000, valid: true })
})

test("提交时非法输入恢复成编辑前的值", () => {
  assert.deepEqual(finishEdit("", 1600), { text: "1600", applied: 1600, valid: false })
  assert.deepEqual(finishEdit("99999", 1600), { text: "1600", applied: 1600, valid: false })
})

test("提交时合法输入保留新值", () => {
  assert.deepEqual(finishEdit("2000", 1600), { text: "2000", applied: 2000, valid: true })
})

test("持久化的坏值回落到默认值", () => {
  assert.equal(clampStoredWidth(2000), 2000)
  for (const bad of [0, -5, 99999, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(clampStoredWidth(bad), DEFAULT_MAX_WIDTH, String(bad))
  }
})

test("宽度公式有 100% 兜底，可用宽度小于 560px 时不溢出", () => {
  const css = readFileSync(new URL("../src/width.css", import.meta.url), "utf8")
  // 100% 必须作为 min() 的独立参数出现，而不是只出现在 calc(100% - 96px) 里
  assert.match(css, /min\([\s\S]*,\s*100%\s*,/)
})
