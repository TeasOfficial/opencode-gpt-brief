import catalog from "./codex/catalog.json" with { type: "json" }

// Codex models-manager/src/manager.rs: find_model_from_candidates.
const profiles = [...catalog.profiles].sort((a, b) => b.slug.length - a.slug.length)
const byPrefix = (id) => profiles.find(({ slug }) => id.startsWith(slug))

export function profileFor(id) {
  if (typeof id !== "string") return
  const direct = byPrefix(id)
  if (direct) return direct
  const suffix = id.match(/^[A-Za-z0-9_-]+\/([^/]+)$/)?.[1] ?? id
  // The host also offers non-GPT models, which must not get Codex's fallback.
  if (!/^(?:chat)?gpt(?![a-z])/i.test(suffix)) return
  return byPrefix(suffix) ?? catalog.fallback
}

const protocols = new Set([
  "@opencode/ai/providers/openai",
  "@opencode/ai/providers/openai/responses",
  "@opencode/ai/providers/openai/chat",
  "@opencode/ai/providers/openai-compatible/responses",
])

function hasVerbosity(config) {
  return config?.settings?.textVerbosity !== undefined ||
    config?.body?.text?.verbosity !== undefined || config?.body?.verbosity !== undefined
}

export async function applyBriefPolicy(event, ctx) {
  const { model, system, options } = event
  if (!model?.id) return
  let info
  try {
    const { data } = await ctx.model.list()
    info = data.find((entry) => entry.providerID === model.providerID && entry.id === model.id)
  } catch {
    // An absent catalog cannot establish protocol support. Direct IDs still work.
  }
  const profile = profileFor(info?.modelID ?? model.id)
  if (!profile) return

  const existing = system.map(part => part.text ?? "").join("\n\n")
  const missing = profile.sections.map(i => catalog.sections[i]).filter(text => !existing.includes(text))
  if (missing.length) system.push({ type: "text", text: missing.join("\n\n") })

  // Codex core/src/client.rs: an explicit preference wins over the model default.
  if (!profile.support_verbosity || !profile.default_verbosity || !protocols.has(info?.package)) return
  if (!options || options.textVerbosity !== undefined || hasVerbosity(info)) return
  const variant = model.variant ?? info.experimental?.defaultVariant
  if (hasVerbosity(info.variants?.find(v => v.id === variant))) return
  try {
    const { data } = await ctx.agent.get({ agentID: event.agent })
    if (!data || hasVerbosity(data.request)) return
  } catch {
    return
  }
  options.textVerbosity = profile.default_verbosity
}
