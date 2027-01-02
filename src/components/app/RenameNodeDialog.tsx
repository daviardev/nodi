import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { es } from '@/i18n/app-es'
import type { NodeSummary } from '@/storage'
import { useWorkspaceStore } from '@/stores/workspace'

interface RenameNodeDialogProps {
  node: NodeSummary | null
  onClose: () => void
}

const copy = es.app.workspace

export function RenameNodeDialog({ node, onClose }: RenameNodeDialogProps) {
  const renameNode = useWorkspaceStore((state) => state.renameNode)
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!node) return
    setName(node.name)
    setError(null)
    setSaving(false)
    const timer = window.setTimeout(() => {
      nameInputRef.current?.focus()
      nameInputRef.current?.select()
    }, 60)
    return () => window.clearTimeout(timer)
  }, [node])

  if (!node) return null

  const handleClose = () => {
    if (saving) return
    onClose()
  }

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed.length === 0) {
      setError(copy.create.nameRequired)
      return
    }
    if (trimmed.length > 120) {
      setError(copy.create.nameTooLong)
      return
    }
    if (trimmed === node.name) {
      onClose()
      return
    }
    setSaving(true)
    setError(null)
    const result = await renameNode(node.id, trimmed)
    setSaving(false)
    if (result.ok) {
      toast(copy.toasts.renamed, { tone: 'success' })
      onClose()
    } else {
      setError(copy.rename.error)
    }
  }

  return (
    <Dialog
      open
      onClose={handleClose}
      title={copy.rename.title}
      description={copy.rename.description}
      size="sm"
      hideClose={saving}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={saving}>
            {es.common.cancel}
          </Button>
          <Button type="submit" form="rename-node-form" loading={saving}>
            {saving ? copy.rename.saving : copy.rename.submit}
          </Button>
        </>
      }
    >
      <form id="rename-node-form" onSubmit={handleSubmit} noValidate>
        <Input
          ref={nameInputRef}
          label={copy.rename.label}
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
    </Dialog>
  )
}
