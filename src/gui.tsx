import { createSignal } from "solid-js"
import { Plugin, SettingsPage, Store, Style } from "@opencode/plugin/gui"
import { Schema } from "effect"
import css from "./width.css?inline"
import { DEFAULT_MAX_WIDTH, applyMaxWidth, parseMaxWidth } from "./width"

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

    // 启动时先按已保存的值生效，避免先闪一下默认宽度
    applyMaxWidth(prefs.value.maxWidth)
    ctx.add(Style, css)

    const WidthRow = () => {
      const [text, setText] = createSignal(String(prefs.value.maxWidth))

      // 合法输入才写回，非法输入只留在输入框里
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
              if (parseMaxWidth(value) === undefined) setText(String(prefs.value.maxWidth))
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
      render: () => <WidthRow />,
    })
  },
})
