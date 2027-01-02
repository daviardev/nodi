import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import type { KeyValueEntry } from '@/domain/request'
import { es } from '@/i18n/app-es'

interface KeyValueEditorProps {
  entries: KeyValueEntry[]
  onChange: (entries: KeyValueEntry[]) => void
  sectionLabel: string
  addLabel: string
  showEnabled?: boolean
}

const copy = es.app.playground.kv

export function KeyValueEditor({
  entries,
  onChange,
  sectionLabel,
  addLabel,
  showEnabled = true
}: KeyValueEditorProps) {
  const update = (index: number, patch: Partial<KeyValueEntry>) => {
    onChange(entries.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)))
  }

  const remove = (index: number) => {
    onChange(entries.filter((_, i) => i !== index))
  }

  return (
    <div className="pg-kv">
      {entries.length > 0 ? (
        <div className="pg-kv-rows">
          {entries.map((entry, index) => {
            const number = index + 1
            return (
              <div key={index} className={`pg-kv-row${entry.enabled ? '' : ' is-disabled'}`}>
                {showEnabled ? (
                  <input
                    type="checkbox"
                    className="pg-kv-check"
                    checked={entry.enabled}
                    aria-label={`${copy.enableAria} ${sectionLabel} ${number}`}
                    onChange={(event) => update(index, { enabled: event.target.checked })}
                  />
                ) : null}
                <input
                  className="ui-input pg-kv-input pg-kv-key"
                  aria-label={`${copy.keyAria} ${sectionLabel} ${number}`}
                  placeholder={copy.keyPlaceholder}
                  list="pg-variable-options"
                  value={entry.key}
                  onChange={(event) => update(index, { key: event.target.value })}
                  spellCheck={false}
                />
                <input
                  className="ui-input pg-kv-input pg-kv-value"
                  aria-label={`${copy.valueAria} ${sectionLabel} ${number}`}
                  placeholder={copy.valuePlaceholder}
                  list="pg-variable-options"
                  value={entry.value}
                  onChange={(event) => update(index, { value: event.target.value })}
                  spellCheck={false}
                />
                <IconButton
                  label={`${copy.removeAria} ${sectionLabel} ${number}`}
                  size="sm"
                  variant="danger"
                  onClick={() => remove(index)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </IconButton>
              </div>
            )
          })}
        </div>
      ) : null}
      <Button
        variant="ghost"
        size="sm"
        className="pg-kv-add"
        icon={<Plus size={14} aria-hidden="true" />}
        onClick={() => onChange([...entries, { key: '', value: '', enabled: true }])}
      >
        {addLabel}
      </Button>
    </div>
  )
}
