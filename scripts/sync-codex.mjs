// Build-time only. Keep the commit and Git blob IDs in sync when updating Codex.
import { createHash } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import assert from "node:assert/strict"

const commit = "cfbdbdcc4a6308425c91e70d30fca332f1bdd530"
const source = "codex-rs/models-manager/"
const dest = new URL("../codex/", import.meta.url)

async function download(path, blobID) {
  const url = `https://api.github.com/repos/openai/codex/contents/${path}?ref=${commit}`
  const response = await fetch(url, {
    headers: { accept: "application/vnd.github.raw+json" }, signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
  const raw = Buffer.from(await response.arrayBuffer())
  const hash = createHash("sha1").update(`blob ${raw.length}\0`).update(raw).digest("hex")
  assert.equal(hash, blobID, `Unexpected Git blob: ${path}`)
  return raw.toString("utf8")
}

const [models, fallback, license, notice] = await Promise.all([
  download(source + "models.json", "4a770ec93bc3850a64b7335cd47bcae47e129a5e"),
  download(source + "prompt.md", "907ff8b877026871b088f01f4366cea36e1f02cd"),
  download("LICENSE", "4606e72e042564097e8780d66c1d4dcb611869bd"),
  download("NOTICE", "2805899d56d0332d175cfc613c67d45d6f006db7"),
])

// Retain the response sections verbatim, in source order. Leave tool operation,
// permissions, agent identity and other host responsibilities to OpenCode.
const headings = new Set([
  "Writing style", "Technical communication", "Writing PR descriptions", "Writing for others",
  "Intermediate commentary", "Intermediary updates", "Final answer", "Final answer instructions",
  "Formatting rules", "Sharing progress updates", "Presenting your work and final message",
  "Final answer structure and style guidelines",
])
const sections = []
function extract(template) {
  const ids = []
  for (const block of template.split(/(?=^#{1,6} )/m)) {
    const heading = block.match(/^#{1,6} (.+)$/m)?.[1]?.trim()
    if (!headings.has(heading)) continue
    const text = block.trimEnd()
    assert.ok(!text.includes("{{"), `Unresolved template in ${heading}`)
    if (!sections.includes(text)) sections.push(text)
    ids.push(sections.indexOf(text))
  }
  assert.ok(ids.some(id => /^(?:## Final answer|## Presenting your work)/.test(sections[id])))
  return ids
}

const profiles = JSON.parse(models).models.filter(model => model.slug.startsWith("gpt-"))
  .map(({ slug, support_verbosity, default_verbosity, model_messages }) => ({
    slug, support_verbosity, default_verbosity, sections: extract(model_messages.instructions_template),
  }))
const catalog = {
  source: `https://github.com/openai/codex/tree/${commit}/${source}`,
  changes: "GPT response sections and verbosity fields only; duplicate sections indexed. See LICENSE and NOTICE.",
  profiles, fallback: { support_verbosity: false, default_verbosity: null, sections: extract(fallback) }, sections,
}
await mkdir(dest, { recursive: true })
await Promise.all([
  writeFile(new URL("LICENSE", dest), license),
  writeFile(new URL("NOTICE", dest), notice),
  writeFile(new URL("catalog.json", dest), JSON.stringify(catalog, null, 2) + "\n"),
])
console.log(`Codex ${commit}: ${profiles.length} GPT models, ${sections.length} response sections`)
