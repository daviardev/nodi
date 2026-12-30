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
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow')
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
  expect(canonical).toMatch(/^https?:\/\/.+\/$/)

  const ogImage = await request.get(new URL('/og-image.png', page.url()).toString())
  expect(ogImage.status()).toBe(200)
  expect(ogImage.headers()['content-type']).toContain('image/png')

  await page.goto('/plantillas')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/plantillas\/?$/)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Plantillas/)

  const robots = await request.get(new URL('/robots.txt', page.url()).toString())
  expect(robots.status()).toBe(200)
  expect(robots.headers()['content-type']).toContain('text/plain')
  const robotsText = await robots.text()
  expect(robotsText).toContain('User-agent: *')
  expect(robotsText).toContain('Allow: /')
  expect(robotsText).toMatch(/Sitemap: https?:\/\/.+\/sitemap-index\.xml/)

  await page.goto('/ruta-que-no-existe-nodi')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
})
