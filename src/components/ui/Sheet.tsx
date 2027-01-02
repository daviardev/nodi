import { useId, type ReactNode } from 'react'
import clsx from 'clsx'
import { X } from 'lucide-react'
import { es } from '@/i18n/app-es'
import { IconButton } from './IconButton'
import { useModalDialog } from './use-modal-dialog'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  side?: 'right' | 'left'
  closeLabel?: string
  hideClose?: boolean
  className?: string
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = 'right',
  closeLabel = es.common.close,
  hideClose = false,
  className
}: SheetProps) {
  const sheetRef = useModalDialog(open)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const descriptionId = description ? `${baseId}-description` : undefined

  return (
    <dialog
      ref={sheetRef}
      className={clsx('ui-sheet', `ui-sheet--${side}`, className)}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="ui-sheet__card">
        <header className="ui-sheet__head">
          <div>
            <h2 id={titleId} className="ui-sheet__title">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="ui-sheet__description">
                {description}
              </p>
            ) : null}
          </div>
          {hideClose ? null : (
            <IconButton label={closeLabel} onClick={onClose} size="sm">
              <X size={17} aria-hidden="true" />
            </IconButton>
          )}
        </header>
        <div className="ui-sheet__body">{children}</div>
        {footer ? <footer className="ui-sheet__foot">{footer}</footer> : null}
      </div>
    </dialog>
  )
}
