import { test, expect } from '@playwright/test'

test('docs: portada, navegación entre secciones, TOC, paginación y enlaces rápidos', async ({
  page
}) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/docs/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Aprende Nodi')
  await expect(page.locator('.sl-link-card')).toHaveCount(15)
  await expect(page.locator('.docs-top-nav a')).toHaveCount(4)
  await expect(page.locator('.docs-top-nav')).toContainText('Workspace')

  // Acción del hero
  await page.locator('.hero .sl-link-button.primary').click()
  await expect(page).toHaveURL(/\/docs\/inicio-rapido\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inicio rápido')
  await expect(page.locator('.docs-page-eyebrow')).toHaveText('Documentación')

  // Sidebar: estado activo, navegación y enlaces de pie
  const sidebar = page.locator('#starlight__sidebar')
  await expect(sidebar.locator('a[aria-current="page"]')).toHaveText('Inicio rápido')
  await sidebar.getByRole('link', { name: 'Playground', exact: true }).click()
  await expect(page).toHaveURL(/\/docs\/playground\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Playground')
  await expect(sidebar.locator('a[aria-current="page"]')).toHaveText('Playground')
  await expect(sidebar.locator('.docs-sidebar-cta')).toHaveAttribute('href', '/app')

  // TOC derecho y paginación
  await expect(page.locator('.right-sidebar-panel')).toContainText('En esta página')
  await expect(page.locator('.pagination-links a')).toHaveCount(2)
  await page.locator('.pagination-links a[rel="next"]').click()
  await expect(page).toHaveURL(/\/docs\/apis\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Constructor de APIs')

  // Tabla y aviso
  await expect(page.locator('.sl-markdown-content table').first()).toContainText('data.create')

  // Búsqueda abre el diálogo
  await page.locator('.docs-search button[data-open-modal]').click()
  await expect(page.locator('site-search dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('site-search dialog[open]')).toHaveCount(0)

  expect(errors).toEqual([])
})

test('docs: cambio de tema claro/oscuro con logo correcto y persistencia', async ({ page }) => {
  await page.goto('/docs/apis/')
  await page.waitForLoadState('networkidle')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('.site-title img:visible')).toHaveCount(1)

  const themeSelect = page.locator('.docs-header starlight-theme-select select')
  await themeSelect.selectOption('dark')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('.site-title img:visible')).toHaveCount(1)

  const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(darkBg).toBe('rgb(11, 12, 18)')

  // Persiste al recargar
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('.site-title img:visible')).toHaveCount(1)

  await themeSelect.selectOption('light')
  await expect(html).toHaveAttribute('data-theme', 'light')
  const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(lightBg).toBe('rgb(255, 255, 255)')
})

test('docs en móvil: menú lateral y tabla de contenidos desplegable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/docs/apis/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Constructor de APIs')
  await expect(page.locator('.docs-top-nav')).toBeHidden()

  // TOC móvil
  const mobileToc = page.locator('mobile-starlight-toc details')
  await mobileToc.locator('summary').click()
  await expect(mobileToc).toHaveAttribute('open', '')
  await mobileToc.getByRole('link', { name: 'Pasos disponibles' }).click()
  await expect(page).toHaveURL(/\/docs\/apis\/#pasos-disponibles/)
  await expect(mobileToc).not.toHaveAttribute('open', '')

  // Menú lateral móvil
  const menuToggle = page.locator('starlight-menu-button')
  const menuButton = menuToggle.locator('button')
  await expect(menuToggle).not.toHaveAttribute('aria-expanded', 'true')
  await menuButton.click()
  await expect(menuToggle).toHaveAttribute('aria-expanded', 'true')
  const sidebar = page.locator('#starlight__sidebar')
  await expect(sidebar).toBeVisible()
  await sidebar.getByRole('link', { name: 'Ajustes del workspace' }).click()
  await expect(page).toHaveURL(/\/docs\/ajustes\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ajustes del workspace')
})
