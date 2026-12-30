import { describe, expect, it } from 'vitest'
import { initialIslandState, islandReducer, type IslandNotice } from './island-machine'

const notice = (id: string): IslandNotice => ({
  id,
  message: `Aviso ${id}`,
  tone: 'success',
  durationMs: 3600
})

describe('máquina de estados de la isla dinámica', () => {
  it('empieza oculta y pasa a visible al mostrar un aviso', () => {
    const shown = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    expect(shown).toEqual({ phase: 'visible', notice: notice('1') })
  })

  it('un aviso nuevo reemplaza al actual y reinicia el estado visible', () => {
    const first = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    const second = islandReducer(first, { type: 'show', notice: notice('2') })
    expect(second.phase).toBe('visible')
    expect(second.notice?.id).toBe('2')
  })

  it('dismiss pasa a leaving y exit vuelve a idle oculto', () => {
    const visible = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    const leaving = islandReducer(visible, { type: 'dismiss', id: '1' })
    expect(leaving.phase).toBe('leaving')
    expect(leaving.notice?.id).toBe('1')
    const hidden = islandReducer(leaving, { type: 'exit' })
    expect(hidden).toEqual(initialIslandState)
  })

  it('ignora dismiss de un aviso que no es el activo o en estado idle', () => {
    const visible = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    expect(islandReducer(visible, { type: 'dismiss', id: 'otro' })).toBe(visible)
    expect(islandReducer(initialIslandState, { type: 'dismiss' })).toBe(initialIslandState)
    const leaving = islandReducer(visible, { type: 'dismiss' })
    expect(islandReducer(leaving, { type: 'exit' }).phase).toBe('idle')
    expect(islandReducer(visible, { type: 'exit' })).toBe(visible)
  })

  it('un aviso nuevo durante la salida vuelve a visible', () => {
    const visible = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    const leaving = islandReducer(visible, { type: 'dismiss' })
    const replaced = islandReducer(leaving, { type: 'show', notice: notice('2') })
    expect(replaced.phase).toBe('visible')
    expect(replaced.notice?.id).toBe('2')
  })

  it('clear oculta la isla desde cualquier estado', () => {
    const visible = islandReducer(initialIslandState, { type: 'show', notice: notice('1') })
    expect(islandReducer(visible, { type: 'clear' })).toEqual(initialIslandState)
    const leaving = islandReducer(visible, { type: 'dismiss' })
    expect(islandReducer(leaving, { type: 'clear' })).toEqual(initialIslandState)
  })
})
