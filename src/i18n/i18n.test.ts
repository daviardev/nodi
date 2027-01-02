import { afterEach, describe, expect, it } from 'vitest'
import { applyLanguage, getLanguage, resetLanguageForTests } from './index'
import { es } from './es'

afterEach(() => {
  resetLanguageForTests()
})

describe('i18n del workspace', () => {
  it('cambia los textos en inglés manteniendo las referencias y vuelve al español', async () => {
    const editorTree = es.app.editor.tree
    const nav = es.app.nav
    await applyLanguage('en')
    expect(getLanguage()).toBe('en')
    expect(nav.home).toBe('Home')
    expect(es.app.workspace.home.title).toBe('Your nodes')
    expect(editorTree.valueLabel).toBe('Value')
    // Las secciones públicas permanecen en español.
    expect(es.site.license).toBe('MIT')
    expect(es.common.loading).toBe('Loading…')

    await applyLanguage('es')
    expect(getLanguage()).toBe('es')
    expect(nav.home).toBe('Inicio')
    expect(es.app.workspace.home.title).toBe('Tus nodos')
    expect(es.app.editor.tree.valueLabel).toBe('Valor')
  })

  it('no hace nada si el idioma ya está activo', async () => {
    const before = es.app.settings.title
    await applyLanguage('es')
    expect(es.app.settings.title).toBe(before)
    expect(getLanguage()).toBe('es')
  })
})
