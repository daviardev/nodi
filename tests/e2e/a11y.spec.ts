import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const pages: Array<{ path: string; ready: string; scheme?: 'light' | 'dark' }> = [
  { path: '/', ready: '.lp-demo-card' },
  { path: '/plantillas', ready: '.pub-templates-grid' },
  { path: '/open-source', ready: '#licencia' },
  { path: '/docs/', ready: '.sl-markdown-content', scheme: 'light' },
  { path: '/docs/apis/', ready: '.sl-markdown-content', scheme: 'dark' },
  { path: '/app', ready: '.ws-page' },
  { path: '/app/plantillas', ready: '.ws-template-grid' },
  { path: '/app/apis', ready: '.ws-page' },
  { path: '/app/ajustes', ready: '.st-section' },
  { path: '/app/playground', ready: '.pg-builder' }
]

test('páginas clave sin violaciones críticas o serias de accesibilidad (axe WCAG AA)', async ({
  page
}) => {
  test.setTimeout(120_000)
  const failures: Array<{
    page: string
    id: string
    impact: string | null | undefined
    nodes: Array<{ target: string; summary: string }>
  }> = []
  for (const entry of pages) {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: entry.scheme ?? 'light' })
    await page.goto(entry.path)
    await page.locator(entry.ready).first().waitFor()
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts?.ready)
    await page.waitForTimeout(120)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const violation of results.violations) {
      if (violation.impact !== 'critical' && violation.impact !== 'serious') continue
      failures.push({
        page: entry.path,
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => ({
          target: node.target.join(' '),
          summary: node.failureSummary ?? node.html
        }))
      })
    }
  }
  expect(failures).toEqual([])
})

test('tema oscuro del workspace sin violaciones críticas o serias (axe WCAG AA)', async ({
  page
}) => {
  await page.goto('/app')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('.ws-page').first().waitFor()
  await page.getByRole('button', { name: 'Activar tema oscuro' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForTimeout(150)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const serious = results.violations
    .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    .map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => node.target) }))
  expect(serious).toEqual([])

  await page.goto('/app/ajustes')
  await page.locator('.st-section').first().waitFor()
  await page.waitForTimeout(150)
  const settingsResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  const settingsSerious = settingsResults.violations
    .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
    .map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => node.target) }))
  expect(settingsSerious).toEqual([])
})

test('editor, isla dinámica y recordatorio de backup sin violaciones críticas o serias (axe)', async ({
  page
}) => {
  test.setTimeout(120_000)
  const collect = async (label: string) => {
    await page.waitForTimeout(150)
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const serious = results.violations
      .filter((violation) => violation.impact === 'critical' || violation.impact === 'serious')
      .map((violation) => ({
        page: label,
        id: violation.id,
        nodes: violation.nodes.map((node) => node.target.join(' '))
      }))
    expect(serious, label).toEqual([])
  }

  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.goto('/app?plantilla=pedidos')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('.ui-sheet[open]').getByLabel('Nombre del nodo').fill('Axe')
  await page
    .locator('.ui-sheet[open]')
    .getByRole('button', { name: 'Crear nodo', exact: true })
    .click()
  await expect(page).toHaveURL(/\/app\/nodos\/[0-9a-f-]+$/)
  await page.locator('.tree-view').waitFor()
  await page.waitForLoadState('networkidle')
  await collect('editor-árbol')

  await page.getByRole('tab', { name: 'Grafo' }).click()
  await page.locator('.gr-node').first().waitFor()
  await collect('editor-grafo')

  await page.getByRole('button', { name: 'Historial', exact: true }).click()
  await page.locator('dialog[open]').waitFor()
  await collect('editor-historial')
  await page.keyboard.press('Escape')

  await page.goto('/app/ajustes')
  await page.locator('.st-section').first().waitFor()
  await page.evaluate(() => {
    const raw = localStorage.getItem('nodi:v1')
    if (!raw) return
    const state = JSON.parse(raw) as Record<string, unknown>
    state.changesSinceBackup = 10
    state.backupReminderDismissedAt = null
    localStorage.setItem('nodi:v1', JSON.stringify(state))
  })
  await page.goto('/app')
  await page.locator('.backup-reminder').waitFor()
  await collect('inicio-backup-reminder')

  await page.goto('/app/ajustes')
  await page.locator('.st-toggle-row input[type="checkbox"]').first().check()
  await page.locator('.ui-island').waitFor()
  await collect('ajustes-isla-dinamica')
})
