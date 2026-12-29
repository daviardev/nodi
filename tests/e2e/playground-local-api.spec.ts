import { test, expect } from '@playwright/test'

test('usar la API local creada desde el Playground con todas sus operaciones', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  // Crear nodo Pedidos y API CRUD local
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/apis')
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+/)
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)

  // Desde el editor: Probar en Playground carga GET /pedidos
  await page.getByRole('button', { name: 'Probar en Playground' }).click()
  await expect(page).toHaveURL(/\/app\/playground/)
  const urlInput = page.getByLabel('URL de la petición')
  await expect(urlInput).toHaveValue('/api/d/pedidos-api/pedidos')
  await expect(page.getByLabel('Método HTTP')).toHaveValue('GET')

  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('Ana López')
  await expect(page.locator('.pg-local-banner')).toContainText('Ejecución local (sandbox)')
  await page.getByRole('tab', { name: 'Traza', exact: true }).click()
  await expect(page.locator('.pg-trace-item')).toHaveCount(2)
  await expect(page.locator('.pg-trace-list')).toContainText('Listar Pedidos')

  // Pestaña APIs del sidebar: lista las operaciones de la API local
  await page.getByRole('tab', { name: /APIs \(5\)/ }).click()
  await expect(page.locator('.pg-local-api')).toContainText('Pedidos API')
  await expect(page.locator('.pg-local-endpoint')).toHaveCount(5)

  // GET /pedidos/:id
  await page.getByRole('button', { name: 'GET Obtener Pedidos' }).click()
  await expect(urlInput).toHaveValue('/api/d/pedidos-api/pedidos/1')
  await test.step('GET detalle', async () => {
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await expect(page.locator('.pg-status')).toContainText('200')
    await expect(page.locator('.pg-response-card')).toContainText('Ana López')
  })

  // POST /pedidos con body de ejemplo
  await page.getByRole('button', { name: 'POST Crear Pedidos' }).click()
  await expect(page.getByLabel('Método HTTP')).toHaveValue('POST')
  await expect(urlInput).toHaveValue('/api/d/pedidos-api/pedidos')
  await page.getByRole('tab', { name: 'Body', exact: true }).click()
  const bodyInput = page.getByLabel('Contenido del cuerpo. Admite {{variables}}.')
  await expect(bodyInput).toHaveValue(/"cliente": "Ana López"/)
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('201')
  await expect(page.locator('.pg-response-card')).toContainText('Ana López')
  await page.getByRole('tab', { name: 'Traza', exact: true }).click()
  await expect(page.locator('.pg-trace-list')).toContainText('Crear registro')

  // PUT /pedidos/:id modificando el body
  await page.getByRole('button', { name: 'PUT Actualizar Pedidos' }).click()
  await expect(page.getByLabel('Método HTTP')).toHaveValue('PUT')
  await expect(urlInput).toHaveValue('/api/d/pedidos-api/pedidos/1')
  await page.getByRole('tab', { name: 'Body', exact: true }).click()
  const putBody = JSON.parse(await bodyInput.inputValue()) as Record<string, unknown>
  putBody.estado = 'entregado'
  await bodyInput.fill(JSON.stringify(putBody, null, 2))
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('"estado": "entregado"')

  // DELETE /pedidos/:id
  await page.getByRole('button', { name: 'DELETE Eliminar Pedidos' }).click()
  await expect(page.getByLabel('Método HTTP')).toHaveValue('DELETE')
  await expect(urlInput).toHaveValue('/api/d/pedidos-api/pedidos/1')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('204')
  await expect(page.locator('.pg-response-card')).toContainText('"deleted": true')

  // Escribir la URL a mano y probar un método no definido → 405
  await page.getByLabel('Método HTTP').selectOption('PATCH')
  await urlInput.fill('/api/d/pedidos-api/pedidos/1')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('405')
  await expect(page.locator('.pg-response-card')).toContainText('method_not_allowed')

  // GET manual a /pedidos/2
  await page.getByLabel('Método HTTP').selectOption('GET')
  await urlInput.fill('/api/d/pedidos-api/pedidos/2')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('Luis Pérez')

  // Sandbox: el nodo local conserva sus 3 registros
  const savedCount = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}')
    return state.nodes?.[0]?.data?.length
  })
  expect(savedCount).toBe(3)
  expect(errors).toEqual([])
})
