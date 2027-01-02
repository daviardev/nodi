import { test, expect } from '@playwright/test'

test('SEO y compartir: OG/Twitter, canonical, robots.txt y 404 noindex', async ({
  page,
  request
}) => {
  await page.goto('/')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /Edita estructuras/
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Nodi/)
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    /Edita estructuras/
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/og-image\.png$/
  )
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', /^https?:\/\//)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    'content',
    'summary_large_image'
  )
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#5B4FE8')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'index, follow, max-image-preview:large'
  )
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(canonical).toMatch(/^https?:\/\/.+\/$/)

  const ogImage = await request.get(new URL('/og-image.png', page.url()).toString())
  expect(ogImage.status()).toBe(200)
  expect(ogImage.headers()['content-type']).toContain('image/png')

  // Manifest e iconos instalables
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest'
  )
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/icons/apple-touch-icon.png'
  )
  const manifest = await request.get(new URL('/manifest.webmanifest', page.url()).toString())
  expect(manifest.status()).toBe(200)
  const manifestJson = (await manifest.json()) as {
    name: string
    start_url: string
    icons: Array<{ src: string; sizes: string }>
  }
  expect(manifestJson.name).toContain('Nodi')
  expect(manifestJson.start_url).toBe('/app')
  expect(manifestJson.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512'])
  for (const icon of manifestJson.icons) {
    const iconResponse = await request.get(new URL(icon.src, page.url()).toString())
    expect(iconResponse.status(), icon.src).toBe(200)
    expect(iconResponse.headers()['content-type']).toContain('image/png')
  }

  await page.goto('/plantillas')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/plantillas\/?$/)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Plantillas/)

  const robots = await request.get(new URL('/robots.txt', page.url()).toString())
  expect(robots.status()).toBe(200)
  expect(robots.headers()['content-type']).toContain('text/plain')
  const robotsText = await robots.text()
  expect(robotsText).toContain('User-agent: *')
  expect(robotsText).toContain('Allow: /')
  expect(robotsText).toContain('Disallow: /app')
  expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap-index\.xml/)

  // Datos estructurados y docs con imagen social y fuentes precargadas
  const jsonLd = await page.evaluate(() => {
    const script = document.querySelector('script[type="application/ld+json"]')
    return script ? (JSON.parse(script.textContent ?? '{}') as unknown) : null
  })
  expect(jsonLd).not.toBeNull()
  const graph = (jsonLd as { '@graph'?: Array<{ '@type': string }> })['@graph'] ?? []
  expect(graph.map((node) => node['@type'])).toEqual(
    expect.arrayContaining(['WebSite', 'SoftwareApplication'])
  )
  await page.goto('/docs/')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /og-image\.png$/
  )
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    'content',
    /og-image\.png$/
  )
  await expect(page.locator('link[rel="preload"][href="/fonts/Gilroy-Regular.woff2"]')).toHaveCount(
    1
  )
  await page.goto('/docs/apis/')
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2)
  const docsTypes = await page.evaluate(() =>
    Array.from(document.querySelectorAll('script[type="application/ld+json"]')).flatMap((el) => {
      const data = JSON.parse(el.textContent ?? '{}') as { '@graph'?: Array<{ '@type': string }> }
      return (data['@graph'] ?? []).map((node) => node['@type'])
    })
  )
  expect(docsTypes).toEqual(expect.arrayContaining(['TechArticle', 'BreadcrumbList']))

  // El workspace no se indexa
  await page.goto('/app')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')

  const sw = await request.get(new URL('/sw.js', page.url()).toString())
  expect(sw.status()).toBe(200)
  expect(await sw.text()).toMatch(/nodi-app-\d+/)

  await page.goto('/ruta-que-no-existe-nodi')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
})
