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

test('recorrido por /app: guía ampliada, progreso, FAQ, glosario y nuevas demos', async ({
  page
}) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  const tour = page.locator('#recorrido')
  await tour.scrollIntoViewIfNeeded()
  await expect(tour.locator('.lp-tour-meta li')).toHaveCount(4)

  // Información ampliada en la primera pestaña
  const home = tour.locator('[data-tour-panel="home"]')
  await expect(home.locator('.lp-tour-highlights li')).toHaveCount(6)
  await expect(home.locator('.lp-tour-usecases li')).toHaveCount(6)
  await expect(home.locator('.lp-tour-steps li')).toHaveCount(4)
  await expect(home.locator('.lp-tour-step-result').first()).toContainText('Resultado:')
  await expect(home.locator('.lp-tour-faq details')).toHaveCount(3)
  await home.locator('.lp-tour-faq details').first().locator('summary').click()
  await expect(home.locator('.lp-tour-faq details').first().locator('p')).toContainText('nodi:v1')
  await expect(home.locator('.lp-tour-connect')).toHaveCount(3)

  // Progreso y paginador
  await expect(tour.locator('[data-tour-progress-text]')).toHaveText('1 de 8 apartados explorados')
  await expect(tour.locator('[data-tour-current]')).toHaveText('Apartado 1 de 8: Inicio')
  await tour.locator('[data-tour-next]').click()
  await expect(tour.locator('[data-tour-panel="nodes"]')).toBeVisible()
  await expect(tour.locator('[data-tour-progress-text]')).toHaveText('2 de 8 apartados explorados')
  await expect(tour.locator('[data-tour-current]')).toHaveText('Apartado 2 de 8: Nodos')
  await tour.locator('[data-tour-prev]').click()
  await expect(home).toBeVisible()
  await expect(tour.locator('[data-tour-progress-text]')).toHaveText('2 de 8 apartados explorados')
  await expect(tour.locator('[data-tour-tab="nodes"]')).toHaveAttribute('data-visited', 'true')

  // Glosario
  const glossary = tour.locator('.lp-tour-glossary')
  await glossary.locator('summary').click()
  await expect(glossary.locator('dt')).toHaveCount(6)
  await expect(glossary).toContainText('Árbol canónico')

  // Inicio: plantilla elegida y recordatorio de backup
  await home.locator('[data-home-template]').selectOption('inventario')
  await home.getByRole('button', { name: 'Crear nodo de ejemplo' }).click()
  await expect(home.locator('[data-home-feedback]')).toContainText('Nodo «inventario» creado')
  await expect(home.locator('[data-home-changes]')).toContainText('9 cambios')
  await home.getByRole('button', { name: 'Exportar backup' }).click()
  await expect(home.locator('[data-home-changes]')).toContainText('10 cambios')

  // Nodos: seleccionar todos, importar, borrar y deshacer
  await tour.locator('[data-tour-tab="nodes"]').click()
  const nodes = tour.locator('[data-tour-panel="nodes"]')
  await nodes.locator('[data-nodes-select-all]').check()
  await expect(nodes.locator('[data-nodes-selected]')).toContainText('7 seleccionados')
  await nodes.getByRole('button', { name: 'Simular importar archivo' }).click()
  await expect(nodes.locator('[data-node-row]:visible')).toHaveCount(8)
  await expect(nodes.locator('[data-nodes-feedback]')).toContainText('importado_demo.json')
  await nodes.locator('[data-nodes-select-all]').click()
  await nodes.locator('[data-nodes-select-all]').click()
  await nodes.locator('[data-node-row]:visible [data-node-check]').first().check()
  await nodes.getByRole('button', { name: 'Borrar selección' }).click()
  await expect(nodes.locator('[data-node-row]:visible')).toHaveCount(7)
  await expect(nodes.locator('[data-nodes-feedback]')).toContainText('1 nodos borrados')
  await nodes.getByRole('button', { name: 'Deshacer borrado' }).click()
  await expect(nodes.locator('[data-node-row]:visible')).toHaveCount(8)
  await expect(nodes.locator('[data-nodes-feedback]')).toContainText('Borrado deshecho')

  // Editor: nombre y formatos sincronizados, eliminar fila
  await tour.locator('[data-tour-tab="editor"]').click()
  const editor = tour.locator('[data-tour-panel="editor"]')
  await editor.locator('[data-editor-name]').fill('mi_api')
  await editor.locator('[data-editor-format]').selectOption('toml')
  await editor.getByRole('button', { name: 'Código', exact: true }).click()
  await expect(editor.locator('[data-editor-code]')).toContainText('name = "mi_api"')
  await expect(editor.locator('[data-editor-code]')).toContainText(
    'endpoints = ["/users", "/posts"]'
  )
  await editor.locator('[data-editor-format]').selectOption('csv')
  await expect(editor.locator('[data-editor-warning]')).toBeVisible()
  await editor.locator('[data-editor-format]').selectOption('xml')
  await expect(editor.locator('[data-editor-code]')).toContainText('<mi_api>')
  await editor.locator('[data-editor-format]').selectOption('json')
  await editor.getByRole('button', { name: 'Grafo', exact: true }).click()
  await expect(editor.locator('[data-graph-name]')).toHaveText('mi_api')
  await editor.getByRole('button', { name: 'Tabla', exact: true }).click()
  await editor.getByRole('button', { name: 'Añadir fila' }).click()
  await expect(editor.locator('.lp-tour-table-row')).toHaveCount(3)
  await editor.locator('[data-editor-remove]').first().click()
  await expect(editor.locator('.lp-tour-table-row')).toHaveCount(2)
  await expect(editor.locator('[data-editor-feedback]')).toContainText('Fila eliminada')

  // Plantillas: búsqueda y gestión de propias
  await tour.locator('[data-tour-tab="templates"]').click()
  const templates = tour.locator('[data-tour-panel="templates"]')
  await templates.locator('[data-template-search]').fill('Ajustes')
  await expect(templates.locator('[data-template-card]:visible')).toHaveCount(1)
  await templates.locator('[data-template-search]').fill('no-existe')
  await expect(templates.locator('[data-template-empty]')).toBeVisible()
  await templates.locator('[data-template-search]').fill('')
  await templates.getByRole('button', { name: 'Mis plantillas' }).click()
  await expect(templates.locator('[data-custom-card]')).toHaveCount(2)
  await templates.getByRole('button', { name: 'Duplicar' }).click()
  await expect(templates.locator('[data-custom-card]')).toHaveCount(3)
  await expect(templates.locator('[data-custom-feedback]')).toContainText('(copia)')
  await templates.getByRole('button', { name: 'Eliminar', exact: true }).click()
  await expect(templates.locator('[data-custom-card]')).toHaveCount(2)
  await expect(templates.locator('[data-custom-feedback]')).toContainText('eliminada')

  // Playground: variables, historial y guardar
  await tour.locator('[data-tour-tab="playground"]').click()
  const playground = tour.locator('[data-tour-panel="playground"]')
  await playground.locator('.lp-tour-env summary').click()
  await playground.locator('[data-pg-base]').fill('https://api.otro.dev')
  await playground.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(playground.locator('[data-pg-output]')).toContainText(
    'https://api.otro.dev/pokemons'
  )
  await expect(playground.locator('[data-pg-history] li')).toHaveCount(1)
  await expect(playground.locator('[data-pg-history]')).toContainText('api.otro.dev')
  await playground.getByRole('button', { name: 'Guardar petición' }).click()
  await expect(playground.locator('[data-pg-feedback]')).toContainText('guardada')
  await playground.getByRole('button', { name: 'Crear pedido' }).click()
  await playground.locator('[data-pg-base]').fill('https://api.ejemplo.dev')
  await playground.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(playground.locator('[data-pg-status]')).toHaveText('201 Created')
  await expect(playground.locator('[data-pg-history] li')).toHaveCount(2)

  // APIs: reproducir traza y copiar URL local
  await tour.locator('[data-tour-tab="apis"]').click()
  const apis = tour.locator('[data-tour-panel="apis"]')
  await apis.getByRole('button', { name: 'Copiar URL local' }).click()
  await expect(apis.locator('[data-api-feedback]')).toContainText('/api/d/pedidos-api/pedidos')
  await apis.getByRole('button', { name: 'Reproducir traza' }).click()
  await expect(apis.locator('[data-api-trace] li:visible')).toHaveCount(2, { timeout: 5000 })
  await expect(apis.locator('[data-api-play]')).toHaveText('Reproducir traza')

  // Ajustes: preferencias por defecto y acciones extra
  await tour.locator('[data-tour-tab="settings"]').click()
  const settings = tour.locator('[data-tour-panel="settings"]')
  await settings.locator('[data-settings-format]').selectOption('toml')
  await settings.locator('[data-settings-view]').selectOption('code')
  await settings.getByLabel('Reducir animaciones').check()
  await expect(settings.locator('[data-settings-summary]')).toContainText('Formato TOML')
  await expect(settings.locator('[data-settings-summary]')).toContainText('Código')
  await expect(settings.locator('[data-settings-summary]')).toContainText('reducidas')
  await settings.getByRole('button', { name: 'Borrar historial de versiones' }).click()
  await expect(settings.locator('[data-settings-feedback]')).toContainText(
    'Historial de versiones borrado'
  )
  await settings.getByRole('button', { name: 'Borrar datos locales' }).click()
  await expect(settings.locator('[data-settings-feedback]')).toContainText('Datos locales borrados')
  await settings.getByRole('button', { name: 'English', exact: true }).click()
  await expect(settings.locator('[data-settings-summary]')).toContainText('Format TOML')
  await expect(settings.locator('[data-settings-summary]')).toContainText('Code')

  // GitHub: rama, mensaje de commit, diff y conflicto
  await tour.locator('[data-tour-tab="github"]').click()
  const github = tour.locator('[data-tour-panel="github"]')
  await github.getByRole('button', { name: 'config/settings.toml' }).click()
  await expect(github.locator('[data-github-diff-file]')).toHaveText('config/settings.toml')
  await expect(github.locator('[data-github-message]')).toHaveValue(
    'Update config/settings.toml from Nodi'
  )
  await github.locator('[data-github-branch]').selectOption('develop')
  await expect(github.locator('[data-github-diff-branch]')).toHaveText('develop')
  await github.locator('[data-github-message]').fill('Ajustar timeout de la API')
  await github.getByRole('button', { name: 'Simular commit y push' }).click()
  await expect(github.locator('[data-github-feedback]')).toContainText('Commit 9f3a1c2 en develop')
  await expect(github.locator('[data-github-feedback]')).toContainText('Ajustar timeout de la API')
  await github.getByRole('button', { name: 'Simular conflicto remoto' }).click()
  await expect(github.locator('[data-github-feedback]')).toContainText('Conflicto')
  await expect(github.locator('[data-github-feedback]')).toHaveClass(/is-warning/)

  expect(errors).toEqual([])
})
