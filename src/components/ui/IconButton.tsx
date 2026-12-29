import type { ComponentPropsWithRef } from 'react'
import clsx from 'clsx'

export interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'aria-label'> {
  /** Etiqueta accesible obligatoria (se usa como `aria-label` y `title`). */
  label: string
  variant?: 'ghost' | 'solid' | 'danger'
  size?: 'sm' | 'md'
}

export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={rest.title ?? label}
      className={clsx('ui-icon-btn', `ui-icon-btn--${variant}`, `ui-icon-btn--${size}`, className)}
      {...rest}
    />
  )
}
