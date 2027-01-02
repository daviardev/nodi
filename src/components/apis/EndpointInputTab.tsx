import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import {
  INPUT_LOCATIONS,
  INPUT_TYPES,
  type EndpointInput,
  type EndpointInputField,
  type InputLocation,
  type InputType
} from '@/domain/api/types'
import type { DataValue } from '@/domain/node/types'
import { es } from '@/i18n/app-es'

const copy = es.app.apis.inputSection
const NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_-]*$/

export interface EndpointInputTabProps {
  input: EndpointInput
  onChange: (input: EndpointInput) => void
}

function nextFieldName(fields: EndpointInputField[]): string {
  const names = new Set(fields.map((field) => field.name))
  if (!names.has('campo')) return 'campo'
  let counter = 2
  while (names.has(`campo${counter}`)) counter += 1
  return `campo${counter}`
}

function parseDefaultValue(field: EndpointInputField, raw: string): DataValue | undefined {
  if (raw.length === 0) return undefined
  if (field.in !== 'body') return raw
  if (field.type === 'string') return raw
  if (field.type === 'number') {
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : raw
  }
  if (field.type === 'boolean') {
    if (raw === 'true') return true
    if (raw === 'false') return false
    return raw
  }
  try {
    return JSON.parse(raw) as DataValue
  } catch {
    return raw
  }
}

function defaultToString(value: DataValue | undefined): string {
  if (value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value === null) return ''
  try {
    return JSON.stringify(value)
  } catch {
    return ''
  }
}

export function EndpointInputTab({ input, onChange }: EndpointInputTabProps) {
  const updateField = (index: number, patch: Partial<EndpointInputField>) => {
    const fields = input.fields.map((field, current) => {
      if (current !== index) return field
      const merged: EndpointInputField = { ...field, ...patch }
      if (patch.type !== undefined && patch.type !== field.type && merged.default !== undefined) {
        const rawDefault = defaultToString(merged.default)
        merged.default = parseDefaultValue(merged, rawDefault)
      }
      return merged
    })
    onChange({ ...input, fields })
  }

  const removeField = (index: number) => {
    onChange({ ...input, fields: input.fields.filter((_, current) => current !== index) })
  }

  const addField = () => {
    onChange({
      ...input,
      fields: [
        ...input.fields,
        { name: nextFieldName(input.fields), in: 'body', type: 'string', required: false }
      ]
    })
  }

  return (
    <section className="ap-panel" aria-labelledby="ap-input-title">
      <header className="ap-panel-head">
        <div>
          <h2 id="ap-input-title">{copy.title}</h2>
          <p>{copy.hint}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Plus size={14} aria-hidden="true" />}
          onClick={addField}
        >
          {copy.addField}
        </Button>
      </header>

      {input.fields.length === 0 ? (
        <p className="ap-panel-empty">{copy.empty}</p>
      ) : (
        <div className="ap-fields">
          <div className="ap-field-row ap-field-row--head" aria-hidden="true">
            <span>{copy.name}</span>
            <span>{copy.location}</span>
            <span>{copy.type}</span>
            <span>{copy.required}</span>
            <span>{copy.defaultLabel}</span>
            <span />
          </div>
          {input.fields.map((field, index) => {
            const nameInvalid =
              field.name.trim().length === 0
                ? copy.nameRequired
                : NAME_PATTERN.test(field.name)
                  ? undefined
                  : copy.invalidName
            return (
              <div className="ap-field-row" key={`${index}-${field.in}`}>
                <Input
                  aria-label={`${copy.name} ${index + 1}`}
                  value={field.name}
                  error={nameInvalid}
                  onChange={(event) => updateField(index, { name: event.target.value })}
                />
                <Select
                  aria-label={`${copy.location} ${index + 1}`}
                  value={field.in}
                  options={INPUT_LOCATIONS.map((location) => ({
                    value: location,
                    label: copy.locations[location]
                  }))}
                  onChange={(event) =>
                    updateField(index, { in: event.target.value as InputLocation })
                  }
                />
                <Select
                  aria-label={`${copy.type} ${index + 1}`}
                  value={field.type}
                  options={INPUT_TYPES.map((type) => ({
                    value: type,
                    label: copy.types[type]
                  }))}
                  onChange={(event) =>
                    updateField(index, { type: event.target.value as InputType })
                  }
                />
                <label className="ap-checkbox ap-checkbox--cell">
                  <input
                    type="checkbox"
                    aria-label={`${copy.required} ${index + 1}`}
                    checked={field.required}
                    onChange={(event) => updateField(index, { required: event.target.checked })}
                  />
                  <span className="ap-sr-only">{copy.required}</span>
                </label>
                <Input
                  aria-label={`${copy.defaultLabel} ${index + 1}`}
                  placeholder={copy.defaultValueHint}
                  value={defaultToString(field.default)}
                  onChange={(event) =>
                    updateField(index, {
                      default: parseDefaultValue(field, event.target.value)
                    })
                  }
                />
                <IconButton
                  label={copy.remove}
                  variant="danger"
                  size="sm"
                  onClick={() => removeField(index)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </IconButton>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
