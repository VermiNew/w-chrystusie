// Tells IndexNow (Bing, Yandex, Seznam, Naver, Yep) which pages changed in the
// last deploy. Run after `npm run build`; used by .github/workflows/indexnow.yml.
//
//   node scripts/submit-indexnow.mjs [--previous <file>] [--save <file>]
//                                    [--wait-for-deploy] [--dry-run]
//
// --previous         seo-manifest.json from the last successful submission; when it
//                    is missing, every page is reported (first run).
// --save             where to store dist/seo-manifest.json after a successful submission.
// --wait-for-deploy  wait until the live site serves the freshly built manifest, so
//                    engines crawl the new pages and not the old ones.
// --dry-run          print what would be sent, send nothing.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  INDEXNOW_ENDPOINT,
  INDEXNOW_KEY,
  buildPayloads,
  getChangedUrls,
  manifestsEqual,
} from './indexnow.mjs'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEPLOY_POLL_INTERVAL_MS = 30_000
const DEPLOY_TIMEOUT_MS = 25 * 60_000

function getOption(name) {
  const index = process.argv.indexOf(name)
  return index === -1 ? undefined : process.argv[index + 1]
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return undefined
    throw error
  }
}

async function fetchText(url) {
  const response = await fetch(url, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } })
  return response.ok ? response.text() : undefined
}

async function waitForDeploy(current) {
  const manifestUrl = new URL('seo-manifest.json', current.site)
  const deadline = Date.now() + DEPLOY_TIMEOUT_MS
  for (;;) {
    manifestUrl.searchParams.set('t', Date.now().toString())
    const live = await fetchText(manifestUrl).then((text) => (text ? JSON.parse(text) : undefined)).catch(() => undefined)
    if (manifestsEqual(live, current)) return
    if (Date.now() > deadline) throw new Error(`The live site did not serve the new build within ${DEPLOY_TIMEOUT_MS / 60_000} minutes.`)
    console.log('[indexnow] Waiting for the deploy to go live...')
    await new Promise((resolve) => setTimeout(resolve, DEPLOY_POLL_INTERVAL_MS))
  }
}

const current = await readJson(path.join(projectRoot, 'dist', 'seo-manifest.json'))
if (!current) throw new Error('dist/seo-manifest.json is missing: run `npm run build` first.')

const previousFile = getOption('--previous')
const saveFile = getOption('--save')
const savedManifest = previousFile ? await readJson(previousFile) : undefined
// A previous manifest for another domain says nothing about this one
const previous = savedManifest?.site === current.site ? savedManifest : undefined
const urls = getChangedUrls(previous, current)
const dryRun = process.argv.includes('--dry-run')

console.log(`[indexnow] ${urls.length} changed URL(s)${previous ? '' : ' (no previous submission: reporting all pages)'}.`)

if (urls.length && !dryRun) {
  if (process.argv.includes('--wait-for-deploy')) await waitForDeploy(current)

  const keyText = await fetchText(new URL(`${INDEXNOW_KEY}.txt`, current.site))
  if (keyText?.trim() !== INDEXNOW_KEY) throw new Error('The live key file does not match INDEXNOW_KEY.')

  for (const payload of buildPayloads(current.site, urls)) {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    })
    // 200 OK and 202 Accepted both mean the URLs were received
    if (response.status !== 200 && response.status !== 202) {
      throw new Error(`IndexNow answered ${response.status}: ${(await response.text()).slice(0, 300)}`)
    }
    console.log(`[indexnow] Sent ${payload.urlList.length} URL(s): HTTP ${response.status}.`)
  }
} else if (dryRun) {
  for (const url of urls.slice(0, 20)) console.log(`  ${url}`)
  if (urls.length > 20) console.log(`  ... and ${urls.length - 20} more`)
}

if (saveFile && !dryRun) {
  await mkdir(path.dirname(saveFile), { recursive: true })
  await writeFile(saveFile, `${JSON.stringify(current, null, 2)}\n`, 'utf8')
}
