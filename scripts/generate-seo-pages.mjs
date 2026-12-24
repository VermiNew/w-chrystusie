import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { toSlug } from './slug.mjs'
import { loadEnv, runnerImport } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'

// The app's own TypeScript catalog stays the single source of truth. Vite
// transpiles it here, so this works on any Node version Vite supports
// (hosts such as Cloudflare Pages may use a Node without built-in .ts support).
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const [{ module: catalogModule }, { module: pluralModule }] = await Promise.all([
  runnerImport(path.join(projectRoot, 'src', 'data', 'scriptureCatalog.ts')),
  runnerImport(path.join(projectRoot, 'src', 'data', 'plural.ts')),
])
const { scriptureCatalog } = catalogModule
const { pluralPl } = pluralModule

const distDirectory = path.join(projectRoot, 'dist')
const siteName = 'W Chrystusie'
// Describes what public/og-image.jpg shows (the same picture on every page)
const OG_IMAGE_ALT = 'Napis „W Chrystusie” z krzyżem, pod nim: modlitwy, Pismo Święte, brewiarz, śpiewnik, różaniec i koronka'
const defaultDescription = 'Polska aplikacja katolicka: modlitwy, Pismo Święte w przekładzie ks. Jakuba Wujka, brewiarz, śpiewnik, różaniec i koronka. Bez reklam, działa też bez internetu.'
const productionEnv = loadEnv('production', projectRoot, 'VITE_')
const configuredSiteUrl = process.env.VITE_SITE_URL?.trim() || productionEnv.VITE_SITE_URL?.trim()
const siteUrl = new URL(configuredSiteUrl ? `${configuredSiteUrl.replace(/\/+$/, '')}/` : 'http://localhost:4173/')

// Psalms have their own routes and generator entries below.
const availableBooks = scriptureCatalog.filter((book) => book.isAvailable)

if (!configuredSiteUrl) {
  console.warn('[seo] Brak VITE_SITE_URL. Wygenerowano lokalne adresy; ustaw zmienną przed wdrożeniem produkcyjnym.')
}

const staticPages = [
  {
    path: '/',
    title: 'W Chrystusie: modlitwy, Pismo Święte, brewiarz i śpiewnik',
    description: defaultDescription,
  },
  {
    path: '/modlitwy',
    title: 'Modlitwy katolickie | W Chrystusie',
    description: 'Modlitwy codzienne, litanie, nowenny, koronki i nabożeństwa uporządkowane tematycznie.',
  },
  {
    path: '/pismo-swiete',
    title: 'Pismo Święte | W Chrystusie',
    description: `Pismo Święte w przekładzie ks. Jakuba Wujka: ${availableBooks.length} ksiąg Starego i Nowego Testamentu, ze źródłem każdego rozdziału.`,
  },
  {
    path: '/pismo-swiete/psalmy',
    title: 'Psalmy, pełne teksty | W Chrystusie',
    description: 'Pełne teksty 150 Psalmów w przekładzie Jakuba Wujka, z odnośnikiem do źródła.',
  },
  {
    path: '/spiewnik',
    title: 'Śpiewnik katolicki | W Chrystusie',
    description: 'Teksty polskich pieśni kościelnych, hymnów, kolęd oraz pieśni na okresy liturgiczne.',
  },
  {
    path: '/rozaniec',
    title: 'Różaniec, tajemnice i modlitwy | W Chrystusie',
    description: 'Interaktywny przewodnik po Różańcu Świętym: tajemnice, pełne teksty modlitw i piętnaście obietnic.',
  },
  {
    path: '/koronka',
    title: 'Koronka do Miłosierdzia Bożego | W Chrystusie',
    description: 'Interaktywny przewodnik krok po kroku po Koronce do Miłosierdzia Bożego.',
  },
  {
    path: '/ogloszenia',
    title: 'Ogłoszenia | W Chrystusie',
    description: 'Aktualności, inicjatywy i najważniejsze informacje publikowane w aplikacji W Chrystusie.',
  },
  {
    path: '/nabozenstwo-majowe',
    title: 'Nabożeństwo majowe | W Chrystusie',
    description: 'Litania loretańska i materiały do osobistego przeżywania nabożeństwa majowego.',
  },
  {
    path: '/liturgia-godzin',
    title: 'Liturgia Godzin (brewiarz) | W Chrystusie',
    description: 'Brewiarz na każdy dzień: Jutrznia, Nieszpory, Kompleta i pozostałe Godziny z psałterza czterotygodniowego, w przekładzie ks. Jakuba Wujka. Działa offline.',
  },
  {
    path: '/kalendarz',
    title: 'Kalendarz liturgiczny | W Chrystusie',
    description: 'Kalendarz liturgiczny Kościoła katolickiego w Polsce: okresy, niedziele, uroczystości, święta i kolory szat na każdy dzień.',
  },
  {
    path: '/szukaj',
    title: 'Szukaj | W Chrystusie',
    description: 'Wyszukiwarka modlitw, pieśni i pozostałych treści aplikacji W Chrystusie.',
    noIndex: true,
  },
  {
    path: '/zrodla',
    title: 'Źródła i polecane materiały | W Chrystusie',
    description: 'Źródła treści wykorzystywanych w aplikacji oraz polecane książki i materiały katolickie.',
  },
  {
    path: '/wesprzyj',
    title: 'Wesprzyj projekt | W Chrystusie',
    description: 'W Chrystusie jest darmowe i bez reklam. Zobacz, ile brakuje do rocznych kosztów utrzymania strony.',
  },
]

function parseMarkdown(filename, raw) {
  const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!match) return { id: filename, title: filename, body: raw.trim() }

  const attributes = {}
  for (const line of match[1].split('\n')) {
    const separatorIndex = line.indexOf(':')
    if (separatorIndex > 0) {
      attributes[line.slice(0, separatorIndex).trim()] = line.slice(separatorIndex + 1).trim()
    }
  }

  return {
    id: filename,
    title: attributes.title || filename,
    body: match[2].trim(),
    category: attributes.category,
    date: attributes.date,
  }
}

async function loadEntries(directoryName) {
  const directory = path.join(projectRoot, 'src', 'data', directoryName)
  const filenames = (await readdir(directory))
    .filter((filename) => filename.endsWith('.md'))
    .sort((first, second) => first.localeCompare(second, 'pl'))

  return Promise.all(
    filenames.map(async (filename) => {
      const raw = await readFile(path.join(directory, filename), 'utf8')
      return parseMarkdown(filename.replace(/\.md$/, ''), raw)
    }),
  )
}

function normalizeText(value) {
  return value
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function createDescription(title, body, contentType) {
  const prefix = `${contentType} „${title}”. `
  const excerptLength = Math.max(0, 160 - prefix.length)
  const normalizedBody = normalizeText(body)
  const excerpt = normalizedBody.slice(0, excerptLength).trimEnd()
  const suffix = normalizedBody.length > excerpt.length ? '…' : ''
  return `${prefix}${excerpt}${suffix}`
}

// Search results cut titles at about 60–65 characters. The " — modlitwa" style suffix is dropped
// when it would push the title past that, so the entry's own name stays visible.
// Mirrors createDetailTitle in src/components/SeoMetadata.tsx.
const MAX_TITLE_LENGTH = 65

function createDetailTitle(title, suffix) {
  const withSuffix = `${title}, ${suffix} | ${siteName}`
  return suffix && withSuffix.length <= MAX_TITLE_LENGTH ? withSuffix : `${title} | ${siteName}`
}

function createDetailPages(entries, options) {
  return entries.map((entry) => ({
    path: `${options.prefix}/${toSlug(entry.id)}`,
    outputSegments: [options.outputDirectory, toSlug(entry.id)],
    // Before readable addresses the page lived under its file name; that address keeps a redirect.
    // Not when the two differ only in letter case ("Barka" / "barka"): on a case-insensitive disk
    // the redirect would overwrite the page itself. Such old links are moved by the app instead.
    legacyOutputSegments:
      toSlug(entry.id) === entry.id.toLowerCase() ? undefined : [options.outputDirectory, entry.id],
    title: createDetailTitle(entry.title, options.titleSuffix),
    heading: entry.title,
    description: createDescription(entry.title, entry.body, options.contentType),
    type: 'article',
    section: entry.category || options.section,
    publishedAt: options.includeDate ? entry.date : undefined,
    // The file the page is made from; its last commit date becomes <lastmod> in the sitemap
    sourceFile: options.sourceDirectory ? `src/data/${options.sourceDirectory}/${entry.id}.md` : options.sourceFile,
    breadcrumbs: options.breadcrumbs || [{ name: options.section, path: options.prefix }],
    content: options.renderContent ? options.renderContent(entry) : renderMarkdown(entry.body),
  }))
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

// Every page is written as <path>/index.html, which Cloudflare Pages serves at "<path>/" and
// redirects "<path>" to. Canonical links, og:url and the sitemap therefore use the trailing-slash
// form, so search engines get the address that answers 200 instead of a redirect.
function getPageUrl(pagePath) {
  const relativePath = pagePath.replace(/^\/+/, '').replace(/\/*$/, '/')
  return new URL(relativePath === '/' ? '' : relativePath, siteUrl).href
}

// ---- Pre-rendered page content -------------------------------------------------------------
// Every generated page carries its real content (heading, text, links) inside <div id="root">, so
// search engines and link previews read it without running JavaScript. createRoot in src/main.tsx
// replaces it with the app as soon as the app starts; until then it is plain readable HTML
// (.prerender in src/index.css). Links use the trailing-slash form that answers 200 (getPageUrl).

const sectionLinks = [
  ['/modlitwy', 'Modlitwy'],
  ['/pismo-swiete', 'Pismo Święte'],
  ['/liturgia-godzin', 'Brewiarz'],
  ['/spiewnik', 'Śpiewnik'],
  ['/rozaniec', 'Różaniec'],
  ['/koronka', 'Koronka'],
  ['/kalendarz', 'Kalendarz'],
  ['/ogloszenia', 'Ogłoszenia'],
  ['/zrodla', 'Źródła'],
  ['/wesprzyj', 'Wesprzyj projekt'],
]

function pageHref(pagePath) {
  const relativePath = pagePath.replace(/^\/+/, '').replace(/\/*$/, '/')
  return relativePath === '/' ? '/' : `/${relativePath}`
}

function renderLinkList(items) {
  if (!items.length) return ''
  const links = items.map(([href, name]) => `<li><a href="${escapeHtml(pageHref(href))}">${escapeHtml(name)}</a></li>`)
  return `<ul>${links.join('')}</ul>`
}

// Same renderer as the app (<Markdown>{entry.body}</Markdown>), so the text matches what readers see.
function renderMarkdown(body) {
  return renderToStaticMarkup(createElement(Markdown, null, body))
}

function renderVerses(verses) {
  return verses.map((verse) => `<p><sup>${verse.number}</sup> ${escapeHtml(verse.text)}</p>`).join('')
}

function renderSource(name, url) {
  return url
    ? `<p>Źródło: <a href="${escapeHtml(url)}" rel="noopener">${escapeHtml(name)}</a></p>`
    : ''
}

function getHeading(page) {
  return page.heading || page.title.replace(` | ${siteName}`, '')
}

function renderBody(page) {
  const crumbs = [{ name: siteName, path: '/' }, ...(page.breadcrumbs || [])]
  const breadcrumbNav = page.path === '/'
    ? ''
    : `<nav class="prerender-breadcrumbs" aria-label="Ścieżka">${crumbs
      .map((crumb) => `<a href="${escapeHtml(pageHref(crumb.path))}">${escapeHtml(crumb.name)}</a>`)
      .join(' › ')}</nav>`
  const sections = sectionLinks
    .map(([href, name]) => `<a href="${escapeHtml(pageHref(href))}">${escapeHtml(name)}</a>`)
    .join(' ')
  return `<main class="prerender" data-prerender>
      <nav class="prerender-sections" aria-label="Działy">${sections}</nav>
      ${breadcrumbNav}
      <h1>${escapeHtml(getHeading(page))}</h1>
      ${page.content || `<p>${escapeHtml(page.description)}</p>`}
    </main>`
}

// Structured data the app does not keep after in-app navigation: breadcrumbs on every page and the
// site's name (WebSite) on the home page. src/components/SeoMetadata.tsx removes this script when
// the reader moves to another page, so it never describes the wrong page.
function renderStaticStructuredData(page) {
  const items = []
  if (page.path === '/') {
    items.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      url: siteUrl.href,
      inLanguage: 'pl-PL',
    })
  } else {
    const crumbs = [{ name: siteName, path: '/' }, ...(page.breadcrumbs || []), { name: getHeading(page), path: page.path }]
    items.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: getPageUrl(crumb.path),
      })),
    })
  }
  const json = JSON.stringify(items.length === 1 ? items[0] : items).replaceAll('<', '\\u003c')
  return `<script type="application/ld+json" data-seo-static>${json}</script>`
}

function renderSeoTags(page) {
  const canonicalUrl = getPageUrl(page.path)
  const imageUrl = new URL('og-image.jpg', siteUrl).href
  const pageType = page.type === 'article' ? 'Article' : 'WebPage'
  const structuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': pageType,
    name: page.title,
    headline: page.type === 'article' ? page.title : undefined,
    description: page.description,
    url: canonicalUrl,
    image: imageUrl,
    inLanguage: 'pl-PL',
    isPartOf: {
      '@type': 'WebSite',
      name: siteName,
      url: siteUrl.href,
    },
    datePublished: page.publishedAt,
    articleSection: page.section,
  }).replaceAll('<', '\\u003c')

  const articleTags = [
    page.publishedAt
      ? `<meta property="article:published_time" content="${escapeHtml(page.publishedAt)}" />`
      : '',
    page.type === 'article' && page.section
      ? `<meta property="article:section" content="${escapeHtml(page.section)}" />`
      : '',
  ].filter(Boolean).join('\n    ')

  return `<!-- seo:start -->
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="robots" content="${page.noIndex ? 'noindex, follow' : 'index, follow'}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:type" content="${page.type || 'website'}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(imageUrl)}" />
    <meta property="og:image:alt" content="${escapeHtml(OG_IMAGE_ALT)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="pl_PL" />
    <meta property="og:site_name" content="${siteName}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}" />
    <meta name="twitter:image:alt" content="${escapeHtml(OG_IMAGE_ALT)}" />
    ${articleTags}
    <script type="application/ld+json" data-seo-structured-data>${structuredData}</script>
    ${renderStaticStructuredData(page)}
    <title>${escapeHtml(page.title)}</title>
    <!-- seo:end -->`
}

function renderPage(template, page) {
  const withoutDescription = template.replace(/\s*<meta name="description"[^>]*>\s*/i, '\n    ')
  const withoutTitle = withoutDescription.replace(/\s*<title>[\s\S]*?<\/title>\s*/i, '\n    ')
  return withoutTitle
    .replace('</head>', `    ${renderSeoTags(page)}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${renderBody(page)}</div>`)
}

function getOutputFile(page) {
  if (page.path === '/') return path.join(distDirectory, 'index.html')
  const segments = page.outputSegments || page.path.replace(/^\/+/, '').split('/')
  return path.join(distDirectory, ...segments, 'index.html')
}

function getContentUpdatedAt() {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', 'src/data'], {
      cwd: projectRoot,
      encoding: 'utf8',
    }).trim()
  } catch {
    return ''
  }
}

/**
 * Last commit date (YYYY-MM-DD) of every file under src/data, from one pass over the history.
 * In a shallow clone the history is cut, so every file would get the clone's date: then the map
 * is empty and pages fall back to the date of the latest content change.
 */
function getFileUpdatedAt() {
  const dates = new Map()
  try {
    const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: projectRoot, encoding: 'utf8' }).trim()
    if (shallow === 'true') return dates
    // core.quotePath=false: file names with Polish letters come out as they are, not \-escaped
    const log = execFileSync('git', ['-c', 'core.quotePath=false', 'log', '--format=@%cs', '--name-only', '--', 'src/data'], {
      cwd: projectRoot,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    })
    let date = ''
    for (const line of log.split('\n')) {
      if (line.startsWith('@')) date = line.slice(1)
      // git log lists the newest commits first, so the first date seen for a file is its latest change
      else if (line && !dates.has(line)) dates.set(line, date)
    }
  } catch {
    // No git: pages use the date of the latest content change, if any
  }
  return dates
}

async function collectAssetPaths(directory, publicDirectory = '/assets') {
  const entries = await readdir(directory, { withFileTypes: true })
  const paths = await Promise.all(entries.map(async (entry) => {
    const filePath = path.join(directory, entry.name)
    const publicPath = `${publicDirectory}/${entry.name}`
    return entry.isDirectory()
      ? collectAssetPaths(filePath, publicPath)
      : [publicPath]
  }))
  return paths.flat()
}

const [template, prayers, songs, announcements, psalmsRaw] = await Promise.all([
  readFile(path.join(distDirectory, 'index.html'), 'utf8'),
  loadEntries('prayers'),
  loadEntries('songs'),
  loadEntries('announcements'),
  readFile(path.join(projectRoot, 'src', 'data', 'generated', 'psalms-wujek.json'), 'utf8'),
])
const psalms = JSON.parse(psalmsRaw)

// The text of every available book (src/data/generated/*-wujek.json, the same files the app loads),
// by book id, for the pre-rendered chapters. Psalms have their own file and format.
const generatedDirectory = path.join(projectRoot, 'src', 'data', 'generated')
const scriptureTexts = new Map(
  (await Promise.all(
    (await readdir(generatedDirectory))
      .filter((filename) => filename.endsWith('-wujek.json') && filename !== 'psalms-wujek.json')
      .map(async (filename) => ({
        ...JSON.parse(await readFile(path.join(generatedDirectory, filename), 'utf8')),
        sourceFile: `src/data/generated/${filename}`,
      })),
  ))
    .filter((book) => Array.isArray(book.chapters))
    .map((book) => [book.id, book]),
)

const scriptureBreadcrumb = { name: 'Pismo Święte', path: '/pismo-swiete' }

// Mirrors the /pismo-swiete/:book(/:chapter) metadata in src/components/SeoMetadata.tsx.
const scripturePages = availableBooks
  .filter((book) => book.id !== 'psa')
  .flatMap((book) => {
    const text = scriptureTexts.get(book.id)
    const description = `${book.name} w przekładzie ks. Jakuba Wujka: ${book.chapterCount} ${pluralPl(book.chapterCount, 'rozdział', 'rozdziały', 'rozdziałów')} z pełnym tekstem i źródłem.`
    return [
      {
        path: `/pismo-swiete/${book.slug}`,
        title: `${book.name} w przekładzie Jakuba Wujka | ${siteName}`,
        heading: book.name,
        description,
        section: 'Pismo Święte',
        breadcrumbs: [scriptureBreadcrumb],
        sourceFile: text?.sourceFile,
        content: `<p>${escapeHtml(description)}</p>${renderLinkList(
          Array.from({ length: book.chapterCount }, (_, index) => [`/pismo-swiete/${book.slug}/${index + 1}`, `Rozdział ${index + 1}`]),
        )}`,
      },
      ...Array.from({ length: book.chapterCount }, (_, index) => {
        const chapter = text?.chapters.find((item) => item.number === index + 1)
        return {
          path: `/pismo-swiete/${book.slug}/${index + 1}`,
          title: `${book.name}, rozdział ${index + 1} | ${siteName}`,
          heading: `${book.name}, rozdział ${index + 1}`,
          description: `Pełny tekst: ${book.name}, rozdział ${index + 1}, w przekładzie ks. Jakuba Wujka, z odnośnikiem do źródła.`,
          type: 'article',
          section: book.name,
          sourceFile: text?.sourceFile,
          breadcrumbs: [scriptureBreadcrumb, { name: book.name, path: `/pismo-swiete/${book.slug}` }],
          content: chapter
            ? `${renderVerses(chapter.verses)}<p>${escapeHtml(text.translation)}.</p>${renderSource(text.sourceName, chapter.sourceUrl)}`
            : undefined,
        }
      }),
    ]
  })

// Lists on the section pages: every entry linked, so all of them can be found without JavaScript.
const sectionContent = {
  '/': renderLinkList(sectionLinks),
  '/modlitwy': renderLinkList(prayers.map((entry) => [`/modlitwy/${toSlug(entry.id)}`, entry.title])),
  '/spiewnik': renderLinkList(songs.map((entry) => [`/spiewnik/${toSlug(entry.id)}`, entry.title])),
  '/pismo-swiete': renderLinkList([
    ...availableBooks.filter((book) => book.id !== 'psa').map((book) => [`/pismo-swiete/${book.slug}`, book.name]),
    ['/pismo-swiete/psalmy', 'Księga Psalmów'],
  ]),
  '/pismo-swiete/psalmy': renderLinkList(psalms.map((psalm) => [`/pismo-swiete/psalmy/${psalm.number}`, psalm.title])),
}

const now = new Date()
const today = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-')
const publishedAnnouncements = announcements.filter((announcement) => !announcement.date || announcement.date <= today)
const pages = [
  ...staticPages.map((page) => ({
    ...page,
    breadcrumbs: page.path === '/pismo-swiete/psalmy' ? [scriptureBreadcrumb] : [],
    content: `<p>${escapeHtml(page.description)}</p>${
      page.path === '/ogloszenia'
        ? renderLinkList(publishedAnnouncements.map((entry) => [`/ogloszenia/${toSlug(entry.id)}`, entry.title]))
        : sectionContent[page.path] || ''
    }`,
  })),
  ...createDetailPages(prayers, {
    prefix: '/modlitwy',
    sourceDirectory: 'prayers',
    outputDirectory: 'modlitwy',
    contentType: 'Tekst modlitwy',
    titleSuffix: 'modlitwa',
    section: 'Modlitwy',
  }),
  ...createDetailPages(songs, {
    prefix: '/spiewnik',
    sourceDirectory: 'songs',
    outputDirectory: 'spiewnik',
    contentType: 'Tekst pieśni',
    titleSuffix: 'pieśń kościelna',
    section: 'Śpiewnik',
  }),
  ...createDetailPages(
    psalms.map((psalm) => ({
      id: String(psalm.number),
      title: psalm.title,
      body: psalm.verses.map((verse) => verse.text).join(' '),
      category: 'Psalmy',
      verses: psalm.verses,
      translation: psalm.translation,
      sourceName: psalm.sourceName,
      sourceUrl: psalm.sourceUrl,
    })),
    {
      prefix: '/pismo-swiete/psalmy',
      sourceFile: 'src/data/generated/psalms-wujek.json',
      outputDirectory: 'pismo-swiete/psalmy',
      contentType: 'Psalm w przekładzie Jakuba Wujka',
      titleSuffix: 'pełny tekst',
      section: 'Psalmy',
      breadcrumbs: [scriptureBreadcrumb, { name: 'Psalmy', path: '/pismo-swiete/psalmy' }],
      renderContent: (entry) =>
        `${renderVerses(entry.verses)}<p>${escapeHtml(entry.translation)}.</p>${renderSource(entry.sourceName, entry.sourceUrl)}`,
    },
  ),
  ...scripturePages,
  ...createDetailPages(publishedAnnouncements, {
    prefix: '/ogloszenia',
    sourceDirectory: 'announcements',
    outputDirectory: 'ogloszenia',
    contentType: 'Ogłoszenie',
    section: 'Ogłoszenia',
    includeDate: true,
  }),
]

// A permanent move for old addresses (file names with spaces and Polish letters): an instant
// refresh, which search engines treat as a redirect, plus the canonical address. Not in the sitemap.
function renderRedirectPage(page) {
  const target = `${page.path}/`
  const absoluteTarget = new URL(target, siteUrl).href
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(page.title)}</title>
<meta name="robots" content="noindex" />
<link rel="canonical" href="${escapeHtml(absoluteTarget)}" />
<meta http-equiv="refresh" content="0; url=${escapeHtml(target)}" />
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash)</script>
</head>
<body><p>Ta strona ma nowy adres: <a href="${escapeHtml(target)}">${escapeHtml(page.heading)}</a>.</p></body>
</html>
`
}

await Promise.all(
  pages.map(async (page) => {
    const outputFile = getOutputFile(page)
    await mkdir(path.dirname(outputFile), { recursive: true })
    await writeFile(outputFile, renderPage(template, page), 'utf8')
    if (page.legacyOutputSegments) {
      const legacyFile = path.join(distDirectory, ...page.legacyOutputSegments, 'index.html')
      await mkdir(path.dirname(legacyFile), { recursive: true })
      await writeFile(legacyFile, renderRedirectPage(page), 'utf8')
    }
  }),
)

// Fingerprint of what search engines see on each page (head tags and pre-rendered
// body), without the template, so rebuilt asset names do not count as a change.
// scripts/submit-indexnow.mjs compares two manifests to report only changed URLs.
function getPageFingerprint(page) {
  return createHash('sha256')
    .update(renderSeoTags(page))
    .update('\0')
    .update(renderBody(page))
    .digest('hex')
    .slice(0, 16)
}

const lastModified = getContentUpdatedAt()
const fileUpdatedAt = getFileUpdatedAt()
const sitemapPages = pages.filter((page) => !page.noIndex)
const sitemapEntries = sitemapPages.map((page) => {
  // Pages made from one file (a prayer, a song, a book) carry that file's date; lists and other
  // pages carry the date of the latest content change.
  const pageModified = (page.sourceFile && fileUpdatedAt.get(page.sourceFile)) || lastModified
  const lastModifiedTag = pageModified ? `\n    <lastmod>${pageModified}</lastmod>` : ''
  return `  <url>
    <loc>${escapeXml(getPageUrl(page.path))}</loc>${lastModifiedTag}
  </url>`
}).join('\n')
const seoManifest = {
  version: 1,
  site: siteUrl.href,
  pages: Object.fromEntries(sitemapPages.map((page) => [getPageUrl(page.path), getPageFingerprint(page)])),
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries}
</urlset>
`
const robots = `User-agent: *
Allow: /

Sitemap: ${new URL('sitemap.xml', siteUrl).href}
`
// Everything the service worker precaches for offline use: all build chunks
// plus the images shown on pages (source logos, book covers, May devotion picture).
const offlineImageDirectories = ['sources', 'materials', 'pictures']
const buildAssetPaths = await collectAssetPaths(path.join(distDirectory, 'assets'))
// Only images the built code actually references, so unused originals kept in
// public/ (e.g. a large PNG replaced by WebP) are not downloaded by every visitor.
const builtCode = (await Promise.all(
  buildAssetPaths
    .filter((assetPath) => /\.(js|css)$/.test(assetPath))
    .map((assetPath) => readFile(path.join(distDirectory, assetPath), 'utf8')),
)).join('\n')
const imagePaths = (await Promise.all(
  offlineImageDirectories.map((directory) => collectAssetPaths(path.join(distDirectory, directory), `/${directory}`)),
)).flat()
  .filter((imagePath) => builtCode.includes(imagePath))
  // A full-quality original next to its WebP (download link only) is never precached
  .filter((imagePath, _, all) => !(/\.png$/i.test(imagePath) && all.includes(imagePath.replace(/\.png$/i, '.webp'))))
const assetPaths = [...buildAssetPaths, ...imagePaths].sort()

await Promise.all([
  writeFile(path.join(distDirectory, 'sitemap.xml'), sitemap, 'utf8'),
  writeFile(path.join(distDirectory, 'robots.txt'), robots, 'utf8'),
  writeFile(path.join(distDirectory, 'asset-manifest.json'), `${JSON.stringify(assetPaths, null, 2)}\n`, 'utf8'),
  writeFile(path.join(distDirectory, 'seo-manifest.json'), `${JSON.stringify(seoManifest, null, 2)}\n`, 'utf8'),
])

console.log(`[seo] Wygenerowano ${pages.length} stron HTML i ${sitemapPages.length} adresów w sitemap.xml.`)
