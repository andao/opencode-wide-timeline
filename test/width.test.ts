import assert from "node:assert/strict"
import test from "node:test"
import { DEFAULT_MAX_WIDTH, MAX_MAX_WIDTH, MIN_MAX_WIDTH, parseMaxWidth } from "../src/width.ts"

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
