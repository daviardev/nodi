import { afterEach, describe, expect, it } from 'vitest'
import { applyLanguage, resetLanguageForTests } from './index'
import { localizeMessage, localizeWarning } from './translate'

afterEach(() => resetLanguageForTests())

describe('traducción de errores de dominio al inglés', () => {
  it('traduce mensajes exactos, compuestos y con parámetros', async () => {
    await applyLanguage('en')
    expect(localizeMessage('El CSV está vacío.')).toBe('The CSV is empty.')
    expect(localizeMessage('No se pudo leer el JSON: Unexpected token')).toBe(
      'Could not read JSON: Unexpected token'
    )
    expect(localizeMessage('No existe el nodo «pedidos».')).toBe('Node "pedidos" does not exist.')
    expect(localizeMessage('El flujo superó el tiempo máximo de 10000 ms.')).toBe(
      'The flow exceeded the maximum time of 10000 ms.'
    )
    expect(localizeMessage('Premio no encontrado')).toBe('Premio not found')
    expect(localizeMessage('Entrada no válida.')).toBe('Invalid input.')
    expect(localizeMessage('transform.filter necesita un arreglo en array.')).toBe(
      'transform.filter needs an array in array.'
    )
    expect(localizeMessage('Algo raro sin traducir')).toBe('Algo raro sin traducir')
    expect(localizeMessage('')).toBe('')
  })

  it('traduce avisos por código y respeta el español activo', async () => {
    expect(localizeWarning({ code: 'celda_json', message: 'x' })).toBe('x')
    await applyLanguage('en')
    expect(localizeWarning({ code: 'celda_json', message: 'x' })).toBe(
      'Cells with objects or lists are stored as JSON.'
    )
    expect(localizeWarning({ code: 'otro', message: 'El CSV está vacío.' })).toBe(
      'The CSV is empty.'
    )
    await applyLanguage('es')
    expect(localizeMessage('El CSV está vacío.')).toBe('El CSV está vacío.')
  })
})
