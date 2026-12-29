import type { ReactNode } from 'react'
import clsx from 'clsx'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  text?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, text, action, className }: EmptyStateProps) {
  return (
    <div className={clsx('ui-empty', className)}>
      {icon ? <div className="ui-empty__icon">{icon}</div> : null}
      <h2 className="ui-empty__title">{title}</h2>
      {text ? <p className="ui-empty__text">{text}</p> : null}
      {action ? <div className="ui-empty__action">{action}</div> : null}
    </div>
  )
}
