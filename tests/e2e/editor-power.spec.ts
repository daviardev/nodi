import { test, expect } from '@playwright/test'

test('vista grafo: plegar/desplegar, seleccionar, zoom y ajustar', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('.tree-view')).toBeVisible()

  await page.getByRole('tab', { name: 'Grafo' }).click()
  const graph = page.locator('.graph-view')
  await expect(graph).toBeVisible()
  await expect(graph.locator('.gr-node')).toHaveCount(4)
  await expect(graph.locator('.graph-count')).toContainText('4 nodos · 3 conexiones')
  await expect(graph.locator('.gr-edge')).toHaveCount(3)

  // Un registro empieza plegado; al pulsarlo se despliegan sus campos
  const firstRecord = graph.locator('.gr-node[data-depth="1"]').first()
  await expect(firstRecord).toHaveAttribute('data-collapsed', 'true')
  await firstRecord.click()
  await expect(graph.locator('.gr-node')).toHaveCount(10)
  await expect(graph.locator('.graph-count')).toContainText('10 nodos')
  await expect(graph.locator('.graph-footer')).toContainText('[0]')

  // Seleccionar una hoja muestra ruta y valor
  await graph.locator('.gr-node[data-depth="2"]').first().click()
  await expect(graph.locator('.graph-footer')).toContainText('[0].id')
  await expect(graph.locator('.graph-footer .graph-selected-value')).toContainText('1')

  // Volver a plegar con teclado (Enter sobre el nodo)
  await firstRecord.focus()
  await page.keyboard.press('Enter')
  await expect(graph.locator('.gr-node')).toHaveCount(4)

  // Controles de zoom y ajuste
  await graph.getByRole('button', { name: 'Acercar' }).click()
  await graph.getByRole('button', { name: 'Alejar' }).click()
  await graph.getByRole('button', { name: 'Ajustar vista' }).click()
  await expect(graph.getByRole('button', { name: 'Ajustar vista' })).toBeVisible()

  expect(errors).toEqual([])
})

test('tema claro/oscuro: toggle, persistencia, ajustes y Monaco con colores de marca', async ({
  page
}) => {
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Configuración de API' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'light')

  await page.getByRole('tab', { name: 'Código' }).click()
  await page.locator('.ct-code-editor .monaco-editor .view-lines').waitFor({ timeout: 30000 })
  const editorBackground = () =>
    page.locator('.ct-code-editor').evaluate((element) => getComputedStyle(element).backgroundColor)
  const lightBackground = await editorBackground()
  expect(lightBackground).toBe('rgb(255, 255, 255)')

  // Toggle superior → oscuro y editor cambia de tema
  await page.getByRole('button', { name: 'Activar tema oscuro' }).click()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await expect.poll(editorBackground).toBe('rgb(24, 25, 34)')
  await expect(page.locator('.ct-code-editor .monaco-editor')).toBeVisible()
  // El texto del editor sigue visible con el tema oscuro
  await expect(page.locator('.ct-code-editor .view-lines')).toContainText('api')

  // Persiste al recargar (script temprano + ajustes)
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.goto('/app/ajustes')
  const themeSelect = page.getByLabel('Tema del workspace')
  await expect(themeSelect).toHaveValue('dark')
  await themeSelect.selectOption('light')
  await expect(html).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await expect(page.getByLabel('Tema del workspace')).toHaveValue('light')

  // Modo sistema respeta la preferencia del navegador
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.getByLabel('Tema del workspace').selectOption('system')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html).toHaveAttribute('data-theme', 'light')
})
