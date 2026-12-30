import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/es'
import { createBackupFilename, downloadTextFile, formatBytes } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

const copy = es.app.workspace
const authCopy = es.home.authNotice

/** Diálogos globales del workspace: borrado, cuota llena y aviso de auth. */
export function WorkspaceDialogs() {
  const deleteTarget = useWorkspaceStore((state) => state.deleteTarget)
  const deleteLoading = useWorkspaceStore((state) => state.deleteLoading)
  const cancelDelete = useWorkspaceStore((state) => state.cancelDelete)
  const confirmDelete = useWorkspaceStore((state) => state.confirmDelete)
  const quota = useWorkspaceStore((state) => state.quota)
  const dismissQuota = useWorkspaceStore((state) => state.dismissQuota)
  const exportBackup = useWorkspaceStore((state) => state.exportBackup)
  const markBackupExported = useWorkspaceStore((state) => state.markBackupExported)
  const openAuthNotice = useWorkspaceStore((state) => state.openAuthNotice)
  const authNoticeOpen = useWorkspaceStore((state) => state.authNoticeOpen)
  const closeAuthNotice = useWorkspaceStore((state) => state.closeAuthNotice)
  const { toast } = useToast()
  const navigate = useNavigate()

  const handleConfirmDelete = async () => {
    const result = await confirmDelete()
    if (result.ok) {
      toast(copy.toasts.deleted, { tone: 'success' })
    } else {
      toast(copy.delete.error, { tone: 'error' })
    }
  }

  const handleExport = () => {
    const result = exportBackup()
    if (!result.ok) {
      toast(copy.quota.exportError, { tone: 'error' })
      return
    }
    const filename = createBackupFilename(new Date(), 'backup')
    const ok = downloadTextFile(filename, result.value)
    if (ok) {
      markBackupExported()
      toast(copy.quota.exported, { tone: 'success', detail: filename })
    } else toast(copy.quota.exportError, { tone: 'error' })
  }

  const handleCreateGuest = () => {
    closeAuthNotice()
    navigate('/app?nuevo=1')
  }

  return (
    <>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.delete.title}
        text={deleteTarget ? `«${deleteTarget.name}» — ${copy.delete.text}` : copy.delete.text}
        confirmLabel={copy.delete.confirm}
        cancelLabel={copy.delete.cancel}
        loading={deleteLoading}
        onConfirm={handleConfirmDelete}
        onCancel={cancelDelete}
      />

      <Dialog
        open={Boolean(quota)}
        onClose={dismissQuota}
        title={copy.quota.title}
        description={copy.quota.text}
        footer={
          <>
            <Button variant="ghost" onClick={openAuthNotice}>
              {copy.quota.connect}
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              {copy.quota.export}
            </Button>
            <Button variant="primary" onClick={dismissQuota}>
              {copy.quota.close}
            </Button>
          </>
        }
      >
        {quota ? (
          <div className="ws-quota-box">
            <span>{copy.quota.usage}</span>
            <strong>
              {formatBytes(quota.usedBytes)} /{' '}
              {quota.limitBytes ? formatBytes(quota.limitBytes) : '∞'}
            </strong>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={authNoticeOpen}
        onClose={closeAuthNotice}
        title={authCopy.title}
        description={authCopy.text}
        size="sm"
        closeLabel={authCopy.closeLabel}
        footer={
          <>
            <Button variant="ghost" onClick={closeAuthNotice}>
              {authCopy.close}
            </Button>
            <Button variant="primary" onClick={handleCreateGuest}>
              {authCopy.createGuest}
            </Button>
          </>
        }
      />
    </>
  )
}
