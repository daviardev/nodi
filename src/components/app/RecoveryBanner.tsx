import { AlertTriangle, Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import { createBackupFilename, downloadTextFile } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace.recovery

export function RecoveryBanner() {
  const corrupt = useWorkspaceStore((state) => state.corrupt)
  const dismissCorruptBackup = useWorkspaceStore((state) => state.dismissCorruptBackup)
  const { toast } = useToast()

  if (!corrupt) return null

  const download = () => {
    const ok = downloadTextFile(createBackupFilename(new Date(), 'corrupto'), corrupt.raw)
    if (ok) toast(copy.downloaded, { tone: 'success' })
  }

  const dismiss = () => {
    dismissCorruptBackup()
    toast(copy.dismissed, { tone: 'info' })
  }

  return (
    <section className="ws-recovery" role="status" aria-labelledby="ws-recovery-title">
      <span className="ws-recovery-icon" aria-hidden="true">
        <AlertTriangle size={18} />
      </span>
      <div className="ws-recovery-text">
        <strong id="ws-recovery-title">{copy.title}</strong>
        <p>{copy.text}</p>
      </div>
      <div className="ws-recovery-actions">
        <Button
          size="sm"
          variant="secondary"
          onClick={download}
          icon={<Download size={14} aria-hidden="true" />}
        >
          {copy.download}
        </Button>
        <Button size="sm" variant="ghost" onClick={dismiss}>
          {copy.dismiss}
        </Button>
      </div>
    </section>
  )
}
