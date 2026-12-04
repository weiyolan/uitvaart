/* Prints Sanity attribute ("field names") usage per project. `--strict` exits 1 above 95%. */
const PROJECTS = ['daxfkv44', 'erjr84ua']
const DATASET = 'production'
const WARN = 0.8
const FAIL = 0.95
const strict = process.argv.includes('--strict')
const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_WRITE_TOKEN
const yellow = (s: string) => `\x1b[33m${s}\x1b[0m`
const red = (s: string) => `\x1b[31m${s}\x1b[0m`

type Stat = { value: number; limit: number }
type Stats = { fields: { count: Stat }; documents?: { count: Stat }; types?: { count: Stat } }

async function main() {
  let failed = false
  for (const id of PROJECTS) {
    const res = await fetch(`https://${id}.api.sanity.io/v1/data/stats/${DATASET}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      console.log(
        `${id}: stats endpoint refused (HTTP ${res.status}). Set SANITY_API_READ_TOKEN to check usage; skipping.`,
      )
      continue
    }
    const { fields, documents } = (await res.json()) as Stats
    const { value, limit } = fields.count
    const ratio = limit ? value / limit : 0
    const line = `${id}/${DATASET}: attributes ${value} / ${limit} (${(ratio * 100).toFixed(1)}%), documents ${documents?.count.value ?? '?'}`
    console.log(ratio > FAIL ? red(line) : ratio > WARN ? yellow(line) : line)
    if (ratio > WARN) console.log(yellow(`  warning: ${id} is above ${WARN * 100}% of its attribute limit`))
    if (strict && ratio > FAIL) failed = true
  }
  if (failed) process.exit(1)
}

main().catch((e) => {
  console.log(`sanity-usage: could not reach Sanity (${e instanceof Error ? e.message : e}); skipping.`)
  process.exit(strict ? 1 : 0)
})
