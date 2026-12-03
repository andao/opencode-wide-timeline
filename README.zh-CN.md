# @andao007/opencode-wide-timeline

OpenCode 桌面版插件：为会话列设置**自定义、随窗口自适应**的宽度，突破官方「宽」档的 1000px 上限。

宽屏下官方三档最多只到 1000px，两侧会留下大片空白。这个插件让你直接填想要的宽度，并在窗口变窄或侧栏展开时自动收窄。

| 官方三档 | 本插件 |
|---|---|
| 专注 488px / 舒适 744px / 宽 1000px | 800–4000px 任意值 |
| 固定宽度 | 跟随窗口与侧栏 |
| 无法自定义 | 在设置里修改，立即生效 |

English: [README.md](README.md)

## 安装

```sh
opencode plugin add @andao007/opencode-wide-timeline
```

或者手动写进 `opencode.json(c)`：

```json
{
  "plugins": ["@andao007/opencode-wide-timeline"]
}
```

然后**完全退出并重新打开** OpenCode 桌面版（含托盘图标）。GUI 构建产物随包发布，不需要 `npm install`，也不需要构建。

## 使用

打开 **设置 → 偏好设置 → 常规**，找到 **「会话列最大宽度」**。

| 项 | 行为 |
|---|---|
| 默认值 | 1600 px |
| 允许范围 | 800–4000 px |
| 生效 | 输入合法值后立即生效，不用重启 |
| 保存 | 按机器保存，重启保留 |
| 非法输入 | 拒绝；回车或失焦时恢复为上次有效值 |

输入框标红表示当前内容不合法（带单位、小数、负数、越界都会标红）。

插件启用期间，官方的 **「时间线宽度」**（专注 / 舒适 / 宽）不再生效，因为覆盖的是同一个 CSS 变量。

## 原理

插件只覆盖一个 CSS 变量：

```css
--container-session: min(<你的值>, 100%, max(560px, calc(100% - 96px)))
```

宽屏使用你设定的值；窗口变窄或侧栏展开时自动收窄，不会溢出。插件不改动任何 OpenCode 配置文件，只保存自己的一个设置项。

## 兼容性

在 OpenCode 桌面版 **2.4.3** 上验证通过。TUI 不受影响（终端宽度由终端决定），Web 版不加载 GUI 插件。

插件依赖仍标记为 experimental 的 GUI 插件 API 和一个内部 CSS 变量，未来版本可能使其失效。失效时界面会回到官方宽度，不会弄坏应用。

## 卸载

```sh
opencode plugin remove @andao007/opencode-wide-timeline
```

插件除自己的设置项外不改动任何配置，卸载后无需额外清理。

## 开发

```sh
npm install
npm run build      # 产出 dist/gui-experimental.cjs
npm test           # 10 个用例，node --test
npm run typecheck  # tsc --noEmit
```

重新构建后，已打开的窗口会自动重载插件。

## 许可证

[MIT](LICENSE)
