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
  await page.getByLabel('Importar colección Postman u OpenAPI (JSON)').setInputFiles(collectionPath)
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

test('isla dinámica: oculta por defecto, aparece al guardar y se puede cerrar', async ({
  page
}) => {
  await page.goto('/app/ajustes')
  await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
  await expect(page.locator('.ui-island')).toHaveCount(0)
  await page.getByLabel('Reducir animaciones').check()
  const island = page.locator('.ui-island')
  await expect(island).toBeVisible()
  await expect(island).toHaveAttribute('data-tone', 'success')
  await expect(island).toContainText('Preferencia guardada')
  await expect(page.locator('.ui-island-dock')).toHaveClass(/is-visible/)

  // Al pasar el cursor se expande mostrando el motivo y se colapsa al salir
  const collapsed = await island.boundingBox()
  await island.hover()
  await expect(island).toHaveClass(/is-expanded/)
  await page.waitForTimeout(500)
  const expandedBox = await island.boundingBox()
  expect(expandedBox?.height ?? 0).toBeGreaterThan((collapsed?.height ?? 0) + 20)
  await expect(island.locator('.ui-island__details')).toBeVisible()
  await expect(island).toContainText('La acción se completó correctamente.')
  await page.mouse.move(10, 500)
  await expect(island).not.toHaveClass(/is-expanded/)

  await island.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.locator('.ui-island')).toHaveCount(0)
})

test('recordatorio de backup: aparece tras 10 cambios, exporta y se pospone', async ({ page }) => {
  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Tus nodos', exact: true })).toBeVisible()

  const seedChanges = async (count: number) => {
    await page.evaluate((changes) => {
      const raw = localStorage.getItem('nodi:v1')
      const state = raw
        ? (JSON.parse(raw) as Record<string, unknown>)
        : {
            version: 1,
            nodes: [],
            requests: [],
            environments: [],
            apis: [],
            templates: [],
            versions: [],
            settings: {}
          }
      state.changesSinceBackup = changes
      state.backupReminderDismissedAt = null
      localStorage.setItem('nodi:v1', JSON.stringify(state))
    }, count)
    await page.reload()
  }

  await seedChanges(10)
  const banner = page.locator('.backup-reminder')
  await expect(banner).toBeVisible()
  await expect(banner).toContainText('Toca exportar un backup')
  await expect(banner).toContainText('10 cambios')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    banner.getByRole('button', { name: 'Exportar backup' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/^nodi-backup-.*\.json$/)
  await expect(page.getByText('Backup exportado')).toBeVisible()
  await expect(banner).toHaveCount(0)

  // Ajustes muestra la fecha del último backup
  await page
    .getByRole('navigation', { name: 'Navegación del workspace' })
    .getByRole('link', { name: 'Ajustes', exact: true })
    .click()
  await expect(page.locator('.st-backup-status')).toContainText('Último backup')
  await expect(page.locator('.st-backup-status')).not.toContainText(
    'Todavía no has exportado ninguno'
  )

  // Posponer: desaparece y sigue oculto tras recargar
  await page
    .getByRole('navigation', { name: 'Navegación del workspace' })
    .getByRole('link', { name: 'Inicio', exact: true })
    .click()
  await seedChanges(10)
  await expect(banner).toBeVisible()
  await banner.getByRole('button', { name: 'Más tarde' }).click()
  await expect(banner).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Tus nodos', exact: true })).toBeVisible()
  await expect(banner).toHaveCount(0)
})
