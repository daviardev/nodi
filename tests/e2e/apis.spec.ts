import { test, expect } from '@playwright/test'

test('generar CRUD desde un nodo y probar endpoints en local', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/apis')
  await expect(page.getByRole('heading', { name: 'APIs', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await expect(page.getByLabel('Nombre de la API', { exact: true }).last()).toHaveValue(
    'Pedidos API'
  )
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+/)
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)
  await expect(page.locator('.ap-sidebar')).toContainText('GET')

  // Probar GET /pedidos (lista)
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result')).toBeVisible()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  await expect(page.locator('.ap-result-body')).toContainText('Ana López')
  await page.getByRole('tab', { name: /Traza/ }).click()
  await expect(page.locator('.ap-trace-item')).toHaveCount(2)
  await expect(page.locator('.ap-trace')).toContainText('Listar Pedidos')
  await expect(page.locator('.ap-trace-item.is-ok')).toHaveCount(2)

  // Probar GET /pedidos/:id con id existente
  await page.locator('.ap-endpoint-item').nth(1).locator('.ap-endpoint-select').click()
  await expect(page.getByRole('tab', { name: 'Probar', exact: true })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  await expect(page.locator('.ap-result-body')).toContainText('Ana López')

  // Cambiar el id de ejemplo a uno existente y después a uno inexistente → 404 desde el flujo
  await page.getByLabel('Params (JSON)').fill('{"id":"2"}')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-body')).toContainText('Luis Pérez')
  await page.getByLabel('Body (JSON)').fill('{}')
  await page.getByLabel('Params (JSON)').fill('{"id":"999"}')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 404')
  await expect(page.locator('.ap-result-body')).toContainText('not_found')

  // Entrada inválida (id no numérico) → 400
  await page.getByLabel('Params (JSON)').fill('{"id":"abc"}')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 400')

  // El nodo local sigue intacto tras las pruebas sandbox
  const savedCount = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}')
    return state.nodes?.[0]?.data?.length
  })
  expect(savedCount).toBe(3)
  expect(errors).toEqual([])
})

test('crear API y endpoint a mano, agregar paso al flujo, guardar, probar y publicar bloqueado', async ({
  page
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/app/apis')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await page.getByRole('button', { name: 'Nueva API', exact: true }).first().click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await page.getByLabel('Nombre', { exact: true }).fill('Demo API')
  await expect(page.getByLabel('Slug', { exact: true })).toHaveValue('demo-api')
  await page.getByRole('button', { name: 'Crear API' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+/)
  await expect(page.getByText('Sin endpoints')).toBeVisible()

  // Crear endpoint manual
  await page.getByRole('button', { name: 'Añadir endpoint' }).click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await page.getByLabel('Nombre', { exact: true }).fill('Saludo')
  await page.getByLabel('Ruta', { exact: true }).fill('/saludo')
  await page.getByRole('button', { name: 'Crear endpoint' }).click()
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(1)
  await expect(page.locator('.ap-endpoint-item')).toContainText('/saludo')

  // El flujo por defecto tiene un response editable; cambiar el body
  await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
  await expect(page.locator('.ap-step')).toHaveCount(1)
  await expect(page.locator('.ap-validation--ok')).toContainText('Flujo válido')

  // Añadir un paso transform.set desde el picker
  await page.getByRole('button', { name: '+ Añadir paso' }).first().click()
  await expect(page.locator('.ui-dialog[open]')).toBeVisible()
  await page.getByRole('button', { name: /Ordenar arreglo/ }).click()
  await expect(page.locator('.ap-step')).toHaveCount(2)

  // Guardar con el nuevo paso sin configurar debe avisar y no guardar
  await page.getByRole('button', { name: 'Guardar endpoint' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Revisa el flujo')

  // Eliminar el paso extra para dejar el flujo simple
  await page.locator('.ap-step').first().getByRole('button', { name: 'Eliminar paso' }).click()
  await expect(page.locator('.ap-step')).toHaveCount(1)

  // Editar el paso response del flujo y guardar
  await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
  await page.locator('.ap-step').getByLabel('Body (JSON o texto)').fill('Hola desde Nodi')
  await page.getByRole('button', { name: 'Guardar endpoint' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Cambios guardados')
  await expect(page.locator('.ap-save-state')).toHaveText('Cambios guardados')

  // Recargar: persiste el endpoint guardado
  await page.reload()
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(1)
  await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
  await expect(page.locator('.ap-step').getByLabel('Body (JSON o texto)')).toHaveValue(
    'Hola desde Nodi'
  )

  // Probar en local
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  await expect(page.locator('.ap-result-body')).toHaveText('Hola desde Nodi')

  // Publicar en invitado: diálogo honesto → aviso de auth
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toContainText(
    'Publicar requiere conectar GitHub'
  )
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Conectar GitHub' }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toHaveText(
    'Conectado no disponible en esta instancia'
  )
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Cerrar' }).click()

  // Duplicar API y eliminarla desde la lista
  await page.getByRole('link', { name: 'Volver a APIs' }).click()
  await expect(page.locator('.ap-card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Duplicar', exact: true }).click()
  await expect(page.locator('.ap-card')).toHaveCount(2)
  await page
    .locator('.ap-card')
    .filter({ hasText: 'Demo API (copia)' })
    .getByRole('button', { name: 'Eliminar', exact: true })
    .click()
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Eliminar' }).click()
  await expect(page.locator('.ap-card')).toHaveCount(1)

  expect(errors).toEqual([])
})
