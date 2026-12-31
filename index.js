import { Plugin } from "@opencode/plugin"
import { applyBriefPolicy } from "./policy.js"

export default Plugin.define({
  id: "gpt-brief",
  async setup(ctx) {
    await ctx.session.hook("context", (event) => applyBriefPolicy(event, ctx))
  },
})
