import { expect, test, type Page } from '@playwright/test'

async function settle(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(200)
}

async function waitIslandHidden(page: Page) {
  const island = page.locator('.ui-island')
  if ((await island.count()) > 0) {
    await island.waitFor({ state: 'detached', timeout: 6000 })
  }
}

test.describe('regresión visual · escritorio', () => {
  test('landing: hero y navbar píldora', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await settle(page)
    await expect(page).toHaveScreenshot('landing-hero.png')
  })

  test('workspace: inicio de invitado', async ({ page }) => {
    await page.goto('/app', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Tus nodos', exact: true })).toBeVisible()
    await expect(page.locator('.ws-loading')).toHaveCount(0)
    await settle(page)
    await expect(page).toHaveScreenshot('app-home.png')
  })

  test('editor: vistas Árbol y Grafo', async ({ page }) => {
    await page.goto('/app?plantilla=api_config', { waitUntil: 'networkidle' })
    await page.getByLabel('Nombre del nodo').fill('api_config')
    await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
    await page.waitForURL(/\/app\/nodos\/[0-9a-f-]+$/)
    await page.locator('.tree-view').waitFor()
    await waitIslandHidden(page)
    await settle(page)
    await expect(page).toHaveScreenshot('app-editor-tree.png')

    await page.getByRole('tab', { name: 'Grafo' }).click()
    await page.locator('.gr-node').first().waitFor()
    await settle(page)
    await expect(page).toHaveScreenshot('app-editor-graph.png')
  })

  test('ajustes: preferencias y almacenamiento', async ({ page }) => {
    await page.goto('/app/ajustes', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
    await expect(page.locator('.st-layout')).toBeVisible()
    await settle(page)
    await expect(page).toHaveScreenshot('app-settings.png')
  })

  test('isla dinámica: aviso de estado guardado plegado y expandido', async ({ page }) => {
    await page.goto('/app/ajustes', { waitUntil: 'networkidle' })
    const toggle = page
      .locator('.st-toggle-row')
      .filter({ hasText: 'Reducir animaciones' })
      .locator('input[type="checkbox"]')
    await expect(toggle).toBeVisible()
    await toggle.click()
    const island = page.locator('.ui-island')
    await expect(island).toBeVisible()
    await expect(island).toContainText('Preferencia guardada')
    await page.waitForTimeout(120)
    await expect(page).toHaveScreenshot('app-settings-island.png')

    await island.hover()
    await expect(island).toHaveClass(/is-expanded/)
    await page.waitForTimeout(520)
    await expect(page).toHaveScreenshot('app-settings-island-expanded.png')
  })
})

test.describe('regresión visual · móvil', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('landing: hero en móvil', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await settle(page)
    await expect(page).toHaveScreenshot('landing-mobile.png')
  })
})
