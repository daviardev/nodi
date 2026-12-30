import { test, expect } from '@playwright/test'

test('navbar píldora: plegada por defecto, se expande al pasar el cursor y describe cada enlace', async ({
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

  // Estado plegado: solo marca + asa, sin cables ni descripción
  await expect(pill).not.toHaveClass(/is-expanded/)
  await expect(page.locator('.pn-handle')).toBeVisible()
  await expect(page.locator('.pn-detail')).not.toBeVisible()
  await expect(page.locator('.pn-wire')).toHaveCount(0)
  const collapsedWidth = (await pill.boundingBox())?.width ?? 0
  expect(collapsedWidth).toBeLessThan(220)
  expect((await pill.boundingBox())?.height ?? 99).toBeLessThan(52)

  // Hover: la píldora se expande mostrando las opciones
  await page.locator('.pn-brand').hover()
  await expect(pill).toHaveClass(/is-expanded/)
  await expect.poll(async () => (await pill.boundingBox())?.width ?? 0).toBeGreaterThan(560)
  await expect(page.locator('.pn-wire').first()).toBeAttached()
  await expect(page.locator('.pn-cta')).toHaveAttribute('href', '/app?nuevo=1')

  // Hover en un enlace: isla activa, cables encendidos y descripción
  await page.locator('.pn-link', { hasText: 'APIs' }).hover()
  await expect(page.locator('.pn-link.is-highlighted')).toContainText('APIs')
  await expect(page.locator('.pn-active-island')).toBeVisible()
  await expect(page.locator('.pn-wire--active')).toHaveCount(2)
  const detail = page.locator('.pn-detail')
  await expect(detail).toBeVisible()
  await expect(detail.locator('.pn-detail-title')).toHaveText('APIs')
  await expect(detail.locator('.pn-detail-desc')).toContainText('flujos visuales')

  // Al cambiar de enlace cambia la descripción
  await page.locator('.pn-link', { hasText: 'Plantillas' }).hover()
  await expect(detail.locator('.pn-detail-title')).toHaveText('Plantillas')
  await expect(detail.locator('.pn-detail-desc')).toContainText('Estructuras listas')

  // Al salir se pliega de nuevo
  await page.mouse.move(12, 480)
  await expect.poll(async () => (await pill.boundingBox())?.width ?? 999).toBeLessThan(220)
  await expect(pill).not.toHaveClass(/is-expanded/)
  await expect(page.locator('.pn-detail')).not.toBeVisible()
  await expect(page.locator('.pn-handle')).toBeVisible()

  // Teclado: enfocar un enlace expande y muestra su descripción
  await page.locator('.pn-link', { hasText: 'Docs' }).focus()
  await expect(pill).toHaveClass(/is-expanded/)
  await expect(page.locator('.pn-detail-desc')).toContainText('Guías de uso')
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await expect(pill).not.toHaveClass(/is-expanded/)

  // Sección visible al hacer scroll resalta su nodo y la isla queda compacta
  await page.locator('#apis').scrollIntoViewIfNeeded()
  await expect(page.locator('.pn-link.is-highlighted')).toContainText('APIs')
  await expect(pill).toHaveClass(/is-compact/)
  await expect.poll(async () => (await pill.boundingBox())?.height ?? 0).toBeLessThan(56)

  // Navegación con la píldora expandida
  await page.locator('.pn-brand').hover()
  await page.locator('.pn-link', { hasText: 'Plantillas' }).click()
  await expect(page).toHaveURL(/\/plantillas$/)
  await expect(page.locator('.pn-link[aria-current="page"]')).toContainText('Plantillas')

  // Login abre el aviso honesto de auth
  await page.locator('.pn-brand').hover()
  await page.locator('.pn-login').first().click()
  await expect(page.locator('#auth-notice[open]')).toBeVisible()
  await page.locator('#auth-notice').getByRole('button', { name: 'Entendido' }).click()
  await expect(page.locator('#auth-notice[open]')).toHaveCount(0)

  expect(errors).toEqual([])
})

test('navbar píldora en móvil: menú desplegable animado con descripciones, Escape y navegación', async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.pn-nav')).toBeHidden()
  await expect(page.locator('.pn-handle')).toBeHidden()
  const menuButton = page.locator('.pn-menu-button')
  await expect(menuButton).toBeVisible()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false')

  await menuButton.click()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
  const panel = page.locator('#site-mobile-menu')
  await expect(panel).toBeVisible()
  await expect(panel.locator('.pn-mobile-link')).toHaveCount(5)
  await expect(panel.locator('.pn-mobile-desc')).toHaveCount(5)
  await expect(panel.locator('.pn-mobile-link', { hasText: 'Diseña, prueba' })).toContainText(
    'flujos visuales'
  )
  await expect(panel.locator('.pn-mobile-actions .pn-login')).toBeVisible()

  // Al abrir, el foco entra al primer enlace y Tab queda atrapado en el panel + botón
  await expect(panel.locator('.pn-mobile-link').first()).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(menuButton).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(panel.locator('.pn-mobile-actions .pn-cta')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(menuButton).toBeFocused()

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
