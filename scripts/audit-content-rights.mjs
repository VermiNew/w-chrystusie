import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const collections = [
  { name: 'Modlitwy', directory: 'prayers' },
  { name: 'Pieśni', directory: 'songs' },
]
// attributed — traditional or widely shared text published non-commercially with an
// exact source link; removed on request of the rights holder (see CONTENT_NOTICE.md).
const knownRightsStatuses = new Set([
  'attributed',
  'licensed',
  'original',
  'permission-required',
  'permission-granted',
  'public-domain',
])

function parseFrontmatter(raw) {
  const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) return null

  return Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => {
        const separatorIndex = line.indexOf(':')
        if (separatorIndex < 1) return null
        return [
          line.slice(0, separatorIndex).trim(),
          line.slice(separatorIndex + 1).trim(),
        ]
      })
      .filter(Boolean),
  )
}

function createAudit(collection, entries) {
  const result = {
    collection: collection.name,
    total: entries.length,
    exactSourceUrls: 0,
    originalEntries: 0,
    missingOrInvalidSourceUrls: [],
    sourceDomains: new Map(),
    rightsStatuses: new Map(),
    missingRightsStatus: [],
    missingAuthor: [],
    missingVerificationDate: [],
  }

  for (const entry of entries) {
    const metadata = entry.metadata
    const source = metadata?.source
    const rightsStatus = metadata?.rightsStatus

    if (rightsStatus === 'original') {
      result.originalEntries += 1
    } else {
      try {
        const sourceUrl = new URL(source)
        if (sourceUrl.protocol !== 'https:' && sourceUrl.protocol !== 'http:') {
          throw new Error('unsupported protocol')
        }
        if (sourceUrl.pathname === '/' || sourceUrl.pathname === '') {
          throw new Error('domain-only URL')
        }

        result.exactSourceUrls += 1
        const hostname = sourceUrl.hostname.toLowerCase().replace(/^www\./, '')
        result.sourceDomains.set(hostname, (result.sourceDomains.get(hostname) ?? 0) + 1)
      } catch {
        result.missingOrInvalidSourceUrls.push(entry.file)
      }
    }

    if (!rightsStatus || !knownRightsStatuses.has(rightsStatus)) {
      result.missingRightsStatus.push(entry.file)
    } else {
      result.rightsStatuses.set(
        rightsStatus,
        (result.rightsStatuses.get(rightsStatus) ?? 0) + 1,
      )
    }

    if (!metadata?.author) result.missingAuthor.push(entry.file)
    if (!metadata?.verifiedAt) result.missingVerificationDate.push(entry.file)
  }

  return result
}

function printAudit(audit) {
  console.log(`\n${audit.collection}: ${audit.total}`)
  console.log(`  dokładne URL-e zewnętrzne: ${audit.exactSourceUrls}/${audit.total}`)
  console.log(`  opracowania własne: ${audit.originalEntries}/${audit.total}`)
  console.log(
    `  status prawny: ${audit.total - audit.missingRightsStatus.length}/${audit.total}`,
  )
  console.log(`  autor: ${audit.total - audit.missingAuthor.length}/${audit.total}`)
  console.log(
    `  data weryfikacji: ${audit.total - audit.missingVerificationDate.length}/${audit.total}`,
  )

  const statuses = [...audit.rightsStatuses.entries()]
    .sort((first, second) => second[1] - first[1])
    .map(([status, count]) => `${status}: ${count}`)
    .join(', ')
  console.log(`  rozpoznane statusy: ${statuses || 'brak'}`)

  const domains = [...audit.sourceDomains.entries()]
    .sort((first, second) => second[1] - first[1])
    .map(([domain, count]) => `${domain}: ${count}`)
    .join(', ')
  console.log(`  domeny źródłowe: ${domains || 'brak'}`)

  if (audit.missingOrInvalidSourceUrls.length > 0) {
    console.log(
      `  brak/niepoprawny URL: ${audit.missingOrInvalidSourceUrls.slice(0, 10).join(', ')}`,
    )
  }
}

// Titles that differ only in case, Polish letters, punctuation or spacing are the same text twice.
const normalizeTitle = (title) => title
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/ł/g, 'l')
  .replace(/Ł/g, 'L')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

/** Same normalized title (inside one collection) and the same exact source URL used by several files. */
function findDuplicates(collection, entries) {
  const byTitle = new Map()
  const bySource = new Map()
  for (const entry of entries) {
    const title = normalizeTitle(entry.metadata?.title || entry.file.replace(/\.md$/, ''))
    byTitle.set(title, [...(byTitle.get(title) ?? []), entry.file])
    const source = entry.metadata?.source
    try {
      const url = new URL(source)
      if (url.pathname !== '/' && url.pathname !== '') {
        const key = `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}${url.search}`
        bySource.set(key, [...(bySource.get(key) ?? []), `${collection.name}: ${entry.file}`])
      }
    } catch {
      // Invalid URLs are reported by the audit itself.
    }
  }
  return {
    titles: [...byTitle.values()].filter((files) => files.length > 1),
    sources: bySource,
  }
}

const audits = []
const duplicateTitles = []
const sharedSources = new Map()

for (const collection of collections) {
  const directory = path.join(projectRoot, 'src', 'data', collection.directory)
  const files = (await readdir(directory)).filter((file) => file.endsWith('.md'))
  const entries = await Promise.all(
    files.map(async (file) => ({
      file,
      metadata: parseFrontmatter(await readFile(path.join(directory, file), 'utf8')),
    })),
  )
  audits.push(createAudit(collection, entries))
  const duplicates = findDuplicates(collection, entries)
  duplicateTitles.push(...duplicates.titles.map((files) => `${collection.name}: ${files.join(' | ')}`))
  for (const [key, files] of duplicates.sources) sharedSources.set(key, [...(sharedSources.get(key) ?? []), ...files])
}

console.log('Audyt źródeł i praw treści')
for (const audit of audits) printAudit(audit)

// One page can hold several texts (e.g. a set of prayers), so a shared source is only a hint.
const shared = [...sharedSources.entries()].filter(([, files]) => files.length > 1)
console.log(`\nTen sam tytuł więcej niż raz: ${duplicateTitles.length}`)
for (const line of duplicateTitles) console.log(`  ${line}`)
console.log(`Ten sam adres źródła w kilku plikach (do sprawdzenia, nie zawsze błąd): ${shared.length}`)
for (const [key, files] of shared.slice(0, 15)) console.log(`  ${key}: ${files.join(' | ')}`)
if (shared.length > 15) console.log(`  … i ${shared.length - 15} więcej`)

const issueCount = audits.reduce(
  (total, audit) =>
    total + audit.missingOrInvalidSourceUrls.length + audit.missingRightsStatus.length,
  duplicateTitles.length,
)
console.log(`\nPozycje wymagające działania: ${issueCount}`)

if (process.argv.includes('--strict') && issueCount > 0) process.exitCode = 1
