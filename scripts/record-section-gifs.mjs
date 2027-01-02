import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const BASE_URL = process.env.DEMO_BASE_URL ?? 'http://127.0.0.1:4321'
const OUT_DIR = 'public/gifs'

async function serverReady() {
  try {
    const response = await fetch(`${BASE_URL}/`)
    return response.ok
  } catch {
    return false
  }
}

async function ensureServer() {
  if (await serverReady()) return null
  const child = spawn(
    'pnpm',
    ['exec', 'astro', 'dev', '--ignore-lock', '--host', '127.0.0.1', '--port', '4321'],
    {
      stdio: 'ignore'
    }
  )
  const started = Date.now()
  while (Date.now() - started < 90_000) {
    if (await serverReady()) return child
    await sleep(500)
  }
  child.kill()
  throw new Error('El servidor de desarrollo no arrancó a tiempo.')
}

async function makeGif(name, frames, width = 900) {
  const resized = []
  for (const frame of frames) {
    resized.push(await sharp(frame.buffer).resize({ width }).png().toBuffer())
  }
  const gif = await sharp(resized, { join: { animated: true } })
    .gif({
      delay: frames.map((frame) => frame.delay),
      loop: 0,
      colours: 128,
      dither: 0.6,
      effort: 7
    })
    .toBuffer()
  const webp = await sharp(gif, { animated: true }).webp({ quality: 72, effort: 5 }).toBuffer()
  const file = `${OUT_DIR}/${name}.webp`
  await writeFile(file, webp)
  console.log(`${file}: ${(webp.length / 1024).toFixed(0)} kB (${frames.length} fotogramas)`)
}

async function newPage(browser) {
  const context = await browser.newContext({
    viewport: { width: 1200, height: 720 },
    reducedMotion: 'reduce',
    colorScheme: 'light'
  })
  const page = await context.newPage()
  return { context, page }
}

function recorder(page) {
  const frames = []
  return {
    frames,
    async shot(delay) {
      await sleep(180)
      frames.push({
        delay,
        buffer: await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' })
      })
    }
  }
}

async function recordEditor(browser) {
  const { context, page } = await newPage(browser)
  const { frames, shot } = recorder(page)
  try {
    await page.goto(`${BASE_URL}/app?plantilla=api_config`, { waitUntil: 'networkidle' })
    await page.locator('.ui-sheet[open]').getByLabel('Nombre del nodo').fill('api_config')
    await shot(900)
    await page
      .locator('.ui-sheet[open]')
      .getByRole('button', { name: 'Crear nodo', exact: true })
      .click()
    await page.waitForURL(/\/app\/nodos\/[0-9a-f-]+$/)
    await page.locator('.tree-view').waitFor()
    await shot(1100)
    await page.getByRole('tab', { name: 'Grafo' }).click()
    await page.locator('.gr-node').first().waitFor()
    await shot(1200)
    await page.getByRole('tab', { name: 'Código' }).click()
    await page.locator('.ct-code-editor .view-lines').waitFor({ timeout: 30_000 })
    await shot(1300)
    await page.getByRole('tab', { name: 'Árbol' }).click()
    await page.getByRole('button', { name: 'Activar tema oscuro' }).click()
    await sleep(350)
    await page.getByLabel('Buscar en el nodo').fill('api')
    await sleep(200)
    await shot(1200)
  } finally {
    await context.close()
  }
  await makeGif('demo-editor', frames)
}

async function recordPlayground(browser) {
  const { context, page } = await newPage(browser)
  await page.route('https://api.ejemplo.dev/pokemons', async (route) => {
    await route.fulfill({
      status: 200,
      headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        count: 2,
        results: [
          { id: 1, nombre: 'Pikachu', tipo: 'eléctrico' },
          { id: 2, nombre: 'Charmander', tipo: 'fuego' }
        ]
      })
    })
  })
  const { frames, shot } = recorder(page)
  try {
    await page.goto(`${BASE_URL}/app/playground`, { waitUntil: 'networkidle' })
    await page.evaluate(() => localStorage.clear())
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByLabel('Nombre de la petición').fill('Listar pokemons')
    await page.getByLabel('URL de la petición').fill('https://api.ejemplo.dev/pokemons')
    await page.getByRole('button', { name: 'Enviar', exact: true }).click()
    await page.locator('.pg-status').waitFor()
    await shot(1100)
    await page.getByRole('button', { name: 'Árbol', exact: true }).click()
    await page.locator('.pg-tree').waitFor()
    await shot(1200)
    await page.getByRole('button', { name: 'Código', exact: true }).click()
    await page.locator('dialog[open]').waitFor()
    await sleep(250)
    await shot(1200)
  } finally {
    await context.close()
  }
  await makeGif('demo-playground', frames)
}

async function recordApis(browser) {
  const { context, page } = await newPage(browser)
  const { frames, shot } = recorder(page)
  try {
    await page.goto(`${BASE_URL}/app?plantilla=pedidos`, { waitUntil: 'networkidle' })
    await page.locator('.ui-sheet[open]').getByLabel('Nombre del nodo').fill('Pedidos')
    await page
      .locator('.ui-sheet[open]')
      .getByRole('button', { name: 'Crear nodo', exact: true })
      .click()
    await page.waitForURL(/\/app\/nodos\/[0-9a-f-]+$/)
    await page.goto(`${BASE_URL}/app/apis`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
    await page.locator('.ui-sheet[open]').waitFor()
    await shot(900)
    await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
    await page.waitForURL(/\/app\/apis\/[0-9a-f-]+$/)
    await page.locator('.ap-endpoint-item').first().waitFor()
    await shot(1100)
    await page.getByRole('tab', { name: 'Probar', exact: true }).click()
    await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
    await page.locator('.ap-result').waitFor()
    await shot(1200)
    await page.getByRole('tab', { name: /Traza/ }).click()
    await shot(1200)
    await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
    await page.getByRole('button', { name: 'Mapa', exact: true }).click()
    await page.locator('.ap-flow-map').waitFor()
    await shot(1200)
  } finally {
    await context.close()
  }
  await makeGif('demo-apis', frames)
}

async function recordTemplates(browser) {
  const { context, page } = await newPage(browser)
  const { frames, shot } = recorder(page)
  try {
    await page.goto(`${BASE_URL}/app/plantillas`, { waitUntil: 'networkidle' })
    await page.evaluate(() => localStorage.clear())
    await page.reload({ waitUntil: 'networkidle' })
    await page.locator('.ws-template-grid').first().waitFor()
    await shot(1100)
    await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
    await page.waitForURL(/\/app\/nodos\/[0-9a-f-]+$/)
    await page.locator('.tree-view').waitFor()
    await shot(1100)
    await page.getByRole('tab', { name: 'Tabla' }).click()
    await page.locator('.ct-table').waitFor()
    await shot(1200)
  } finally {
    await context.close()
  }
  await makeGif('demo-templates', frames)
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const server = await ensureServer()
  const browser = await chromium.launch()
  try {
    await recordEditor(browser)
    await recordPlayground(browser)
    await recordApis(browser)
    await recordTemplates(browser)
  } finally {
    await browser.close()
    server?.kill()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
