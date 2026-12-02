# wide-timeline 插件实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 OpenCode GUI 插件把桌面版会话列最大宽度改为用户可输入、随窗口自适应的值。

**Architecture:** 一个本地插件包，server 入口只声明 id，GUI 入口（`./gui-experimental`，Vite 打成单文件 CJS）注入一条覆盖 `--container-session` 的 CSS，并在设置页「常规」区块加一行数字输入，值存进插件全局 store。

**Tech Stack:** TypeScript、Solid JSX、Vite（`@opencode/plugin/gui/vite` 预设）、Node 24 内置 `node --test`。

**Spec:** `docs/superpowers/specs/20261202-161139-wide-timeline-design.md`

## Global Constraints

- 默认最大宽度 `1600` px，允许范围 `800`–`4000` px，越界或非法输入保留上一次有效值
- 宽度公式必须是 `min(用户值, max(560px, calc(100% - 96px)))`，不得使用 `vw`
- 插件 id 固定为 `wide-timeline`，不得使用 `opencode` 前缀或内置插件 id
- 只修改 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组
- 不发布到 npm；不引入 vitest / jest；测试用 `node --test`
- GUI 入口产物必须是 `dist/gui-experimental.cjs` 单文件

## Review Focus

- 输入带单位（`1600px`）或含空格：应判为非法，界面保持上一次有效值
- 输入 `0`、负数、小数、超大数（`99999`）：应判为非法，不做任何写入
- 清空输入框后失焦：应恢复为已保存的值，而不是写 0
- 窗口缩到 600px 宽：内容列不得溢出或出现横向滚动
- 右侧审查面板展开：内容列随之收窄，不与面板重叠

---

### Task 1: 脚手架与最小可加载插件

**Files:**
- Create: `package.json`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `src/server.ts`
- Create: `src/gui.tsx`
- Create: `src/width.css`

**Interfaces:**
- Consumes: 无
- Produces: `default export`（`src/server.ts`）为 `Plugin.define({ id: "wide-timeline", setup })`；`default export`（`src/gui.tsx`）为 `Plugin.define({ setup })`

- [ ] **Step 1: 初始化仓库**

```powershell
cd C:\Users\Administrator\projects\opencode-wide-timeline
git init
```

- [ ] **Step 2: 写 `package.json`**

```json
{
  "name": "opencode-wide-timeline",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/server.ts",
    "./gui-experimental": "./dist/gui-experimental.cjs"
  },
  "scripts": {
    "build": "vite build",
    "test": "node --test"
  },
  "devDependencies": {
    "@opencode/plugin": "2.4.3",
    "effect": "4.1.0",
    "solid-js": "^1.9.0",
    "vite": "^7.0.0",
    "vite-plugin-solid": "^2.11.0"
  }
}
```

- [ ] **Step 3: 写 `vite.config.ts`、`tsconfig.json`、`.gitignore`**

`vite.config.ts`：

```ts
import { defineConfig } from "vite"
import { gui } from "@opencode/plugin/gui/vite"

export default defineConfig({ plugins: [gui()] })
```

`tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": ["vite/client"]
  },
  "include": ["src", "test"]
}
```

`.gitignore`：

```
node_modules/
dist/
```

- [ ] **Step 4: 写最小 server 入口 `src/server.ts`**

GUI 的 id 来自 server 插件，所以必须有一个 server 入口；这里只声明 id，不做任何事。

```ts
import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "wide-timeline",
  setup() {},
})
```

- [ ] **Step 5: 写 `src/width.css` 与最小 `src/gui.tsx`**

`src/width.css`：

```css
:root,
:root[data-timeline-width] {
  --container-session: min(
    var(--wide-timeline-max, 1600px),
    max(560px, calc(100% - 96px))
  );
}
```

`src/gui.tsx`（本步先写死 1600，Task 3 再接 store）：

```tsx
import { Plugin, Style } from "@opencode/plugin/gui"
import css from "./width.css?inline"

export default Plugin.define({
  setup(ctx) {
    document.documentElement.style.setProperty("--wide-timeline-max", "1600px")
    ctx.add(Style, css)
  },
})
```

- [ ] **Step 6: 安装依赖并构建**

```powershell
cd C:\Users\Administrator\projects\opencode-wide-timeline
npm install
npm run build
```

Expected: 生成 `dist/gui-experimental.cjs`；无 “is not a module the OpenCode app provides” 报错。

- [ ] **Step 7: 提交**

```powershell
git add -A
git commit -m "feat: scaffold wide-timeline plugin with fixed width override"
```

---

### Task 2: 宽度解析（TDD）

**Files:**
- Create: `src/width.ts`
- Test: `test/width.test.ts`

**Interfaces:**
- Produces:
  - `DEFAULT_MAX_WIDTH = 1600`、`MIN_MAX_WIDTH = 800`、`MAX_MAX_WIDTH = 4000`
  - `parseMaxWidth(input: string): number | undefined` —— 合法返回整数，非法返回 `undefined`
  - `applyMaxWidth(width: number): void` —— 写入 `--wide-timeline-max`

- [ ] **Step 1: 写失败的测试 `test/width.test.ts`**

```ts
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
```

- [ ] **Step 2: 运行测试并确认失败**

```powershell
cd C:\Users\Administrator\projects\opencode-wide-timeline
npm test
```

Expected: FAIL，报找不到模块 `../src/width.ts`。

- [ ] **Step 3: 实现 `src/width.ts`**

```ts
export const DEFAULT_MAX_WIDTH = 1600
export const MIN_MAX_WIDTH = 800
export const MAX_MAX_WIDTH = 4000

/** 校验用户输入：只接受纯数字、且在允许范围内，否则返回 undefined */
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
```

- [ ] **Step 4: 运行测试并确认通过**

```powershell
npm test
```

Expected: 4 个测试全部 PASS。

- [ ] **Step 5: 提交**

```powershell
git add src/width.ts test/width.test.ts
git commit -m "feat: add max width parsing with tests"
```

---

### Task 3: 设置行、持久化与实时生效

**Files:**
- Modify: `src/gui.tsx`
- Modify: `src/width.css`（无需改动，确认变量名一致即可）

**Interfaces:**
- Consumes: `parseMaxWidth`、`applyMaxWidth`、`DEFAULT_MAX_WIDTH`（Task 2）
- Produces: store 名 `prefs`，结构 `{ maxWidth: number }`；设置行挂在 `page: "general", section: "general"`

- [ ] **Step 1: 改写 `src/gui.tsx`**

要求：
- `stores: { prefs: Store.global(Schema.Struct({ maxWidth: Schema.Number }), { maxWidth: DEFAULT_MAX_WIDTH }) }`
- `setup` 里先 `applyMaxWidth(ctx.stores.prefs.value.maxWidth)`，再 `ctx.add(Style, css)`
- 再 `ctx.add(SettingsPage, { id: "wide-timeline-width", page: "general", section: "general", title, render })`
- 设置行用 `ctx.ui.SettingsRow` + `ctx.ui.TextInput`，`type: "text"`
- 输入合法时：写 store（`prefs.set({ maxWidth })`）+ `applyMaxWidth`
- 输入非法时：只更新输入框文本；`onSubmit` 时回填已保存值
- `invalid` 属性绑定 `parseMaxWidth(text()) === undefined`
- i18n 提供 `en` 与 `zh`：`settings.width.title`、`settings.width.description`

结构参考：

```tsx
import { createSignal } from "solid-js"
import { Plugin, SettingsPage, Store, Style } from "@opencode/plugin/gui"
import { Schema } from "effect"
import css from "./width.css?inline"
import { DEFAULT_MAX_WIDTH, applyMaxWidth, parseMaxWidth } from "./width"

type Prefs = { maxWidth: number }

export default Plugin.define({
  i18n: {
    en: {
      "settings.width.title": "Max session width",
      "settings.width.description": "Wider windows use this width; narrower ones shrink to fit.",
    },
    zh: {
      "settings.width.title": "会话列最大宽度",
      "settings.width.description": "窗口更宽时使用该宽度，窄窗口自动收窄。",
    },
  },
  stores: {
    prefs: Store.global(Schema.Struct({ maxWidth: Schema.Number }), { maxWidth: DEFAULT_MAX_WIDTH }),
  },
  setup(ctx) {
    const prefs = ctx.stores.prefs
    applyMaxWidth(prefs.value.maxWidth)
    ctx.add(Style, css)

    const Row = () => {
      const [text, setText] = createSignal(String(prefs.value.maxWidth))

      const commit = (raw: string): void => {
        const value = parseMaxWidth(raw)
        if (value === undefined) return
        prefs.set({ maxWidth: value })
        applyMaxWidth(value)
      }

      return (
        <ctx.ui.SettingsRow
          title={ctx.t("settings.width.title")}
          description={ctx.t("settings.width.description")}
        >
          <ctx.ui.TextInput
            label={ctx.t("settings.width.title")}
            value={text()}
            invalid={parseMaxWidth(text()) === undefined}
            onInput={(value) => {
              setText(value)
              commit(value)
            }}
            onSubmit={(value) => {
              const parsed = parseMaxWidth(value)
              if (parsed === undefined) setText(String(prefs.value.maxWidth))
              else commit(value)
            }}
          />
        </ctx.ui.SettingsRow>
      )
    }

    ctx.add(SettingsPage, {
      id: "wide-timeline-width",
      page: "general",
      section: "general",
      get title() {
        return ctx.t("settings.width.title")
      },
      render: () => <Row />,
    })
  },
})
```

- [ ] **Step 2: 构建**

```powershell
npm run build
```

Expected: 生成 `dist/gui-experimental.cjs`，无报错。

- [ ] **Step 3: 类型检查**

```powershell
npx tsc --noEmit
```

Expected: 无输出（通过）。若报 `Cannot find module '@opencode/plugin/gui/vite'` 等，检查 `@opencode/plugin` 是否装成 2.4.3。

- [ ] **Step 4: 提交**

```powershell
git add src/gui.tsx
git commit -m "feat: add max width setting backed by plugin store"
```

---

### Task 4: 接入 opencode.jsonc 与端到端验证

**Files:**
- Modify: `C:\Users\Administrator\.config\opencode\opencode.jsonc`（仅 `plugins` 数组）

**Interfaces:**
- Consumes: 构建产物 `dist/gui-experimental.cjs`、server 入口 `src/server.ts`

- [ ] **Step 1: 备份并修改配置**

```powershell
Copy-Item "$env:USERPROFILE\.config\opencode\opencode.jsonc" "$env:USERPROFILE\.config\opencode\opencode.jsonc.bak"
```

在 `plugins` 数组追加一项，保持已有项不变：

```jsonc
"plugins": [
  "~/.config/opencode/node_modules/superpowers",
  "~/projects/opencode-wide-timeline"
]
```

- [ ] **Step 2: 重载并确认 server 侧已加载**

```powershell
opencode reload
opencode api get /api/plugin
```

Expected: 返回的插件列表中出现 `wide-timeline`，且 `state.status` 不是 error。

- [ ] **Step 3: 确认 GUI 加载无报错**

```powershell
Select-String -Path "$env:USERPROFILE\.local\share\opencode\log\opencode.log" -Pattern "wide-timeline|gui-experimental" | Select-Object -Last 10
```

Expected: 有该插件的加载记录，没有 `must default-export` / `not a module` 之类错误。

- [ ] **Step 4: 人工验收（由用户在桌面版完成）**

逐条确认：

1. 设置 → 偏好设置 → 常规 出现「会话列最大宽度」，默认 `1600`
2. 改为 `2000` 后内容列立即变宽
3. 输入 `1600px`，输入框标红、内容列宽度不变
4. 清空输入框后按回车，恢复为 `2000`
5. 重启桌面版，值仍为 `2000`
6. 窗口缩到约 600px 宽，内容列不溢出、无横向滚动
7. 展开右侧审查面板，内容列收窄且不重叠
8. 设置 → 扩展 → 插件 关闭该插件开关后，内容列回到官方宽度

- [ ] **Step 5: 提交并记录验收结果**

```powershell
git add -A
git commit -m "docs: record manual verification results"
```

---

## 回滚

1. 从 `opencode.jsonc` 的 `plugins` 数组移除该项（或恢复 `.bak`）
2. `opencode reload`
3. 插件不再加载，宽度回到官方三档
