import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

async function createNodeFromPaste(
  page: import('@playwright/test').Page,
  name: string,
  json: string
) {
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

test('editor: buscar y reemplazar, comparar versiones y volver a la raíz del grafo', async ({
  page
}) => {
  await createNodeFromPaste(
    page,
    'Buscar y versiones',
    '{"nombre":"Ana","ciudad":"Madrid","notas":"Ana vive en Madrid"}'
  )

  await page.getByLabel('Buscar en el nodo').fill('madrid')
  await expect(page.locator('.tree-search-count')).toContainText('2')
  await expect(page.locator('.tree-row.is-match')).toHaveCount(2)
  await expect(page.locator('.tree-row.is-current-match')).toHaveCount(1)

  await page.getByLabel('Reemplazar por…').fill('Bilbao')
  await page.getByRole('button', { name: 'Reemplazar todo' }).click()
  await expect(page.getByText('Texto reemplazado: 2')).toBeVisible()
  await page.getByLabel('Buscar en el nodo').fill('')
  await expect(page.getByLabel('Valor de ciudad')).toHaveValue('Bilbao')

  // Historial: guardar una versión y compararla con el estado actual
  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Guardar versión actual' }).click()
  await expect(page.getByText('Versión guardada')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByLabel('Valor de nombre').fill('Luis')
  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  const sheet = page.locator('dialog[open]')
  await sheet.getByRole('button', { name: 'Comparar con el actual' }).click()
  const diff = sheet.locator('.ed-history-diff')
  await expect(diff).toContainText('Cambiado')
  await expect(diff).toContainText('Ana')
  await expect(diff).toContainText('Luis')
  await sheet.getByRole('button', { name: 'Ocultar cambios' }).click()
  await expect(sheet.locator('.ed-history-diff')).toHaveCount(0)
  await page.keyboard.press('Escape')

  // Grafo: botón para volver a la raíz y navegación con flechas
  await page.getByRole('tab', { name: 'Grafo' }).click()
  await expect(page.locator('.gr-node').first()).toBeVisible()
  await page.getByRole('button', { name: 'Volver a la raíz' }).click()
  await expect(page.locator('.graph-selected-path')).toContainText('raíz')
  const nodes = page.locator('.gr-node')
  await nodes.first().focus()
  const before = await page.locator('.graph-selected-path').innerText()
  await page.keyboard.press('ArrowDown')
  await expect.poll(async () => page.locator('.graph-selected-path').innerText()).not.toBe(before)
})

test('playground: carpetas, importar/exportar colección Postman y mock guardado', async ({
  page
}) => {
  let networkEnabled = true
  await page.route('https://mock.test/datos', async (route) => {
    if (!networkEnabled) {
      await route.abort()
      return
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ hola: 'mundo' })
    })
  })

  await page.goto('/app/playground')
  await page.getByLabel('Nombre de la petición').fill('Mock guardado')
  await page.getByLabel('Carpeta').fill('Demo')
  await page.getByLabel('URL de la petición').fill('https://mock.test/datos')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-response-meta')).toContainText('200')
  await expect(page.locator('.pg-response')).toContainText('mundo')

  await page.getByRole('button', { name: 'Guardar como mock' }).click()
  await expect(page.getByText('Respuesta guardada como mock')).toBeVisible()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.getByText('Petición guardada')).toBeVisible()
  await expect(page.locator('.pg-folder-title')).toContainText('Demo')
  await expect(page.locator('.pg-saved-mock')).toBeVisible()

  // Sin red: el mock guardado responde igualmente
  networkEnabled = false
  const mockToggle = page.getByRole('button', { name: 'Usar mock' })
  await mockToggle.click()
  await expect(mockToggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-response-meta')).toContainText('200')
  await expect(page.locator('.pg-mock-badge').last()).toBeVisible()
  await expect(page.locator('.pg-response')).toContainText('mundo')

  // Importar colección Postman desde archivo
  const collectionPath = test.info().outputPath('coleccion.json')
  const { writeFile } = await import('node:fs/promises')
  await writeFile(
    collectionPath,
    JSON.stringify({
      info: {
        name: 'Importada',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
      },
      item: [
        {
          name: 'Carpeta remota',
          item: [
            {
              name: 'Listar usuarios',
              request: {
                method: 'GET',
                header: [],
                url: 'https://api.ejemplo.dev/usuarios'
              }
            }
          ]
        }
      ]
    })
  )
  await page.getByLabel('Importar colección Postman (JSON)').setInputFiles(collectionPath)
  await expect(page.getByText('Peticiones importadas: 1')).toBeVisible()
  await expect(page.locator('.pg-folder-title').filter({ hasText: 'Carpeta remota' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'GET Listar usuarios' })).toBeVisible()

  // Exportar colección
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar colección' }).click()
  ])
  expect(download.suggestedFilename()).toBe('nodi-coleccion.json')
  const exportPath = test.info().outputPath('exportada.json')
  await download.saveAs(exportPath)
  const exported = JSON.parse(await readFile(exportPath, 'utf8')) as {
    info: { schema: string }
    item: unknown[]
  }
  expect(exported.info.schema).toContain('collection/v2.1.0')
  expect(exported.item).toHaveLength(2)
})

test('idioma del workspace: cambiar a inglés y volver a español', async ({ page }) => {
  await page.goto('/app/ajustes')
  await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
  await page.getByLabel('Idioma del workspace').selectOption('en')
  await expect(page.getByRole('heading', { name: 'Workspace settings' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nodes', exact: true }).first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { name: 'Workspace preferences' })).toBeVisible()

  await page.getByLabel('Workspace language').selectOption('es')
  await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nodos', exact: true }).first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
})
