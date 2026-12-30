import { writeFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function createPastedNode(page: Page, name: string, json: string) {
  await page.goto('/app?nuevo=1')
  await expect(page.locator('.ui-sheet').getByLabel('Nombre del nodo')).toBeVisible()
  await page.getByLabel('Nombre del nodo').fill(name)
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await page.getByRole('button', { name: 'Pegar', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByLabel('Pegar contenido').fill(json)
  await dialog.getByRole('button', { name: 'Reemplazar árbol' }).click()
  await expect(page.getByText('Contenido pegado en el nodo')).toBeVisible()
}

test('palette global: busca nodos, plantillas, peticiones y APIs', async ({ page }) => {
  await createPastedNode(page, 'Nodo Alfa Global', '{"ok":true}')
  await page.goto('/app/playground')
  await expect(page.getByLabel('Nombre de la petición')).toBeVisible()
  await page.getByLabel('Nombre de la petición').fill('Petición Global')
  await page.getByLabel('URL de la petición').fill('https://api.ejemplo.dev/global')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Petición guardada')).toBeVisible()

  await page.locator('.app-search-trigger').click()
  const input = page.getByRole('combobox', { name: 'Buscar acciones o pantallas' })
  await input.fill('Alfa Global')
  await expect(page.getByRole('option', { name: /Nodo Alfa Global/ })).toBeVisible()
  await input.press('Enter')
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('#editor-node-name')).toHaveValue('Nodo Alfa Global')

  await page.locator('.app-search-trigger').click()
  await page.getByRole('combobox', { name: 'Buscar acciones o pantallas' }).fill('Petición Global')
  await expect(page.getByRole('option', { name: /Petición Global/ })).toBeVisible()
  await page.getByRole('option', { name: /Petición Global/ }).click()
  await expect(page).toHaveURL(/\/app\/playground/)
  await expect(page.getByLabel('Nombre de la petición')).toHaveValue('Petición Global')

  await page.locator('.app-search-trigger').click()
  await page
    .getByRole('combobox', { name: 'Buscar acciones o pantallas' })
    .fill('Configuración de API')
  await expect(page.getByRole('option', { name: /Configuración de API/ })).toBeVisible()
  await page.keyboard.press('Escape')
})

test('nodos: ordenar, filtrar por formato y deshacer borrado desde la isla', async ({ page }) => {
  await createPastedNode(page, 'Zeta', '{"a":1}')
  await createPastedNode(page, 'Alfa', '{"a":2}')
  await page.goto('/app/nodos')
  await expect(page.locator('.ws-node-card')).toHaveCount(2)

  await page.getByLabel('Ordenar nodos').selectOption('name')
  await expect(page.locator('.ws-node-name').first()).toHaveText('Alfa')
  await page.getByLabel('Filtrar por formato').selectOption('csv')
  await expect(page.getByText('Sin resultados')).toBeVisible()
  await page.getByLabel('Filtrar por formato').selectOption('all')
  await expect(page.locator('.ws-node-card')).toHaveCount(2)

  const card = page.locator('.ws-node-card').filter({ hasText: 'Alfa' })
  await card.getByRole('button', { name: 'Eliminar Alfa' }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(page.locator('.ws-node-card').filter({ hasText: 'Alfa' })).toHaveCount(0)
  const island = page.locator('.ui-island')
  await expect(island).toContainText('Nodo eliminado')
  await island.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Nodo restaurado')).toBeVisible()
  await expect(page.locator('.ws-node-card').filter({ hasText: 'Alfa' })).toHaveCount(1)
})

test('atajos de teclado con ? y drag & drop de archivo para importar', async ({ page }) => {
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Tus nodos', exact: true })).toBeVisible()
  await page.keyboard.press('?')
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByRole('heading', { name: 'Atajos de teclado' })).toBeVisible()
  await expect(dialog).toContainText('Crear nodo nuevo')
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  await page.evaluate(() => {
    const file = new File(['{"drop":true,"lista":[1,2]}'], 'soltado.json', {
      type: 'application/json'
    })
    const transfer = new DataTransfer()
    transfer.items.add(file)
    window.dispatchEvent(
      new DragEvent('dragenter', {
        bubbles: true,
        cancelable: true,
        dataTransfer: transfer
      })
    )
    window.dispatchEvent(
      new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer })
    )
  })
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('#editor-node-name')).toHaveValue('soltado')
  await expect(page.locator('.tree-view')).toContainText('drop')
})

test('editor: paginación de nodos grandes en Árbol y Tabla', async ({ page }) => {
  const items = Array.from({ length: 150 }, (_, index) => ({ id: index + 1 }))
  await createPastedNode(page, 'Grande', JSON.stringify(items))
  const moreTree = page.locator('.tree-show-more')
  await expect(moreTree).toContainText('Mostrar más (50)')
  await moreTree.click()
  await expect(page.locator('.tree-show-more')).toHaveCount(0)

  await page.getByRole('tab', { name: 'Tabla' }).click()
  const moreTable = page.locator('.ct-table-more')
  await expect(moreTable).toContainText('Mostrar más filas (50)')
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(100)
  await moreTable.click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(150)
  await expect(page.locator('.ct-table-more')).toHaveCount(0)
})

test('playground: extraer variable, importar OpenAPI y entorno de Postman', async ({ page }) => {
  await page.route('https://mock.test/login', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { token: 'abc123' } })
    })
  })
  await page.goto('/app/playground')
  await page.getByLabel('URL de la petición').fill('https://mock.test/login')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-response-meta')).toContainText('200')

  await page.getByLabel('Variable', { exact: true }).fill('token')
  await page.getByLabel('Ruta JSON').fill('data.token')
  await page.getByRole('button', { name: 'Guardar variable' }).click()
  await expect(page.locator('.ui-island')).toContainText('Variable guardada: token')

  await page.getByRole('button', { name: 'Variables y entornos' }).click()
  const varsDialog = page.locator('dialog[open]')
  await expect(page.getByLabel('Valor Variables de sesión 1')).toHaveValue('abc123')

  const envPath = test.info().outputPath('entorno.postman_environment.json')
  await writeFile(
    envPath,
    JSON.stringify({
      name: 'Entorno E2E',
      values: [
        { key: 'envVar', value: 'valorEnv', enabled: true },
        { key: 'secreto', value: 'shh', enabled: true, type: 'secret' }
      ]
    })
  )
  await varsDialog.getByLabel('Importar entorno Postman (JSON)').setInputFiles(envPath)
  await expect(page.locator('.ui-island')).toContainText('Entorno importado')
  await expect(page.getByLabel('Valor Variables del entorno 1')).toHaveValue('valorEnv')
  await expect(page.getByLabel('Valor Variables de sesión 2')).toHaveValue('shh')
  await varsDialog.getByRole('button', { name: 'Cancelar', exact: true }).click()

  const openApiPath = test.info().outputPath('openapi.json')
  await writeFile(
    openApiPath,
    JSON.stringify({
      openapi: '3.0.3',
      info: { title: 'Demo OpenAPI' },
      servers: [{ url: 'https://api.openapi.dev' }],
      paths: {
        '/items/{id}': {
          get: {
            summary: 'Obtener item',
            parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
            responses: { 200: { description: 'ok' } }
          }
        }
      }
    })
  )
  await page.getByLabel('Importar colección Postman u OpenAPI (JSON)').setInputFiles(openApiPath)
  await expect(page.locator('.ui-island')).toContainText('Peticiones importadas: 1')
  await expect(page.locator('.pg-folder-title')).toContainText('OpenAPI · Demo OpenAPI')
  await expect(page.getByRole('button', { name: 'GET Obtener item' })).toBeVisible()
})
