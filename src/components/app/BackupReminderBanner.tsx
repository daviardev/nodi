import { Download, History } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import { createBackupFilename, downloadTextFile } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace.home
const localCopy = es.app.settings.local

export function BackupReminderBanner() {
  const backup = useWorkspaceStore((state) => state.backup)
  const exportBackup = useWorkspaceStore((state) => state.exportBackup)
  const markBackupExported = useWorkspaceStore((state) => state.markBackupExported)
  const dismissBackupReminder = useWorkspaceStore((state) => state.dismissBackupReminder)
  const { toast } = useToast()

  if (!backup.reminderDue) return null

  const handleExport = () => {
    const result = exportBackup()
    if (!result.ok) {
      toast(localCopy.exportError, { tone: 'error' })
      return
    }
    const filename = createBackupFilename(new Date(), 'backup')
    const ok = downloadTextFile(filename, result.value)
    if (ok) {
      markBackupExported()
      toast(localCopy.exportDone, { tone: 'success', detail: filename })
    } else {
      toast(localCopy.exportError, { tone: 'error' })
    }
  }

  return (
    <section className="ws-card backup-reminder" aria-labelledby="backup-reminder-title">
      <span className="backup-reminder__icon" aria-hidden="true">
        <History size={18} />
      </span>
      <div className="backup-reminder__copy">
        <h2 id="backup-reminder-title">{copy.backupReminderTitle}</h2>
        <p>{copy.backupReminderText.replace('{count}', String(backup.changesSinceBackup))}</p>
      </div>
      <div className="backup-reminder__actions">
        <Button
          variant="secondary"
          size="sm"
          icon={<Download size={14} aria-hidden="true" />}
          onClick={handleExport}
        >
          {copy.backupReminderExport}
        </Button>
        <Button variant="ghost" size="sm" onClick={dismissBackupReminder}>
          {copy.backupReminderLater}
        </Button>
      </div>
    </section>
  )
}
