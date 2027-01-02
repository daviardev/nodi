import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import type { Result } from '@/domain/node/errors'
import { parentPath, pathEquals } from '@/domain/node/path'
import {
  duplicateAtPath,
  getAtPath,
  moveItem,
  removeAtPath,
  renameKey,
  setAtPath,
  wrapInArray,
  wrapInObject
} from '@/domain/node/tree-ops'
import {
  replaceTreeStrings,
  searchMatchKeys,
  searchTree,
  searchVisibleKeys
} from '@/domain/node/search'
import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { hasOwnKey, isDataObject } from '@/domain/node/value'
import { es } from '@/i18n/app-es'
import { useEditorStore } from '@/stores/editor'
import { RowMenu, type RowMenuState } from './RowMenu'
import { TreeRow, type TreeRowContext } from './TreeRow'
import { convertToType, nextAvailableKey, pathKey, type EditorValueType } from './tree-utils'

interface RootEntry {
  key: string | number
  value: DataValue
  path: Path
}

const copy = es.app.editor.tree
const actions = es.app.editor.actions
const searchCopy = es.app.editor.search
const ROOT_PAGE = 100

export function TreeView() {
  const node = useEditorStore((state) => state.node)
  const updateData = useEditorStore((state) => state.updateData)
  const { toast } = useToast()

  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [autoEditPath, setAutoEditPath] = useState<string | null>(null)
  const [menu, setMenu] = useState<RowMenuState | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [currentMatch, setCurrentMatch] = useState(0)
  const [rootVisible, setRootVisible] = useState(ROOT_PAGE)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const nodeId = node?.id
  useEffect(() => {
    setCollapsed(new Set())
    setAutoEditPath(null)
    setMenu(null)
    setSearchQuery('')
    setReplacement('')
    setCurrentMatch(0)
    setRootVisible(ROOT_PAGE)
  }, [nodeId])

  const data = node?.data ?? null
  const matches = useMemo(
    () => (data === null ? [] : searchTree(data, searchQuery)),
    [data, searchQuery]
  )
  const searchActive = searchQuery.trim().length > 0
  const visibleKeys = useMemo(
    () => (searchActive ? searchVisibleKeys(matches) : null),
    [searchActive, matches]
  )
  const matchedKeys = useMemo(() => searchMatchKeys(matches), [matches])
  const currentMatchPath =
    matches.length > 0
      ? pathKey(matches[Math.min(currentMatch, matches.length - 1)]?.path ?? [])
      : null

  useEffect(() => {
    setCurrentMatch(0)
    setRootVisible(ROOT_PAGE)
  }, [searchQuery])

  useEffect(() => {
    if (currentMatch >= matches.length && matches.length > 0) setCurrentMatch(0)
  }, [currentMatch, matches.length])

  useEffect(() => {
    if (!currentMatchPath) return
    const rows = document.querySelectorAll<HTMLElement>('[data-tree-row]')
    for (const row of rows) {
      if (row.dataset.treePath === currentMatchPath) {
        row.scrollIntoView({ block: 'nearest' })
        break
      }
    }
  }, [currentMatchPath])

  const closeMenu = useCallback(() => setMenu(null), [])
  const consumeAutoEdit = useCallback(() => setAutoEditPath(null), [])

  if (!node || data === null) return null

  const handleReplaceAll = () => {
    const result = replaceTreeStrings(data, searchQuery, replacement)
    if (result.count === 0) {
      toast(searchCopy.noMatches, { tone: 'warning' })
      return
    }
    updateData(result.data)
    toast(`${searchCopy.replaced}: ${result.count}`, { tone: 'success' })
  }

  const moveMatch = (delta: number) => {
    if (matches.length === 0) return
    setCurrentMatch((index) => (index + delta + matches.length) % matches.length)
  }

  const allContainerPaths = (): string[] => {
    const result: string[] = []
    const walk = (value: DataValue, path: Path) => {
      if (Array.isArray(value)) {
        result.push(pathKey(path))
        value.forEach((item, index) => walk(item, [...path, index]))
      } else if (isDataObject(value)) {
        result.push(pathKey(path))
        for (const key of Object.keys(value)) walk(value[key] as DataValue, [...path, key])
      }
    }
    walk(data, [])
    return result
  }

  const toggleCollapse = (key: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const handleResult = (result: Result<DataValue>, onOk?: () => void): boolean => {
    if (!result.ok) {
      toast(result.error.message, { tone: 'error' })
      return false
    }
    updateData(result.value)
    onOk?.()
    return true
  }

  const setValue = (path: Path, value: DataValue) => {
    handleResult(setAtPath(data, path, value))
  }

  const changeType = (path: Path, target: EditorValueType) => {
    const current = getAtPath(data, path)
    if (!current.ok) {
      toast(current.error.message, { tone: 'error' })
      return
    }
    handleResult(setAtPath(data, path, convertToType(current.value, target)))
  }

  const handleRenameKey = (path: Path, newKey: string): string | null => {
    const result = renameKey(data, path, newKey)
    if (!result.ok) return result.error.message
    updateData(result.value)
    return null
  }

  const addToContainer = (containerPath: Path) => {
    const container = getAtPath(data, containerPath)
    if (!container.ok) {
      toast(container.error.message, { tone: 'error' })
      return
    }
    if (isDataObject(container.value)) {
      const key = nextAvailableKey(container.value, copy.newKeyBase)
      const newPath: Path = [...containerPath, key]
      handleResult(setAtPath(data, newPath, ''), () => setAutoEditPath(pathKey(newPath)))
    } else if (Array.isArray(container.value)) {
      handleResult(setAtPath(data, [...containerPath, container.value.length], ''))
    }
  }

  const addSibling = (path: Path) => {
    const parent = path.slice(0, -1)
    const parentResult = getAtPath(data, parent)
    if (!parentResult.ok) {
      toast(parentResult.error.message, { tone: 'error' })
      return
    }
    if (isDataObject(parentResult.value)) {
      const currentKey = path[path.length - 1]
      if (typeof currentKey !== 'string') return
      const newKey = nextAvailableKey(parentResult.value, copy.newKeyBase)
      const ordered: DataObject = {}
      for (const key of Object.keys(parentResult.value)) {
        ordered[key] = parentResult.value[key] as DataValue
        if (key === currentKey) ordered[newKey] = ''
      }
      if (!hasOwnKey(ordered, newKey)) ordered[newKey] = ''
      handleResult(setAtPath(data, parent, ordered), () =>
        setAutoEditPath(pathKey([...parent, newKey]))
      )
    } else if (Array.isArray(parentResult.value)) {
      const currentIndex = path[path.length - 1]
      if (typeof currentIndex !== 'number') return
      const next = [...parentResult.value]
      next.splice(currentIndex + 1, 0, '')
      handleResult(setAtPath(data, parent, next))
    }
  }

  const duplicate = (path: Path) => {
    handleResult(duplicateAtPath(data, path))
  }

  const remove = (path: Path) => {
    handleResult(removeAtPath(data, path))
  }

  const wrap = (path: Path, kind: 'object' | 'array') => {
    handleResult(kind === 'object' ? wrapInObject(data, path) : wrapInArray(data, path))
  }

  const ctx: TreeRowContext = {
    collapsed,
    toggleCollapse,
    autoEditPath,
    consumeAutoEdit,
    openMenu: (path, x, y) => setMenu({ path, x, y }),
    addToContainer,
    addSibling,
    duplicate,
    remove,
    wrap,
    renameKey: handleRenameKey,
    setValue,
    changeType,
    searchVisible: visibleKeys,
    searchMatched: matchedKeys,
    searchCurrent: currentMatchPath
  }

  const rootIsObject = isDataObject(data)
  const rootIsArray = Array.isArray(data)
  const rootEntriesAll: RootEntry[] = rootIsObject
    ? Object.keys(data).map((key) => ({
        key,
        value: data[key] as DataValue,
        path: [key] as Path
      }))
    : rootIsArray
      ? (data as DataValue[]).map((value, index) => ({
          key: index,
          value,
          path: [index] as Path
        }))
      : []
  const rootEntries = visibleKeys
    ? rootEntriesAll.filter((entry) => visibleKeys.has(pathKey(entry.path)))
    : rootEntriesAll
  const shownRootEntries = rootEntries.slice(0, rootVisible)
  const hiddenRootCount = rootEntries.length - shownRootEntries.length

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = active.data.current?.path as Path | undefined
    const to = over.data.current?.path as Path | undefined
    if (!from || !to) return
    if (!pathEquals(parentPath(from), parentPath(to))) return
    handleResult(moveItem(data, from, to))
  }

  const menuValueResult = menu ? getAtPath(data, menu.path) : null
  const menuParentResult = menu ? getAtPath(data, parentPath(menu.path)) : null
  const menuValue = menuValueResult?.ok ? menuValueResult.value : null
  const menuParent = menuParentResult?.ok ? menuParentResult.value : null
  const menuKey = menu ? menu.path[menu.path.length - 1] : undefined
  const canAddChild = isDataObject(menuValue) || Array.isArray(menuValue)
  const canAddSibling =
    menu !== null &&
    menu.path.length > 0 &&
    ((isDataObject(menuParent) && typeof menuKey === 'string') ||
      (Array.isArray(menuParent) && typeof menuKey === 'number'))
  const siblingIsArray = Array.isArray(menuParent)

  return (
    <>
      <div className="tree-view">
        <div className="tree-toolbar">
          {rootIsObject || rootIsArray ? (
            <>
              <button
                type="button"
                className="tree-tool-btn"
                onClick={() => setCollapsed(new Set(allContainerPaths()))}
              >
                {actions.collapseAll}
              </button>
              <button
                type="button"
                className="tree-tool-btn"
                onClick={() => setCollapsed(new Set())}
              >
                {actions.expandAll}
              </button>
            </>
          ) : null}
          <div className="tree-search" role="search">
            <input
              type="search"
              className="ui-input tree-search-input"
              aria-label={searchCopy.label}
              placeholder={searchCopy.placeholder}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
            {searchActive ? (
              <span className="tree-search-count" aria-live="polite">
                {matches.length === 0
                  ? searchCopy.noMatches
                  : `${matches.length} ${searchCopy.matches} (${Math.min(currentMatch, matches.length - 1) + 1})`}
              </span>
            ) : null}
            <button
              type="button"
              className="tree-tool-btn tree-nav-btn"
              aria-label={searchCopy.previous}
              title={searchCopy.previous}
              disabled={matches.length === 0}
              onClick={() => moveMatch(-1)}
            >
              <ChevronUp size={13} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="tree-tool-btn tree-nav-btn"
              aria-label={searchCopy.next}
              title={searchCopy.next}
              disabled={matches.length === 0}
              onClick={() => moveMatch(1)}
            >
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            <input
              className="ui-input tree-search-replace"
              aria-label={searchCopy.replacePlaceholder}
              placeholder={searchCopy.replacePlaceholder}
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
            />
            <button
              type="button"
              className="tree-tool-btn"
              disabled={!searchActive || matches.length === 0}
              onClick={handleReplaceAll}
            >
              {searchCopy.replaceAll}
            </button>
          </div>
        </div>
        <div className="tree-tree" data-tree-root="" role="region" aria-label={copy.ariaLabel}>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            {rootIsObject || rootIsArray ? (
              <>
                {rootEntries.length === 0 ? (
                  <p className="tree-empty">
                    {searchActive
                      ? searchCopy.noMatches
                      : rootIsArray
                        ? copy.emptyArray
                        : copy.emptyObject}
                  </p>
                ) : (
                  <div className="tree-children tree-root-children" role="group">
                    <SortableContext
                      items={shownRootEntries.map((entry) => pathKey(entry.path))}
                      strategy={verticalListSortingStrategy}
                    >
                      {shownRootEntries.map((entry) => (
                        <TreeRow
                          key={pathKey(entry.path)}
                          path={entry.path}
                          labelKey={entry.key}
                          value={entry.value}
                          depth={0}
                          isArrayItem={rootIsArray}
                          ctx={ctx}
                        />
                      ))}
                    </SortableContext>
                  </div>
                )}
                {hiddenRootCount > 0 ? (
                  <button
                    type="button"
                    className="tree-add-inline tree-show-more"
                    onClick={() => setRootVisible((count) => count + ROOT_PAGE)}
                  >
                    {copy.showMore} ({hiddenRootCount})
                  </button>
                ) : null}
                {!searchActive ? (
                  <button
                    type="button"
                    className="tree-add-inline tree-add-root"
                    onClick={() => addToContainer([])}
                  >
                    <Plus size={13} aria-hidden="true" />
                    {rootIsArray ? actions.addItem : actions.addField}
                  </button>
                ) : null}
              </>
            ) : (
              <div className="tree-root-primitive">
                <SortableContext items={[pathKey([])]} strategy={verticalListSortingStrategy}>
                  <TreeRow
                    path={[]}
                    labelKey={copy.rootLabel}
                    value={data}
                    depth={0}
                    isRoot
                    isArrayItem={false}
                    ctx={ctx}
                  />
                </SortableContext>
              </div>
            )}
          </DndContext>
        </div>
      </div>

      {menu && menuValueResult?.ok ? (
        <RowMenu
          menu={menu}
          canAddChild={canAddChild}
          childIsArray={Array.isArray(menuValue)}
          canAddSibling={canAddSibling}
          siblingIsArray={siblingIsArray}
          canDuplicate={menu.path.length > 0}
          canWrap
          canRemove={menu.path.length > 0}
          onAddChild={() => addToContainer(menu.path)}
          onAddSibling={() => addSibling(menu.path)}
          onDuplicate={() => duplicate(menu.path)}
          onWrapObject={() => wrap(menu.path, 'object')}
          onWrapArray={() => wrap(menu.path, 'array')}
          onRemove={() => remove(menu.path)}
          onClose={closeMenu}
        />
      ) : null}
    </>
  )
}
