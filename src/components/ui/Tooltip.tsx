import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import clsx from 'clsx'

export interface TooltipProps {
  label: string
  children: ReactNode
  side?: 'top' | 'bottom'
  className?: string
}

export function Tooltip({ label, children, side = 'top', className }: TooltipProps) {
  const tooltipId = useId()
  const child = isValidElement(children)
    ? cloneElement(children as ReactElement<{ 'aria-describedby'?: string }>, {
        'aria-describedby': tooltipId
      })
    : children

  return (
    <span className={clsx('ui-tooltip', `ui-tooltip--${side}`, className)}>
      {child}
      <span role="tooltip" id={tooltipId} className="ui-tooltip__bubble">
        {label}
      </span>
    </span>
  )
}
