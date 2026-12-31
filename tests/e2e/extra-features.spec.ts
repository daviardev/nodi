import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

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

test('nodos: reemplazar en todos, multiselección, exportar y borrar en bloque', async ({
  page
}) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await createPastedNode(page, 'Alfa Ux', '{"texto":"hola Ux","n":1}')
  await createPastedNode(page, 'Beta Ux', '{"texto":"otra Ux","n":2}')

  await page.goto('/app/nodos')
  await expect(page.locator('.ws-node-card')).toHaveCount(2)

  await page.getByRole('button', { name: 'Buscar y reemplazar' }).click()
  const replaceDialog = page.locator('dialog[open]')
  await replaceDialog.getByLabel('Buscar', { exact: true }).fill('Ux')
  await replaceDialog.getByLabel('Reemplazar por', { exact: true }).fill('Pro')
  await replaceDialog.getByRole('button', { name: 'Reemplazar en todos' }).click()
  await expect(page.locator('.ui-island')).toContainText('Reemplazo completado')
  const texts = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}') as {
      nodes: Array<{ data: { texto: string } }>
    }
    return state.nodes.map((node) => node.data.texto)
  })
  expect(texts.sort()).toEqual(['hola Pro', 'otra Pro'])

  await page.getByLabel('Seleccionar todos').check()
  await expect(page.locator('.ws-selection-bar')).toContainText('2 seleccionados')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar seleccionados' }).click()
  ])
  expect(download.suggestedFilename()).toBe('nodos-seleccionados.json')
  const file = test.info().outputPath('nodos-seleccionados.json')
  await download.saveAs(file)
  const exported = JSON.parse(await readFile(file, 'utf8')) as { nodes: unknown[] }
  expect(exported.nodes).toHaveLength(2)

  await page.getByRole('button', { name: 'Eliminar seleccionados' }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Eliminar seleccionados' }).click()
  await expect(page.getByText('Nodos eliminados')).toBeVisible()
  await expect(page.locator('.ws-node-card')).toHaveCount(0)
})

test('editor: JSON Schema, exportar grafo, etiquetas y comparar versiones', async ({ page }) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await createPastedNode(page, 'Versiones', '{"nombre":"Ana","edad":30}')
  const nodeUrl = page.url()

  // JSON Schema
  await page.getByRole('button', { name: 'Validar JSON Schema' }).click()
  const schemaDialog = page.locator('dialog[open]')
  await schemaDialog
    .getByLabel('Validar con JSON Schema')
    .fill(
      '{"type":"object","required":["nombre"],"properties":{"nombre":{"type":"string"},"edad":{"type":"number","minimum":18}}}'
    )
  await schemaDialog.getByRole('button', { name: 'Validar', exact: true }).click()
  await expect(schemaDialog).toContainText('El nodo cumple el esquema.')
  await schemaDialog
    .getByLabel('Validar con JSON Schema')
    .fill('{"type":"object","required":["falta"]}')
  await schemaDialog.getByRole('button', { name: 'Validar', exact: true }).click()
  await expect(schemaDialog).toContainText('Falta el campo obligatorio «falta»')
  await page.keyboard.press('Escape')

  // Exportar grafo SVG y PNG
  await page.getByRole('tab', { name: 'Grafo' }).click()
  await expect(page.locator('.gr-node').first()).toBeVisible()
  const [svgDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar SVG' }).click()
  ])
  expect(svgDownload.suggestedFilename()).toBe('Versiones-grafo.svg')
  const svgFile = test.info().outputPath('grafo.svg')
  await svgDownload.saveAs(svgFile)
  const svgText = await readFile(svgFile, 'utf8')
  expect(svgText).toContain('<svg')
  expect(svgText).toContain('gr-node')
  const [pngDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar PNG' }).click()
  ])
  expect(pngDownload.suggestedFilename()).toBe('Versiones-grafo.png')
  await page.getByRole('tab', { name: 'Árbol' }).click()

  // Versión con etiqueta y comparación entre dos estados
  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  const sheet = page.locator('dialog[open]')
  await sheet.getByLabel('Etiqueta (opcional)').fill('antes de editar')
  await sheet.getByRole('button', { name: 'Guardar versión actual' }).click()
  await expect(page.getByText('Versión guardada')).toBeVisible()
  await expect(page.locator('.ed-history-item')).toContainText('antes de editar')
  await page.keyboard.press('Escape')

  await page.getByLabel('Valor de nombre').fill('Luis')
  await expect(page.locator('.editor-save').first()).toContainText('Guardado', { timeout: 8000 })

  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  const sheet2 = page.locator('dialog[open]')
  await sheet2.getByRole('button', { name: 'Comparar', exact: true }).click()
  await expect(sheet2.locator('.ed-history-pair .ed-history-diff')).toContainText('Cambiado')
  await expect(sheet2.locator('.ed-history-pair .ed-history-diff')).toContainText('Ana')
  await expect(sheet2.locator('.ed-history-pair .ed-history-diff')).toContainText('Luis')
  await page.keyboard.press('Escape')
  expect(page.url()).toBe(nodeUrl)
})

test('playground: historial persistente, favoritos y repetir petición', async ({ page }) => {
  await page.route('https://api.ejemplo.dev/demo', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ ok: true })
    })
  })
  await page.goto('/app/playground')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('Nombre de la petición').fill('Persistente')
  await page.getByLabel('URL de la petición').fill('https://api.ejemplo.dev/demo')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')

  await page.getByRole('tab', { name: /Historial \(1\)/ }).click()
  await expect(page.locator('.pg-history-item')).toHaveCount(1)
  await page.getByRole('button', { name: 'Marcar como favorita: Persistente' }).click()
  await expect(page.getByRole('button', { name: 'Quitar de favoritas: Persistente' })).toBeVisible()

  await page.reload()
  await page.getByRole('tab', { name: /Historial \(1\)/ }).click()
  await expect(page.locator('.pg-history-item')).toHaveCount(1)
  await expect(page.locator('.pg-history-item')).toHaveClass(/is-favorite/)
  await page.getByRole('tab', { name: /Guardadas/ }).click()
  await page.getByRole('button', { name: 'Nueva petición' }).click()
  await expect(page.getByLabel('URL de la petición')).toHaveValue('')
  await page.getByRole('tab', { name: /Historial \(1\)/ }).click()
  await page.getByRole('button', { name: 'Repetir petición: Persistente' }).click()
  await expect(page.getByLabel('URL de la petición')).toHaveValue('https://api.ejemplo.dev/demo')
})

test('plantillas: exportar e importar una plantilla individual', async ({ page }) => {
  await page.goto('/app?plantilla=pedidos')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('Nombre del nodo').fill('Pedidos plantilla')
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\//)
  await page.getByRole('button', { name: 'Guardar plantilla' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByLabel('Nombre de la plantilla').fill('Plantilla exportable')
  await dialog.getByLabel('Descripción').fill('Para exportar e importar')
  await dialog.getByRole('button', { name: 'Guardar plantilla' }).click()
  await expect(page.getByText('Plantilla guardada')).toBeVisible()

  await page.goto('/app/plantillas')
  const card = page.locator('.ws-template-card', { hasText: 'Plantilla exportable' })
  await expect(card).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar plantilla: Plantilla exportable' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/\.nodi-template\.json$/)
  const file = test.info().outputPath('plantilla.json')
  await download.saveAs(file)
  const exported = JSON.parse(await readFile(file, 'utf8')) as {
    kind: string
    template: { name: string }
  }
  expect(exported.kind).toBe('nodi-template')
  expect(exported.template.name).toBe('Plantilla exportable')

  await page.getByRole('button', { name: 'Eliminar plantilla: Plantilla exportable' }).click()
  await page.locator('dialog[open]').getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(card).toHaveCount(0)

  await page.getByLabel('Importar plantilla (JSON)').setInputFiles(file)
  await expect(page.locator('.ui-island')).toContainText('Plantilla importada')
  await expect(card).toBeVisible()
})

test('versiones automáticas: guarda una copia al salir del editor si hubo cambios', async ({
  page
}) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await createPastedNode(page, 'Auto versiones', '{"a":1}')

  await page
    .getByRole('navigation', { name: 'Navegación del workspace' })
    .getByRole('link', { name: 'Ajustes', exact: true })
    .click()
  const toggle = page
    .locator('.st-toggle-row')
    .filter({ hasText: 'Versiones automáticas' })
    .locator('input[type="checkbox"]')
  await expect(toggle).not.toBeChecked()
  await toggle.check()
  await expect(page.locator('.ui-island')).toContainText('Preferencia guardada')

  await page
    .getByRole('navigation', { name: 'Navegación del workspace' })
    .getByRole('link', { name: 'Nodos', exact: true })
    .click()
  await page.locator('.ws-node-card').filter({ hasText: 'Auto versiones' }).click()
  await expect(page.locator('#editor-node-name')).toBeVisible()
  const nodeUrl = page.url()
  await page.getByLabel('Valor de a').fill('2')
  await expect(page.locator('.editor-save').first()).toContainText('Guardado', { timeout: 8000 })

  await page
    .getByRole('navigation', { name: 'Navegación del workspace' })
    .getByRole('link', { name: 'Inicio', exact: true })
    .click()
  await expect(page.getByRole('heading', { name: 'Tus nodos', exact: true })).toBeVisible()
  await page.waitForTimeout(700)

  await page.goto(nodeUrl)
  await page.locator('.tree-view').waitFor()
  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  await expect(page.locator('.ed-history-item')).toContainText('Automática · al salir')
})

test('tabla: ordenar por columna y duplicar fila', async ({ page }) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await createPastedNode(
    page,
    'Tabla ordenada',
    JSON.stringify([
      { id: 2, nombre: 'Zeta' },
      { id: 1, nombre: 'Alfa' }
    ])
  )
  await page.getByRole('tab', { name: 'Tabla' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(2)
  await page.getByRole('button', { name: /Ordenar por id \(ascendente\)/ }).click()
  await expect(page.getByLabel('Celda nombre fila 1')).toHaveValue('Alfa')
  await page.getByRole('button', { name: /Ordenar por id \(descendente\)/ }).click()
  await expect(page.getByLabel('Celda nombre fila 1')).toHaveValue('Zeta')
  await page.getByRole('button', { name: 'Duplicar fila 1' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(3)
})
