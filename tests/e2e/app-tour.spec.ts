import { expect, test } from '@playwright/test'

test('recorrido por /app: pestañas, teclado y demos interactivas', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  const tour = page.locator('#recorrido')
  await tour.scrollIntoViewIfNeeded()
  await expect(tour.getByRole('heading', { name: /Cada apartado del workspace/ })).toBeVisible()
  await expect(tour.getByRole('tab')).toHaveCount(8)

  // Inicio
  const home = tour.locator('[data-tour-panel="home"]')
  await expect(home).toBeVisible()
  await expect(home.locator('[data-home-used]')).toHaveText('1,2')
  await home.getByRole('button', { name: 'Crear nodo de ejemplo' }).click()
  await expect(home.locator('.lp-tour-home-item')).toHaveCount(1)
  await expect(home.locator('[data-home-feedback]')).toContainText('Nodo «pedidos» creado')
  await expect(home.locator('[data-home-used]')).toHaveText('1,8')
  for (let index = 0; index < 9; index += 1) {
    await home.getByRole('button', { name: 'Crear nodo de ejemplo' }).click()
  }
  await expect(home.locator('[data-home-feedback]')).toContainText('5 MB completos')
  await home.getByRole('button', { name: 'Exportar backup' }).click()
  await expect(home.locator('[data-home-feedback]')).toContainText('Backup exportado')
  await home.getByRole('button', { name: 'Reiniciar demo' }).click()
  await expect(home.locator('.lp-tour-home-item')).toHaveCount(0)
  await expect(home.locator('[data-home-feedback]')).toContainText('Demo reiniciada')

  // Navegación con teclado entre pestañas y atajo de salto
  const tabs = tour.getByRole('tab')
  await tabs.nth(0).focus()
  await page.keyboard.press('ArrowDown')
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(tour.locator('[data-tour-panel="nodes"]')).toBeVisible()

  // Nodos: búsqueda, filtro y exportación
  const nodes = tour.locator('[data-tour-panel="nodes"]')
  await nodes.locator('[data-nodes-search]').fill('settings')
  await expect(nodes.locator('[data-node-row]:visible')).toHaveCount(1)
  await nodes.locator('[data-nodes-search]').fill('')
  await nodes.getByRole('button', { name: 'CSV', exact: true }).click()
  await expect(nodes.locator('[data-node-row]:visible')).toHaveCount(2)
  await nodes.locator('[data-node-row]:visible [data-node-check]').first().check()
  await expect(nodes.locator('[data-nodes-selected]')).toContainText('1 seleccionados')
  await nodes.getByRole('button', { name: 'Exportar selección' }).click()
  await expect(nodes.locator('[data-nodes-feedback]')).toContainText('1 nodos exportados')
  await nodes.getByRole('button', { name: 'Todos', exact: true }).click()
  await nodes.locator('[data-nodes-search]').fill('no-existe')
  await expect(nodes.locator('[data-nodes-empty]')).toBeVisible()

  // Editor: sincronía Árbol → Código / Grafo y Tabla
  await tabs.nth(2).click()
  const editor = tour.locator('[data-tour-panel="editor"]')
  await expect(editor).toBeVisible()
  await editor.locator('[data-editor-host]').fill('api.nodi.dev')
  await editor.locator('[data-editor-port]').fill('9000')
  await editor.locator('[data-editor-ssl]').uncheck()
  await editor.getByRole('button', { name: 'Código', exact: true }).click()
  await expect(editor.locator('[data-editor-code]')).toContainText('"host": "api.nodi.dev"')
  await expect(editor.locator('[data-editor-code]')).toContainText('"port": 9000')
  await expect(editor.locator('[data-editor-code]')).toContainText('"ssl": false')
  await editor.getByRole('button', { name: 'Grafo', exact: true }).click()
  await expect(editor.locator('[data-graph-host]')).toHaveText('api.nodi.dev')
  await expect(editor.locator('[data-graph-port]')).toHaveText('9000')
  await expect(editor.locator('[data-graph-ssl]')).toHaveText('false')
  await editor.getByRole('button', { name: 'Tabla', exact: true }).click()
  await expect(editor.locator('.lp-tour-table-row')).toHaveCount(2)
  await editor.getByRole('button', { name: 'Añadir fila' }).click()
  await expect(editor.locator('.lp-tour-table-row')).toHaveCount(3)
  await expect(editor.locator('[data-editor-feedback]')).toContainText('Fila añadida')
  await editor.getByRole('button', { name: 'Código', exact: true }).click()
  await expect(editor.locator('[data-editor-code]')).toContainText('/nuevo')
  await editor.getByRole('button', { name: 'Grafo', exact: true }).click()
  await expect(editor.locator('[data-graph-endpoints]')).toHaveText('3')

  // Plantillas
  await tabs.nth(3).click()
  const templates = tour.locator('[data-tour-panel="templates"]')
  await expect(templates.locator('[data-template-preview="pedidos"]')).toBeVisible()
  await templates.locator('[data-template-card="settings"]').click()
  await expect(templates.locator('[data-template-preview="settings"]')).toBeVisible()
  await expect(templates.locator('[data-template-cta]')).toHaveAttribute(
    'href',
    '/app?plantilla=settings'
  )
  await expect(templates.locator('[data-template-cta]')).toContainText('Usar Ajustes TOML')
  await templates.getByRole('button', { name: 'Mis plantillas' }).click()
  await expect(templates.locator('[data-template-pane="custom"]')).toContainText('Mi presupuesto')

  // Playground
  await tabs.nth(4).click()
  const playground = tour.locator('[data-tour-panel="playground"]')
  await playground.getByRole('button', { name: 'Mi API local' }).click()
  await playground.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(playground.locator('[data-pg-status]')).toHaveText('200 OK')
  await expect(playground.locator('[data-pg-output]')).toContainText('sandbox local')
  await expect(playground.locator('[data-pg-local]')).toBeVisible()
  await playground.getByRole('button', { name: 'Pedido inexistente' }).click()
  await playground.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(playground.locator('[data-pg-status]')).toHaveText('404 Not Found')
  await expect(playground.locator('[data-pg-output]')).toContainText('not_found')
  await playground.getByRole('button', { name: 'Convertir en nodo' }).click()
  await expect(playground.locator('[data-pg-feedback]')).toContainText('respuesta_demo_1')

  // APIs
  await tabs.nth(5).click()
  const apis = tour.locator('[data-tour-panel="apis"]')
  await expect(apis.locator('[data-api-status]')).toHaveText('200 OK')
  await expect(apis.locator('[data-api-trace] li')).toHaveCount(2)
  await apis.getByRole('button', { name: 'GET /pedidos/999' }).click()
  await expect(apis.locator('[data-api-status]')).toHaveText('404 Not Found')
  await expect(apis.locator('[data-api-output]')).toContainText('not_found')
  await apis.getByRole('button', { name: 'POST /pedidos' }).click()
  await expect(apis.locator('[data-api-status]')).toHaveText('201 Created')
  await expect(apis.locator('[data-api-flow]')).toContainText('data.create')

  // Ajustes
  await tabs.nth(6).click()
  const settings = tour.locator('[data-tour-panel="settings"]')
  await settings.getByRole('button', { name: 'Oscuro', exact: true }).click()
  await expect(settings.locator('[data-settings-preview]')).toHaveClass(/is-dark/)
  await settings.getByRole('button', { name: 'English', exact: true }).click()
  await expect(settings.locator('[data-settings-preview]')).toContainText('Preferences')
  await expect(settings.locator('[data-settings-preview]')).toContainText('Encrypted backup')
  await settings.getByRole('button', { name: 'Exportar backup cifrado' }).click()
  await expect(settings.locator('[data-settings-feedback]')).toContainText('nodi-backup')

  // GitHub
  await tabs.nth(7).click()
  const github = tour.locator('[data-tour-panel="github"]')
  await github.getByRole('button', { name: 'config/settings.toml' }).click()
  await expect(github.locator('[data-github-preview]')).toContainText('[app]')
  await github.getByRole('button', { name: 'Abrir como nodo' }).click()
  await expect(github.locator('[data-github-feedback]')).toContainText('Nodo «settings» listo')
  await github.getByRole('button', { name: 'Simular commit y push' }).click()
  await expect(github.locator('[data-github-feedback]')).toContainText('Commit 9f3a1c2')

  expect(errors).toEqual([])
})
