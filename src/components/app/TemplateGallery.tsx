import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Copy, Download, LayoutTemplate, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { useToast } from '@/components/ui/Toast'
import { BUILT_IN_TEMPLATES, type CustomTemplate, type NodeTemplate } from '@/domain/node/templates'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'

interface TemplateGalleryProps {
  limit?: number
  templates?: readonly NodeTemplate[]
  custom?: boolean
  onEdit?: (template: CustomTemplate) => void
  onDuplicate?: (template: CustomTemplate) => void
  onDelete?: (template: CustomTemplate) => void
  onExport?: (template: CustomTemplate) => void
}

const copy = es.app.workspace

export function TemplateGallery({
  limit,
  templates,
  custom,
  onEdit,
  onDuplicate,
  onDelete,
  onExport
}: TemplateGalleryProps) {
  const createFromTemplate = useWorkspaceStore((state) => state.createFromTemplate)
  const { toast } = useToast()
  const navigate = useNavigate()
  const [usingId, setUsingId] = useState<string | null>(null)
  const list = templates ?? BUILT_IN_TEMPLATES
  const visible = limit ? list.slice(0, limit) : list

  const handleUse = async (templateId: string) => {
    if (usingId) return
    setUsingId(templateId)
    const result = await createFromTemplate(templateId)
    setUsingId(null)
    if (result.ok) {
      toast(copy.toasts.created, { tone: 'success' })
      navigate(`/app/nodos/${result.value.id}`)
    } else if (result.code === 'quota_exceeded') {
      toast(copy.create.quotaError, { tone: 'error' })
    } else {
      toast(copy.create.genericError, { tone: 'error' })
    }
  }

  if (visible.length === 0) {
    return <p className="ws-muted">{copy.templates.empty}</p>
  }

  return (
    <div className="ws-template-grid">
      {visible.map((template) => (
        <article key={template.id} className="ws-template-card">
          <div className="ws-template-top">
            <span className="ws-format-pill" data-format={template.format}>
              <span className="ws-format-dot" aria-hidden="true" />
              {es.common.formats[template.format]}
            </span>
            <span className="ws-template-category">
              <LayoutTemplate size={12} aria-hidden="true" />
              {copy.templates.categories[template.category]}
            </span>
          </div>
          <h3 className="ws-template-name">{template.name}</h3>
          <p className="ws-template-desc">{template.description}</p>
          <div className="ws-template-foot">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleUse(template.id)}
              loading={usingId === template.id}
              disabled={usingId !== null && usingId !== template.id}
              aria-label={`${copy.templates.use}: ${template.name}`}
            >
              {usingId === template.id ? copy.templates.using : copy.templates.use}
            </Button>
            {custom && (onEdit || onDuplicate || onDelete || onExport) ? (
              <span className="ws-template-actions">
                {onEdit ? (
                  <IconButton
                    label={`${copy.templates.editAria}: ${template.name}`}
                    size="sm"
                    onClick={() => onEdit(template as CustomTemplate)}
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </IconButton>
                ) : null}
                {onExport ? (
                  <IconButton
                    label={`${copy.templates.exportTemplate}: ${template.name}`}
                    size="sm"
                    onClick={() => onExport(template as CustomTemplate)}
                  >
                    <Download size={14} aria-hidden="true" />
                  </IconButton>
                ) : null}
                {onDuplicate ? (
                  <IconButton
                    label={`${copy.templates.duplicateAria}: ${template.name}`}
                    size="sm"
                    onClick={() => onDuplicate(template as CustomTemplate)}
                  >
                    <Copy size={14} aria-hidden="true" />
                  </IconButton>
                ) : null}
                {onDelete ? (
                  <IconButton
                    label={`${copy.templates.deleteAria}: ${template.name}`}
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(template as CustomTemplate)}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </IconButton>
                ) : null}
              </span>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  )
}
