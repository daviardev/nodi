import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { es } from '@/i18n/es'
import { usePlaygroundStore } from '@/stores/playground'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

interface PaletteAction {
  id: string
  label: string
  path?: string
  run?: () => void
}

const { palette } = es.app

function getBaseActions(): PaletteAction[] {
  return [
    { id: 'create', label: palette.actions.create, path: '/app?nuevo=1' },
    { id: 'home', label: palette.actions.home, path: '/app' },
    { id: 'nodes', label: palette.actions.nodes, path: '/app/nodos' },
    { id: 'templates', label: palette.actions.templates, path: '/app/plantillas' },
    {
      id: 'new-request',
      label: palette.actions.newRequest,
      path: '/app/playground',
      run: () => usePlaygroundStore.getState().newRequest()
    },
    { id: 'playground', label: palette.actions.playground, path: '/app/playground' },
    { id: 'new-api', label: palette.actions.newApi, path: '/app/apis?nuevo=1' },
    { id: 'generate-crud', label: palette.actions.generateCrud, path: '/app/apis?crud=1' },
    { id: 'apis', label: palette.actions.apis, path: '/app/apis' },
    { id: 'github', label: palette.actions.github, path: '/app/github' },
    { id: 'settings', label: palette.actions.settings, path: '/app/ajustes' }
  ]
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const actions = useMemo(() => {
    const list = [...getBaseActions()]
    if (location.pathname.startsWith('/app/nodos/')) {
      list.splice(1, 0, {
        id: 'save-node',
        label: palette.actions.saveNode,
        run: () => window.dispatchEvent(new CustomEvent('nodi:save-node'))
      })
      list.splice(2, 0, {
        id: 'export-node',
        label: palette.actions.exportNode,
        run: () => window.dispatchEvent(new CustomEvent('nodi:export-node'))
      })
    }
    return list
  }, [location.pathname])

  const results = useMemo(() => {
    const needle = normalize(query.trim())
    if (needle.length === 0) return actions
    return actions.filter((action) => normalize(action.label).includes(needle))
  }, [actions, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const runAction = (action: PaletteAction | undefined) => {
    if (!action) return
    action.run?.()
    if (action.path) navigate(action.path)
    onClose()
  }

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (results.length > 0) setActiveIndex((index) => (index + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (results.length > 0) {
        setActiveIndex((index) => (index - 1 + results.length) % results.length)
      }
    } else if (event.key === 'Enter') {
      event.preventDefault()
      runAction(results[activeIndex])
    } else if (event.key === 'Tab') {
      event.preventDefault()
    }
  }

  return (
    <div
      className="app-palette-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="app-palette"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-palette-title"
      >
        <h2 id="app-palette-title" className="sr-only">
          {palette.title}
        </h2>
        <div className="app-palette-search">
          <Search size={16} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label={palette.inputLabel}
            aria-expanded="true"
            aria-controls="app-palette-list"
            aria-autocomplete="list"
            aria-activedescendant={
              results[activeIndex] ? `app-palette-${results[activeIndex].id}` : undefined
            }
            placeholder={palette.placeholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            onKeyDown={onInputKeyDown}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="app-palette-close" onClick={onClose}>
            Esc
          </button>
        </div>

        <div className="app-palette-group-label" id="app-palette-group">
          {palette.groupNavigate}
        </div>
        <ul
          className="app-palette-list"
          id="app-palette-list"
          role="listbox"
          aria-labelledby="app-palette-group"
        >
          {results.map((action, index) => (
            <li key={action.id} role="presentation">
              <button
                type="button"
                id={`app-palette-${action.id}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`app-palette-item${index === activeIndex ? ' is-active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => runAction(action)}
              >
                <span>{action.label}</span>
                <span className="app-palette-enter" aria-hidden="true">
                  ↵
                </span>
              </button>
            </li>
          ))}
        </ul>
        {results.length === 0 ? (
          <p className="app-palette-empty">
            {palette.empty} «{query.trim()}».
          </p>
        ) : null}

        <div className="app-palette-foot">{palette.hint}</div>
      </div>
    </div>
  )
}
