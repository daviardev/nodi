import path from 'node:path'
import { test, expect } from '@playwright/test'

async function createBlankNode(page: import('@playwright/test').Page, name: string) {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Crear nuevo nodo' }).click()
  await page.getByLabel('Nombre del nodo').fill(name)
  await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('.tree-view')).toBeVisible()
}

test('Código sincroniza con Árbol y el diálogo de pérdida conserva los datos', async ({ page }) => {
  await createBlankNode(page, 'vistas')

  await page.locator('.tree-add-root').click()
  await page.locator('.tree-key-input').fill('valor')
  await page.keyboard.press('Enter')
  await page.getByLabel('Valor de valor').fill('hola')

  // Editar como código y aplicar vuelve al árbol
  await page.getByRole('tab', { name: 'Código' }).click()
  await page.locator('.ct-code-editor .monaco-editor .view-lines').waitFor()
  await page.getByRole('button', { name: 'Editar como código' }).click()
  await expect(page.locator('.ct-code-editor')).toHaveClass(/is-editing/)
  await page.waitForTimeout(350)
  const editorInput = page.locator('.ct-code-editor .monaco-editor textarea')
  await editorInput.focus()
  await expect(editorInput).toBeFocused()
  await editorInput.press('ControlOrMeta+A')
  await page.waitForTimeout(80)
  await page.keyboard.insertText('{"valor":"mundo"}')
  await expect(page.locator('.ct-code-editor .view-lines')).toContainText('mundo')
  await page.getByRole('button', { name: 'Aplicar cambios' }).click()
  await expect(page.getByRole('tab', { name: 'Árbol' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByLabel('Valor de valor')).toHaveValue('mundo')

  // Código inválido muestra error y no modifica el árbol
  await page.getByRole('tab', { name: 'Código' }).click()
  await page.locator('.ct-code-editor .monaco-editor .view-lines').waitFor()
  await page.getByRole('button', { name: 'Editar como código' }).click()
  await expect(page.locator('.ct-code-editor')).toHaveClass(/is-editing/)
  await page.waitForTimeout(350)
  const editorInputInvalid = page.locator('.ct-code-editor .monaco-editor textarea')
  await editorInputInvalid.focus()
  await expect(editorInputInvalid).toBeFocused()
  await editorInputInvalid.press('ControlOrMeta+A')
  await page.waitForTimeout(80)
  await page.keyboard.insertText('{ roto')
  await expect(page.locator('.ct-code-editor .view-lines')).toContainText('roto')
  await page.getByRole('button', { name: 'Aplicar cambios' }).click()
  await expect(page.locator('.ct-code-error')).toContainText('json_invalido')
  await page.getByRole('button', { name: 'Cancelar' }).click()

  // Aviso de pérdida en TOML por un null
  await page.getByRole('tab', { name: 'Árbol' }).click()
  await page.locator('.tree-add-root').click()
  await page.locator('.tree-key-input').fill('nulo')
  await page.keyboard.press('Enter')
  await page.getByLabel('Tipo de nulo').selectOption('null')
  await page.getByRole('tab', { name: 'TOML' }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toHaveText(
    'Cambiar de formato con avisos'
  )
  await expect(page.locator('.ui-dialog[open] .ws-warning')).toContainText('null')
  await page.getByRole('button', { name: 'Cambiar de todos modos' }).click()
  await expect(page.getByRole('tab', { name: 'TOML' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('aside .editor-side-preview')).toContainText('valor = "mundo"')
  await expect(page.locator('aside .editor-side-preview')).not.toContainText('nulo')

  // El árbol sigue intacto al volver a JSON
  await page.getByRole('tab', { name: 'JSON' }).click()
  await expect(page.getByLabel('Tipo de nulo')).toHaveValue('null')
  await expect(page.getByLabel('Valor de valor')).toHaveValue('mundo')

  // Tabla necesita un arreglo de objetos raíz
  await page.getByRole('tab', { name: 'Tabla' }).click()
  await expect(page.getByText('Esta vista necesita un arreglo de objetos')).toBeVisible()
  await page.getByRole('button', { name: 'Ir a la vista Árbol' }).click()
  await expect(page.locator('.tree-view')).toBeVisible()
})

test('Tabla edita celdas y añade/elimina filas en un arreglo de objetos', async ({ page }) => {
  await page.goto('/app/plantillas')
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await page.getByRole('tab', { name: 'Tabla' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(3)

  await page.getByLabel('Celda cliente Fila 1').fill('Ana Editada')
  await expect(page.locator('.editor-header-meta .editor-save')).toHaveClass(/editor-save--saved/)

  await page.getByRole('button', { name: 'Añadir fila' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(4)
  await page.getByRole('button', { name: 'Eliminar fila 4' }).click()
  await expect(page.locator('.ct-table tbody tr')).toHaveCount(3)

  const saved = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}')
    return state.nodes[0]?.data?.[0]?.cliente
  })
  expect(saved).toBe('Ana Editada')
})

test('Importar XML muestra avisos de pérdida y abre el nodo creado', async ({ page }) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Tus nodos' })).toBeVisible()

  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Importar archivo' }).click()
  ])
  await chooser.setFiles(path.resolve('src/domain/formats/__fixtures__/producto.xml'))
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toHaveText(
    'Nodo importado con avisos'
  )
  await expect(page.locator('.ui-dialog[open] .ws-warning')).toContainText('XML')
  await page.getByRole('button', { name: 'Ver nodo' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('.tree-view')).toBeVisible()
  await expect(page.locator('.editor-format-tabs .ui-tab.is-active')).toHaveText('XML')
})

test('atajos ⌘N/⌘E y crear desde plantilla dentro del editor', async ({ page }) => {
  await createBlankNode(page, 'atajos')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.keyboard.press('ControlOrMeta+E')
  ])
  expect(download.suggestedFilename()).toBe('atajos.json')

  await page.keyboard.press('ControlOrMeta+N')
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await expect(page.locator('#create-node-name')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.ui-sheet[open]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Desde plantilla' }).click()
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Desde plantilla' })).toHaveAttribute(
    'aria-selected',
    'true'
  )
  await expect(page.locator('.ui-sheet[open] #create-node-name')).toHaveValue(
    'Configuración de API'
  )
  await page
    .locator('.ui-sheet[open]')
    .getByRole('button', { name: 'Crear nodo', exact: true })
    .click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await expect(page.locator('#editor-node-name')).toHaveValue('Configuración de API')
  await expect(page.getByLabel('Tipo de api.version')).toHaveValue('string')
})
