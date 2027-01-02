import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Brackets, Braces, Copy, Plus, Trash2 } from 'lucide-react'
import { es } from '@/i18n/app-es'

export interface RowMenuState {
  path: (string | number)[]
  x: number
  y: number
}

interface RowMenuProps {
  menu: RowMenuState
  canAddChild: boolean
  childIsArray: boolean
  canAddSibling: boolean
  siblingIsArray: boolean
  canDuplicate: boolean
  canWrap: boolean
  canRemove: boolean
  onAddChild: () => void
  onAddSibling: () => void
  onDuplicate: () => void
  onWrapObject: () => void
  onWrapArray: () => void
  onRemove: () => void
  onClose: () => void
}

const copy = es.app.editor.tree.menu

interface MenuAction {
  id: string
  label: string
  icon: ReactNode
  danger?: boolean
  run: () => void
}

export function RowMenu({
  menu,
  canAddChild,
  childIsArray,
  canAddSibling,
  siblingIsArray,
  canDuplicate,
  canWrap,
  canRemove,
  onAddChild,
  onAddSibling,
  onDuplicate,
  onWrapObject,
  onWrapArray,
  onRemove,
  onClose
}: RowMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  const items: MenuAction[] = []
  if (canAddChild) {
    items.push({
      id: 'add-child',
      label: childIsArray ? copy.addChildItem : copy.addChildField,
      icon: <Plus size={14} aria-hidden="true" />,
      run: onAddChild
    })
  }
  if (canAddSibling) {
    items.push({
      id: 'add-sibling',
      label: siblingIsArray ? copy.addSiblingItem : copy.addSibling,
      icon: <Plus size={14} aria-hidden="true" />,
      run: onAddSibling
    })
  }
  if (canDuplicate) {
    items.push({
      id: 'duplicate',
      label: copy.duplicate,
      icon: <Copy size={14} aria-hidden="true" />,
      run: onDuplicate
    })
  }
  if (canWrap) {
    items.push({
      id: 'wrap-object',
      label: copy.wrapObject,
      icon: <Braces size={14} aria-hidden="true" />,
      run: onWrapObject
    })
    items.push({
      id: 'wrap-array',
      label: copy.wrapArray,
      icon: <Brackets size={14} aria-hidden="true" />,
      run: onWrapArray
    })
  }
  if (canRemove) {
    items.push({
      id: 'remove',
      label: copy.remove,
      icon: <Trash2 size={14} aria-hidden="true" />,
      danger: true,
      run: onRemove
    })
  }

  useEffect(() => {
    itemRefs.current[0]?.focus()
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return
      if (menuRef.current && !menuRef.current.contains(event.target)) onClose()
    }
    const onResize = () => onClose()
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [onClose])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = itemRefs.current.findIndex((item) => item === document.activeElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      itemRefs.current[(currentIndex + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      itemRefs.current[(currentIndex - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      itemRefs.current[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      itemRefs.current[items.length - 1]?.focus()
    } else if (event.key === 'Tab') {
      onClose()
    }
  }

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 768
  const left = Math.max(8, Math.min(menu.x, viewportWidth - 224))
  const top = Math.max(8, Math.min(menu.y, viewportHeight - 60 - items.length * 34))

  return (
    <div
      ref={menuRef}
      className="tree-menu"
      role="menu"
      aria-label={es.app.editor.tree.menuLabel}
      style={{ left, top }}
      onKeyDown={onKeyDown}
    >
      {items.map((item, index) => (
        <button
          key={item.id}
          ref={(element) => {
            itemRefs.current[index] = element
          }}
          type="button"
          role="menuitem"
          className={`tree-menu-item${item.danger ? ' is-danger' : ''}`}
          onClick={() => {
            item.run()
            onClose()
          }}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}
