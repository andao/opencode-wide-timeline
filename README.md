# opencode-wide-timeline

OpenCode 桌面版（OpenCode Desktop）的会话列宽度插件：把内容列的最大宽度从固定的 1000px 改为**用户自定义 + 随窗口自适应**。

npm：https://www.npmjs.com/package/@andao007/opencode-wide-timeline

## 解决什么问题

OpenCode 桌面版的会话列宽度只有三档：

| 官方选项 | 内容列最大宽度 |
|---|---|
| 专注 Focused | 488px |
| 舒适 Comfortable（默认） | 744px |
| 宽 Wide | 1000px |

在 2K/4K 显示器上，即使选「宽」，两侧仍会留下大片空白，而且没有自定义入口。

本插件用一个 CSS 变量覆盖解决：

```css
--container-session: min(用户设定值, 100%, max(560px, 100% - 96px))
```

- 宽屏：使用你设定的值
- 窗口变窄：自动收窄，不溢出
- 右侧面板展开：跟着让位，不重叠

## 环境要求

| 项 | 要求 |
|---|---|
| OpenCode Desktop | 2.4.x（GUI 插件 API 目前标记为 experimental） |
| Node.js | 仅开发/构建需要，运行时不需要 |
| 终端（TUI） | 不支持，TUI 宽度由终端决定 |

## 安装

### 方式一：从 npm 安装（推荐）

```powershell
opencode plugin add @andao007/opencode-wide-timeline
```

或者手动在 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组里加包名：

```jsonc
{
  "plugins": [
    "@andao007/opencode-wide-timeline"
  ]
}
```

然后**完全退出并重启** OpenCode 桌面版（含托盘图标）。

包的构建产物已随包发布，安装时不需要 Node 或 `npm install`。

### 方式二：直接用本地目录

把整个目录放到一个固定位置，例如：

```
C:\Users\<你>\plugins\opencode-wide-timeline
```

在 `~/.config/opencode/opencode.jsonc` 的 `plugins` 数组里加一行：

```jsonc
{
  "plugins": [
    "~/plugins/opencode-wide-timeline"
  ]
}
```

然后同样重启桌面版。运行需要的只有 `dist/gui-experimental.cjs`，不需要 `npm install`。

### 方式三：从源码构建

```powershell
cd opencode-wide-timeline
npm install
npm run build
```

`dist/` 被 `.gitignore` 忽略，克隆仓库后必须先构建一次。

## 使用

打开 **设置 → 偏好设置 → 常规**，找到 **「会话列最大宽度」**：

| 项 | 规则 |
|---|---|
| 默认值 | 1600 px |
| 允许范围 | 800–4000 px |
| 生效 | 输入合法值后立即生效，不用重启 |
| 保存 | 存在插件自己的全局 store，重启保留 |
| 非法输入 | 不接受；回车或失焦时恢复为上次有效值 |

输入框标红表示当前内容不是合法值（带单位、小数、负数、越界都会标红）。

### 与官方设置的关系

插件启用期间，官方的「时间线宽度」（专注/舒适/宽）**不生效**，因为 `--container-session` 被插件覆盖了。

想临时回到官方行为：**设置 → 扩展 → 插件**，关掉 `wide-timeline` 的开关。

## 开发

```powershell
npm run build      # 构建 dist/gui-experimental.cjs
npm test           # 10 个用例（node --test）
npm run typecheck  # tsc --noEmit
```

改完代码执行 `npm run build`，桌面版窗口会自动重载插件，不用重启。

### 目录结构

```
├─ package.json          exports["."]（server）与 exports["./gui-experimental"]（GUI）
├─ vite.config.ts        使用 @opencode/plugin/gui/vite 预设
├─ src/server.ts         server 入口：只声明插件 id
├─ src/gui.tsx           GUI 入口：注入样式 + 设置行
├─ src/width.ts          输入解析、持久化值夹紧、编辑回滚
├─ src/width.css         宽度覆盖样式
└─ test/width.test.ts    单元测试
```

GUI 的插件 id 来自 server 入口，因此 `src/server.ts` 不能省略。

## 故障排查

| 现象 | 检查 |
|---|---|
| 设置里没有这一行 | 设置 → 扩展 → 插件，看 `wide-timeline` 是否加载；路径是否写对；是否重启过桌面版 |
| 改了值没反应 | 输入是否合法（800–4000 的整数）；是否被官方三档覆盖（确认插件开关是开的） |
| 插件列表里显示未加载 | 桌面版版本是否低于 2.4；`dist/gui-experimental.cjs` 是否存在 |
| 升级后突然失效 | GUI 插件 API 变更，重新 `npm run build`；仍失败则等适配 |

日志位置：`~/.local/share/opencode/log/opencode.log`，搜 `wide-timeline`。

## 卸载

从 `opencode.jsonc` 的 `plugins` 数组删掉这一行，执行 `opencode reload`，或重启桌面版。

插件自身不改动任何 OpenCode 配置文件，卸载后不会留下需要清理的设置项。

## 已知限制

- 仅桌面版生效
- GUI 插件 API 标记为 experimental，OpenCode 升级后可能需要重新构建
- 插件停用后，`<html>` 上会残留一个未被清理的 CSS 变量 `--wide-timeline-max`（无副作用）
- 设置值按机器保存，不跟随账号同步
