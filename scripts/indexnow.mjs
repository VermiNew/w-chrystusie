// IndexNow helpers shared by scripts/submit-indexnow.mjs and its tests.
// IndexNow (https://www.indexnow.org) lets a site tell Bing, Yandex, Seznam, Naver
// and Yep which URLs changed, without any account: ownership is proven by a key
// file hosted at the site root (public/<key>.txt).

export const INDEXNOW_KEY = '26b1ec1bd5bdd63119772d2e0407aeea'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
// Protocol limit per request
export const MAX_URLS_PER_REQUEST = 10_000

/**
 * URLs worth reporting when going from `previous` to `current` seo-manifest.json:
 * new pages, pages whose fingerprint changed and removed pages (so engines
 * recrawl them, see the 404 and drop them). Without a previous manifest every
 * current page is reported.
 */
export function getChangedUrls(previous, current) {
  const currentPages = current?.pages ?? {}
  if (!previous?.pages) return Object.keys(currentPages).sort()

  const changed = new Set()
  for (const [url, fingerprint] of Object.entries(currentPages)) {
    if (previous.pages[url] !== fingerprint) changed.add(url)
  }
  for (const url of Object.keys(previous.pages)) {
    if (!(url in currentPages)) changed.add(url)
  }
  return [...changed].sort()
}

export function manifestsEqual(left, right) {
  const leftPages = left?.pages ?? {}
  const rightPages = right?.pages ?? {}
  const leftUrls = Object.keys(leftPages)
  return leftUrls.length === Object.keys(rightPages).length
    && leftUrls.every((url) => leftPages[url] === rightPages[url])
}

/** Request bodies for the IndexNow JSON API, one per chunk of URLs. */
export function buildPayloads(siteUrl, urls, key = INDEXNOW_KEY) {
  const site = new URL(siteUrl)
  const foreign = urls.filter((url) => new URL(url).host !== site.host)
  if (foreign.length) throw new Error(`URLs outside ${site.host}: ${foreign.slice(0, 3).join(', ')}`)

  const payloads = []
  for (let start = 0; start < urls.length; start += MAX_URLS_PER_REQUEST) {
    payloads.push({
      host: site.host,
      key,
      keyLocation: new URL(`${key}.txt`, site).href,
      urlList: urls.slice(start, start + MAX_URLS_PER_REQUEST),
    })
  }
  return payloads
}
