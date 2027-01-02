import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { Tabs } from '@/components/ui/Tabs'
import { useToast } from '@/components/ui/Toast'
import { BUILT_IN_TEMPLATES, findTemplateById } from '@/domain/node/templates'
import { FORMAT_IDS, type FormatId } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'

type CreateMode = 'blank' | 'template'

const copy = es.app.workspace.create

const formatOptions = FORMAT_IDS.map((format) => ({
  value: format,
  label: es.common.formats[format]
}))

export function CreateNodeSheet() {
  const open = useWorkspaceStore((state) => state.createSheetOpen)
  const preselectedTemplateId = useWorkspaceStore((state) => state.createSheetTemplateId)
  const closeCreateSheet = useWorkspaceStore((state) => state.closeCreateSheet)
  const createNode = useWorkspaceStore((state) => state.createNode)
  const createFromTemplate = useWorkspaceStore((state) => state.createFromTemplate)
  const defaultFormat = useWorkspaceStore((state) => state.settings.defaultFormat)
  const customTemplates = useWorkspaceStore((state) => state.customTemplates)
  const { toast } = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = useState<CreateMode>('blank')
  const [name, setName] = useState('')
  const [format, setFormat] = useState<FormatId>(defaultFormat)
  const [templateId, setTemplateId] = useState<string>(BUILT_IN_TEMPLATES[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const templates = [...BUILT_IN_TEMPLATES, ...customTemplates]
  const templateOptions = templates.map((template) => ({
    value: template.id,
    label: `${template.name} · ${es.common.formats[template.format]}`
  }))
  const resolveTemplate = (id: string) =>
    findTemplateById(templates, id) ?? findTemplateById(BUILT_IN_TEMPLATES, id)

  useEffect(() => {
    if (!open) return
    const allTemplates = [...BUILT_IN_TEMPLATES, ...useWorkspaceStore.getState().customTemplates]
    const preselected = preselectedTemplateId
      ? findTemplateById(allTemplates, preselectedTemplateId)
      : undefined
    if (preselected) {
      setMode('template')
      setTemplateId(preselected.id)
      setName(preselected.name)
      setFormat(preselected.format)
    } else {
      setMode('blank')
      setName('')
      setFormat(defaultFormat)
      setTemplateId(BUILT_IN_TEMPLATES[0]?.id ?? '')
    }
    setError(null)
    setSubmitting(false)
    const timer = window.setTimeout(() => nameInputRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [open, preselectedTemplateId, defaultFormat])

  const selectedTemplate = resolveTemplate(templateId)

  const changeMode = (next: string) => {
    const nextMode = next === 'template' ? 'template' : 'blank'
    setMode(nextMode)
    setError(null)
    if (nextMode === 'template') {
      const template = resolveTemplate(templateId) ?? BUILT_IN_TEMPLATES[0]
      if (template) {
        setTemplateId(template.id)
        setFormat(template.format)
        if (name.trim().length === 0) setName(template.name)
      }
    } else {
      setFormat(defaultFormat)
    }
  }

  const changeTemplate = (nextId: string) => {
    setTemplateId(nextId)
    setError(null)
    const template = resolveTemplate(nextId)
    if (template) {
      setFormat(template.format)
      setName(template.name)
    }
  }

  const handleClose = () => {
    if (submitting) return
    closeCreateSheet()
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length === 0) {
      setError(copy.nameRequired)
      return
    }
    if (trimmed.length > 120) {
      setError(copy.nameTooLong)
      return
    }

    setSubmitting(true)
    setError(null)
    const result =
      mode === 'template'
        ? await createFromTemplate(templateId, trimmed)
        : await createNode({ name: trimmed, format })
    if (result.ok) {
      toast(es.app.workspace.toasts.created, { tone: 'success' })
      closeCreateSheet()
      navigate(`/app/nodos/${result.value.id}`)
    } else {
      setSubmitting(false)
      setError(result.code === 'quota_exceeded' ? copy.quotaError : copy.genericError)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={handleClose}
      title={copy.title}
      description={copy.description}
      hideClose={submitting}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={submitting}>
            {copy.cancel}
          </Button>
          <Button type="submit" form="create-node-form" loading={submitting}>
            {submitting ? copy.creating : copy.submit}
          </Button>
        </>
      }
    >
      <form id="create-node-form" className="ws-form" onSubmit={handleSubmit} noValidate>
        <div>
          <span className="ws-form__label">{copy.modeLabel}</span>
          <Tabs
            label={copy.modeLabel}
            value={mode}
            onChange={changeMode}
            items={[
              { id: 'blank', label: copy.modeBlank },
              { id: 'template', label: copy.modeTemplate }
            ]}
          />
        </div>

        {mode === 'template' ? (
          <div className="ws-form__section">
            <Select
              label={copy.templateLabel}
              value={templateId}
              onChange={(event) => changeTemplate(event.target.value)}
              options={templateOptions}
            />
            {selectedTemplate ? (
              <p className="ws-form__hint">
                {selectedTemplate.description}{' '}
                <strong>{es.common.formats[selectedTemplate.format]}</strong>.
              </p>
            ) : (
              <p className="ws-form__hint">{copy.templateHint}</p>
            )}
          </div>
        ) : (
          <Select
            label={copy.formatLabel}
            value={format}
            onChange={(event) => setFormat(event.target.value as FormatId)}
            options={formatOptions}
          />
        )}

        <Input
          ref={nameInputRef}
          id="create-node-name"
          label={copy.nameLabel}
          placeholder={copy.namePlaceholder}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
          error={error ?? undefined}
          autoFocus
          maxLength={140}
        />
      </form>
    </Sheet>
  )
}
