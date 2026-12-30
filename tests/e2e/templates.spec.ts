import { test, expect } from '@playwright/test'

test('plantillas propias: guardar un nodo, reutilizarlo, verlo en la hoja de creación y eliminarlo', async ({
  page
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/app?plantilla=pedidos')
  await expect(page.getByLabel('Nombre del nodo')).toHaveValue('Pedidos')
  await page.getByLabel('Nombre del nodo').fill('Pedidos base')
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\//)

  await page.getByRole('button', { name: 'Guardar plantilla' }).click()
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByRole('heading', { name: 'Guardar como plantilla' })).toBeVisible()
  await expect(dialog.getByLabel('Nombre de la plantilla')).toHaveValue('Pedidos base')
  await dialog.getByLabel('Nombre de la plantilla').fill('Pedidos recurrentes')
  await dialog.getByLabel('Descripción').fill('Plantilla propia para pedidos frecuentes')
  await dialog.getByRole('button', { name: 'Guardar plantilla' }).click()
  await expect(page.getByText('Plantilla guardada')).toBeVisible()
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // Persiste tras recargar y aparece en /app/plantillas
  await page.goto('/app/plantillas')
  await expect(page.getByRole('heading', { name: 'Mis plantillas' })).toBeVisible()
  const card = page.locator('.ws-template-card', { hasText: 'Pedidos recurrentes' })
  await expect(card).toBeVisible()
  await expect(card).toContainText('Plantilla propia para pedidos frecuentes')
  await expect(card).toContainText('Personal')
  await expect(card).toContainText('JSON')

  // Crear un nodo desde la plantilla propia conserva datos y formato
  await card.getByRole('button', { name: 'Usar plantilla: Pedidos recurrentes' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\//)
  const stored = await page.evaluate(() => localStorage.getItem('nodi:v1'))
  const parsed = JSON.parse(stored ?? '{}') as {
    nodes: Array<{ name: string; format: string; data: unknown }>
  }
  const created = parsed.nodes.find((node) => node.name === 'Pedidos recurrentes')
  expect(created).toBeDefined()
  expect(created?.format).toBe('json')
  expect(Array.isArray(created?.data)).toBe(true)
  if (Array.isArray(created?.data)) expect(created.data.length).toBeGreaterThanOrEqual(3)

  // La hoja de creación también ofrece la plantilla propia
  await page.goto('/app?nuevo=1')
  const sheet = page.locator('.ui-sheet')
  await expect(sheet.getByRole('heading', { name: 'Crear nuevo nodo' })).toBeVisible()
  await sheet.getByRole('tab', { name: 'Desde plantilla' }).click()
  const select = sheet.getByLabel('Plantilla')
  await expect(select.locator('option', { hasText: 'Pedidos recurrentes · JSON' })).toHaveCount(1)

  // Eliminar la plantilla con confirmación
  await page.goto('/app/plantillas')
  const deleteButton = page
    .locator('.ws-template-card', { hasText: 'Pedidos recurrentes' })
    .getByRole('button', { name: 'Eliminar plantilla: Pedidos recurrentes' })
  await deleteButton.click()
  const confirm = page.locator('dialog[open]')
  await expect(confirm.getByRole('heading', { name: '¿Eliminar esta plantilla?' })).toBeVisible()
  await confirm.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(page.getByText('Plantilla eliminada')).toBeVisible()
  await expect(page.locator('.ws-template-card', { hasText: 'Pedidos recurrentes' })).toHaveCount(0)
  await expect(page.getByText('Aún no tienes plantillas propias')).toBeVisible()

  await page.reload()
  await expect(page.locator('.ws-template-card', { hasText: 'Pedidos recurrentes' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('editar y duplicar una plantilla propia desde Mis plantillas', async ({ page }) => {
  await page.goto('/app?plantilla=pedidos')
  await page.getByLabel('Nombre del nodo').fill('Base')
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\//)
  await page.getByRole('button', { name: 'Guardar plantilla' }).click()
  const saveDialog = page.locator('dialog[open]')
  await saveDialog.getByLabel('Nombre de la plantilla').fill('Receta original')
  await saveDialog.getByLabel('Descripción').fill('Descripción original')
  await saveDialog.getByRole('button', { name: 'Guardar plantilla' }).click()
  await expect(page.getByText('Plantilla guardada')).toBeVisible()

  await page.goto('/app/plantillas')
  const card = page.locator('.ws-template-card', { hasText: 'Receta original' })
  await card.getByRole('button', { name: 'Editar plantilla: Receta original' }).click()
  const editDialog = page.locator('dialog[open]')
  await expect(editDialog.getByRole('heading', { name: 'Editar plantilla' })).toBeVisible()
  await editDialog.getByLabel('Nombre de la plantilla').fill('Receta editada')
  await editDialog.getByLabel('Descripción').fill('Descripción actualizada')
  await editDialog.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByText('Plantilla actualizada')).toBeVisible()
  const edited = page.locator('.ws-template-card', { hasText: 'Receta editada' })
  await expect(edited).toContainText('Descripción actualizada')

  await edited.getByRole('button', { name: 'Duplicar plantilla: Receta editada' }).click()
  await expect(page.getByText('Plantilla duplicada')).toBeVisible()
  await expect(
    page.locator('.ws-template-card', { hasText: 'Receta editada (copia)' })
  ).toHaveCount(1)
  await expect(page.locator('.ws-template-card', { hasText: 'Receta editada' })).toHaveCount(2)
})

test('guardar plantilla valida nombre vacío y descripción larga sin cerrar el diálogo', async ({
  page
}) => {
  await page.goto('/app?plantilla=api_config')
  await page.getByLabel('Nombre del nodo').fill('Config base')
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\//)
  await page.getByRole('button', { name: 'Guardar plantilla' }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByLabel('Nombre de la plantilla').fill('   ')
  await dialog.getByRole('button', { name: 'Guardar plantilla' }).click()
  await expect(dialog.getByRole('alert')).toContainText('Escribe un nombre para la plantilla')
  await dialog.getByLabel('Nombre de la plantilla').fill('Configuración reutilizable')
  await dialog.getByLabel('Descripción').fill('x'.repeat(205))
  await dialog.getByRole('button', { name: 'Guardar plantilla' }).click()
  await expect(dialog.getByRole('alert')).toContainText('máximo 200 caracteres')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await page.goto('/app/plantillas')
  await expect(page.getByText('Aún no tienes plantillas propias')).toBeVisible()
})
