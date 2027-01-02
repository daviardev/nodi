import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import { useWorkspaceStore } from '@/stores/workspace'

interface SaveTemplateDialogProps {
  open: boolean
  node: { id: string; name: string } | null
  onClose: () => void
}

const copy = es.app.workspace.templates

export function SaveTemplateDialog({ open, node, onClose }: SaveTemplateDialogProps) {
  const saveNodeAsTemplate = useWorkspaceStore((state) => state.saveNodeAsTemplate)
  const { toast } = useToast()
  const descriptionId = useId()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [descriptionError, setDescriptionError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const nodeId = node?.id
  const nodeName = node?.name ?? ''

  useEffect(() => {
    if (!open || !nodeId) return
    setName(nodeName.slice(0, 80))
    setDescription(`Plantilla creada desde «${nodeName}».`.slice(0, 200))
    setError(null)
    setDescriptionError(null)
    setSaving(false)
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus()
      nameInputRef.current?.select()
    }, 60)
    return () => window.clearTimeout(timer)
  }, [open, nodeId, nodeName])

  if (!node) return null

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
    setSaving(true)
    setError(null)
    setDescriptionError(null)
    const result = await saveNodeAsTemplate(node.id, {
      name: trimmedName,
      description: trimmedDescription || undefined
    })
    setSaving(false)
    if (result.ok) {
      toast(copy.saved, { tone: 'success' })
      onClose()
    } else if (result.code === 'quota_exceeded') {
      setError(copy.saveQuota)
    } else {
      setError(copy.saveError)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title={copy.saveTitle}
      description={copy.saveDescription}
      size="sm"
      hideClose={saving}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={saving}>
            {es.common.cancel}
          </Button>
          <Button type="submit" form="save-template-form" loading={saving}>
            {saving ? copy.saveSaving : copy.saveSubmit}
          </Button>
        </>
      }
    >
      <form id="save-template-form" className="ws-form" onSubmit={handleSubmit} noValidate>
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
