import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { BUILT_IN_TEMPLATES } from '@/domain/node/templates'
import { es } from '@/i18n/app-es'
import { useApisStore } from '@/stores/apis'
import { usePlaygroundStore } from '@/stores/playground'
import { useWorkspaceStore } from '@/stores/workspace'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

interface PaletteAction {
  id: string
  label: string
  hint?: string
  group: string
  path?: string
  run?: () => void
}

const { palette } = es.app

function getBaseActions(): PaletteAction[] {
  const group = palette.groups.actions
  return [
    { id: 'create', label: palette.actions.create, group, path: '/app?nuevo=1' },
    { id: 'home', label: palette.actions.home, group, path: '/app' },
    { id: 'nodes', label: palette.actions.nodes, group, path: '/app/nodos' },
    { id: 'templates', label: palette.actions.templates, group, path: '/app/plantillas' },
    {
      id: 'new-request',
      label: palette.actions.newRequest,
      group,
      path: '/app/playground',
      run: () => usePlaygroundStore.getState().newRequest()
    },
    { id: 'playground', label: palette.actions.playground, group, path: '/app/playground' },
    { id: 'new-api', label: palette.actions.newApi, group, path: '/app/apis?nuevo=1' },
    { id: 'generate-crud', label: palette.actions.generateCrud, group, path: '/app/apis?crud=1' },
    { id: 'apis', label: palette.actions.apis, group, path: '/app/apis' },
    { id: 'github', label: palette.actions.github, group, path: '/app/github' },
    { id: 'settings', label: palette.actions.settings, group, path: '/app/ajustes' },
    {
      id: 'shortcuts',
      label: palette.actions.shortcuts,
      group,
      run: () => window.dispatchEvent(new CustomEvent('nodi:shortcuts'))
    }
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
  const nodes = useWorkspaceStore((state) => state.nodes)
  const customTemplates = useWorkspaceStore((state) => state.customTemplates)
  const savedRequests = usePlaygroundStore((state) => state.savedRequests)
  const apis = useApisStore((state) => state.apis)

  const actions = useMemo(() => {
    const group = palette.groups.actions
    const list = [...getBaseActions()]
    if (location.pathname.startsWith('/app/nodos/')) {
      list.splice(1, 0, {
        id: 'save-node',
        label: palette.actions.saveNode,
        group,
        run: () => window.dispatchEvent(new CustomEvent('nodi:save-node'))
      })
      list.splice(2, 0, {
        id: 'export-node',
        label: palette.actions.exportNode,
        group,
        run: () => window.dispatchEvent(new CustomEvent('nodi:export-node'))
      })
    }
    return list
  }, [location.pathname])

  const globalItems = useMemo<PaletteAction[]>(() => {
    const items: PaletteAction[] = []
    for (const node of nodes) {
      items.push({
        id: `node-${node.id}`,
        label: node.name,
        hint: `${es.common.formats[node.format]} · ${es.app.palette.groups.nodes}`,
        group: palette.groups.nodes,
        path: `/app/nodos/${node.id}`
      })
    }
    for (const template of BUILT_IN_TEMPLATES) {
      items.push({
        id: `template-${template.id}`,
        label: template.name,
        hint: `${template.format.toUpperCase()} · ${palette.groups.templates}`,
        group: palette.groups.templates,
        run: () => useWorkspaceStore.getState().openCreateSheet(template.id)
      })
    }
    for (const template of customTemplates) {
      items.push({
        id: `template-${template.id}`,
        label: template.name,
        hint: `${template.format.toUpperCase()} · ${palette.groups.templates}`,
        group: palette.groups.templates,
        run: () => useWorkspaceStore.getState().openCreateSheet(template.id)
      })
    }
    for (const request of savedRequests) {
      items.push({
        id: `request-${request.id}`,
        label: request.name,
        hint: `${request.method} ${request.url} · ${palette.groups.requests}`,
        group: palette.groups.requests,
        path: '/app/playground',
        run: () => void usePlaygroundStore.getState().selectRequest(request.id)
      })
    }
    for (const api of apis) {
      items.push({
        id: `api-${api.id}`,
        label: api.name,
        hint: `/api/d/${api.slug} · ${palette.groups.apis}`,
        group: palette.groups.apis,
        path: `/app/apis/${api.id}`
      })
    }
    return items
  }, [nodes, customTemplates, savedRequests, apis])

  const results = useMemo(() => {
    const needle = normalize(query.trim())
    if (needle.length === 0) return actions
    const matches = (action: PaletteAction) =>
      normalize(`${action.label} ${action.hint ?? ''}`).includes(needle)
    return [...actions.filter(matches), ...globalItems.filter(matches)].slice(0, 30)
  }, [actions, globalItems, query])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    void useWorkspaceStore.getState().init()
    void usePlaygroundStore.getState().init()
    void useApisStore.getState().init()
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
                <span className="app-palette-item-main">
                  <span className="app-palette-item-label">{action.label}</span>
                  {action.hint ? (
                    <span className="app-palette-item-hint">{action.hint}</span>
                  ) : (
                    <span className="app-palette-item-hint">{action.group}</span>
                  )}
                </span>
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
