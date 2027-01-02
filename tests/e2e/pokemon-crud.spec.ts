import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

const networkTestsEnabled = process.env.RUN_NETWORK_TESTS === '1' || !process.env.CI

const POKEMON_NODE_DATA = [
  { id: 1, nombre: 'Pikachu', tipo: 'eléctrico' },
  { id: 2, nombre: 'Charmander', tipo: 'fuego' }
]

async function clearWorkspace(page: Page) {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
}

async function createPokemonNode(page: Page) {
  await page.goto('/app?nuevo=1')
  const sheet = page.locator('.ui-sheet[open]')
  await expect(sheet).toBeVisible()
  await sheet.getByLabel('Nombre del nodo').fill('Pokemones')
  await sheet.getByRole('button', { name: 'Crear nodo', exact: true }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await page.getByRole('button', { name: 'Pegar', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await dialog.getByLabel('Pegar contenido').fill(JSON.stringify(POKEMON_NODE_DATA))
  await dialog.getByRole('button', { name: 'Reemplazar árbol' }).click()
  await expect(page.getByText('Contenido pegado en el nodo')).toBeVisible()
  await expect(page.locator('.editor-save').first()).toContainText('Guardado', { timeout: 8000 })
}

async function send(page: Page, url: string, method = 'GET') {
  await page.getByLabel('URL de la petición').fill(url)
  await page.getByLabel('Método HTTP').selectOption(method)
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
}

test.describe('PokéAPI real en el Playground', () => {
  test.setTimeout(120_000)

  test('lista con params, árbol, guardar, extraer variable y convertir en nodo', async ({
    page
  }) => {
    test.skip(!networkTestsEnabled, 'Requiere red externa (RUN_NETWORK_TESTS=1)')
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await clearWorkspace(page)
    await page.goto('/app/playground')
    await expect(page.getByRole('heading', { name: 'Playground', exact: true })).toBeVisible()

    await page.getByLabel('Nombre de la petición').fill('PokéAPI lista')
    await page.getByLabel('URL de la petición').fill('https://pokeapi.co/api/v2/pokemon')
    await page.getByRole('tab', { name: 'Params', exact: true }).click()
    await page.getByRole('button', { name: 'Añadir fila' }).first().click()
    await page.getByLabel(/^Clave Params 1$/).fill('limit')
    await page.getByLabel(/^Valor Params 1$/).fill('5')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()

    await expect(page.locator('.pg-status')).toContainText('200', { timeout: 30_000 })
    await expect(page.locator('.pg-response-code')).toContainText('bulbasaur')
    await expect(page.locator('.pg-response-code')).toContainText('charmander')

    await page.getByRole('button', { name: 'Árbol', exact: true }).click()
    await expect(page.locator('.pg-tree')).toContainText('results')
    await expect(page.locator('.pg-tree')).toContainText('bulbasaur')

    await page.getByLabel('Variable', { exact: true }).fill('primerPokemon')
    await page.getByLabel('Ruta JSON').fill('results[0].name')
    await page.getByRole('button', { name: 'Guardar variable' }).click()
    await expect(page.locator('.ui-island')).toContainText('Variable guardada: primerPokemon')

    await page.getByRole('button', { name: 'Guardar', exact: true }).click()
    await expect(page.locator('.pg-saved-name').first()).toHaveText('PokéAPI lista')

    await page.getByRole('button', { name: 'Convertir en nodo' }).click()
    await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
    await expect(page.locator('#editor-node-name')).toHaveValue('respuesta_pokeapi_co_1')
    await expect(page.locator('.tree-view')).toContainText('results')
    const saved = await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}') as {
        nodes?: Array<{ name: string; data: { count?: number; results?: unknown[] } }>
      }
      return state.nodes?.[0]
    })
    expect(saved?.name).toBe('respuesta_pokeapi_co_1')
    expect(saved?.data.count).toBe(1351)
    expect(saved?.data.results).toHaveLength(5)
    expect(errors).toEqual([])
  })

  test('detalle de especie, error 404 y respuesta grande truncada', async ({ page }) => {
    await clearWorkspace(page)
    await page.goto('/app/playground')

    await page
      .getByLabel('URL de la petición')
      .fill('https://pokeapi.co/api/v2/pokemon-species/pikachu')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await expect(page.locator('.pg-status')).toContainText('200', { timeout: 30_000 })
    await expect(page.locator('.pg-response-code')).toContainText('pikachu')

    await page.getByLabel('Variable', { exact: true }).fill('colorPikachu')
    await page.getByLabel('Ruta JSON').fill('color.name')
    await page.getByRole('button', { name: 'Guardar variable' }).click()
    await expect(page.locator('.ui-island')).toContainText('Variable guardada: colorPikachu')

    await page.getByRole('button', { name: 'Variables y entornos' }).click()
    const vars = page.locator('dialog[open]')
    await expect(vars.getByLabel(/^Valor Variables de sesión 1$/)).toHaveValue('yellow')
    await vars.getByRole('button', { name: 'Cancelar', exact: true }).click()

    await send(page, 'https://pokeapi.co/api/v2/pokemon/no-existe-nodi-xyz')
    await expect(page.locator('.pg-status')).toContainText('404', { timeout: 30_000 })
    await expect(page.locator('.pg-response-card')).toContainText('Not Found')

    await send(page, 'https://pokeapi.co/api/v2/pokemon/pikachu')
    await expect(page.locator('.pg-status')).toContainText('200', { timeout: 30_000 })
    await expect(page.locator('.pg-response')).toContainText('Respuesta truncada')
    await expect(page.getByRole('button', { name: 'Convertir en nodo' })).toBeDisabled()
  })
})

test('mini-API CRUD local: generar, persistir y probar todas las operaciones', async ({ page }) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await clearWorkspace(page)
  await createPokemonNode(page)

  await page.goto('/app/apis')
  await expect(page.getByRole('heading', { name: 'APIs', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  const crudSheet = page.locator('.ui-sheet[open]')
  await expect(crudSheet).toBeVisible()
  await crudSheet.getByLabel('Nodo', { exact: true }).selectOption({ label: 'Pokemones · JSON' })
  await expect(crudSheet.getByLabel('Nombre de la API', { exact: true })).toHaveValue(
    'Pokemones API'
  )
  await expect(crudSheet.getByLabel('Slug', { exact: true })).toHaveValue('pokemones-api')
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+$/)
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)

  // Persiste tras recargar
  await page.reload()
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(5)
  await expect(page.getByLabel('Nombre de la API')).toHaveValue('Pokemones API')

  // Exportar servidor standalone Node
  const [serverDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Servidor Node' }).click()
  ])
  expect(serverDownload.suggestedFilename()).toBe('pokemones-api-server.mjs')
  const serverFile = test.info().outputPath('server.mjs')
  await serverDownload.saveAs(serverFile)
  const serverText = await readFile(serverFile, 'utf8')
  expect(serverText).toContain('Servidor standalone')
  expect(serverText).toContain('NODI_DATA_FILE')

  // Probar en el editor (con traza)
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  await expect(page.locator('.ap-result-body')).toContainText('Pikachu')
  await page.getByRole('tab', { name: /Traza/ }).click()
  await expect(page.locator('.ap-trace-item')).toHaveCount(2)
  await expect(page.locator('.ap-trace')).toContainText('Listar Pokemones')

  // Reproducir la traza paso a paso
  await page.getByRole('button', { name: 'Reproducir', exact: true }).click()
  await expect(page.locator('.ap-trace-item.is-current')).toHaveCount(1)

  // Vista Mapa del flujo
  await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
  await page.getByRole('button', { name: 'Mapa', exact: true }).click()
  await expect(page.locator('.ap-flow-map')).toContainText('Listar Pokemones')
  await page.getByRole('button', { name: 'Canvas', exact: true }).click()
  const canvasNodes = page.locator('.ap-canvas-node')
  await expect(canvasNodes).toHaveCount(2)
  const beforeBox = await canvasNodes.first().boundingBox()
  const handle = canvasNodes.first().locator('.ap-canvas-drag')
  const handleBox = await handle.boundingBox()
  if (handleBox) {
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(
      handleBox.x + handleBox.width / 2 + 70,
      handleBox.y + handleBox.height / 2 + 30,
      { steps: 4 }
    )
    await page.mouse.up()
  }
  await expect
    .poll(async () => (await canvasNodes.first().boundingBox())?.x ?? 0)
    .toBeGreaterThan((beforeBox?.x ?? 0) + 20)
  await canvasNodes.first().focus()
  const beforeKeyboard = await canvasNodes.first().boundingBox()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => (await canvasNodes.first().boundingBox())?.x ?? 0)
    .toBeGreaterThan((beforeKeyboard?.x ?? 0) + 5)
  await canvasNodes.nth(1).click()
  await expect(page.locator('.ap-canvas-editor')).toContainText('Editar paso seleccionado')
  await expect(page.locator('.ap-canvas-editor input').first()).not.toHaveValue('')
  await page.getByRole('button', { name: 'Pila', exact: true }).click()

  // Desde el editor al Playground
  await page.getByRole('button', { name: 'Probar en Playground' }).click()
  await expect(page).toHaveURL(/\/app\/playground/)
  const urlInput = page.getByLabel('URL de la petición')
  await expect(urlInput).toHaveValue('/api/d/pokemones-api/pokemones')
  await page.getByRole('tab', { name: /APIs \(5\)/ }).click()
  await expect(page.locator('.pg-local-api')).toContainText('Pokemones API')
  await expect(page.locator('.pg-local-endpoint')).toHaveCount(5)

  // GET lista
  await page.getByRole('button', { name: 'GET Listar Pokemones' }).click()
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('Pikachu')
  await expect(page.locator('.pg-response-card')).toContainText('Charmander')
  await expect(page.locator('.pg-local-banner')).toContainText('sandbox')

  // GET por id
  await page.getByRole('button', { name: 'GET Obtener Pokemones' }).click()
  await expect(urlInput).toHaveValue('/api/d/pokemones-api/pokemones/1')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('Pikachu')

  // GET inexistente -> 404
  await send(page, '/api/d/pokemones-api/pokemones/999')
  await expect(page.locator('.pg-status')).toContainText('404')
  await expect(page.locator('.pg-response-card')).toContainText('not_found')

  // GET id inválido -> 400
  await send(page, '/api/d/pokemones-api/pokemones/abc')
  await expect(page.locator('.pg-status')).toContainText('400')
  await expect(page.locator('.pg-response-card')).toContainText('invalid_input')

  // POST crear
  await page.getByRole('button', { name: 'POST Crear Pokemones' }).click()
  await expect(page.getByLabel('Método HTTP')).toHaveValue('POST')
  await expect(urlInput).toHaveValue('/api/d/pokemones-api/pokemones')
  await page
    .getByRole('tablist', { name: 'Configuración de la petición' })
    .getByRole('tab', { name: 'Body', exact: true })
    .click()
  const bodyInput = page.getByLabel('Contenido del cuerpo. Admite {{variables}}.')
  await bodyInput.fill('{"nombre":"Bulbasaur","tipo":"planta"}')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('201')
  await expect(page.locator('.pg-response-card')).toContainText('Bulbasaur')
  await expect(page.locator('.pg-response-card')).toContainText('"id":')

  // POST con tipo inválido -> 400
  await bodyInput.fill('{"nombre":123,"tipo":"planta"}')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('400')
  await expect(page.locator('.pg-response-card')).toContainText('invalid_input')

  // PUT actualizar
  await page.getByRole('button', { name: 'PUT Actualizar Pokemones' }).click()
  await expect(urlInput).toHaveValue('/api/d/pokemones-api/pokemones/1')
  await page
    .getByRole('tablist', { name: 'Configuración de la petición' })
    .getByRole('tab', { name: 'Body', exact: true })
    .click()
  await bodyInput.fill('{"nombre":"Raichu","tipo":"eléctrico"}')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-card')).toContainText('Raichu')
  await expect(page.locator('.pg-response-card')).toContainText('"id": 1')

  // PUT inexistente -> 404
  await send(page, '/api/d/pokemones-api/pokemones/999', 'PUT')
  await page
    .getByRole('tablist', { name: 'Configuración de la petición' })
    .getByRole('tab', { name: 'Body', exact: true })
    .click()
  await bodyInput.fill('{"nombre":"Nadie","tipo":"fantasma"}')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('404')
  await expect(page.locator('.pg-response-card')).toContainText('not_found')

  // DELETE
  await page.getByRole('button', { name: 'DELETE Eliminar Pokemones' }).click()
  await expect(page.getByLabel('Método HTTP')).toHaveValue('DELETE')
  await expect(urlInput).toHaveValue('/api/d/pokemones-api/pokemones/1')
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('204')
  await expect(page.locator('.pg-response-card')).toContainText('"deleted": true')

  // DELETE inexistente -> 404
  await send(page, '/api/d/pokemones-api/pokemones/999', 'DELETE')
  await expect(page.locator('.pg-status')).toContainText('404')
  await expect(page.locator('.pg-response-card')).toContainText('not_found')

  // Método no definido -> 405 y ruta desconocida -> 404
  await send(page, '/api/d/pokemones-api/pokemones', 'PATCH')
  await expect(page.locator('.pg-status')).toContainText('405')
  await expect(page.locator('.pg-response-card')).toContainText('method_not_allowed')

  await send(page, '/api/d/pokemones-api/no-existe', 'GET')
  await expect(page.locator('.pg-status')).toContainText('404')

  // Sandbox: el nodo local no se modifica
  const sandbox = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('nodi:v1') ?? '{}') as {
      nodes?: Array<{ data: Array<{ nombre: string }> }>
      apis?: unknown[]
    }
    return { nodes: state.nodes, apis: state.apis?.length }
  })
  expect(sandbox.apis).toBe(1)
  expect(sandbox.nodes?.[0]?.data).toEqual(POKEMON_NODE_DATA)
  expect(errors).toEqual([])
})
