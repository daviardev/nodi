import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Trash2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { parsePostmanEnvironment, type KeyValueEntry } from '@/domain/request'
import { es } from '@/i18n/app-es'
import { usePlaygroundStore } from '@/stores/playground'
import { KeyValueEditor } from './KeyValueEditor'

interface VariablesSheetProps {
  open: boolean
  onClose: () => void
}

const copy = es.app.playground.variables
const playgroundCopy = es.app.playground

function toRows(
  variables: Array<{ key: string; value: string; enabled?: boolean }>
): KeyValueEntry[] {
  return variables.map((variable) => ({
    key: variable.key,
    value: variable.value,
    enabled: variable.enabled ?? true
  }))
}

export function VariablesSheet({ open, onClose }: VariablesSheetProps) {
  const environments = usePlaygroundStore((state) => state.environments)
  const activeEnvironmentId = usePlaygroundStore((state) => state.activeEnvironmentId)
  const sessionVariables = usePlaygroundStore((state) => state.sessionVariables)
  const createEnvironment = usePlaygroundStore((state) => state.createEnvironment)
  const updateEnvironment = usePlaygroundStore((state) => state.updateEnvironment)
  const deleteEnvironment = usePlaygroundStore((state) => state.deleteEnvironment)
  const setActiveEnvironment = usePlaygroundStore((state) => state.setActiveEnvironment)
  const setSessionVariables = usePlaygroundStore((state) => state.setSessionVariables)
  const importEnvironment = usePlaygroundStore((state) => state.importEnvironment)
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [envDraft, setEnvDraft] = useState<KeyValueEntry[]>([])
  const [sessionDraft, setSessionDraft] = useState<KeyValueEntry[]>([])
  const [newName, setNewName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)
  const [creating, setCreating] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!open) return
    const id = activeEnvironmentId ?? environments[0]?.id ?? null
    const env = environments.find((item) => item.id === id)
    setSelectedId(id)
    setEnvDraft(env ? toRows(env.variables) : [])
    setSessionDraft(sessionVariables.map((row) => ({ ...row })))
    setNewName('')
    setError(null)
    setApplying(false)
    setCreating(false)
    setConfirmDelete(false)
    setDeleting(false)
  }, [open])

  const selectEnvironment = (id: string) => {
    const nextId = id.length > 0 ? id : null
    setSelectedId(nextId)
    const env = environments.find((item) => item.id === nextId)
    setEnvDraft(env ? toRows(env.variables) : [])
    setError(null)
  }

  const handleCreateEnvironment = async (event?: SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault()
    const name = newName.trim()
    if (name.length === 0) {
      setError(copy.envNameRequired)
      return
    }
    setCreating(true)
    setError(null)
    const result = await createEnvironment(name)
    setCreating(false)
    if (!result.ok) {
      setError(reasonText(result.code))
      return
    }
    setSelectedId(result.value.id)
    setEnvDraft([])
    setNewName('')
    toast(copy.envCreated, { tone: 'success' })
  }

  const handleDeleteEnvironment = async () => {
    if (!selectedId) return
    setDeleting(true)
    const result = await deleteEnvironment(selectedId)
    setDeleting(false)
    setConfirmDelete(false)
    if (!result.ok) {
      toast(copy.saveError, { tone: 'error' })
      return
    }
    toast(copy.envDeleted, { tone: 'success' })
    const remaining = usePlaygroundStore.getState().environments
    const next = remaining[0] ?? null
    setSelectedId(next?.id ?? null)
    setEnvDraft(next ? toRows(next.variables) : [])
  }

  const reasonText = (code: string): string => {
    if (code === 'quota_exceeded') return es.app.workspace.create.quotaError
    if (code === 'invalid_input') return copy.envNameRequired
    return copy.saveError
  }

  const handleImportFile = async (file: File) => {
    const text = await file.text()
    const parsed = parsePostmanEnvironment(text)
    if (!parsed.ok) {
      setError(`${copy.envImportError} ${parsed.error}`)
      return
    }
    const result = await importEnvironment(parsed.value)
    if (!result.ok) {
      setError(reasonText(result.code))
      return
    }
    setSelectedId(result.value.id)
    setEnvDraft(toRows(result.value.variables))
    setSessionDraft(usePlaygroundStore.getState().sessionVariables.map((row) => ({ ...row })))
    setNewName('')
    setError(null)
    toast(copy.envImported, { tone: 'success', detail: parsed.value.name })
  }

  const handleApply = async () => {
    setApplying(true)
    setError(null)
    if (selectedId) {
      const variables = envDraft
        .filter((row) => row.key.trim().length > 0)
        .map((row) => ({
          key: row.key.trim(),
          value: row.value,
          enabled: row.enabled
        }))
      const result = await updateEnvironment(selectedId, { variables })
      if (!result.ok) {
        setApplying(false)
        setError(reasonText(result.code))
        return
      }
    }
    setSessionVariables(
      sessionDraft
        .filter((row) => row.key.trim().length > 0)
        .map((row) => ({ ...row, key: row.key.trim() }))
    )
    setActiveEnvironment(selectedId)
    setApplying(false)
    toast(copy.variablesSaved, { tone: 'success' })
    onClose()
  }

  const options = [
    ...(environments.length === 0 || selectedId === null
      ? [{ value: '', label: playgroundCopy.envNone }]
      : []),
    ...environments.map((env) => ({ value: env.id, label: env.name }))
  ]

  return (
    <>
      <Sheet
        open={open}
        onClose={() => {
          if (!applying) onClose()
        }}
        title={copy.title}
        description={copy.description}
        side="right"
        hideClose={applying}
        footer={
          <>
            <Button variant="ghost" onClick={onClose} disabled={applying}>
              {copy.cancel}
            </Button>
            <Button variant="primary" loading={applying} onClick={() => void handleApply()}>
              {copy.apply}
            </Button>
          </>
        }
      >
        <div className="pg-vars">
          <section className="pg-vars-section">
            <Select
              label={copy.envLabel}
              value={selectedId ?? ''}
              options={options}
              onChange={(event) => selectEnvironment(event.target.value)}
            />
            <form className="pg-vars-new" onSubmit={(event) => void handleCreateEnvironment(event)}>
              <Input
                label={copy.newEnvLabel}
                placeholder={copy.newEnvPlaceholder}
                value={newName}
                onChange={(event) => {
                  setNewName(event.target.value)
                  setError(null)
                }}
                error={error ?? undefined}
              />
              <Button type="submit" variant="secondary" loading={creating}>
                {copy.createEnv}
              </Button>
            </form>
            <Button
              variant="secondary"
              size="sm"
              icon={<Upload size={14} aria-hidden="true" />}
              onClick={() => fileInputRef.current?.click()}
            >
              {copy.importEnv}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label={copy.importEnvAria}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void handleImportFile(file)
              }}
            />
            {selectedId ? (
              <Button
                variant="ghost"
                size="sm"
                className="pg-vars-delete"
                icon={<Trash2 size={14} aria-hidden="true" />}
                onClick={() => setConfirmDelete(true)}
              >
                {copy.deleteEnv}
              </Button>
            ) : null}
          </section>

          {selectedId ? (
            <section className="pg-vars-section">
              <h3>{copy.envVariables}</h3>
              <p className="pg-tab-hint">{copy.envVariablesHint}</p>
              <KeyValueEditor
                entries={envDraft}
                onChange={setEnvDraft}
                sectionLabel={copy.envVariables}
                addLabel={es.app.playground.addEnvRow}
              />
            </section>
          ) : (
            <p className="ws-muted">{copy.noEnv}</p>
          )}

          <section className="pg-vars-section">
            <h3>{copy.sessionVariables}</h3>
            <p className="pg-tab-hint">{copy.sessionVariablesHint}</p>
            <KeyValueEditor
              entries={sessionDraft}
              onChange={setSessionDraft}
              sectionLabel={copy.sessionVariables}
              addLabel={es.app.playground.addSessionRow}
            />
          </section>
        </div>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        title={copy.deleteEnvTitle}
        text={copy.deleteEnvText}
        confirmLabel={copy.deleteEnvConfirm}
        cancelLabel={copy.deleteEnvCancel}
        loading={deleting}
        onCancel={() => {
          if (!deleting) setConfirmDelete(false)
        }}
        onConfirm={() => void handleDeleteEnvironment()}
      />
    </>
  )
}
