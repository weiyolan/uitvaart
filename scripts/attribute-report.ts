/* Counts Sanity "attributes" (unique path + JSON datatype, arrays as `path[]`).
 * Usage: attribute-report.ts (--file export.json|ndjson | --project <id>) [--merge more.ndjson]… [--schema schema.json] [--depth 2]
 * --merge (repeatable) adds the docs of another export before counting; a doc with the same _id replaces the earlier one. */
import fs from 'node:fs'

type Doc = { _type: string; [k: string]: unknown }
type SchemaNode = {
  type: string
  name?: string
  attributes?: Record<string, { value: SchemaNode }>
  value?: SchemaNode | string
  of?: SchemaNode | SchemaNode[]
}

const arg = (n: string) => {
  const i = process.argv.indexOf(`--${n}`)
  return i > -1 ? process.argv[i + 1] : undefined
}

const args = (n: string) => process.argv.flatMap((a, i) => (a === `--${n}` && process.argv[i + 1] ? [process.argv[i + 1]] : []))

function readDocs(file: string): Doc[] {
  const raw = fs.readFileSync(file, 'utf8')
  try {
    const j = JSON.parse(raw)
    return Array.isArray(j) ? j : j.result ?? [j]
  } catch {
    return raw.split('\n').filter(Boolean).map((l) => JSON.parse(l))
  }
}

async function load(): Promise<Doc[]> {
  const base = await loadBase()
  const extra = args('merge').flatMap(readDocs)
  if (!extra.length) return base
  const byId = new Map<string, Doc>()
  for (const d of [...base, ...extra]) byId.set(String(d._id ?? Math.random()), d)
  console.error(`(merged ${extra.length} docs from ${args('merge').join(', ')})`)
  return [...byId.values()]
}

async function loadBase(): Promise<Doc[]> {
  const file = arg('file')
  if (file) return readDocs(file)
  const project = arg('project')
  if (!project) throw new Error('Pass --file <export> or --project <id>')
  const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_WRITE_TOKEN
  const res = await fetch(`https://${project}.api.sanity.io/v2025-02-19/data/query/production?query=*`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (!token) console.error('(no token: only published public docs are included)')
  return (await res.json()).result
}

const kind = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v)

function count(docs: Doc[]) {
  const owners = new Map<string, Set<string>>()
  const walk = (v: unknown, p: string, t: string) => {
    const k = `${p}:${kind(v)}`
    let s = owners.get(k)
    if (!s) owners.set(k, (s = new Set()))
    s.add(t)
    if (Array.isArray(v)) v.forEach((c) => walk(c, `${p}[]`, t))
    else if (v && typeof v === 'object')
      for (const [a, c] of Object.entries(v)) walk(c, p ? `${p}.${a}` : a, t)
  }
  docs.forEach((d) => walk(d, '', d._type))
  return owners
}

// --- schema helpers (approximate) ---
function childNames(n: SchemaNode | undefined, types: Map<string, SchemaNode>, seen = 0): Set<string> | null {
  if (!n || seen > 8) return null
  if (n.type === 'inline') return n.name?.startsWith('internationalizedArray') ? null : childNames(types.get(n.name ?? ''), types, seen + 1)
  if (n.type === 'document' || n.type === 'type') return childNames((n as { value?: SchemaNode }).value, types, seen + 1) ?? attrNames(n)
  if (n.type === 'object') return attrNames(n)
  if (n.type === 'array') {
    const of = ([] as SchemaNode[]).concat(n.of ?? [])
    const out = new Set<string>()
    for (const o of of) {
      const c = childNames(o, types, seen + 1)
      if (!c) return null
      c.forEach((x) => out.add(x))
    }
    return out
  }
  if (n.type === 'union') {
    const out = new Set<string>()
    for (const o of ([] as SchemaNode[]).concat(n.of ?? [])) {
      const c = childNames(o, types, seen + 1)
      if (!c) return null
      c.forEach((x) => out.add(x))
    }
    return out
  }
  return null
}
const attrNames = (n: SchemaNode) => new Set(Object.keys(n.attributes ?? {}))
const attrValue = (n: SchemaNode, key: string) => n.attributes?.[key]?.value

async function main() {
  const docs = await load()
  const owners = count(docs)
  console.log(`Documents: ${docs.length}\nTotal unique attributes: ${owners.size}\n`)

  const depth = Number(arg('depth') ?? 2)
  const groups: Record<string, number> = {}
  for (const [k, s] of owners) {
    if (s.size > 1) continue
    const path = k.slice(0, k.lastIndexOf(':')).replace(/\[\]/g, '').split('.').slice(0, depth).join('.')
    const g = `${[...s][0]} ${path}`
    groups[g] = (groups[g] ?? 0) + 1
  }
  console.log('Top groups (single-type paths):')
  Object.entries(groups).sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([g, n]) => console.log(`${String(n).padStart(5)}  ${g}`))

  const schemaFile = arg('schema')
  if (!schemaFile) return
  const schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8')) as SchemaNode[]
  const types = new Map(schema.filter((t) => t.name).map((t) => [t.name as string, t]))
  const orphans = new Map<string, number>()
  for (const [k, s] of owners) {
    if (s.size !== 1) continue
    const dt = [...s][0]
    const [seg1, seg2] = k.slice(0, k.lastIndexOf(':')).replace(/\[\]/g, '').split('.')
    if (!seg1 || seg1.startsWith('_')) continue
    const doc = types.get(dt)
    let bad: string | null = null
    if (!doc) bad = `${dt} (type not in schema)`
    else if (!doc.attributes?.[seg1]) bad = `${dt} ${seg1}`
    else if (seg2 && !seg2.startsWith('_')) {
      const names = childNames(attrValue(doc, seg1), types)
      if (names && names.size && !names.has(seg2)) bad = `${dt} ${seg1}.${seg2}`
    }
    if (bad) orphans.set(bad, (orphans.get(bad) ?? 0) + 1)
  }
  console.log(`\nOrphan paths (in content, not in schema): ${orphans.size} groups`)
  ;[...orphans].sort((a, b) => b[1] - a[1]).forEach(([g, n]) => console.log(`${String(n).padStart(5)}  ${g}`))
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
