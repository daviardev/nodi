import { test, expect } from '@playwright/test'

const publicPages = [
  '/',
  '/plantillas',
  '/open-source',
  '/changelog',
  '/privacidad',
  '/terminos',
  '/seguridad',
  '/docs/',
  '/docs/apis/',
  '/docs/ajustes/',
  '/docs/self-hosting/'
]

test('landing completa: secciones, demo en vivo con codecs reales y enlaces internos', async ({
  page
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await expect(page.locator('.hero-section h1')).toContainText('Edita estructuras')
  for (const id of [
    'demo',
    'producto',
    'para-quien',
    'como-funciona',
    'plantillas',
    'apis',
    'github',
    'open-source',
    'modos'
  ]) {
    await expect(page.locator(`#${id}`)).toBeAttached()
  }
  await expect(page.locator('.lp-demo-card')).toBeVisible()

  const output = page.locator('[data-demo-output]')
  await expect(output).toContainText('"name": "Mi API"')
  await page.getByRole('button', { name: 'TOML', exact: true }).click()
  await expect(output).toContainText('baseUrl =')
  // CSV con raíz objeto muestra error honesto
  await page.getByRole('button', { name: 'CSV', exact: true }).click()
  await expect(page.locator('[data-demo-warnings]')).toContainText('No se pudo exportar')
  // Cambiar a muestra tabular y exportar CSV/TS
  await page.locator('[data-demo-sample]').selectOption('usuarios')
  await page.getByRole('button', { name: 'CSV', exact: true }).click()
  await expect(output).toContainText('id,nombre,email,activo')
  await page.getByRole('button', { name: 'TS', exact: true }).click()
  await expect(output).toContainText('export const data')
  await expect(page.locator('[data-demo-warnings]')).toBeHidden()

  // CTAs y enlaces de secciones
  await expect(page.locator('.lp-apis a[href="/app/apis"]').first()).toBeVisible()
  await expect(page.locator('.lp-modes a[href="/auth/github?next=/app"]').first()).toBeVisible()
  await page.locator('#producto').scrollIntoViewIfNeeded()
  await page
    .getByRole('link', { name: /Abrir editor/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/app/)
  expect(errors).toEqual([])
})

test('páginas públicas, legales y docs cargan con su contenido', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/plantillas')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Empieza con una estructura lista'
  )
  await expect(page.locator('.pub-templates-grid .lp-template-card')).toHaveCount(10)
  // Usar plantilla abre la hoja de creación en el workspace
  await page
    .locator('.lp-template-card')
    .filter({ hasText: 'Pedidos' })
    .getByRole('link', { name: /Usar plantilla/ })
    .click()
  await expect(page).toHaveURL(/\/app/)
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()

  await page.goto('/open-source')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hecho para ser tuyo')
  await expect(page.locator('#licencia')).toContainText('Licencia MIT')

  await page.goto('/changelog')
  await expect(page.locator('.pub-release')).toHaveCount(3)
  await expect(page.locator('#roadmap .pub-roadmap-item')).toHaveCount(4)

  await page.goto('/privacidad')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tus datos, claros')
  await expect(page.locator('.pub-legal-section')).toHaveCount(6)

  await page.goto('/terminos')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Reglas claras')
  await expect(page.locator('.pub-legal-section')).toHaveCount(5)

  await page.goto('/seguridad')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Diseñado con la seguridad')
  await expect(page.locator('.pub-report-card')).toContainText('Reportar una vulnerabilidad')

  await page.goto('/docs/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Aprende Nodi')
  await expect(page.locator('.sl-link-card').first()).toBeVisible()
  await page.goto('/docs/apis/')
  await expect(page.locator('.sl-markdown-content')).toContainText('Generar CRUD desde un nodo')
  await page.goto('/docs/self-hosting/')
  await expect(page.locator('.sl-markdown-content')).toContainText('Vercel')

  expect(errors).toEqual([])
})

test('redirecciones /producto y /apis y todos los enlaces internos resuelven', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/producto')
  await expect(page).toHaveURL(/\/#producto$/)
  await page.goto('/apis')
  await expect(page).toHaveURL(/\/#apis$/)

  const failures: string[] = []
  for (const current of publicPages) {
    await page.goto(current)
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
    for (const raw of new Set(hrefs)) {
      if (
        raw.length === 0 ||
        raw.startsWith('#') ||
        raw.startsWith('http://') ||
        raw.startsWith('https://') ||
        raw.startsWith('mailto:') ||
        raw.startsWith('/auth/')
      ) {
        continue
      }
      const target = raw.split('#')[0]
      if (target.length === 0) continue
      const response = await page.request.get(target)
      if (response.status() >= 400) failures.push(`${current} → ${raw} (${response.status()})`)
    }
  }
  expect(failures).toEqual([])

  // 404 pública honesta con enlaces útiles
  const notFound = await page.goto('/ruta-que-no-existe')
  expect(notFound?.status()).toBe(404)
  await expect(page.locator('.public-404 .placeholder-card')).toContainText('Esta página no existe')
})
