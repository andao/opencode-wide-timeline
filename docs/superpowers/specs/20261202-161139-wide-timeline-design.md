# wide-timeline 插件设计

- 日期：2026-12-02
- 状态：已批准
- 目录：`C:\Users\Administrator\projects\opencode-wide-timeline`

## 背景与动机

OpenCode 桌面版会话列的宽度由 CSS 变量 `--container-session` 控制，官方只提供三档：

| 设置项 | 值 |
|---|---|
| 专注 focused | 488px |
| 舒适 comfortable（默认） | 744px |
| 宽 wide | 1000px |

在宽屏显示器上，即使选「宽」，1000px 的内容列两侧仍会留下大片空白。用户在宽屏下希望内容列跟随窗口变宽。

官方目前没有自定义宽度的入口：

- `app/src/settings/model.tsx` 中 `timelineWidth` 的类型是 `Literals(["focused", "comfortable", "wide"])`，没有任意数值
- HTTP API 的 `/api/project/{id}` 与设置接口都不涉及该值

因此用 GUI 插件注入一条 CSS 覆盖该变量。

## 目标

1. 内容列最大宽度可由用户在应用设置里直接输入（px）
2. 宽屏时内容列按用户设定值展开，不再固定停在 1000px
3. 窗口变窄或右侧面板展开时自动收窄，不溢出、不重叠
4. 输入即时生效，重启后保留

## 非目标

- 不改 TUI（终端宽度由终端决定）
- 不做拖拽调宽
- 不改上游设置界面，不接管官方三档 UI
- 不发布到 npm，仅本地插件目录
- 不改动官方 `opencode.jsonc` 中除 `plugins` 数组外的任何配置

## 方案与取舍

| 方案 | 做法 | 取舍 |
|---|---|---|
| A 固定更宽 | 直接写死 1400px | 简单；换更大屏幕仍留白 |
| **B 自适应 + 可输入上限（采用）** | `min(用户值, max(560px, 100% - 96px))` | 宽屏跟随、窄屏安全；行可能偏长 |
| C 保留三档加一档 | 映射出「超宽」档 | 需要改设置值语义，仍受固定值限制 |
| D 拖拽调宽 | 监听鼠标拖动并持久化 | 最灵活；工作量大，且要处理面板联动 |

选 B：用户痛点是「窗口宽时两边空太多」，固定像素只是把空位变小。

## 实现设计

### 宽度公式

```css
:root, :root[data-timeline-width] {
  --container-session: min(
    var(--wide-timeline-max, 1600px),
    max(560px, calc(100% - 96px))
  );
}
```

- `:root[data-timeline-width]` 与官方 wide 规则同级，注入的 `<style>` 在文档中靠后，覆盖生效
- `100%` 相对包含块，右侧面板展开时自动让位；`vw` 做不到这一点
- 下限 560px 防止窄窗口挤成一列字
- 用户值通过 `--wide-timeline-max` 注入，避免重建 CSS

### 设置项

位置：设置 → 偏好设置 → 常规 区块（GUI SDK 只支持 `page: "general", section: "general"`）

- 标题「会话列最大宽度」，描述说明随窗口自适应
- 控件：`ctx.ui.TextInput`（SDK 无 number 类型）
- 默认 1600，范围 800–4000
- 非法输入（空、非数字、越界）不写回，保留上一次有效值

### 持久化

- `Plugin.define({ stores: { prefs: Store.global(Schema.Struct({ maxWidth: Schema.Number }), { maxWidth: 1600 }) } })`
- store 在 `setup` 前加载完成，因此 `setup` 可直接读取初始值
- 输入变化时同时写 store 与 `document.documentElement.style.setProperty("--wide-timeline-max", ...)`

### 包结构

```
opencode-wide-timeline/
├─ package.json          name + exports["."]（server）与 exports["./gui-experimental"]（GUI）
├─ vite.config.ts        @opencode/plugin/gui/vite 预设
├─ tsconfig.json
├─ .npmrc                跳过 peer 依赖安装（electron 等由应用自己提供）
├─ src/server.ts         server 入口：只声明 id，GUI 的 id 由它派生
├─ src/gui.tsx           GUI 入口：Plugin.define + setup + 设置行
├─ src/width.ts          输入解析、持久化值夹紧、编辑回滚、写 CSS 变量
├─ src/width.css         宽度覆盖样式
├─ test/width.test.ts    10 个用例（node --test）
└─ dist/gui-experimental.cjs   构建产物（CJS 单文件，已 gitignore）
```

设置行没有单独拆文件：整块不足 40 行，且只有 `gui.tsx` 使用，拆开反而多一层 import。

### 加载方式

- 插件列表加入 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组，指向本地目录
- 桌面版只读 `opencode.json(c)`，不读 `cli.json`
- 本地目录的 `package.json` 提供 `name` 与 `exports`，`./gui-experimental` 指向构建产物
- 开发时 `vite build --watch`，重建后窗口自动重载插件 GUI

## 约束与风险

| 风险 | 影响 | 应对 |
|---|---|---|
| GUI 插件 API 标记 experimental | 升级后可能加载失败 | 失败时插件不生效，界面回到默认，不破坏应用 |
| 与官方三档设置冲突 | 官方「时间线宽度」失效 | 已接受；用户可通过扩展开关临时停用插件 |
| 插件 id 若落入保留命名空间 | GUI 不加载 | 使用独立 id，不使用 `opencode` 前缀 |
| GUI 的 id 来自 server 插件 | 没有 server 入口则 GUI 无法挂载 | 已确认：`src/server.ts` 必须存在，即使只声明 id |
| 行长过长影响阅读 | 可读性下降 | 用户可把值调回 1000–1200 |

## 验证

1. `vite build` 成功，产出 `dist/gui-experimental.cjs`
2. 重启/重载后，设置 → 扩展 → 插件 中可见且为启用
3. 设置里出现「会话列最大宽度」，默认 1600
4. 修改为 2000，内容列立即变宽；重启后仍为 2000
5. 缩小窗口，内容列自动收窄且不溢出
6. 展开右侧面板，内容列随之让位
7. 关闭扩展开关，内容列恢复官方宽度

## 未决

- GitHub issue `#53382` 的评论需要用户完成 `gh auth login` 后补发；本设计不依赖它
