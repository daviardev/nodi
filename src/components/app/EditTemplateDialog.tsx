import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import type { CustomTemplate } from '@/domain/node/templates'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'

interface EditTemplateDialogProps {
  template: CustomTemplate | null
  onClose: () => void
}

const copy = es.app.workspace.templates

export function EditTemplateDialog({ template, onClose }: EditTemplateDialogProps) {
  const updateCustomTemplate = useWorkspaceStore((state) => state.updateCustomTemplate)
  const { toast } = useToast()
  const descriptionId = useId()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [descriptionError, setDescriptionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const templateId = template?.id
  const templateName = template?.name ?? ''
  const templateDescription = template?.description ?? ''

  useEffect(() => {
    if (!templateId) return
    setName(templateName.slice(0, 80))
    setDescription(templateDescription.slice(0, 200))
    setError(null)
    setDescriptionError(null)
    setSaving(false)
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus()
      nameInputRef.current?.select()
    }, 60)
    return () => window.clearTimeout(timer)
  }, [templateId, templateName, templateDescription])

  if (!template) return null

  const handleClose = () => {
    if (saving) return
    onClose()
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    if (trimmedName.length === 0) {
      setError(copy.saveNameRequired)
      return
    }
    if (trimmedName.length > 80) {
      setError(copy.saveNameTooLong)
      return
    }
    if (trimmedDescription.length > 200) {
      setDescriptionError(copy.saveDescriptionTooLong)
      return
    }
    if (trimmedDescription.length === 0) {
      setDescriptionError(copy.saveDescriptionRequired)
      return
    }
    setSaving(true)
    setError(null)
    setDescriptionError(null)
    const result = await updateCustomTemplate(template.id, {
      name: trimmedName,
      description: trimmedDescription
    })
    setSaving(false)
    if (result.ok) {
      toast(copy.updated, { tone: 'success' })
      onClose()
    } else {
      setError(copy.updateError)
    }
  }

  return (
    <Dialog
      open
      onClose={handleClose}
      title={copy.editTitle}
      description={copy.editDescription}
      size="sm"
      hideClose={saving}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={saving}>
            {es.common.cancel}
          </Button>
          <Button type="submit" form="edit-template-form" loading={saving}>
            {saving ? copy.saveSaving : copy.editSubmit}
          </Button>
        </>
      }
    >
      <form id="edit-template-form" className="ws-form" onSubmit={handleSubmit} noValidate>
        <Input
          ref={nameInputRef}
          label={copy.saveNameLabel}
          placeholder={copy.saveNamePlaceholder}
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setError(null)
          }}
          error={error ?? undefined}
          maxLength={90}
        />
        <div className="ui-field">
          <label className="ui-field__label" htmlFor={descriptionId}>
            {copy.saveDescriptionLabel}
          </label>
          <textarea
            id={descriptionId}
            className={`ui-input ws-template-textarea${descriptionError ? ' is-invalid' : ''}`}
            placeholder={copy.saveDescriptionPlaceholder}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value)
              setDescriptionError(null)
            }}
            maxLength={220}
            rows={3}
            aria-describedby={`${descriptionId}-hint${descriptionError ? ` ${descriptionId}-error` : ''}`}
            aria-invalid={descriptionError ? true : undefined}
          />
          <p className="ui-field__hint" id={`${descriptionId}-hint`}>
            {copy.saveDescriptionHint}
          </p>
          {descriptionError ? (
            <p className="ui-field__error" id={`${descriptionId}-error`} role="alert">
              {descriptionError}
            </p>
          ) : null}
        </div>
      </form>
    </Dialog>
  )
}
