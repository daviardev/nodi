import { test, expect } from '@playwright/test'

test('bucles en flujos: crear un bucle, recorrer un arreglo en el cuerpo y ver el resultado', async ({
  page
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/app/apis')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await page.getByRole('button', { name: 'Nueva API', exact: true }).first().click()
  await page.getByLabel('Nombre', { exact: true }).fill('Bucle API')
  await page.getByRole('button', { name: 'Crear API' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+$/)

  await page.getByRole('button', { name: 'Añadir endpoint' }).click()
  await page.getByLabel('Nombre', { exact: true }).fill('Recorrer')
  await page.getByLabel('Ruta', { exact: true }).fill('/recorrer')
  await page.getByRole('button', { name: 'Crear endpoint' }).click()
  await expect(page.locator('.ap-endpoint-item')).toHaveCount(1)

  await page.getByRole('tab', { name: 'Flujo', exact: true }).click()
  // Añadir un paso loop antes del response
  await page.getByRole('button', { name: '+ Añadir paso' }).first().click()
  await expect(page.locator('.ui-dialog[open]')).toBeVisible()
  await page.getByRole('button', { name: /Bucle por elemento/ }).click()
  await expect(page.locator('.ap-step')).toHaveCount(2)

  const loopStep = page.locator('.ap-step').first()
  await loopStep.getByLabel('Elementos (expresión a arreglo)').fill('{{request.body.items}}')
  await expect(loopStep.locator('.ap-branch--loop')).toBeVisible()

  // Añadir un transform.set dentro del cuerpo del bucle
  await loopStep.locator('.ap-branch--loop').getByRole('button', { name: 'Añadir paso' }).click()
  await expect(page.locator('.ui-dialog[open]')).toBeVisible()
  await page
    .getByRole('button', { name: /Construir objeto/ })
    .first()
    .click()
  await expect(loopStep.locator('.ap-step')).toHaveCount(1)
  const innerStep = loopStep.locator('.ap-step').first()
  await innerStep.getByRole('button', { name: 'Mostrar u ocultar configuración' }).click()
  await innerStep.getByLabel('Mapa (JSON)').fill('{"valor":"{{loop.item}}","pos":"{{loop.index}}"}')

  // El response devuelve la salida del bucle (arreglo de resultados)
  const responseStep = page.locator('.ap-step').filter({ hasText: 'Respuesta' }).last()
  await responseStep.getByLabel('Body (JSON o texto)').fill('{{steps.bucle.output}}')
  await expect(page.locator('.ap-validation--ok')).toContainText('Flujo válido')

  await page.getByRole('button', { name: 'Guardar endpoint' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Cambios guardados')

  // Probar en local con un body de ejemplo
  await page.getByRole('tab', { name: 'Probar', exact: true }).click()
  await page.getByLabel('Body (JSON)').fill('{"items":["a","b","c"]}')
  await page.getByRole('button', { name: 'Ejecutar', exact: true }).click()
  await expect(page.locator('.ap-result-meta')).toContainText('Estado: 200')
  const body = await page.locator('.ap-result-body').innerText()
  expect(JSON.parse(body)).toEqual([
    { valor: 'a', pos: 0 },
    { valor: 'b', pos: 1 },
    { valor: 'c', pos: 2 }
  ])

  // La traza incluye el bucle y sus pasos internos
  await page.getByRole('tab', { name: /Traza/ }).click()
  await expect(page.locator('.ap-trace')).toContainText('Bucle por elemento')
  await expect(page.locator('.ap-trace')).toContainText('Construir objeto')

  expect(errors).toEqual([])
})
