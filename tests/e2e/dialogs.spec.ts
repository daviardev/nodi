import { expect, test, type Locator, type Page } from '@playwright/test'

async function expectCentered(page: Page, locator: Locator): Promise<void> {
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Sin viewport')
  await expect
    .poll(async () => {
      const box = await locator.boundingBox()
      if (!box) return Number.POSITIVE_INFINITY
      const dx = Math.abs(box.x + box.width / 2 - viewport.width / 2)
      const dy = Math.abs(box.y + box.height / 2 - viewport.height / 2)
      return Math.max(dx, dy)
    })
    .toBeLessThan(4)
}

test('diálogos modales centrados: app, demo de la home y aviso de auth', async ({ page }) => {
  await page.goto('/app/playground', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Importar cURL' }).click()
  const dialog = page.locator('dialog.ui-dialog[open]')
  await expect(dialog).toBeVisible()
  await expectCentered(page, dialog)
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.locator('dialog.ui-dialog[open]')).toHaveCount(0)

  await page.goto('/', { waitUntil: 'networkidle' })
  await page.locator('[data-demo-node="api-config"]').first().dispatchEvent('click')
  const demo = page.locator('#demo-dialog[open]')
  await expect(demo).toBeVisible()
  await expectCentered(page, demo)
  await page.locator('[data-demo-close]').click()
  await expect(page.locator('#demo-dialog[open]')).toHaveCount(0)

  await page.locator('.pn-brand').hover()
  await page.locator('.pn-login').first().click()
  const auth = page.locator('#auth-notice[open]')
  await expect(auth).toBeVisible()
  await expectCentered(page, auth)
})
