// Report of external links (other websites) used in the app: sources, Bible, parishes, etc.
// Run by hand from time to time: `npm run check:external`. It never blocks publishing,
// because other servers are sometimes down for a moment; add --strict to get exit code 1.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const root = process.cwd()
const strict = process.argv.includes('--strict')
const TIMEOUT_MS = 15000
const CONCURRENCY = 6

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, out)
    else if (['.md', '.ts', '.tsx', '.json'].includes(extname(path))) out.push(path)
  }
  return out
}

// url -> files that contain it
const links = new Map()
for (const file of walk(join(root, 'src'))) {
  const text = readFileSync(file, 'utf8')
  for (const [url] of text.matchAll(/https?:\/\/[^\s"'`<>\]]+/g)) {
    // Markdown "[text](url)" ends with ")": drop closing brackets that have no opening pair
    let clean = url.replace(/[.,;:!?]+$/, '')
    while (clean.endsWith(')') && (clean.match(/\(/g) || []).length < (clean.match(/\)/g) || []).length) clean = clean.slice(0, -1)
    clean = clean.replace(/[.,;:!?]+$/, '')
    if (/^https?:\/\/(localhost|127\.0\.0\.1)/.test(clean)) continue
    if (!links.has(clean)) links.set(clean, new Set())
    links.get(clean).add(relative(root, file))
  }
}

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const response = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'Mozilla/5.0 (link check; W Chrystusie)' },
      })
      // Some servers refuse HEAD (405/403); try GET before calling the link broken
      if (response.ok) return { ok: true, status: response.status }
      if (method === 'GET') return { ok: false, status: response.status }
    } catch (error) {
      if (method === 'GET') return { ok: false, status: error.name === 'TimeoutError' ? 'limit czasu' : error.message }
    }
  }
  return { ok: false, status: '?' }
}

const urls = [...links.keys()].sort()
const broken = []
let next = 0
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < urls.length) {
    const url = urls[next++]
    const result = await check(url)
    if (!result.ok) broken.push({ url, ...result })
  }
}))

console.log(`[external] Sprawdzono ${urls.length} adresów zewnętrznych.`)
if (!broken.length) {
  console.log('[external] Wszystkie działają.')
} else {
  console.log(`[external] Do sprawdzenia (${broken.length}) — strona mogła być chwilowo niedostępna:`)
  for (const item of broken.sort((a, b) => a.url.localeCompare(b.url))) {
    console.log(`  - ${item.url}  [${item.status}]  w: ${[...links.get(item.url)].join(', ')}`)
  }
}
process.exit(strict && broken.length ? 1 : 0)
