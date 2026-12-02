import { Plugin } from "@opencode/plugin"

// GUI 的 id 来自 server 插件，因此必须存在这个入口；它本身不做任何事。
export default Plugin.define({
  id: "wide-timeline",
  setup() {},
})
