import { useId, type ReactNode } from 'react'
import clsx from 'clsx'
import { X } from 'lucide-react'
import { es } from '@/i18n/app-es'
import { IconButton } from './IconButton'
import { useModalDialog } from './use-modal-dialog'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  closeLabel?: string
  hideClose?: boolean
  className?: string
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeLabel = es.common.close,
  hideClose = false,
  className
}: DialogProps) {
  const dialogRef = useModalDialog(open)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const descriptionId = description ? `${baseId}-description` : undefined

  return (
    <dialog
      ref={dialogRef}
      className={clsx('ui-dialog', `ui-dialog--${size}`, className)}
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
      <div className="ui-dialog__card">
        <header className="ui-dialog__head">
          <div>
            <h2 id={titleId} className="ui-dialog__title">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="ui-dialog__description">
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
        {children ? <div className="ui-dialog__body">{children}</div> : null}
        {footer ? <footer className="ui-dialog__foot">{footer}</footer> : null}
      </div>
    </dialog>
  )
}
