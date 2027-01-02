import { describe, expect, it } from 'vitest'
import { customTemplateSchema } from '@/domain/node/templates-schema'
import {
  LocalStorageAdapter,
  createEmptyLocalState,
  migrateLocalState,
  type StorageLike
} from './local'
import { LOCAL_STORAGE_LIMIT_BYTES } from './quota'

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>()
  throwOnSet: unknown = null

  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null
  }

  setItem(key: string, value: string): void {
    if (this.throwOnSet) throw this.throwOnSet
    this.map.set(key, value)
  }

  removeItem(key: string): void {
    this.map.delete(key)
  }
}

const UUID_1 = '11111111-1111-4111-8111-111111111111'
const UUID_2 = '22222222-2222-4222-8222-222222222222'

function makeAdapter(storage = new MemoryStorage(), extra: { limitBytes?: number } = {}) {
  let tick = 0
  let idIndex = 0
  const ids = [UUID_1, UUID_2]
  const adapter = new LocalStorageAdapter({
    storage,
    newId: () => ids[idIndex++] ?? UUID_2,
    now: () => new Date(Date.UTC(2026, 11, 29, 10, 0, tick++)),
    ...extra
  })
  return { adapter, storage }
}

describe('plantillas personalizadas en nodi:v1', () => {
  it('migra estados sin plantillas y las inicializa vacías', () => {
    const result = migrateLocalState({ version: 1, nodes: [] })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.state.templates).toEqual([])
    expect(createEmptyLocalState().templates).toEqual([])
  })

  it('crea una plantilla desde un nodo, la persiste y sobrevive a recarga', async () => {
    const storage = new MemoryStorage()
    const { adapter } = makeAdapter(storage)
    const data = { nombre: 'Receta', pasos: ['mezclar', 'hornear'] }
    const template = await adapter.createCustomTemplate({
      name: '  Receta base  ',
      description: '  Estructura de recetas  ',
      format: 'json',
      data
    })

    expect(template.id).toBe('custom_11111111111141118111111111111111')
    expect(customTemplateSchema.safeParse(template).success).toBe(true)
    expect(template.category).toBe('personal')
    expect(template.name).toBe('Receta base')
    expect(template.description).toBe('Estructura de recetas')
    expect(template.format).toBe('json')
    expect(template.data).toEqual(data)
    expect(template.createdAt).toBe('2026-12-29T10:00:00.000Z')
    expect(template.updatedAt).toBe(template.createdAt)

    // Es una copia: mutar el resultado no altera el almacén.
    ;(template.data as Record<string, unknown[]>).pasos?.push('otro')
    const stored = JSON.parse(storage.getItem('nodi:v1') ?? '{}')
    expect(stored.templates).toHaveLength(1)
    expect(stored.templates[0].data.pasos).toEqual(['mezclar', 'hornear'])

    const reloaded = new LocalStorageAdapter({ storage })
    expect(await reloaded.listCustomTemplates()).toEqual([
      {
        ...template,
        data
      }
    ])
  })

  it('usa una descripción por defecto y ordena por fecha de actualización', async () => {
    const storage = new MemoryStorage()
    let tick = 0
    const adapter = new LocalStorageAdapter({
      storage,
      newId: () => `00000000-0000-4000-8000-00000000000${tick + 1}`,
      now: () => new Date(Date.UTC(2026, 11, 29, 10, 0, tick++))
    })
    const first = await adapter.createCustomTemplate({ name: 'Primera', format: 'json', data: {} })
    const second = await adapter.createCustomTemplate({ name: 'Segunda', format: 'csv', data: [] })
    expect(first.description).toBe('Plantilla personalizada creada desde un nodo.')
    expect(first.id).not.toBe(second.id)
    const list = await adapter.listCustomTemplates()
    expect(list.map((item) => item.name)).toEqual(['Segunda', 'Primera'])
  })

  it('rechaza plantillas inválidas y datos no válidos', async () => {
    const { adapter } = makeAdapter()
    await expect(
      adapter.createCustomTemplate({ name: '   ', format: 'json', data: {} })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(
      adapter.createCustomTemplate({ name: 'x'.repeat(81), format: 'json', data: {} })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(
      adapter.createCustomTemplate({
        name: 'Larga',
        description: 'x'.repeat(201),
        format: 'json',
        data: {}
      })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    await expect(
      adapter.createCustomTemplate({
        name: 'Ciclo',
        format: 'json',
        data: { bad: Number.NaN }
      })
    ).rejects.toMatchObject({ code: 'invalid_input' })
    expect(await adapter.listCustomTemplates()).toEqual([])
  })

  it('actualiza nombre y descripción validando y conservando id, formato y datos', async () => {
    const { adapter } = makeAdapter()
    const created = await adapter.createCustomTemplate({
      name: 'Original',
      description: 'Descripción original',
      format: 'json',
      data: { a: 1 }
    })
    const updated = await adapter.updateCustomTemplate(created.id, {
      name: '  Editada  ',
      description: '  Nueva descripción  '
    })
    expect(updated).toMatchObject({
      id: created.id,
      name: 'Editada',
      description: 'Nueva descripción',
      format: 'json',
      data: { a: 1 },
      createdAt: created.createdAt
    })
    expect(updated.updatedAt).not.toBe(created.updatedAt)
    await expect(adapter.updateCustomTemplate(created.id, { name: '   ' })).rejects.toMatchObject({
      code: 'invalid_input'
    })
    await expect(adapter.updateCustomTemplate('no-existe', { name: 'X' })).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })

  it('elimina plantillas y devuelve node_not_found si no existe', async () => {
    const { adapter } = makeAdapter()
    const template = await adapter.createCustomTemplate({
      name: 'Borrar',
      format: 'json',
      data: {}
    })
    await adapter.deleteCustomTemplate(template.id)
    expect(await adapter.listCustomTemplates()).toEqual([])
    await expect(adapter.deleteCustomTemplate(template.id)).rejects.toMatchObject({
      code: 'node_not_found'
    })
  })

  it('respeta la cuota sin dejar escrituras parciales', async () => {
    const { adapter } = makeAdapter(new MemoryStorage(), { limitBytes: 300 })
    await expect(
      adapter.createCustomTemplate({
        name: 'Grande',
        format: 'json',
        data: { texto: 'x'.repeat(300) }
      })
    ).rejects.toMatchObject({ code: 'quota_exceeded' })
    expect(await adapter.listCustomTemplates()).toEqual([])
  })

  it('cuenta las plantillas en el backup exportado', async () => {
    const { adapter } = makeAdapter()
    const template = await adapter.createCustomTemplate({
      name: 'Backup',
      format: 'toml',
      data: { a: 1 }
    })
    const backup = JSON.parse(adapter.exportBackup())
    expect(backup.templates).toEqual([template])
    expect(LOCAL_STORAGE_LIMIT_BYTES).toBeGreaterThan(0)
  })
})
