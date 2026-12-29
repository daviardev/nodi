import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import clsx from 'clsx'

export interface TabItem {
  id: string
  label: string
  icon?: ReactNode
  disabled?: boolean
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange: (id: string) => void
  label: string
  className?: string
}

export function Tabs({ items, value, onChange, label, className }: TabsProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const enabledItems = items.filter((item) => !item.disabled)

  const focusAndSelect = (item: TabItem | undefined) => {
    if (!item) return
    onChange(item.id)
    const index = items.findIndex((candidate) => candidate.id === item.id)
    buttons.current[index]?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (enabledItems.length === 0) return
    const currentEnabledIndex = enabledItems.findIndex((item) => item.id === items[index]?.id)
    let target: TabItem | undefined
    if (event.key === 'ArrowRight') {
      target = enabledItems[(currentEnabledIndex + 1) % enabledItems.length]
    } else if (event.key === 'ArrowLeft') {
      target = enabledItems[(currentEnabledIndex - 1 + enabledItems.length) % enabledItems.length]
    } else if (event.key === 'Home') {
      target = enabledItems[0]
    } else if (event.key === 'End') {
      target = enabledItems[enabledItems.length - 1]
    } else {
      return
    }
    event.preventDefault()
    focusAndSelect(target)
  }

  return (
    <div className={clsx('ui-tabs', className)} role="tablist" aria-label={label}>
      {items.map((item, index) => {
        const active = item.id === value
        return (
          <button
            key={item.id}
            ref={(element) => {
              buttons.current[index] = element
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            className={clsx('ui-tab', active && 'is-active')}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.icon}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
