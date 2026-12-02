import { Plugin, Style } from "@opencode/plugin/gui"
import css from "./width.css?inline"

export default Plugin.define({
  setup(ctx) {
    // 先写死默认值，Task 3 再接入用户设置
    document.documentElement.style.setProperty("--wide-timeline-max", "1600px")
    ctx.add(Style, css)
  },
})
