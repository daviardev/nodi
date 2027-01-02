import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const BASE_URL = process.env.DEMO_BASE_URL ?? 'http://127.0.0.1:4321'
const OUTPUT = 'docs/screenshots/demo.gif'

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
      stdio: 'ignore',
      detached: false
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

async function main() {
  const server = await ensureServer()
  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: 1200, height: 720 },
    reducedMotion: 'reduce',
    colorScheme: 'light'
  })
  const page = await context.newPage()
  const frames = []

  const shot = async (delay) => {
    await sleep(220)
    const buffer = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' })
    frames.push({ buffer, delay })
  }

  try {
    // 1. Landing con el hero
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await shot(1200)

    // 2. Demo interactiva del hero
    await page.locator('[data-demo-node="api-config"]').first().click()
    await page.locator('#demo-dialog').waitFor({ state: 'visible' })
    await sleep(250)
    await shot(1100)
    await page.keyboard.press('Escape')

    // 3. Hoja de creación con plantilla
    await page.goto(`${BASE_URL}/app?plantilla=api_config`, { waitUntil: 'networkidle' })
    await page.getByLabel('Nombre del nodo').fill('api_config')
    await shot(1000)
    await page.locator('.ui-sheet').getByRole('button', { name: 'Crear nodo', exact: true }).click()
    await page.waitForURL(/\/app\/nodos\/[0-9a-f-]+$/)

    // 4. Editor: vista Árbol
    await page.locator('.tree-view').waitFor()
    await shot(1200)

    // 5. Editor: vista Grafo
    await page.getByRole('tab', { name: 'Grafo' }).click()
    await page.locator('.gr-node').first().waitFor()
    await shot(1200)

    // 6. Editor: vista Código (Monaco)
    await page.getByRole('tab', { name: 'Código' }).click()
    await page.locator('.ct-code-editor .view-lines').waitFor({ timeout: 30_000 })
    await shot(1200)

    // 7. Editor en tema oscuro
    await page.getByRole('tab', { name: 'Árbol' }).click()
    await page.getByRole('button', { name: 'Activar tema oscuro' }).click()
    await sleep(300)
    await shot(1200)
    await page.getByRole('button', { name: 'Activar tema claro' }).click()

    // 8. Playground
    await page.goto(`${BASE_URL}/app/playground`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Playground', exact: true }).waitFor()
    await page.getByLabel('Nombre de la petición').fill('Mis pedidos')
    await page.getByLabel('URL de la petición').fill('https://api.ejemplo.dev/pedidos')
    await shot(1100)

    // 9. Constructor de APIs: nueva API
    await page.goto(`${BASE_URL}/app/apis`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Nueva API', exact: true }).first().click()
    const newApiDialog = page.locator('dialog[open]').filter({ hasText: 'Nueva API' })
    await newApiDialog.waitFor()
    await newApiDialog.getByLabel('Nombre', { exact: true }).fill('Pedidos API')
    await shot(1000)
    await page.keyboard.press('Escape')

    // 10. Ajustes
    await page.goto(`${BASE_URL}/app/ajustes`, { waitUntil: 'networkidle' })
    await page.getByRole('heading', { name: 'Ajustes del workspace' }).waitFor()
    await shot(1100)

    // 11. Inicio con el nodo reciente
    await page.goto(`${BASE_URL}/app`, { waitUntil: 'networkidle' })
    await page.getByText('api_config').first().waitFor()
    await shot(1200)
  } finally {
    await browser.close()
    server?.kill()
  }

  const resized = []
  for (const frame of frames) {
    resized.push(await sharp(frame.buffer).resize({ width: 900 }).png().toBuffer())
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
  const { writeFile, stat } = await import('node:fs/promises')
  await writeFile(OUTPUT, gif)
  const info = await stat(OUTPUT)
  console.log(
    `Demo GIF generada: ${OUTPUT} (${(info.size / 1024).toFixed(0)} kB, ${frames.length} fotogramas)`
  )
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
