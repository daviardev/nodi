import { useId, type ComponentPropsWithRef } from 'react'
import clsx from 'clsx'

export interface InputProps extends ComponentPropsWithRef<'input'> {
  label?: string
  hint?: string
  error?: string
  fieldClassName?: string
}

export function Input({
  label,
  hint,
  error,
  id,
  className,
  fieldClassName,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined
  const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={clsx('ui-field', fieldClassName)}>
      {label ? (
        <label className="ui-field__label" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        className={clsx('ui-input', error && 'is-invalid', className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...rest}
      />
      {hint ? (
        <p className="ui-field__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="ui-field__error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
