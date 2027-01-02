import { useId, useRef, useState } from 'react'
import { es } from '@/i18n/app-es'
import { valueToJson } from './flow-helpers'

const copy = es.app.apis.flow

export interface JsonTextareaProps {
  label: string
  value: unknown
  onChange: (value: unknown) => void
  onError?: (message: string | null) => void
  allowPlainText?: boolean
  placeholder?: string
  rows?: number
}

export function JsonTextarea({
  label,
  value,
  onChange,
  onError,
  allowPlainText = false,
  placeholder,
  rows = 4
}: JsonTextareaProps) {
  const id = useId()
  const errorId = `${id}-error`
  const initial = allowPlainText && typeof value === 'string' ? value : valueToJson(value)
  const [text, setText] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const lastReported = useRef<string | null>(null)

  const report = (next: string | null) => {
    if (lastReported.current === next) return
    lastReported.current = next
    setError(next)
    onError?.(next)
  }

  const handleChange = (next: string) => {
    setText(next)
    if (next.trim().length === 0) {
      report(null)
      onChange(allowPlainText ? '' : {})
      return
    }
    try {
      const parsed = JSON.parse(next) as unknown
      if (
        !allowPlainText &&
        (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))
      ) {
        report(copy.jsonObjectRequired)
        return
      }
      report(null)
      onChange(parsed)
    } catch {
      if (allowPlainText) {
        report(null)
        onChange(next)
        return
      }
      report(copy.invalidJson)
    }
  }

  return (
    <div className="ui-field ap-json-field">
      <label className="ui-field__label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className="ui-input ap-textarea"
        rows={rows}
        spellCheck={false}
        placeholder={placeholder}
        value={text}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => handleChange(event.target.value)}
      />
      {error ? (
        <p className="ui-field__error" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
