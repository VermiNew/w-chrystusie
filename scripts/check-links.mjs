// Checks internal links of the production build before publishing (run after `npm run build`).
// Verifies that every internal address the site points to really exists in dist/:
//   - every URL in sitemap.xml,
//   - every href/src in the generated HTML that points inside the site,
//   - every file listed in asset-manifest.json (offline cache),
//   - every internal Markdown link in the content (prayers, songs, announcements...).
// External links are not fetched: publishing must not depend on other servers being up.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, relative, extname } from 'node:path'

const root = process.cwd()
const dist = join(root, 'dist')
const siteUrl = (process.env.VITE_SITE_URL || readEnvSiteUrl() || '').replace(/\/+$/, '')

function readEnvSiteUrl() {
  const file = join(root, '.env.production')
  if (!existsSync(file)) return ''
  const match = readFileSync(file, 'utf8').match(/^VITE_SITE_URL=(.+)$/m)
  return match ? match[1].trim() : ''
}

function walk(dir, filter, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, filter, out)
    else if (filter(path)) out.push(path)
  }
  return out
}

// "/modlitwy/abc" exists when dist has that file, a directory index, or an .html file
function existsInDist(pathname) {
  const clean = decodeURIComponent(pathname.split(/[?#]/)[0]).replace(/^\/+/, '')
  if (clean === '') return existsSync(join(dist, 'index.html'))
  const target = join(dist, clean)
  return existsSync(target) && statSync(target).isFile()
    || existsSync(join(target, 'index.html'))
    || existsSync(`${target}.html`)
}

function toInternalPath(url) {
  if (!url || url.startsWith('#') || /^(mailto|tel|data|javascript):/i.test(url)) return null
  if (siteUrl && url.startsWith(siteUrl)) return url.slice(siteUrl.length) || '/'
  if (url.startsWith('/') && !url.startsWith('//')) return url
  return null
}

if (!existsSync(dist)) {
  console.error('[links] Brak folderu dist/ — najpierw uruchom npm run build.')
  process.exit(1)
}

const problems = []
const report = (where, url) => problems.push(`${where}: ${url}`)

// 1. sitemap.xml
const sitemap = join(dist, 'sitemap.xml')
let sitemapCount = 0
if (existsSync(sitemap)) {
  for (const [, loc] of readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    sitemapCount++
    const path = toInternalPath(loc)
    if (!path) report('sitemap.xml (adres spoza strony)', loc)
    else if (!existsInDist(path)) report('sitemap.xml', loc)
  }
} else report('dist', 'brak sitemap.xml')

// 2. HTML files
const htmlFiles = walk(dist, (p) => extname(p) === '.html')
let htmlLinks = 0
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8')
  for (const [, url] of html.matchAll(/\s(?:href|src|content)="([^"]+)"/g)) {
    const path = toInternalPath(url)
    if (!path) continue
    htmlLinks++
    if (!existsInDist(path)) report(relative(dist, file), url)
  }
}

// 3. offline cache manifest
const manifest = join(dist, 'asset-manifest.json')
let manifestCount = 0
if (existsSync(manifest)) {
  const data = JSON.parse(readFileSync(manifest, 'utf8'))
  const entries = Array.isArray(data) ? data : Array.isArray(data.files) ? data.files : Object.values(data).flat()
  for (const entry of entries) {
    if (typeof entry !== 'string') continue
    const path = toInternalPath(entry.startsWith('/') ? entry : `/${entry}`)
    if (!path) continue
    manifestCount++
    if (!existsInDist(path)) report('asset-manifest.json', entry)
  }
}

// 4. Markdown content links
const markdownFiles = walk(join(root, 'src', 'data'), (p) => extname(p) === '.md')
let markdownLinks = 0
for (const file of markdownFiles) {
  const text = readFileSync(file, 'utf8')
  for (const [, url] of text.matchAll(/\]\((\/[^)\s]*)\)/g)) {
    markdownLinks++
    if (!existsInDist(url)) report(relative(root, file), url)
  }
}

console.log(`[links] Sprawdzono: ${sitemapCount} adresów z sitemap, ${htmlLinks} linków w ${htmlFiles.length} plikach HTML, ` +
  `${manifestCount} plików offline, ${markdownLinks} linków w treściach.`)
if (problems.length) {
  console.error(`[links] Niedziałające linki wewnętrzne (${problems.length}):`)
  for (const problem of problems.slice(0, 50)) console.error(`  - ${problem}`)
  if (problems.length > 50) console.error(`  … i ${problems.length - 50} więcej`)
  process.exit(1)
}
console.log('[links] Wszystkie linki wewnętrzne działają.')
