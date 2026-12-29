import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('crear nodo → campo anidado → recargar → exportar JSON → importarlo como nodo nuevo', async ({
  page
}) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await expect(page.getByRole('heading', { name: 'Tus nodos' })).toBeVisible()
  await page.getByRole('button', { name: 'Crear nuevo nodo' }).click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await page.getByLabel('Nombre del nodo').fill('e2e_nodo')
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('.tree-view')).toBeVisible()

  // Campo raíz `config` convertido a objeto
  await page.locator('.tree-add-root').click()
  await expect(page.locator('.tree-key-input')).toBeFocused()
  await page.keyboard.type('config')
  await page.keyboard.press('Enter')
  await expect(page.locator('.tree-key-btn')).toHaveText('config')
  await page.getByLabel('Tipo de config').selectOption('object')

  // Campo anidado `config.host` desde el menú contextual de la fila
  await page.getByRole('button', { name: 'Acciones de config' }).click()
  await expect(page.getByRole('menu')).toBeVisible()
  await page.getByRole('menuitem', { name: 'Añadir campo dentro' }).click()
  await expect(page.locator('.tree-key-input')).toBeFocused()
  await page.keyboard.type('host')
  await page.keyboard.press('Enter')
  await page.getByLabel('Valor de config.host').fill('api.dev')

  // Autosave (600 ms de debounce)
  await expect(page.locator('.editor-header-meta .editor-save')).toContainText('Guardado')
  await expect(page.locator('.editor-header-meta .editor-save')).toHaveClass(/editor-save--saved/)

  // Recargar en la ruta profunda del nodo y comprobar persistencia
  await page.reload()
  await expect(page.locator('.tree-view')).toBeVisible()
  await expect(page.getByLabel('Valor de config.host')).toHaveValue('api.dev')

  // Exportar JSON
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar', exact: true }).click()
  ])
  expect(download.suggestedFilename()).toBe('e2e_nodo.json')
  const downloadPath = test.info().outputPath('e2e_nodo.json')
  await download.saveAs(downloadPath)
  const exported = await readFile(downloadPath, 'utf8')
  expect(JSON.parse(exported)).toEqual({ config: { host: 'api.dev' } })

  // Importar el archivo exportado desde Inicio
  await page.locator('.app-nav-link').filter({ hasText: 'Inicio' }).click()
  await expect(page).toHaveURL(/\/app$/)
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Importar archivo' }).click()
  ])
  await chooser.setFiles(downloadPath)
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('.tree-view')).toBeVisible()
  await expect(page.getByLabel('Valor de config.host')).toHaveValue('api.dev')

  const count = await page.evaluate(
    () => JSON.parse(localStorage.getItem('nodi:v1') ?? '{}').nodes?.length
  )
  expect(count).toBe(2)
})
