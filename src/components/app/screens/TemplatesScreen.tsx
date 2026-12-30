import { useEffect, useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import type { CustomTemplate } from '@/domain/node/templates'
import { es } from '@/i18n/es'
import { useWorkspaceStore } from '@/stores/workspace'
import { TemplateGallery } from '../TemplateGallery'

const copy = es.app.workspace.templates

export function TemplatesScreen() {
  const init = useWorkspaceStore((state) => state.init)
  const customTemplates = useWorkspaceStore((state) => state.customTemplates)
  const deleteCustomTemplate = useWorkspaceStore((state) => state.deleteCustomTemplate)
  const { toast } = useToast()
  const [deleteTarget, setDeleteTarget] = useState<CustomTemplate | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const result = await deleteCustomTemplate(deleteTarget.id)
    setDeleting(false)
    if (result.ok) {
      toast(copy.deleted, { tone: 'success' })
      setDeleteTarget(null)
    } else {
      toast(copy.deleteError, { tone: 'error' })
    }
  }

  return (
    <div className="ws-page">
      <header className="ws-page-head">
        <div>
          <span className="ws-whisper">{es.app.screens.templates.whisper}</span>
          <h1>{copy.title}</h1>
          <p>{copy.subtitle}</p>
        </div>
      </header>

      <section aria-labelledby="ws-custom-templates-title">
        <div className="ws-section-head">
          <h2 id="ws-custom-templates-title">{copy.customTitle}</h2>
          <span className="ws-toolbar-count">
            {customTemplates.length}{' '}
            {customTemplates.length === 1 ? copy.customCountOne : copy.customCount}
          </span>
        </div>
        {customTemplates.length === 0 ? (
          <p className="ws-muted">{copy.customEmpty}</p>
        ) : (
          <TemplateGallery
            templates={customTemplates}
            custom
            onDelete={(template) => setDeleteTarget(template)}
          />
        )}
      </section>

      <section aria-labelledby="ws-builtin-templates-title">
        <div className="ws-section-head">
          <h2 id="ws-builtin-templates-title">{copy.builtInTitle}</h2>
        </div>
        <TemplateGallery />
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={copy.deleteTitle}
        text={deleteTarget ? `«${deleteTarget.name}» — ${copy.deleteText}` : copy.deleteText}
        confirmLabel={copy.deleteConfirm}
        cancelLabel={copy.deleteCancel}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
