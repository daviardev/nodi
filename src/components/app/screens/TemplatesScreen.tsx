import { useEffect, useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import type { CustomTemplate } from '@/domain/node/templates'
import { createTemplateExport, parseTemplateExport } from '@/domain/node/template-export'
import { es } from '@/i18n/app-es'
import { localizeMessage } from '@/i18n/translate'
import { downloadTextFile } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'
import { EditTemplateDialog } from '../EditTemplateDialog'
import { TemplateGallery } from '../TemplateGallery'

const copy = es.app.workspace.templates

export function TemplatesScreen() {
  const init = useWorkspaceStore((state) => state.init)
  const customTemplates = useWorkspaceStore((state) => state.customTemplates)
  const deleteCustomTemplate = useWorkspaceStore((state) => state.deleteCustomTemplate)
  const duplicateCustomTemplate = useWorkspaceStore((state) => state.duplicateCustomTemplate)
  const importCustomTemplate = useWorkspaceStore((state) => state.importCustomTemplate)
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [deleteTarget, setDeleteTarget] = useState<CustomTemplate | null>(null)
  const [editTarget, setEditTarget] = useState<CustomTemplate | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    void init()
  }, [init])

  const handleDuplicate = async (template: CustomTemplate) => {
    const result = await duplicateCustomTemplate(template.id)
    if (result.ok) {
      toast(copy.duplicated, { tone: 'success' })
    } else if (result.code === 'quota_exceeded') {
      toast(copy.saveQuota, { tone: 'error' })
    } else {
      toast(copy.saveError, { tone: 'error' })
    }
  }

  const handleExport = (template: CustomTemplate) => {
    const ok = downloadTextFile(
      `${template.id}.nodi-template.json`,
      JSON.stringify(createTemplateExport(template), null, 2),
      'application/json'
    )
    toast(ok ? copy.exportedTemplate : copy.exportTemplateError, {
      tone: ok ? 'success' : 'error',
      detail: template.name
    })
  }

  const handleImportFile = async (file: File) => {
    const parsed = parseTemplateExport(await file.text())
    if (!parsed.ok) {
      toast(`${copy.importTemplateError} ${localizeMessage(parsed.error)}`, { tone: 'error' })
      return
    }
    const result = await importCustomTemplate(parsed.value)
    if (result.ok) {
      toast(copy.importedTemplate, { tone: 'success', detail: result.value.name })
    } else if (result.code === 'quota_exceeded') {
      toast(copy.saveQuota, { tone: 'error' })
    } else {
      toast(copy.saveError, { tone: 'error' })
    }
  }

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
          <div className="ws-section-actions">
            <span className="ws-toolbar-count">
              {customTemplates.length}{' '}
              {customTemplates.length === 1 ? copy.customCountOne : copy.customCount}
            </span>
            <Button
              variant="secondary"
              size="sm"
              icon={<Upload size={14} aria-hidden="true" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {copy.importTemplate}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label={copy.importTemplateAria}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void handleImportFile(file)
              }}
            />
          </div>
        </div>
        {customTemplates.length === 0 ? (
          <p className="ws-muted">{copy.customEmpty}</p>
        ) : (
          <TemplateGallery
            templates={customTemplates}
            custom
            onEdit={(template) => setEditTarget(template)}
            onDuplicate={(template) => void handleDuplicate(template)}
            onDelete={(template) => setDeleteTarget(template)}
            onExport={handleExport}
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

      <EditTemplateDialog template={editTarget} onClose={() => setEditTarget(null)} />
    </div>
  )
}
