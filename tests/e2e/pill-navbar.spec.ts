import { test, expect } from '@playwright/test'

test('navbar píldora: nodos animados, hover, sección activa, CTA y aviso de auth', async ({
  page
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const pill = page.locator('.pn-island')
  await expect(pill).toBeVisible()
  await expect(page.locator('.site-nav-dock')).toHaveCSS('position', 'fixed')
  const radius = await pill.evaluate((element) => getComputedStyle(element).borderRadius)
  expect(parseFloat(radius)).toBeGreaterThanOrEqual(999)
  await expect(page.locator('.pn-brand')).toHaveAttribute('href', '/')
  await expect(page.locator('.pn-link')).toHaveCount(5)
  await expect(page.locator('.pn-link .pn-dot')).toHaveCount(5)
  await expect(page.locator('.pn-wire').first()).toBeAttached()
  await expect(page.locator('.pn-cta')).toHaveAttribute('href', '/app?nuevo=1')

  // Hover: isla activa con nodo resaltado y cable encendido
  await page.locator('.pn-link', { hasText: 'APIs' }).hover()
  await expect(page.locator('.pn-link.is-highlighted')).toContainText('APIs')
  await expect(page.locator('.pn-active-island')).toBeVisible()
  await expect(page.locator('.pn-wire--active')).toHaveCount(2)
  await page.mouse.move(10, 400)
  await expect(page.locator('.pn-link.is-highlighted')).toHaveCount(0)

  // Sección visible al hacer scroll resalta su nodo
  await page.locator('#apis').scrollIntoViewIfNeeded()
  await expect(page.locator('.pn-link.is-highlighted')).toContainText('APIs')
  await expect(pill).toHaveClass(/is-compact/)
  await expect.poll(async () => (await pill.boundingBox())?.height ?? 0).toBeLessThan(56)

  // Navegación y estado activo por ruta
  await page.locator('.pn-link', { hasText: 'Plantillas' }).click()
  await expect(page).toHaveURL(/\/plantillas$/)
  await expect(page.locator('.pn-link.is-highlighted')).toContainText('Plantillas')
  await expect(page.locator('.pn-link[aria-current="page"]')).toContainText('Plantillas')

  // Login abre el aviso honesto de auth
  await page.locator('.pn-login').first().click()
  await expect(page.locator('#auth-notice[open]')).toBeVisible()
  await page.locator('#auth-notice').getByRole('button', { name: 'Entendido' }).click()
  await expect(page.locator('#auth-notice[open]')).toHaveCount(0)

  expect(errors).toEqual([])
})

test('navbar píldora en móvil: menú desplegable animado, navegación y Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.pn-nav')).toBeHidden()
  const menuButton = page.locator('.pn-menu-button')
  await expect(menuButton).toBeVisible()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')

  await menuButton.click()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('#site-mobile-menu')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.pn-mobile-link')).toHaveCount(5)
  await expect(panel.locator('.pn-mobile-actions .pn-login')).toBeVisible()

  // Escape cierra y devuelve el foco al botón
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
  await expect(menuButton).toBeFocused()

  // Navegación desde el panel
  await menuButton.click()
  await panel.locator('.pn-mobile-link', { hasText: 'Docs' }).click()
  await expect(page).toHaveURL(/\/docs\/?$/)
})
