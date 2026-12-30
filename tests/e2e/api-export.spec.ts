import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('APIs: exportar JSON/OpenAPI, importar backup e historial de pruebas local', async ({
  page
}) => {
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/apis')
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+$/)

  // Exportar backup JSON de la API
  const [bundleDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar API' }).click()
  ])
  expect(bundleDownload.suggestedFilename()).toBe('pedidos-api.nodi-api.json')
  const bundlePath = test.info().outputPath('pedidos-api.nodi-api.json')
  await bundleDownload.saveAs(bundlePath)
  const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as {
    kind: string
    version: number
    endpoints: unknown[]
  }
  expect(bundle.kind).toBe('nodi-api')
  expect(bundle.version).toBe(1)
  expect(bundle.endpoints).toHaveLength(5)

  // Exportar OpenAPI
  const [openApiDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar OpenAPI' }).click()
  ])
  expect(openApiDownload.suggestedFilename()).toBe('pedidos-api.openapi.json')
  const openApiPath = test.info().outputPath('pedidos-api.openapi.json')
  await openApiDownload.saveAs(openApiPath)
  const doc = JSON.parse(await readFile(openApiPath, 'utf8')) as {
    openapi: string
    paths: Record<string, Record<string, unknown>>
  }
  expect(doc.openapi).toBe('3.0.3')
  expect(Object.keys(doc.paths).sort()).toEqual(['/pedidos', '/pedidos/{id}'])
  expect(Object.keys(doc.paths['/pedidos'] ?? {}).sort()).toEqual(['get', 'post'])
  expect(Object.keys(doc.paths['/pedidos/{id}'] ?? {}).sort()).toEqual(['delete', 'get', 'put'])

  // Exportar colección Postman
  const [postmanDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Postman', exact: true }).click()
  ])
  expect(postmanDownload.suggestedFilename()).toBe('pedidos-api.postman_collection.json')
  const postmanPath = test.info().outputPath('pedidos-api.postman_collection.json')
  await postmanDownload.saveAs(postmanPath)
  const postman = JSON.parse(await readFile(postmanPath, 'utf8')) as {
    info: { schema: string }
    item: unknown[]
  }
  expect(postman.info.schema).toContain('collection/v2.1.0')
  expect(postman.item).toHaveLength(5)

  // Historial de pruebas y comprobaciones en la pestaña Probar
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByLabel('Estado esperado').fill('200')
  await page.getByLabel('Contiene en la respuesta').fill('Ana')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  await expect(page.locator('.ap-expect-list .is-ok')).toHaveCount(2)
  await page.getByLabel('Estado esperado').fill('404')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-expect-list .is-error')).toHaveCount(1)
  await page.getByLabel('Estado esperado').fill('')
  await expect(page.locator('.ap-test-history li')).toHaveCount(2)
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-test-history li')).toHaveCount(3)
  await page
    .locator('.ap-test-history li')
    .last()
    .getByRole('button', { name: 'Ver resultado' })
    .click()
  await expect(page.locator('.ap-result')).toBeVisible()

  // Importar el backup como una API nueva (slug único)
  await page.getByRole('link', { name: 'Volver a APIs' }).click()
  await expect(page.locator('.ap-card')).toHaveCount(1)
  await page.locator('input[type="file"]').setInputFiles(bundlePath)
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+$/)
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)
  await expect(page.locator('.ap-slug-field input')).toHaveValue('pedidos-api-2')
})
