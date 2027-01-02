import { readFile, readdir, stat } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import path from 'node:path'

const DIST = 'dist'
const failures = []
const summary = []

function fail(message) {
  failures.push(message)
}

function gzipSize(buffer) {
  return gzipSync(buffer).length
}

async function readIfExists(file) {
  try {
    return await readFile(file)
  } catch {
    return null
  }
}

function htmlAssets(html, pattern) {
  return [...html.matchAll(pattern)].map((match) => match[1])
}

async function sumAssets(assets) {
  let raw = 0
  let gzip = 0
  for (const asset of new Set(assets)) {
    const buffer = await readIfExists(path.join(DIST, asset.replace(/^\//, '')))
    if (!buffer) {
      fail(`Asset referenciado no encontrado: ${asset}`)
      continue
    }
    raw += buffer.length
    gzip += gzipSize(buffer)
  }
  return { raw, gzip }
}

/** Sigue solo imports estáticos (`from"./x.js"`) para estimar el JS inicial. */
async function initialJsGraph(entries) {
  const seen = new Set()
  const queue = [...entries]
  while (queue.length > 0) {
    const asset = queue.shift()
    if (!asset || seen.has(asset)) continue
    seen.add(asset)
    const buffer = await readIfExists(path.join(DIST, asset.replace(/^\//, '')))
    if (!buffer) {
      fail(`JS referenciado no encontrado: ${asset}`)
      continue
    }
    const text = buffer.toString('utf8')
    for (const match of text.matchAll(/from"\.\/([^"]+\.js)"/g)) {
      queue.push('/_astro/' + match[1])
    }
  }
  let raw = 0
  let gzip = 0
  for (const asset of seen) {
    const buffer = await readIfExists(path.join(DIST, asset.replace(/^\//, '')))
    if (buffer) {
      raw += buffer.length
      gzip += gzipSize(buffer)
    }
  }
  return { assets: [...seen], raw, gzip }
}

const html = (await readFile(path.join(DIST, 'index.html'), 'utf8')) ?? ''
if (!html) fail('No se encontró dist/index.html')

// 1) Landing: presupuesto de JS/CSS inicial
const landingJs = htmlAssets(html, /<script[^>]+src="(\/_astro\/[^"]+\.js)"/g)
const landingCss = htmlAssets(html, /<link[^>]+href="(\/_astro\/[^"]+\.css)"/g)
const landingJsSum = await sumAssets(landingJs)
const landingCssSum = await sumAssets(landingCss)
summary.push(
  `Landing JS: ${(landingJsSum.raw / 1024).toFixed(1)} kB (${(landingJsSum.gzip / 1024).toFixed(1)} kB gzip)`
)
summary.push(
  `Landing CSS: ${(landingCssSum.raw / 1024).toFixed(1)} kB (${(landingCssSum.gzip / 1024).toFixed(1)} kB gzip)`
)
if (landingJsSum.gzip > 25 * 1024) fail(`Landing JS gzip supera 25 kB: ${landingJsSum.gzip}`)
if (landingCssSum.gzip > 35 * 1024) fail(`Landing CSS gzip supera 35 kB: ${landingCssSum.gzip}`)
if (html.includes('/i18n/es')) fail('La landing no debe cargar el diccionario de la app')

// 2) App: sin CSS de Monaco inline ni rutas en el HTML inicial; JS inicial acotado
const appHtml = await readFile(path.join(DIST, 'app/index.html'), 'utf8')
const appCss = htmlAssets(appHtml, /<link[^>]+href="(\/_astro\/[^"]+\.css)"/g)
const forbiddenAppCss = appCss.filter((asset) =>
  /editorBrowser|workers\.|hoverContribution|actionWidget|findWidget/.test(asset)
)
if (forbiddenAppCss.length > 0)
  fail(`/app carga CSS de Monaco en el HTML: ${forbiddenAppCss.join(', ')}`)
if (appHtml.includes('monaco-editor') || appHtml.includes('codicon'))
  fail('/app incluye CSS de Monaco inline')
if (!appHtml.includes('noindex, nofollow')) fail('/app debe llevar noindex')
const componentUrl = appHtml.match(/component-url="(\/_astro\/[^"]+\.js)"/)?.[1]
const rendererUrl = appHtml.match(/renderer-url="(\/_astro\/[^"]+\.js)"/)?.[1]
const pageScript = appHtml.match(/<script[^>]+src="(\/_astro\/page\.[^"]+\.js)"/)?.[1]
const appJs = await initialJsGraph([componentUrl, rendererUrl, pageScript].filter(Boolean))
summary.push(
  `App JS inicial: ${(appJs.raw / 1024).toFixed(1)} kB (${(appJs.gzip / 1024).toFixed(1)} kB gzip) en ${appJs.assets.length} chunks`
)
const appCssSum = await sumAssets(appCss)
summary.push(
  `App CSS inicial: ${(appCssSum.raw / 1024).toFixed(1)} kB (${(appCssSum.gzip / 1024).toFixed(1)} kB gzip)`
)
if (appJs.gzip > 190 * 1024) fail(`JS inicial de /app gzip supera 190 kB: ${appJs.gzip}`)
if (appCssSum.gzip > 30 * 1024) fail(`CSS inicial de /app gzip supera 30 kB: ${appCssSum.gzip}`)
if (appJs.assets.some((asset) => asset.includes('local.')))
  fail('/app carga el adaptador local/Zod en el bundle inicial')

// 3) Fuentes y animaciones
let fontsBytes = 0
for (const file of await readdir('public/fonts'))
  fontsBytes += (await stat(path.join('public/fonts', file))).size
summary.push(`Fuentes: ${(fontsBytes / 1024).toFixed(1)} kB`)
if (fontsBytes > 130 * 1024) fail(`Fuentes totales superan 130 kB: ${fontsBytes}`)
let gifsBytes = 0
for (const file of await readdir('public/gifs'))
  gifsBytes += (await stat(path.join('public/gifs', file))).size
summary.push(`Animaciones: ${(gifsBytes / 1024).toFixed(1)} kB`)
if (gifsBytes > 300 * 1024) fail(`Animaciones totales superan 300 kB: ${gifsBytes}`)

// 4) SEO: sitemap filtrado con lastmod, robots, JSON-LD, docs y service worker
const sitemap = await readIfExists(path.join(DIST, 'sitemap-0.xml'))
if (!sitemap) fail('Falta sitemap-0.xml')
else {
  const xml = sitemap.toString('utf8')
  if (!xml.includes('<lastmod>')) fail('El sitemap no incluye lastmod')
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname)
  for (const forbidden of ['/app/', '/producto/', '/apis/', '/app']) {
    if (paths.includes(forbidden)) fail(`El sitemap incluye ${forbidden}`)
  }
  for (const required of ['/', '/docs/', '/plantillas/', '/open-source/']) {
    if (!paths.includes(required)) fail(`El sitemap no incluye ${required}`)
  }
}
const robots = await readFile(path.join(DIST, 'robots.txt'), 'utf8')
if (!robots.includes('Disallow: /app') || !robots.includes('Disallow: /auth/'))
  fail('robots.txt no bloquea /app y /auth/')
if (!robots.includes('Sitemap:')) fail('robots.txt no enlaza el sitemap')
const sw = await readFile(path.join(DIST, 'sw.js'), 'utf8')
if (!/const CACHE = 'nodi-app-\d+'/.test(sw) || !sw.includes('/monaco/'))
  fail('sw.js no tiene versión automática o no cachea /monaco/')
const docsApi = await readFile(path.join(DIST, 'docs/apis/index.html'), 'utf8')
if (!docsApi.includes('TechArticle') || !docsApi.includes('BreadcrumbList'))
  fail('Docs sin JSON-LD TechArticle/BreadcrumbList')
if (!docsApi.includes('property="og:image"') || !docsApi.includes('rel="preload"'))
  fail('Docs sin og:image o preload de fuentes')

const appSeo = html
if (!appSeo.includes('"@type":"SoftwareApplication"') || !appSeo.includes('application/ld+json')) {
  fail('La landing no incluye JSON-LD SoftwareApplication')
}

// 5) Cabeceras de seguridad y caché
for (const file of ['vercel.json', 'public/_headers']) {
  const text = await readFile(file, 'utf8')
  for (const header of ['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy']) {
    if (!text.includes(header)) fail(`${file} no incluye ${header}`)
  }
}

console.log('Presupuestos de dist:')
for (const line of summary) console.log('  · ' + line)
if (failures.length > 0) {
  console.error('\nFallos en la comprobación de dist:')
  for (const item of failures) console.error('  - ' + item)
  process.exit(1)
}
console.log('OK: presupuestos y SEO correctos.')
