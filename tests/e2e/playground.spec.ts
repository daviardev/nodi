import { test, expect } from '@playwright/test'

test('guardar petición y entorno, recargar, enviar con variables, ver árbol y convertir en nodo', async ({
  page
}) => {
  await page.goto('/app/playground')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Playground', exact: true })).toBeVisible()
  await expect(page.getByText('Sin peticiones guardadas')).toBeVisible()

  // Crear entorno Local con variable baseUrl
  await page.getByRole('button', { name: 'Variables y entornos' }).click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await page.getByLabel('Nuevo entorno').fill('Local')
  await page.getByRole('button', { name: 'Crear entorno' }).click()
  await expect(page.getByText('Variables del entorno')).toBeVisible()
  await page.getByRole('button', { name: 'Añadir variable de entorno' }).click()
  await page.getByLabel(/^Clave Variables del entorno 1$/).fill('baseUrl')
  await page.getByLabel(/^Valor Variables del entorno 1$/).fill('https://api.example.dev')
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.locator('.ui-sheet[open]')).toHaveCount(0)

  // Configurar petición
  await page.getByLabel('Nombre de la petición').fill('Pedidos')
  await page.getByLabel('URL de la petición').fill('{{baseUrl}}/pedidos')
  await page.getByRole('button', { name: 'Añadir fila' }).first().click()
  await page.getByLabel(/^Clave Params 1$/).fill('estado')
  await page.getByLabel(/^Valor Params 1$/).fill('nuevo')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Petición guardada')
  await expect(page.locator('.pg-saved-name')).toHaveText('Pedidos')

  // Duplicar y eliminar la copia
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click()
  await expect(page.locator('.pg-saved-name')).toHaveCount(2)
  await expect(page.locator('.pg-saved-name').first()).toHaveText('Pedidos (copia)')
  await page.getByRole('button', { name: 'Eliminar Pedidos (copia)' }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toHaveText(
    '¿Eliminar esta petición?'
  )
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.locator('.pg-saved-name')).toHaveCount(1)

  // Recargar: persiste la petición y el entorno, no las variables de sesión
  await page.reload()
  await expect(page.locator('.pg-saved-name')).toHaveText('Pedidos')
  await page.getByRole('button', { name: 'GET Pedidos' }).click()
  await expect(page.getByLabel('URL de la petición')).toHaveValue('{{baseUrl}}/pedidos')
  await expect(page.locator('.pg-env-select select')).not.toHaveValue('')

  let requestedUrl = ''
  await page.route('https://api.example.dev/**', async (route) => {
    requestedUrl = route.request().url()
    await route.fulfill({
      status: 200,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': '*',
        'access-control-expose-headers': 'x-demo',
        'x-demo': 'ok'
      },
      body: JSON.stringify({ items: [{ id: 1, nombre: 'Ana' }] })
    })
  })

  await page.keyboard.press('ControlOrMeta+Enter')
  await expect(page.locator('.pg-status')).toContainText('200')
  expect(requestedUrl).toBe('https://api.example.dev/pedidos?estado=nuevo')
  await expect(page.locator('.pg-response-code')).toContainText('items')

  await page.getByRole('button', { name: 'Árbol', exact: true }).click()
  await expect(page.locator('.pg-tree')).toContainText('items')
  await expect(page.locator('.pg-tree')).toContainText('Ana')

  await page.locator('.pg-response').getByRole('tab', { name: 'Headers', exact: true }).click()
  await expect(page.locator('.pg-headers-list')).toContainText('x-demo')

  await page.getByRole('tab', { name: /Historial/ }).click()
  await expect(page.locator('.pg-history-item')).toHaveCount(1)
  await expect(page.locator('.pg-history-item')).toContainText('200')

  await page.getByRole('button', { name: 'Convertir en nodo' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('#editor-node-name')).toHaveValue('respuesta_api_example_dev_1')
  await expect(page.locator('.tree-view')).toBeVisible()
  const saved = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}')
    return state.nodes?.[0]
  })
  expect(saved?.name).toBe('respuesta_api_example_dev_1')
  expect(saved?.data).toEqual({ items: [{ id: 1, nombre: 'Ana' }] })
})

test('error de red/CORS muestra reintento y CTA honesto de GitHub', async ({ page }) => {
  await page.goto('/app/playground')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.route('https://fallo.example.dev/**', (route) => route.abort())
  await page.getByLabel('URL de la petición').fill('https://fallo.example.dev/x')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-response-error')).toContainText('No se pudo completar la petición')
  await page.locator('.pg-response-error').getByRole('button', { name: 'Conectar GitHub' }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toHaveText(
    'Conectado no disponible en esta instancia'
  )
})
