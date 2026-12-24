import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { announcements } from '../data/announcements'
import type { ContentCatalogEntry } from '../data/contentCatalog'
import { scriptureBooksBySlug, scriptureCatalog } from '../data/scriptureCatalog'
import { pluralPl } from '../data/plural'
import { announcementPath, findByRouteKey } from '../data/entryPaths'
import { toSlug } from '../data/slug'

const SITE_NAME = 'W Chrystusie'
const AVAILABLE_BOOK_COUNT = scriptureCatalog.filter((book) => book.isAvailable).length
// Describes what public/og-image.jpg shows (the same picture on every page)
const OG_IMAGE_ALT = 'Napis „W Chrystusie” z krzyżem, pod nim: modlitwy, Pismo Święte, brewiarz, śpiewnik, różaniec i koronka'
const DEFAULT_DESCRIPTION = 'Polska aplikacja katolicka: modlitwy, Pismo Święte w przekładzie ks. Jakuba Wujka, brewiarz, śpiewnik, różaniec i koronka. Bez reklam, działa też bez internetu.'
const DEFAULT_IMAGE_PATH = '/og-image.jpg'

// The prayer/song catalog (~270 KB with excerpts) is only needed on their detail
// pages, which load it anyway — so it is not part of the entry bundle.
interface ContentCatalogs {
  prayerCatalog: readonly ContentCatalogEntry[]
  songCatalog: readonly ContentCatalogEntry[]
}
let loadedCatalogs: ContentCatalogs | null = null
const CATALOG_ROUTE = /^\/(modlitwy|spiewnik)\/./

interface RouteMetadata {
  title: string
  description: string
  canonicalPath: string
  type?: 'website' | 'article'
  noIndex?: boolean
  publishedAt?: string
  section?: string
}

const staticRoutes: Record<string, RouteMetadata> = {
  '/': {
    title: 'W Chrystusie: modlitwy, Pismo Święte, brewiarz i śpiewnik',
    description: DEFAULT_DESCRIPTION,
    canonicalPath: '/',
  },
  '/modlitwy': {
    title: 'Modlitwy katolickie | W Chrystusie',
    description: 'Modlitwy codzienne, litanie, nowenny, koronki i nabożeństwa uporządkowane tematycznie.',
    canonicalPath: '/modlitwy',
  },
  '/pismo-swiete': {
    title: 'Pismo Święte | W Chrystusie',
    description: `Pismo Święte w przekładzie ks. Jakuba Wujka: ${AVAILABLE_BOOK_COUNT} ksiąg Starego i Nowego Testamentu, ze źródłem każdego rozdziału.`,
    canonicalPath: '/pismo-swiete',
  },
  '/pismo-swiete/psalmy': {
    title: 'Psalmy, pełne teksty | W Chrystusie',
    description: 'Pełne teksty 150 Psalmów w przekładzie Jakuba Wujka, z odnośnikiem do źródła.',
    canonicalPath: '/pismo-swiete/psalmy',
  },
  '/psalmy': {
    title: 'Psalmy, pełne teksty | W Chrystusie',
    description: 'Pełne teksty 150 Psalmów w przekładzie Jakuba Wujka, z odnośnikiem do źródła.',
    canonicalPath: '/pismo-swiete/psalmy',
    noIndex: true,
  },
  '/spiewnik': {
    title: 'Śpiewnik katolicki | W Chrystusie',
    description: 'Teksty polskich pieśni kościelnych, hymnów, kolęd oraz pieśni na okresy liturgiczne.',
    canonicalPath: '/spiewnik',
  },
  '/rozaniec': {
    title: 'Różaniec, tajemnice i modlitwy | W Chrystusie',
    description: 'Interaktywny przewodnik po Różańcu Świętym: tajemnice, pełne teksty modlitw i piętnaście obietnic.',
    canonicalPath: '/rozaniec',
  },
  '/koronka': {
    title: 'Koronka do Miłosierdzia Bożego | W Chrystusie',
    description: 'Interaktywny przewodnik krok po kroku po Koronce do Miłosierdzia Bożego.',
    canonicalPath: '/koronka',
  },
  '/ogloszenia': {
    title: 'Ogłoszenia | W Chrystusie',
    description: 'Aktualności, inicjatywy i najważniejsze informacje publikowane w aplikacji W Chrystusie.',
    canonicalPath: '/ogloszenia',
  },
  '/nabozenstwo-majowe': {
    title: 'Nabożeństwo majowe | W Chrystusie',
    description: 'Litania loretańska i materiały do osobistego przeżywania nabożeństwa majowego.',
    canonicalPath: '/nabozenstwo-majowe',
  },
  '/liturgia-godzin': {
    title: 'Liturgia Godzin (brewiarz) | W Chrystusie',
    description: 'Brewiarz na każdy dzień: Jutrznia, Nieszpory, Kompleta i pozostałe Godziny z psałterza czterotygodniowego, w przekładzie ks. Jakuba Wujka. Działa offline.',
    canonicalPath: '/liturgia-godzin',
  },
  '/kalendarz': {
    title: 'Kalendarz liturgiczny | W Chrystusie',
    description: 'Kalendarz liturgiczny Kościoła katolickiego w Polsce: okresy, niedziele, uroczystości, święta i kolory szat na każdy dzień.',
    canonicalPath: '/kalendarz',
  },
  '/szukaj': {
    title: 'Szukaj | W Chrystusie',
    description: 'Wyszukiwarka modlitw, pieśni i pozostałych treści aplikacji W Chrystusie.',
    canonicalPath: '/szukaj',
    noIndex: true,
  },
  '/zrodla': {
    title: 'Źródła i polecane materiały | W Chrystusie',
    description: 'Źródła treści wykorzystywanych w aplikacji oraz polecane książki i materiały katolickie.',
    canonicalPath: '/zrodla',
  },
}

function decodeRouteId(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function normalizeText(value: string) {
  return value
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

// Search results cut titles at about 60–65 characters: the suffix is dropped when it would push the
// title past that. Mirrors createDetailTitle in scripts/generate-seo-pages.mjs.
const MAX_TITLE_LENGTH = 65

function createDetailTitle(title: string, suffix: string) {
  const withSuffix = `${title}, ${suffix} | ${SITE_NAME}`
  return withSuffix.length <= MAX_TITLE_LENGTH ? withSuffix : `${title} | ${SITE_NAME}`
}

function createDescription(title: string, body: string, contentType: string) {
  const prefix = `${contentType} „${title}”. `
  const availableLength = Math.max(0, 160 - prefix.length)
  const excerpt = normalizeText(body).slice(0, availableLength).trimEnd()
  return `${prefix}${excerpt}${excerpt.length === availableLength ? '…' : ''}`
}

function findDetailMetadata(pathname: string, catalogs: ContentCatalogs | null): RouteMetadata | null {
  const detailRoutes = [
    {
      prefix: '/modlitwy/',
      listPath: '/modlitwy',
      entries: catalogs?.prayerCatalog,
      contentType: 'Tekst modlitwy',
      titleSuffix: 'modlitwa',
      section: 'Modlitwy',
    },
    {
      prefix: '/spiewnik/',
      listPath: '/spiewnik',
      entries: catalogs?.songCatalog,
      contentType: 'Tekst pieśni',
      titleSuffix: 'pieśń kościelna',
      section: 'Śpiewnik',
    },
  ]

  for (const route of detailRoutes) {
    if (!pathname.startsWith(route.prefix)) continue
    // For the moment until the catalog arrives, use the metadata of the list.
    if (!route.entries) return { ...staticRoutes[route.listPath], canonicalPath: pathname }

    const routeId = decodeRouteId(pathname.slice(route.prefix.length))
    const entry = findByRouteKey(route.entries, routeId)
    if (!entry) return null

    return {
      title: createDetailTitle(entry.title, route.titleSuffix),
      description: createDescription(entry.title, entry.excerpt, route.contentType),
      canonicalPath: `${route.prefix}${toSlug(entry.id)}`,
      type: 'article',
      section: entry.category ?? route.section,
    }
  }

  const psalmPrefixes = [
    { prefix: '/pismo-swiete/psalmy/', noIndex: false },
    { prefix: '/psalmy/', noIndex: true },
  ]
  const psalmRoute = psalmPrefixes.find(({ prefix }) => pathname.startsWith(prefix))
  if (psalmRoute) {
    const psalmNumber = Number(decodeRouteId(pathname.slice(psalmRoute.prefix.length)))
    if (!Number.isInteger(psalmNumber) || psalmNumber < 1 || psalmNumber > 150) return null

    return {
      title: `Psalm ${psalmNumber}, pełny tekst | ${SITE_NAME}`,
      description: `Pełny tekst Psalmu ${psalmNumber} w przekładzie Jakuba Wujka, z odnośnikiem do źródła.`,
      canonicalPath: `/pismo-swiete/psalmy/${psalmNumber}`,
      type: 'article',
      section: 'Psalmy',
      noIndex: psalmRoute.noIndex,
    }
  }

  // Other Bible books: /pismo-swiete/:book and /pismo-swiete/:book/:chapter
  if (pathname.startsWith('/pismo-swiete/')) {
    const [slug, chapterSegment, ...rest] = pathname.slice('/pismo-swiete/'.length).split('/')
    const book = Object.hasOwn(scriptureBooksBySlug, slug) ? scriptureBooksBySlug[slug] : undefined
    if (!book?.isAvailable || book.id === 'psa' || rest.length > 0) return null

    if (chapterSegment === undefined) {
      return {
        title: `${book.name} w przekładzie Jakuba Wujka | ${SITE_NAME}`,
        description: `${book.name} w przekładzie ks. Jakuba Wujka: ${book.chapterCount} ${pluralPl(book.chapterCount, 'rozdział', 'rozdziały', 'rozdziałów')} z pełnym tekstem i źródłem.`,
        canonicalPath: `/pismo-swiete/${book.slug}`,
        section: 'Pismo Święte',
      }
    }

    const chapterNumber = Number(chapterSegment)
    if (!/^[1-9]\d*$/.test(chapterSegment) || chapterNumber > book.chapterCount) return null

    return {
      title: `${book.name}, rozdział ${chapterNumber} | ${SITE_NAME}`,
      description: `Pełny tekst: ${book.name}, rozdział ${chapterNumber}, w przekładzie ks. Jakuba Wujka, z odnośnikiem do źródła.`,
      canonicalPath: `/pismo-swiete/${book.slug}/${chapterNumber}`,
      type: 'article',
      section: book.name,
    }
  }

  if (pathname.startsWith('/ogloszenia/')) {
    const routeId = decodeRouteId(pathname.slice('/ogloszenia/'.length))
    const announcement = findByRouteKey(announcements, routeId)
    if (!announcement) return null

    return {
      title: `${announcement.title} | ${SITE_NAME}`,
      description: createDescription(announcement.title, announcement.body, 'Ogłoszenie'),
      canonicalPath: announcementPath(announcement.id),
      type: 'article',
      publishedAt: announcement.date,
      section: announcement.category,
    }
  }

  return null
}

function getRouteMetadata(pathname: string, catalogs: ContentCatalogs | null): RouteMetadata {
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const detailMetadata = findDetailMetadata(normalizedPath, catalogs)
  if (detailMetadata) return detailMetadata
  if (staticRoutes[normalizedPath]) return staticRoutes[normalizedPath]

  return {
    title: `Nie znaleziono strony | ${SITE_NAME}`,
    description: 'Podana strona nie istnieje lub została przeniesiona.',
    canonicalPath: normalizedPath,
    noIndex: true,
  }
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.content = content
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.append(element)
  }
  element.href = href
}

function setStructuredData(metadata: RouteMetadata, canonicalUrl: string, imageUrl: string, siteUrl: string) {
  let element = document.head.querySelector<HTMLScriptElement>('script[data-seo-structured-data]')
  if (!element) {
    element = document.createElement('script')
    element.type = 'application/ld+json'
    element.dataset.seoStructuredData = ''
    document.head.append(element)
  }

  const pageType = metadata.type === 'article' ? 'Article' : 'WebPage'
  element.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': pageType,
    name: metadata.title,
    headline: metadata.type === 'article' ? metadata.title : undefined,
    description: metadata.description,
    url: canonicalUrl,
    image: imageUrl,
    inLanguage: 'pl-PL',
    isPartOf: {
      '@type': 'WebSite',
      name: SITE_NAME,
      url: siteUrl,
    },
    datePublished: metadata.publishedAt,
    articleSection: metadata.section,
  })
}

// Pathname the pre-rendered HTML was generated for (scripts/generate-seo-pages.mjs). Its extra
// structured data (breadcrumbs, the site's name) describes only that page.
const initialPathname = typeof window === 'undefined' ? '' : window.location.pathname.replace(/\/+$/, '')

export default function SeoMetadata() {
  const { pathname } = useLocation()
  const [catalogs, setCatalogs] = useState(loadedCatalogs)
  const needsCatalogs = CATALOG_ROUTE.test(pathname)

  useEffect(() => {
    if (pathname.replace(/\/+$/, '') !== initialPathname) {
      document.head.querySelector('script[data-seo-static]')?.remove()
    }
  }, [pathname])

  useEffect(() => {
    if (!needsCatalogs || catalogs) return
    let cancelled = false
    import('../data/contentCatalog').then(({ prayerCatalog, songCatalog }) => {
      loadedCatalogs = { prayerCatalog, songCatalog }
      if (!cancelled) setCatalogs(loadedCatalogs)
    }, () => undefined)
    return () => { cancelled = true }
  }, [needsCatalogs, catalogs])

  const metadata = useMemo(() => getRouteMetadata(pathname, catalogs), [pathname, catalogs])

  useEffect(() => {
    const configuredSiteUrl = import.meta.env.VITE_SITE_URL?.trim().replace(/\/+$/, '')
    const siteUrl = `${configuredSiteUrl || new URL(import.meta.env.BASE_URL, window.location.origin).href.replace(/\/+$/, '')}/`
    // Same form as the pre-rendered pages (scripts/generate-seo-pages.mjs): "<path>/" is what
    // Cloudflare Pages answers with 200 for <path>/index.html; "<path>" only redirects there.
    const relativePath = metadata.canonicalPath.replace(/^\/+/, '').replace(/\/*$/, '/')
    const canonicalPath = relativePath === '/' ? '' : relativePath
    const imagePath = DEFAULT_IMAGE_PATH.replace(/^\/+/, '')
    const canonicalUrl = new URL(canonicalPath, siteUrl).href
    const imageUrl = new URL(imagePath, siteUrl).href
    const robots = metadata.noIndex ? 'noindex, follow' : 'index, follow'

    document.documentElement.lang = 'pl'
    document.title = metadata.title
    setCanonical(canonicalUrl)
    setMeta('name', 'description', metadata.description)
    setMeta('name', 'robots', robots)
    setMeta('property', 'og:title', metadata.title)
    setMeta('property', 'og:description', metadata.description)
    setMeta('property', 'og:type', metadata.type ?? 'website')
    setMeta('property', 'og:url', canonicalUrl)
    setMeta('property', 'og:image', imageUrl)
    setMeta('property', 'og:image:alt', OG_IMAGE_ALT)
    setMeta('property', 'og:image:width', '1200')
    setMeta('property', 'og:image:height', '630')
    setMeta('property', 'og:locale', 'pl_PL')
    setMeta('property', 'og:site_name', SITE_NAME)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', metadata.title)
    setMeta('name', 'twitter:description', metadata.description)
    setMeta('name', 'twitter:image', imageUrl)
    setMeta('name', 'twitter:image:alt', OG_IMAGE_ALT)

    const publishedMeta = document.head.querySelector<HTMLMetaElement>('meta[property="article:published_time"]')
    const sectionMeta = document.head.querySelector<HTMLMetaElement>('meta[property="article:section"]')
    if (metadata.publishedAt) {
      setMeta('property', 'article:published_time', metadata.publishedAt)
    } else {
      publishedMeta?.remove()
    }
    if (metadata.type === 'article' && metadata.section) {
      setMeta('property', 'article:section', metadata.section)
    } else {
      sectionMeta?.remove()
    }

    setStructuredData(metadata, canonicalUrl, imageUrl, siteUrl)
  }, [metadata])

  return null
}
