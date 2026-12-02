import { createEffect, createSignal } from "solid-js"
import { Plugin, SettingsPage, Store, Style } from "@opencode/plugin/gui"
import { Schema } from "effect"
import css from "./width.css?inline"
import { DEFAULT_MAX_WIDTH, applyEdit, applyMaxWidth, clampStoredWidth, finishEdit, parseMaxWidth } from "./width"

export default Plugin.define({
  i18n: {
    en: {
      "settings.width.title": "Max session width",
      "settings.width.description": "Wider windows use this width; narrower ones shrink to fit. The built-in timeline width options do not apply while this plugin is on.",
    },
    zh: {
      "settings.width.title": "会话列最大宽度",
      "settings.width.description": "窗口更宽时使用该宽度，窄窗口自动收窄。插件启用期间，官方的「时间线宽度」选项不生效。",
    },
  },
  stores: {
    prefs: Store.global(Schema.Struct({ maxWidth: Schema.Number }), { maxWidth: DEFAULT_MAX_WIDTH }),
  },
  setup(ctx) {
    const prefs = ctx.stores.prefs

    // 单一数据源：store 变化时夹紧并写入 CSS，覆盖启动、输入、跨窗口三种路径
    createEffect(() => {
      const stored = prefs.value.maxWidth
      const width = clampStoredWidth(stored)
      if (width !== stored) prefs.set({ maxWidth: width })
      applyMaxWidth(width)
    })

    ctx.add(Style, css)

    const WidthRow = () => {
      const [text, setText] = createSignal(String(clampStoredWidth(prefs.value.maxWidth)))
      const [editing, setEditing] = createSignal(false)

      // 本次编辑开始前的有效值：非法输入要回滚到它，而不是回滚到中途的值
      let sessionStart = clampStoredWidth(prefs.value.maxWidth)

      // 非编辑状态下跟随 store，例如其它窗口改了值
      createEffect(() => {
        const width = clampStoredWidth(prefs.value.maxWidth)
        if (!editing()) setText(String(width))
      })

      const begin = (): void => {
        sessionStart = clampStoredWidth(prefs.value.maxWidth)
        setEditing(true)
      }

      const finish = (raw: string): void => {
        const result = finishEdit(raw, sessionStart)
        sessionStart = result.applied
        if (result.valid) return
        setText(result.text)
        prefs.set({ maxWidth: result.applied })
      }

      return (
        <ctx.ui.SettingsRow
          title={ctx.t("settings.width.title")}
          description={ctx.t("settings.width.description")}
        >
          <div
            onFocusIn={begin}
            onFocusOut={() => {
              finish(text())
              setEditing(false)
            }}
          >
            <ctx.ui.TextInput
              label={ctx.t("settings.width.title")}
              value={text()}
              invalid={parseMaxWidth(text()) === undefined}
              onInput={(value) => {
                setText(value)
                // 合法就立即生效；非法则把 store 退回本次编辑的起点
                prefs.set({ maxWidth: applyEdit(value, sessionStart).applied })
              }}
              onSubmit={(value) => finish(value)}
            />
          </div>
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
      entries: [
        {
          id: "wide-timeline-width",
          get title() {
            return ctx.t("settings.width.title")
          },
          get description() {
            return ctx.t("settings.width.description")
          },
        },
      ],
      render: () => <WidthRow />,
    })
  },
})
