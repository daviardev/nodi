import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'

async function createPastedNode(page: Page, name: string, json: string) {
  await page.goto('/app?nuevo=1')
  const sheet = page.locator('.ui-sheet[open]')
  await expect(sheet).toBeVisible()
  await sheet.getByLabel('Nombre del nodo').fill(name)
  await sheet.getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await page.getByRole('button', { name: 'Pegar', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByLabel('Pegar contenido').fill(json)
  await dialog.getByRole('button', { name: 'Reemplazar árbol' }).click()
  await expect(page.getByText('Contenido pegado en el nodo')).toBeVisible()
  await expect(page.locator('.editor-save').first()).toContainText('Guardado', { timeout: 8000 })
}

test('bloque A · tabla: pegar TSV, renombrar/mover columnas, Enter y rellenar abajo', async ({
  page
}) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await createPastedNode(
    page,
    'Stock hoja',
    JSON.stringify([
      { id: 1, nombre: 'Ana' },
      { id: 2, nombre: 'Luis' }
    ])
  )
  await page.getByRole('tab', { name: 'Tabla' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(2)

  // Pegar TSV desde diálogo
  await page.getByRole('button', { name: 'Pegar tabla' }).click()
  const pasteDialog = page.locator('.ui-dialog[open]')
  await pasteDialog.getByLabel('Pegar celdas desde una hoja de cálculo').fill('10\tAna\t3\n11\t')
  // Corregir segunda fila con tres columnas
  await pasteDialog
    .getByLabel('Pegar celdas desde una hoja de cálculo')
    .fill('10\tAna\t3\n11\tLuis\t4')
  await pasteDialog.getByRole('button', { name: 'Rellenar tabla' }).click()
  await expect(page.locator('.ui-dialog[open]')).toHaveCount(0)
  await expect(page.getByLabel('Celda id fila 1')).toHaveValue('10')
  await expect(page.getByLabel('Celda nombre fila 2')).toHaveValue('Luis')
  await expect(page.getByLabel('Celda columna_1 fila 1')).toHaveValue('3')
  await expect(page.locator('.ct-table thead th')).toContainText(['#', 'id', 'nombre', 'columna_1'])
  await expect(page.locator('.ct-table-hint')).toContainText('Enter')

  // Renombrar y mover columna
  await page.getByRole('button', { name: 'Editar columna: nombre' }).click()
  const columnDialog = page.locator('.ui-dialog[open]')
  await columnDialog.getByLabel('Nombre de la columna').fill('cliente')
  await columnDialog.getByRole('button', { name: 'Guardar nombre' }).click()
  await expect(page.getByLabel('Celda cliente fila 1')).toHaveValue('Ana')

  await page.getByRole('button', { name: 'Editar columna: cliente' }).click()
  const moveDialog = page.locator('.ui-dialog[open]')
  await moveDialog.getByRole('button', { name: 'Mover a la izquierda' }).click()
  const headers = await page.locator('.ct-table thead th').allTextContents()
  expect(headers.indexOf('cliente')).toBeLessThan(headers.indexOf('id'))
  await moveDialog.getByRole('button', { name: 'Cancelar' }).click()

  // Enter navega a la siguiente fila y Cmd/Ctrl+D rellena desde arriba
  await page.getByLabel('Celda cliente fila 1').fill('Ana María')
  await page.getByLabel('Celda cliente fila 1').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Celda cliente fila 2')).toBeFocused()
  await page.getByLabel('Celda cliente fila 2').fill('')
  await page.getByLabel('Celda cliente fila 2').focus()
  const mod = process.platform === 'darwin' ? 'Meta+d' : 'Control+d'
  await page.keyboard.press(mod)
  await expect(page.getByLabel('Celda cliente fila 2')).toHaveValue('Ana María')

  // La navegación con Enter en la última fila añade una nueva
  await page.getByLabel('Celda cliente fila 2').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(3)

  // JSON Schema inferido desde el nodo
  await page.getByRole('button', { name: 'Validar JSON Schema' }).click()
  const schemaDialog = page.locator('dialog[open]')
  await schemaDialog.getByRole('button', { name: 'Generar desde el nodo' }).click()
  const generated = await schemaDialog.getByLabel('Validar con JSON Schema').inputValue()
  expect(generated).toContain('"type": "array"')
  await schemaDialog.getByRole('button', { name: 'Validar', exact: true }).click()
  await expect(schemaDialog).toContainText('El nodo cumple el esquema.')
})

test('bloque A · runner Playground: aserciones, variables encadenadas, informe y HAR', async ({
  page
}) => {
  test.setTimeout(120_000)
  const seen: string[] = []
  await page.route('https://api.test/**', async (route) => {
    const request = route.request()
    seen.push(request.url())
    if (request.url().includes('/login')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ token: 'abc' })
      })
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ user: 'Ana' })
      })
    }
  })
  await page.goto('/app/playground')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Playground' })).toBeVisible()

  // Petición 1: Login con aserciones y extracción de token
  await page.getByLabel('Nombre de la petición').fill('Login')
  await page.getByLabel('URL de la petición').fill('https://api.test/login')
  await page.getByLabel('Carpeta', { exact: true }).fill('Auth')
  await page.getByRole('button', { name: 'Pruebas', exact: true }).click()
  const testsDialog = page.locator('.ui-dialog[open]')
  await expect(testsDialog.locator('.ui-dialog__title')).toContainText('Pruebas y extracción')
  await testsDialog.getByRole('button', { name: 'Añadir aserción' }).click()
  await testsDialog.getByRole('button', { name: 'Añadir aserción' }).click()
  await testsDialog.getByLabel('Comprobación 2').selectOption('jsonPath')
  await testsDialog.getByLabel('Ruta o cabecera 2').fill('token')
  await testsDialog.getByLabel('Valor esperado 2').fill('abc')
  await testsDialog.getByRole('button', { name: 'Añadir extracción' }).click()
  await testsDialog.getByLabel('Variable 1').fill('token')
  await testsDialog.getByLabel('Ruta JSON 1').fill('token')
  await testsDialog.getByRole('button', { name: 'Aplicar pruebas' }).click()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Petición guardada')

  // Petición 2: Perfil usando {{token}} en la URL
  await page.getByRole('button', { name: 'Nueva petición', exact: true }).click()
  await page.getByLabel('Nombre de la petición').fill('Perfil')
  await page.getByLabel('URL de la petición').fill('https://api.test/me?token={{token}}')
  await page.getByLabel('Carpeta', { exact: true }).fill('Auth')
  await page.getByRole('button', { name: 'Pruebas', exact: true }).click()
  const tests2 = page.locator('.ui-dialog[open]')
  await tests2.getByRole('button', { name: 'Añadir aserción' }).click()
  await tests2.getByLabel('Comprobación 1').selectOption('contains')
  await tests2.getByLabel('Valor esperado 1').fill('Ana')
  await tests2.getByRole('button', { name: 'Aplicar pruebas' }).click()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Petición guardada')

  // Ejecutar carpeta Auth
  await page.getByRole('button', { name: 'Ejecutar carpeta: Auth' }).click()
  const report = page.locator('.ui-dialog[open]')
  await expect(report.locator('.ui-dialog__title')).toContainText('Informe del runner')
  await expect(report).toContainText('2 de 2 superadas')
  await expect(report).toContainText('Login')
  await expect(report).toContainText('Perfil')
  await expect(report).toContainText('token=abc')
  expect(seen.some((url) => url.includes('/me?token=abc'))).toBe(true)
  await page.keyboard.press('Escape')

  // Importar un HAR desde el sidebar
  const har = {
    log: {
      entries: [
        {
          _resourceType: 'fetch',
          request: {
            method: 'GET',
            url: 'https://api.har.dev/ping?x=1',
            headers: [{ name: 'Accept', value: 'application/json' }],
            queryString: [{ name: 'x', value: '1' }]
          }
        }
      ]
    }
  }
  await page.getByLabel(/Importar colección Postman/).setInputFiles({
    name: 'captura.har',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(har))
  })
  await expect(page.locator('.pg-sidebar')).toContainText('GET api.har.dev/ping')
  await expect(page.locator('.pg-sidebar')).toContainText('api.har.dev')
})

test('bloque A · APIs: pruebas guardadas, runner de API completa e integridad nodo↔API', async ({
  page
}) => {
  test.setTimeout(120_000)
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/apis')
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+/)
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)

  // Guardar una aserción en el primer endpoint
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByLabel('Estado esperado').fill('200')
  await page.getByRole('button', { name: 'Guardar endpoint' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Cambios guardados')

  // Ejecutar API completa
  await page.getByRole('button', { name: 'Ejecutar API completa' }).click()
  const report = page.locator('.ui-dialog[open]')
  await expect(report.locator('.ui-dialog__title')).toContainText('Informe del runner')
  await expect(report.locator('.run-report-item')).toHaveCount(5)
  await expect(report).toContainText('5 de 5 superadas')
  await page.keyboard.press('Escape')

  // Aviso de integridad al intentar borrar el nodo usado por la API
  await page.goto('/app/nodos')
  await page.getByRole('button', { name: 'Eliminar Pedidos' }).click()
  const deleteDialog = page.locator('.ui-dialog[open]')
  await expect(deleteDialog).toContainText('Se usa en 5 endpoint(s)')
  await expect(deleteDialog).toContainText('Pedidos API')
  await deleteDialog.getByRole('button', { name: 'Cancelar' }).click()
})

test('bloque A · ajustes: exportar e importar selección de proyecto', async ({ page }) => {
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/ajustes')
  await page.getByRole('button', { name: 'Exportar selección' }).click()
  const dialog = page.locator('.ui-dialog[open]')
  await expect(dialog.locator('.ui-dialog__title')).toContainText('Exportar selección de proyecto')
  await dialog
    .locator('.st-selection-item')
    .filter({ hasText: 'Pedidos' })
    .locator('input[type="checkbox"]')
    .check()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Exportar selección' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/^nodi-proyecto-.*\.json$/)
  const bundlePath = test.info().outputPath('proyecto.json')
  await download.saveAs(bundlePath)
  const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as {
    kind: string
    nodes: unknown[]
  }
  expect(bundle.kind).toBe('nodi-project-bundle')
  expect(bundle.nodes).toHaveLength(1)

  await page.getByRole('button', { name: 'Borrar todo' }).click()
  await page
    .locator('.ui-dialog[open]')
    .getByRole('button', { name: 'Borrar todos los datos' })
    .click()
  await expect(
    page.locator('.st-metric').filter({ hasText: 'Nodos' }).locator('strong')
  ).toHaveText('0')

  await page.getByLabel('Importar selección').setInputFiles(bundlePath)
  await expect(page.locator('.ui-toast').last()).toContainText('Selección importada')
  await expect(
    page.locator('.st-metric').filter({ hasText: 'Nodos' }).locator('strong')
  ).toHaveText('1')
})
