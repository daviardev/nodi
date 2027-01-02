import { describe, expect, it } from 'vitest'
import { BACKUP_REMINDER_THRESHOLD, type StorageLike } from '@/storage'
import { LocalStorageAdapter } from '@/storage/local'

class MemoryStorage implements StorageLike {
  map = new Map<string, string>()
  getItem(key: string): string | null {
    return this.map.get(key) ?? null
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value)
  }
  removeItem(key: string): void {
    this.map.delete(key)
  }
}

function makeAdapter(options: { now?: () => Date } = {}) {
  const storage = new MemoryStorage()
  let tick = 0
  const adapter = new LocalStorageAdapter({
    storage,
    now: options.now ?? (() => new Date(Date.UTC(2026, 11, 29, 12, 0, tick++))),
    newId: () => `00000000-0000-4000-8000-${String(tick++).padStart(12, '0')}`
  })
  return { adapter, storage }
}

async function addNodes(adapter: LocalStorageAdapter, count: number) {
  for (let index = 0; index < count; index += 1) {
    await adapter.createNode({ name: `nodo ${index}`, format: 'json', data: {} })
  }
}

describe('recordatorio de backup', () => {
  it('cuenta solo cambios en datos y avisa al llegar al umbral', async () => {
    const { adapter } = makeAdapter()
    expect(adapter.getBackupStatus()).toEqual({
      changesSinceBackup: 0,
      lastBackupAt: null,
      reminderDue: false,
      threshold: BACKUP_REMINDER_THRESHOLD
    })

    await addNodes(adapter, BACKUP_REMINDER_THRESHOLD - 1)
    expect(adapter.getBackupStatus().changesSinceBackup).toBe(BACKUP_REMINDER_THRESHOLD - 1)
    expect(adapter.getBackupStatus().reminderDue).toBe(false)

    await adapter.updateSettings({ reduceMotion: true })
    expect(adapter.getBackupStatus().changesSinceBackup).toBe(BACKUP_REMINDER_THRESHOLD - 1)

    await addNodes(adapter, 1)
    const due = adapter.getBackupStatus()
    expect(due.changesSinceBackup).toBe(BACKUP_REMINDER_THRESHOLD)
    expect(due.reminderDue).toBe(true)
  })

  it('marca el backup exportado, reinicia el contador y guarda la fecha', () => {
    const { adapter } = makeAdapter({ now: () => new Date('2026-12-29T10:00:00.000Z') })
    return (async () => {
      await addNodes(adapter, 2)
      adapter.markBackupExported()
      const status = adapter.getBackupStatus()
      expect(status.changesSinceBackup).toBe(0)
      expect(status.lastBackupAt).toBe('2026-12-29T10:00:00.000Z')
      expect(status.reminderDue).toBe(false)
    })()
  })

  it('pospone el recordatorio otros 10 cambios al descartarlo', async () => {
    const { adapter } = makeAdapter()
    await addNodes(adapter, BACKUP_REMINDER_THRESHOLD)
    expect(adapter.getBackupStatus().reminderDue).toBe(true)
    adapter.dismissBackupReminder()
    expect(adapter.getBackupStatus().reminderDue).toBe(false)
    expect(adapter.getBackupStatus().changesSinceBackup).toBe(BACKUP_REMINDER_THRESHOLD)

    await addNodes(adapter, BACKUP_REMINDER_THRESHOLD - 1)
    expect(adapter.getBackupStatus().reminderDue).toBe(false)
    await addNodes(adapter, 1)
    expect(adapter.getBackupStatus().reminderDue).toBe(true)
  })

  it('el contador persiste entre recargas y se reinicia al restaurar o borrar todo', async () => {
    const { adapter, storage } = makeAdapter()
    await addNodes(adapter, 3)
    const backup = adapter.exportBackup()
    const reloaded = new LocalStorageAdapter({ storage })
    expect(reloaded.getBackupStatus().changesSinceBackup).toBe(3)

    await addNodes(reloaded, 8)
    expect(reloaded.getBackupStatus().reminderDue).toBe(true)
    await reloaded.restoreBackup(backup)
    expect(reloaded.getBackupStatus().changesSinceBackup).toBe(0)
    expect(reloaded.getBackupStatus().reminderDue).toBe(false)

    await addNodes(reloaded, BACKUP_REMINDER_THRESHOLD)
    await reloaded.clearData('all')
    expect(reloaded.getBackupStatus().changesSinceBackup).toBe(0)
    expect(reloaded.getBackupStatus().lastBackupAt).toBeNull()
  })

  it('migra estados antiguos sin campos de backup', async () => {
    const { adapter, storage } = makeAdapter()
    await addNodes(adapter, 1)
    const raw = JSON.parse(storage.getItem('nodi:v1') as string) as Record<string, unknown>
    delete raw.changesSinceBackup
    delete raw.lastBackupAt
    delete raw.backupReminderDismissedAt
    storage.setItem('nodi:v1', JSON.stringify(raw))
    const reloaded = new LocalStorageAdapter({ storage })
    expect(reloaded.getBackupStatus().changesSinceBackup).toBe(0)
    expect(reloaded.getBackupStatus().lastBackupAt).toBeNull()
  })
})
