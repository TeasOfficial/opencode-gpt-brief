import { test } from "node:test"
import assert from "node:assert/strict"
import catalog from "../codex/catalog.json" with { type: "json" }
import { applyBriefPolicy, profileFor } from "../policy.js"

const adapter = "@opencode/ai/providers/openai"
const primary = "gpt-6.3-astra"
const textOf = (profile) => profile.sections.map(i => catalog.sections[i]).join("\n\n")

function request(id = primary) {
  return {
    agent: "build", model: { id, providerID: "local" },
    system: [{ type: "text", text: "OpenCode" }],
    messages: [{ role: "user", content: "GPT" }],
    options: { maxTokens: 16000, reasoningEffort: "high" },
  }
}

function context(id = primary, overrides = {}, agent = {}) {
  const model = { id, modelID: id, providerID: "local", package: adapter, ...overrides }
  return {
    model: { list: async () => ({ data: [model] }) },
    agent: { get: async ({ agentID }) => ({ data: agentID === "build" ? agent : undefined }) },
  }
}

test("each pinned GPT receives exactly its own Codex sections and verbosity", async () => {
  assert.equal(catalog.profiles.length, 14)
  for (const profile of catalog.profiles) {
    const event = request(profile.slug)
    const expected = structuredClone(event)
    expected.system.push({ type: "text", text: textOf(profile) })
    expected.options.textVerbosity = profile.slug === "gpt-daybreak-red-latest" ? "high" : "low"
    await applyBriefPolicy(event, context(profile.slug))
    await applyBriefPolicy(event, context(profile.slug))
    assert.deepEqual(event, expected, profile.slug)
  }
})

test("the snapshot contains no local brief template or report mandate", () => {
  for (const section of catalog.sections) {
    assert.doesNotMatch(section, /\.opencode\/reports|详细说明|要点|汉字|\{\{/)
  }
  assert.match(textOf(profileFor(primary)), /## Writing for others/)
  assert.match(textOf(profileFor("gpt-5.5")), /## Final answer instructions/)
  assert.notEqual(textOf(profileFor(primary)), textOf(profileFor("gpt-6.2-astra")))
})

test("model matching follows the pinned prefix and single namespace rules", () => {
  assert.equal(profileFor(primary + "-2026").slug, primary)
  assert.equal(profileFor(`team_2-a/${primary}-latest`).slug, primary)
  for (const name of [`a/b/${primary}`, `a.b/${primary}`, `/${primary}`, undefined]) {
    assert.equal(profileFor(name), undefined)
  }
})

test("unknown GPTs use the upstream fallback without a guessed native setting", async () => {
  for (const id of ["gpt-4o", "gpt-oss-20b", "openai/gpt-5-codex", "chatgpt-latest"]) {
    const event = request(id)
    await applyBriefPolicy(event, context(id))
    assert.equal(event.system.at(-1).text, textOf(catalog.fallback))
    assert.equal(event.options.textVerbosity, undefined)
  }
})

test("non-GPTs are untouched across model switches", async () => {
  const ctx = context()
  await applyBriefPolicy(request(), ctx)
  for (const id of ["claude-sonnet", "o3", "deepseek-v4", "gpt-router/qwen3", "notgpt", "gptq"]) {
    const event = request(id)
    await applyBriefPolicy(event, ctx)
    assert.deepEqual(event, request(id))
  }
})

test("aliases use upstream IDs from the same provider, never a display name", async () => {
  const ctx = context("prod", { modelID: primary })
  const event = request("prod")
  await applyBriefPolicy(event, ctx)
  assert.equal(event.options.textVerbosity, "low")
  const foreign = request("prod")
  foreign.model.providerID = "elsewhere"
  await applyBriefPolicy(foreign, ctx)
  assert.equal(foreign.system.length, 1)
  const misleading = request(primary)
  await applyBriefPolicy(misleading, context(primary, { modelID: "qwen", name: "GPT" }))
  assert.deepEqual(misleading, request(primary))
})

test("preserve upstream sections already supplied by the host", async () => {
  const event = request()
  const first = catalog.sections[profileFor(primary).sections[0]]
  event.system.push({ type: "text", text: first })
  await applyBriefPolicy(event, context())
  assert.equal(event.system.slice(1).map(p => p.text).join("\n\n"), textOf(profileFor(primary)))
})

test("explicit request, model, variant and agent values take precedence", async () => {
  const settings = { textVerbosity: "medium" }
  const variants = [{ id: "deep", settings }]
  for (const [model, agent, variant, options] of [
    [{ settings }], [{ body: { text: { verbosity: "high" } } }], [{ body: { verbosity: "high" } }],
    [{ variants }, undefined, "deep"], [{ variants, experimental: { defaultVariant: "deep" } }],
    [{}, { request: { settings } }], [{}, undefined, undefined, settings],
  ]) {
    const event = request()
    event.model.variant = variant
    Object.assign(event.options, options)
    const before = { ...event.options }
    await applyBriefPolicy(event, context(primary, model, agent))
    assert.deepEqual(event.options, before)
  }
})

test("unsupported routes and unavailable metadata do not force a native option", async () => {
  for (const ctx of [context(primary, { package: "custom" }), { model: context().model }, {}]) {
    const event = request()
    await applyBriefPolicy(event, ctx)
    assert.equal(event.system.at(-1).text, textOf(profileFor(primary)))
    assert.equal(event.options.textVerbosity, undefined)
  }
})
