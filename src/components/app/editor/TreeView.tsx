import { useCallback, useEffect, useState } from 'react'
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
import { Plus } from 'lucide-react'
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
import type { DataObject, DataValue, Path } from '@/domain/node/types'
import { hasOwnKey, isDataObject } from '@/domain/node/value'
import { es } from '@/i18n/es'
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

export function TreeView() {
  const node = useEditorStore((state) => state.node)
  const updateData = useEditorStore((state) => state.updateData)
  const { toast } = useToast()

  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set())
  const [autoEditPath, setAutoEditPath] = useState<string | null>(null)
  const [menu, setMenu] = useState<RowMenuState | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const nodeId = node?.id
  useEffect(() => {
    setCollapsed(new Set())
    setAutoEditPath(null)
    setMenu(null)
  }, [nodeId])

  const closeMenu = useCallback(() => setMenu(null), [])
  const consumeAutoEdit = useCallback(() => setAutoEditPath(null), [])

  if (!node) return null
  const data = node.data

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
    changeType
  }

  const rootIsObject = isDataObject(data)
  const rootIsArray = Array.isArray(data)
  const rootEntries: RootEntry[] = rootIsObject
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
      <div className="tree-view" data-tree-root="" role="tree" aria-label={copy.ariaLabel}>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          {rootIsObject || rootIsArray ? (
            <>
              {rootEntries.length === 0 ? (
                <p className="tree-empty">{rootIsArray ? copy.emptyArray : copy.emptyObject}</p>
              ) : (
                <div className="tree-children tree-root-children" role="group">
                  <SortableContext
                    items={rootEntries.map((entry) => pathKey(entry.path))}
                    strategy={verticalListSortingStrategy}
                  >
                    {rootEntries.map((entry) => (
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
              <button
                type="button"
                className="tree-add-inline tree-add-root"
                onClick={() => addToContainer([])}
              >
                <Plus size={13} aria-hidden="true" />
                {rootIsArray ? actions.addItem : actions.addField}
              </button>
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
