import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('Playground: snippets curl/fetch/JS, importar cURL, copiar y descargar respuesta', async ({
  page
}) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.route('https://api.ejemplo.dev/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ ok: true, origen: 'mock' })
    })
  })

  await page.goto('/app/playground')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('URL de la petición').fill('https://api.ejemplo.dev/items')
  await page.getByRole('tab', { name: 'Body', exact: true }).click()
  await page.getByLabel('Tipo de cuerpo').selectOption('json')
  await page.getByLabel('Contenido del cuerpo. Admite {{variables}}.').fill('{"a":1}')

  // Snippets
  await page.getByRole('button', { name: 'Código', exact: true }).click()
  const dialog = page.locator('dialog[open]')
  await expect(dialog.getByRole('heading', { name: 'Código de la petición' })).toBeVisible()
  await expect(dialog.locator('.pg-snippet-code')).toContainText(
    "curl -X GET 'https://api.ejemplo.dev/items'"
  )
  await dialog.getByRole('tab', { name: 'fetch' }).click()
  await expect(dialog.locator('.pg-snippet-code')).toContainText(
    'await fetch("https://api.ejemplo.dev/items"'
  )
  await dialog.getByRole('tab', { name: 'JavaScript' }).click()
  await expect(dialog.locator('.pg-snippet-code')).toContainText('async function main()')
  await dialog.getByRole('button', { name: 'Copiar código' }).click()
  await expect(page.getByText('Código copiado')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)

  // Importar cURL
  await page.getByRole('button', { name: 'Importar cURL' }).click()
  const importDialog = page.locator('dialog[open]')
  await importDialog
    .getByLabel('Importar desde cURL')
    .fill(
      `curl -X POST https://api.ejemplo.dev/crear -H 'Content-Type: application/json' -H 'X-Token: abc' -d '{"nombre":"Ana"}'`
    )
  await importDialog.getByRole('button', { name: 'Importar petición' }).click()
  await expect(page.getByText('Petición importada desde cURL')).toBeVisible()
  await expect(page.getByLabel('URL de la petición')).toHaveValue('https://api.ejemplo.dev/crear')
  await expect(page.locator('.pg-method-select')).toHaveValue('POST')

  // Enviar y copiar/descargar respuesta
  await page.getByRole('button', { name: 'Enviar', exact: true }).click()
  await expect(page.locator('.pg-status')).toContainText('200')
  await expect(page.locator('.pg-response-code')).toContainText('mock')

  await page.getByRole('button', { name: 'Copiar respuesta' }).click()
  await expect(page.getByText('Respuesta copiada')).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(JSON.parse(copied)).toEqual({ ok: true, origen: 'mock' })

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Descargar respuesta' }).click()
  ])
  expect(download.suggestedFilename()).toBe('respuesta.json')
  const path = test.info().outputPath('respuesta.json')
  await download.saveAs(path)
  expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({ ok: true, origen: 'mock' })
})
