import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('ajustes: preferencias, backup/restauración, gestión de datos, cuenta y APIs', async ({
  page
}) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  // Semilla: 1 nodo, 1 petición, 1 entorno y 1 API con 5 endpoints
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/playground')
  await page.getByLabel('Nombre de la petición').fill('Listar pedidos')
  await page.getByLabel('URL de la petición').fill('https://api.example.dev/pedidos')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(page.locator('.pg-saved-name')).toHaveText('Listar pedidos')
  await page.getByRole('button', { name: 'Variables y entornos' }).click()
  await page.getByLabel('Nuevo entorno').fill('Local')
  await page.getByRole('button', { name: 'Crear entorno' }).click()
  await page.getByRole('button', { name: 'Aplicar' }).click()

  await page.goto('/app/apis')
  await page.getByRole('button', { name: 'Generar CRUD desde nodo' }).first().click()
  await page.getByRole('button', { name: 'Generar 5 endpoints' }).click()
  await expect(page).toHaveURL(/\/app\/apis\/[0-9a-f-]+/)

  // Ajustes: secciones y métricas
  await page.goto('/app/ajustes')
  await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
  await expect(page.locator('.st-section')).toHaveCount(4)
  const metric = (label: string) =>
    page.locator('.st-metric').filter({ hasText: label }).locator('strong')
  await expect(metric('Nodos')).toHaveText('1')
  await expect(metric('Peticiones')).toHaveText('1')
  await expect(metric('Entornos')).toHaveText('1')
  await expect(metric('Endpoints')).toHaveText('5')

  // Preferencias: formato, vista y reducir animaciones
  await page.getByLabel('Formato para nodos nuevos').selectOption('toml')
  await expect(page.locator('.ui-toast').last()).toContainText('Preferencia guardada')
  await page.getByLabel('Vista inicial del editor').selectOption('code')
  await page.getByRole('checkbox', { name: /Reducir animaciones/ }).check()
  await expect(page.locator('html')).toHaveClass(/reduce-motion/)

  await page.reload()
  await expect(page.getByLabel('Formato para nodos nuevos')).toHaveValue('toml')
  await expect(page.getByLabel('Vista inicial del editor')).toHaveValue('code')
  await expect(page.getByRole('checkbox', { name: /Reducir animaciones/ })).toBeChecked()
  await expect(page.locator('html')).toHaveClass(/reduce-motion/)

  // Las preferencias se aplican al crear y abrir nodos
  await page.goto('/app?nuevo=1')
  await expect(page.locator('.ui-sheet[open]')).toBeVisible()
  await expect(page.locator('#create-node-form select')).toHaveValue('toml')
  await page.locator('.ui-sheet[open]').getByRole('button', { name: 'Cancelar' }).click()
  const nodeId = await page.evaluate(
    () => JSON.parse(localStorage.getItem('nodi:v1') ?? '{}').nodes?.[0]?.id
  )
  await page.goto(`/app/nodos/${nodeId}`)
  await page.locator('.editor-view-tabs').waitFor()
  await expect(page.getByRole('tab', { name: 'Código' })).toHaveAttribute('aria-selected', 'true')

  // Backup y restauración
  await page.goto('/app/ajustes')
  await expect(page.getByRole('button', { name: 'Exportar backup' })).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar backup' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/^nodi-backup-.*\.json$/)
  const backupPath = test.info().outputPath('nodi-backup.json')
  await download.saveAs(backupPath)
  const backup = JSON.parse(await readFile(backupPath, 'utf8')) as {
    nodes: unknown[]
    requests: unknown[]
    environments: unknown[]
    apis: Array<{ endpoints: unknown[] }>
    settings: {
      defaultFormat: string
      defaultEditorView: string
      theme: string
      reduceMotion: boolean
      language: string
      autoVersions: boolean
    }
  }
  expect(backup.nodes).toHaveLength(1)
  expect(backup.requests).toHaveLength(1)
  expect(backup.environments).toHaveLength(1)
  expect(backup.apis).toHaveLength(1)
  expect(backup.apis[0]?.endpoints).toHaveLength(5)
  expect(backup.settings).toEqual({
    defaultFormat: 'toml',
    defaultEditorView: 'code',
    theme: 'light',
    reduceMotion: true,
    language: 'es',
    autoVersions: false
  })

  // Borrar todos los datos locales
  await page.getByRole('button', { name: 'Borrar todo' }).click()
  const allDialog = page.locator('.ui-dialog[open]')
  await expect(allDialog.locator('.ui-dialog__title')).toContainText(
    '¿Borrar todos los datos locales?'
  )
  await allDialog.getByRole('button', { name: 'Borrar todos los datos' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText(
    'Todos los datos locales fueron borrados'
  )
  await expect(metric('Nodos')).toHaveText('0')
  await expect(metric('Endpoints')).toHaveText('0')
  await expect(page.getByLabel('Formato para nodos nuevos')).toHaveValue('json')
  await expect(page.getByRole('checkbox', { name: /Reducir animaciones/ })).not.toBeChecked()
  await expect(page.locator('html')).not.toHaveClass(/reduce-motion/)

  // Restaurar backup: pide confirmación con resumen y devuelve datos + preferencias
  await page.getByLabel('Restaurar backup').setInputFiles(backupPath)
  const restoreDialog = page.locator('.ui-dialog[open]')
  await expect(restoreDialog.locator('.ui-dialog__title')).toContainText('¿Restaurar este backup?')
  await expect(restoreDialog.locator('.ui-dialog__description')).toContainText(
    '1 nodo · 0 plantillas propias · 1 petición · 1 entorno · 1 API · 5 endpoints'
  )
  await restoreDialog.getByRole('button', { name: 'Restaurar backup' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Backup restaurado')
  await expect(metric('Nodos')).toHaveText('1')
  await expect(metric('Endpoints')).toHaveText('5')
  await expect(page.getByLabel('Formato para nodos nuevos')).toHaveValue('toml')
  await expect(page.getByRole('checkbox', { name: /Reducir animaciones/ })).toBeChecked()
  await expect(page.locator('html')).toHaveClass(/reduce-motion/)

  // Lista de APIs locales y credenciales honestas
  const apisSection = page.locator('.st-section').filter({ hasText: 'APIs locales y credenciales' })
  await expect(apisSection.locator('.st-api-row')).toHaveCount(1)
  await expect(apisSection).toContainText('Pedidos API')
  await expect(apisSection).toContainText('/api/d/pedidos-api')
  await expect(apisSection).toContainText('API keys')
  await expect(apisSection).toContainText('Secretos por API')

  // Cuenta: aviso honesto al intentar conectar GitHub
  const accountSection = page.locator('.st-section').filter({ hasText: 'Cuenta y sincronización' })
  await expect(accountSection).toContainText('Modo invitado')
  await expect(accountSection).toContainText('Desactivada en modo invitado')
  await accountSection.getByRole('button', { name: 'Conectar GitHub' }).click()
  await expect(page.locator('.ui-dialog[open] .ui-dialog__title')).toContainText(
    'Conectado no disponible en esta instancia'
  )
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Entendido' }).click()

  // Borrado por ámbitos
  const dataSection = page.locator('.st-section').filter({ hasText: 'Almacenamiento local' })
  await dataSection
    .locator('.st-data-row')
    .filter({ has: page.locator('strong', { hasText: /^Nodos$/ }) })
    .getByRole('button', { name: 'Borrar' })
    .click()
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Borrar nodos' }).click()
  await expect(metric('Nodos')).toHaveText('0')
  await expect(metric('Peticiones')).toHaveText('1')
  await expect(metric('APIs')).toHaveText('1')

  await dataSection
    .locator('.st-data-row')
    .filter({ has: page.locator('strong', { hasText: /^Playground$/ }) })
    .getByRole('button', { name: 'Borrar' })
    .click()
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Borrar Playground' }).click()
  await expect(metric('Peticiones')).toHaveText('0')
  await expect(metric('Entornos')).toHaveText('0')
  await expect(metric('APIs')).toHaveText('1')

  await dataSection
    .locator('.st-data-row')
    .filter({ has: page.locator('strong', { hasText: /^APIs locales$/ }) })
    .getByRole('button', { name: 'Borrar' })
    .click()
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Borrar APIs' }).click()
  await expect(metric('APIs')).toHaveText('0')
  await expect(metric('Endpoints')).toHaveText('0')

  // Restablecer preferencias
  await page.getByRole('button', { name: 'Restablecer preferencias' }).click()
  await page.locator('.ui-dialog[open]').getByRole('button', { name: 'Restablecer' }).click()
  await expect(page.getByLabel('Formato para nodos nuevos')).toHaveValue('json')
  await expect(page.getByLabel('Vista inicial del editor')).toHaveValue('tree')
  await expect(page.getByRole('checkbox', { name: /Reducir animaciones/ })).not.toBeChecked()
  await expect(page.locator('html')).not.toHaveClass(/reduce-motion/)

  expect(errors).toEqual([])
})

test('ajustes: copia de recuperación de estado corrupto', async ({ page }) => {
  await page.goto('/app/ajustes')
  await page.evaluate(() => {
    localStorage.setItem('nodi:v1', '{corrupto')
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ajustes del workspace' })).toBeVisible()
  const corruptCard = page.locator('.st-corrupt')
  await expect(corruptCard).toContainText('Copia de recuperación')
  await expect(corruptCard).toContainText('nodi:v1')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    corruptCard.getByRole('button', { name: 'Descargar copia original' }).click()
  ])
  expect(download.suggestedFilename()).toMatch(/^nodi-corrupt-.*\.json$/)
  const savedPath = test.info().outputPath('corrupt.json')
  await download.saveAs(savedPath)
  expect(await readFile(savedPath, 'utf8')).toBe('{corrupto')
  await corruptCard.getByRole('button', { name: 'Descartar copia' }).click()
  await expect(page.locator('.st-corrupt')).toHaveCount(0)
})

test('ajustes: backup cifrado con contraseña y diagnóstico exportable', async ({ page }) => {
  test.setTimeout(90_000)
  await page.goto('/app/plantillas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Usar plantilla: Pedidos' }).click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)

  await page.goto('/app/ajustes')
  await expect(page.getByRole('button', { name: 'Exportar cifrado' })).toBeVisible()

  // Diagnóstico sin contenido sensible
  const [diagDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Exportar diagnóstico' }).click()
  ])
  expect(diagDownload.suggestedFilename()).toMatch(/^nodi-diagnostico-.*\.json$/)
  const diagPath = test.info().outputPath('diagnostico.json')
  await diagDownload.saveAs(diagPath)
  const diagnostics = JSON.parse(await readFile(diagPath, 'utf8')) as {
    app: string
    encrypted: boolean
    summary: { nodes: number }
    breakdown: Record<string, number>
  }
  expect(diagnostics.app).toBe('Nodi')
  expect(diagnostics.encrypted).toBe(false)
  expect(diagnostics.summary.nodes).toBe(1)
  expect(JSON.stringify(diagnostics)).not.toContain('Pikachu')

  // Exportar cifrado: valida contraseña y descarga
  await page.getByRole('button', { name: 'Exportar cifrado' }).click()
  const exportDialog = page.locator('.ui-dialog[open]')
  await expect(exportDialog.locator('.ui-dialog__title')).toContainText(
    'Backup cifrado con contraseña'
  )
  const passwordInputs = exportDialog.locator('input[type="password"]')
  await passwordInputs.nth(0).fill('secreto-123')
  await passwordInputs.nth(1).fill('secreto-124')
  await exportDialog.getByRole('button', { name: 'Cifrar y descargar' }).click()
  await expect(exportDialog).toContainText('Las contraseñas no coinciden.')
  await passwordInputs.nth(1).fill('secreto-123')
  const [encryptedDownload] = await Promise.all([
    page.waitForEvent('download'),
    exportDialog.getByRole('button', { name: 'Cifrar y descargar' }).click()
  ])
  expect(encryptedDownload.suggestedFilename()).toMatch(/^nodi-backup-cifrado-.*\.json$/)
  const encryptedPath = test.info().outputPath('backup-cifrado.json')
  await encryptedDownload.saveAs(encryptedPath)
  const encryptedText = await readFile(encryptedPath, 'utf8')
  expect(encryptedText).toContain('nodi-backup-encrypted')
  expect(encryptedText).not.toContain('Pedidos')

  // Borrar todo y restaurar con contraseña
  await page.getByRole('button', { name: 'Borrar todo' }).click()
  await page
    .locator('.ui-dialog[open]')
    .getByRole('button', { name: 'Borrar todos los datos' })
    .click()
  await expect(
    page.locator('.st-metric').filter({ hasText: 'Nodos' }).locator('strong')
  ).toHaveText('0')
  await page.getByLabel('Restaurar backup').setInputFiles(encryptedPath)
  const restoreDialog = page.locator('.ui-dialog[open]')
  await expect(restoreDialog.locator('.ui-dialog__title')).toContainText('Backup cifrado')
  await restoreDialog.locator('input[type="password"]').fill('incorrecta')
  await restoreDialog.getByRole('button', { name: 'Descifrar' }).click()
  await expect(restoreDialog).toContainText('Contraseña incorrecta o archivo dañado.')
  await restoreDialog.locator('input[type="password"]').fill('secreto-123')
  await restoreDialog.getByRole('button', { name: 'Descifrar' }).click()
  const confirmDialog = page.locator('.ui-dialog[open]')
  await expect(confirmDialog.locator('.ui-dialog__title')).toContainText('¿Restaurar este backup?')
  await confirmDialog.getByRole('button', { name: 'Restaurar backup' }).click()
  await expect(page.locator('.ui-toast').last()).toContainText('Backup restaurado')
  await expect(
    page.locator('.st-metric').filter({ hasText: 'Nodos' }).locator('strong')
  ).toHaveText('1')
})
