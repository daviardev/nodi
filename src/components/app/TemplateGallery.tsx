import { useState } from 'react'
import { useNavigate } from 'react-router'
import { LayoutTemplate } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { BUILT_IN_TEMPLATES } from '@/domain/node/templates'
import { es } from '@/i18n/es'
import { useWorkspaceStore } from '@/stores/workspace'

interface TemplateGalleryProps {
  limit?: number
}

const copy = es.app.workspace

export function TemplateGallery({ limit }: TemplateGalleryProps) {
  const createFromTemplate = useWorkspaceStore((state) => state.createFromTemplate)
  const { toast } = useToast()
  const navigate = useNavigate()
  const [usingId, setUsingId] = useState<string | null>(null)
  const templates = limit ? BUILT_IN_TEMPLATES.slice(0, limit) : BUILT_IN_TEMPLATES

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

  if (templates.length === 0) {
    return <p className="ws-muted">{copy.templates.empty}</p>
  }

  return (
    <div className="ws-template-grid">
      {templates.map((template) => (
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
          </div>
        </article>
      ))}
    </div>
  )
}
