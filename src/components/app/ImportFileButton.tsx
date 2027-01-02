import { useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'
import { Upload } from 'lucide-react'
import { Button, type ButtonSize, type ButtonVariant } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useToast } from '@/components/ui/Toast'
import { formatPath } from '@/domain/node/path'
import type { FormatWarning } from '@/domain/formats'
import { es } from '@/i18n/app-es'
import { localizeMessage, localizeWarning } from '@/i18n/translate'
import { useWorkspaceStore } from '@/stores/workspace'

interface ImportFileButtonProps {
  label?: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

type Feedback =
  | { kind: 'error'; code: string; message: string }
  | { kind: 'warnings'; nodeId: string; warnings: FormatWarning[] }

const copy = es.app.editor.import

export function ImportFileButton({
  label = copy.button,
  variant = 'secondary',
  size = 'md',
  className
}: ImportFileButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { toast } = useToast()
  const createNode = useWorkspaceStore((state) => state.createNode)
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const showError = (code: string, message: string) => {
    setFeedback({ kind: 'error', code, message })
  }

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const { MAX_IMPORT_FILE_BYTES, parseImportedFile } = await import('@/lib/node-io')
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      showError('archivo_demasiado_grande', copy.tooBig)
      return
    }

    setLoading(true)
    let text: string
    try {
      text = await file.text()
    } catch {
      setLoading(false)
      showError('lectura_fallida', copy.readError)
      return
    }

    const parsed = parseImportedFile(file.name, text)
    if (!parsed.ok) {
      setLoading(false)
      showError(parsed.error.code, localizeMessage(parsed.error.message))
      return
    }

    const result = await createNode({
      name: parsed.value.name,
      format: parsed.value.format,
      data: parsed.value.data
    })
    setLoading(false)

    if (!result.ok) {
      if (result.code === 'quota_exceeded') {
        showError('quota_exceeded', copy.quota)
      } else {
        showError(result.code, copy.genericError)
      }
      return
    }

    if (parsed.value.warnings.length > 0) {
      setFeedback({
        kind: 'warnings',
        nodeId: result.value.id,
        warnings: parsed.value.warnings
      })
      return
    }

    toast(copy.created, { tone: 'success' })
    navigate(`/app/nodos/${result.value.id}`)
  }

  const close = () => setFeedback(null)

  const viewImported = () => {
    if (feedback?.kind !== 'warnings') return
    const nodeId = feedback.nodeId
    setFeedback(null)
    navigate(`/app/nodos/${nodeId}`)
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept=".json,.toml,.xml,.csv,.ts"
        onChange={(event) => void handleFile(event)}
      />
      <Button
        variant={variant}
        size={size}
        className={className}
        loading={loading}
        icon={<Upload size={15} aria-hidden="true" />}
        onClick={() => inputRef.current?.click()}
      >
        {loading ? copy.importing : label}
      </Button>

      <Dialog
        open={Boolean(feedback)}
        onClose={close}
        title={feedback?.kind === 'warnings' ? copy.warningsTitle : copy.errorTitle}
        size={feedback?.kind === 'warnings' ? 'md' : 'sm'}
        footer={
          feedback?.kind === 'warnings' ? (
            <>
              <Button variant="ghost" onClick={close}>
                {copy.close}
              </Button>
              <Button variant="primary" onClick={viewImported}>
                {copy.viewNode}
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={close}>
              {copy.close}
            </Button>
          )
        }
      >
        {feedback?.kind === 'error' ? (
          <div className="ws-error-banner" role="alert">
            <div>
              <strong>{feedback.code}</strong>
              <p>{localizeMessage(feedback.message)}</p>
            </div>
          </div>
        ) : null}
        {feedback?.kind === 'warnings' ? (
          <>
            <p className="ws-form__hint">{copy.warningsText}</p>
            <ul className="ws-warning-list">
              {feedback.warnings.map((warning, index) => (
                <li key={`${warning.code}-${index}`} className="ws-warning">
                  <span>
                    {localizeWarning(warning)}
                    {warning.path && warning.path.length > 0 ? (
                      <code> ({formatPath(warning.path)})</code>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Dialog>
    </>
  )
}
