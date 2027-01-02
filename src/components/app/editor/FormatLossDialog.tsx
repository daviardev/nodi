import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import type { SerializeResult } from '@/domain/formats'
import { formatPath } from '@/domain/node/path'
import type { FormatId } from '@/domain/node/types'
import { es } from '@/i18n/app-es'
import { localizeMessage, localizeWarning } from '@/i18n/translate'

export interface PendingFormatChange {
  from: FormatId
  to: FormatId
  result: SerializeResult
}

interface FormatLossDialogProps {
  pending: PendingFormatChange | null
  onCancel: () => void
  onConfirm: () => void
}

const copy = es.app.editor.formatDialog

export function FormatLossDialog({ pending, onCancel, onConfirm }: FormatLossDialogProps) {
  if (!pending) return null
  const { result } = pending
  const formats = es.common.formats

  return (
    <Dialog
      open
      onClose={onCancel}
      title={result.ok ? copy.warningTitle : copy.errorTitle}
      description={result.ok ? copy.warningText : copy.errorText}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {copy.cancel}
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            {copy.confirm}
          </Button>
        </>
      }
    >
      <p className="ws-form__hint">
        {formats[pending.from]} → {formats[pending.to]}
      </p>
      {result.ok ? (
        <>
          <p className="ws-form__label">{copy.warningsLabel}</p>
          <ul className="ws-warning-list">
            {result.warnings.map((warning, index) => (
              <li key={`${warning.code}-${index}`} className="ws-warning">
                <AlertTriangle size={14} aria-hidden="true" />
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
      ) : (
        <div className="ws-error-banner" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <strong>{result.error.code}</strong>
            <p>{localizeMessage(result.error.message)}</p>
          </div>
        </div>
      )}
    </Dialog>
  )
}
