import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import type { FlowStep } from '@/domain/flows/types'
import type { NodeSummary } from '@/storage'
import { es } from '@/i18n/app-es'
import { formatPathInput, parsePathInput } from './flow-helpers'
import { JsonTextarea } from './JsonTextarea'

const copy = es.app.apis.flow
const fieldsCopy = copy.fields

const FILTER_OPS = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains', 'exists', 'empty'] as const
const FORMATS = ['json', 'toml', 'xml', 'csv', 'text'] as const
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

const formatOptions = FORMATS.map((format) => ({ value: format, label: format.toUpperCase() }))

export interface StepConfigFieldsProps {
  step: FlowStep
  nodes: NodeSummary[]
  onChange: (step: FlowStep) => void
  onJsonError?: (key: string, message: string | null) => void
}

export function StepConfigFields({ step, nodes, onChange, onJsonError }: StepConfigFieldsProps) {
  const opOptions = FILTER_OPS.map((op) => ({ value: op, label: copy.ops[op] }))
  const config = step.config
  const setConfig = (patch: Record<string, unknown>) => {
    onChange({ ...step, config: { ...config, ...patch } })
  }
  const jsonError = (field: string) => (message: string | null) =>
    onJsonError?.(`${step.id}:${field}`, message)

  const nodeOptions = [
    { value: '', label: copy.nodePlaceholder },
    ...nodes.map((node) => ({
      value: node.id,
      label: `${node.name} · ${node.format.toUpperCase()}`
    }))
  ]
  const currentNodeId = typeof config.nodeId === 'string' ? config.nodeId : ''
  if (currentNodeId && !nodes.some((node) => node.id === currentNodeId)) {
    nodeOptions.push({ value: currentNodeId, label: currentNodeId })
  }

  const nodeSelect = (
    <Select
      label={fieldsCopy.nodeId}
      value={currentNodeId}
      options={nodeOptions}
      onChange={(event) => setConfig({ nodeId: event.target.value })}
    />
  )

  const pathInput = (
    <Input
      label={fieldsCopy.path}
      placeholder="items"
      value={formatPathInput(config.path as Parameters<typeof formatPathInput>[0])}
      onChange={(event) => {
        const parsed = parsePathInput(event.target.value)
        if (parsed) setConfig({ path: parsed })
        else setConfig({ path: undefined })
      }}
    />
  )

  switch (step.type) {
    case 'data.read': {
      const filter =
        (config.filter as { field?: string; op?: string; value?: unknown } | undefined) ?? {}
      const sort = (config.sort as { field?: string; dir?: string } | undefined) ?? {}
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
          <Input
            label={fieldsCopy.filterField}
            placeholder="estado"
            value={typeof filter.field === 'string' ? filter.field : ''}
            onChange={(event) => {
              const field = event.target.value
              if (field.trim().length === 0) {
                const next = { ...config }
                delete next.filter
                onChange({ ...step, config: next })
              } else {
                setConfig({
                  filter: {
                    field,
                    op: filter.op ?? 'eq',
                    value: filter.value
                  }
                })
              }
            }}
          />
          <Select
            label={fieldsCopy.filterOp}
            value={typeof filter.op === 'string' ? filter.op : 'eq'}
            options={opOptions}
            onChange={(event) =>
              setConfig({
                filter: {
                  field: typeof filter.field === 'string' ? filter.field : '',
                  op: event.target.value,
                  value: filter.value
                }
              })
            }
          />
          <Input
            label={fieldsCopy.filterValue}
            value={
              typeof filter.value === 'string' || typeof filter.value === 'number'
                ? String(filter.value)
                : ''
            }
            onChange={(event) =>
              setConfig({
                filter: {
                  field: typeof filter.field === 'string' ? filter.field : '',
                  op: filter.op ?? 'eq',
                  value: event.target.value
                }
              })
            }
          />
          <Input
            label={fieldsCopy.sortField}
            placeholder="total"
            value={typeof sort.field === 'string' ? sort.field : ''}
            onChange={(event) => {
              const field = event.target.value
              if (field.trim().length === 0) {
                const next = { ...config }
                delete next.sort
                onChange({ ...step, config: next })
              } else {
                setConfig({ sort: { field, dir: sort.dir ?? 'asc' } })
              }
            }}
          />
          <Select
            label={fieldsCopy.sortDir}
            value={typeof sort.dir === 'string' ? sort.dir : 'asc'}
            options={[
              { value: 'asc', label: copy.sortDirs.asc },
              { value: 'desc', label: copy.sortDirs.desc }
            ]}
            onChange={(event) =>
              setConfig({
                sort: {
                  field: typeof sort.field === 'string' ? sort.field : '',
                  dir: event.target.value
                }
              })
            }
          />
          <Input
            label={fieldsCopy.limit}
            type="number"
            min={0}
            value={typeof config.limit === 'number' ? String(config.limit) : ''}
            onChange={(event) => {
              const raw = event.target.value
              if (raw.length === 0) setConfig({ limit: undefined })
              else {
                const parsed = Number(raw)
                setConfig({ limit: Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0 })
              }
            }}
          />
          <Input
            label={fieldsCopy.offset}
            type="number"
            min={0}
            value={typeof config.offset === 'number' ? String(config.offset) : ''}
            onChange={(event) => {
              const raw = event.target.value
              if (raw.length === 0) setConfig({ offset: undefined })
              else {
                const parsed = Number(raw)
                setConfig({ offset: Number.isFinite(parsed) ? Math.max(0, Math.trunc(parsed)) : 0 })
              }
            }}
          />
        </div>
      )
    }

    case 'data.create':
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
          <Input
            label={fieldsCopy.idField}
            placeholder="id"
            value={typeof config.idField === 'string' ? config.idField : ''}
            onChange={(event) => setConfig({ idField: event.target.value || undefined })}
          />
          <JsonTextarea
            label={fieldsCopy.record}
            value={config.record ?? {}}
            onChange={(value) => setConfig({ record: value })}
            onError={jsonError('record')}
          />
        </div>
      )

    case 'data.update':
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
          <Input
            label={fieldsCopy.id}
            value={typeof config.id === 'string' ? config.id : ''}
            onChange={(event) => setConfig({ id: event.target.value })}
          />
          <Input
            label={fieldsCopy.idField}
            placeholder="id"
            value={typeof config.idField === 'string' ? config.idField : ''}
            onChange={(event) => setConfig({ idField: event.target.value || undefined })}
          />
          <JsonTextarea
            label={fieldsCopy.patch}
            value={config.patch ?? {}}
            onChange={(value) => setConfig({ patch: value })}
            onError={jsonError('patch')}
          />
        </div>
      )

    case 'data.delete':
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
          <Input
            label={fieldsCopy.id}
            value={typeof config.id === 'string' ? config.id : ''}
            onChange={(event) => setConfig({ id: event.target.value })}
          />
          <Input
            label={fieldsCopy.idField}
            placeholder="id"
            value={typeof config.idField === 'string' ? config.idField : ''}
            onChange={(event) => setConfig({ idField: event.target.value || undefined })}
          />
        </div>
      )

    case 'data.count':
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
        </div>
      )

    case 'data.aggregate':
      return (
        <div className="ap-config-grid">
          {nodeSelect}
          {pathInput}
          <Select
            label={fieldsCopy.aggregateOp}
            value={typeof config.op === 'string' ? config.op : 'sum'}
            options={(['sum', 'avg', 'min', 'max', 'count'] as const).map((op) => ({
              value: op,
              label: copy.aggregateOps[op]
            }))}
            onChange={(event) => setConfig({ op: event.target.value })}
          />
          <Input
            label={fieldsCopy.aggregateField}
            placeholder="total"
            value={typeof config.field === 'string' ? config.field : ''}
            onChange={(event) => setConfig({ field: event.target.value || undefined })}
          />
        </div>
      )

    case 'transform.set':
      return (
        <div className="ap-config-grid">
          <JsonTextarea
            label={fieldsCopy.map}
            value={config.map ?? {}}
            onChange={(value) => setConfig({ map: value })}
            onError={jsonError('map')}
          />
        </div>
      )

    case 'transform.filter':
    case 'transform.find':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.array}
            placeholder="{{steps.leer.output}}"
            value={typeof config.array === 'string' ? config.array : ''}
            onChange={(event) => setConfig({ array: event.target.value })}
          />
          <Input
            label={fieldsCopy.field}
            placeholder="estado"
            value={typeof config.field === 'string' ? config.field : ''}
            onChange={(event) => setConfig({ field: event.target.value || undefined })}
          />
          <Select
            label={fieldsCopy.op}
            value={typeof config.op === 'string' ? config.op : 'eq'}
            options={opOptions}
            onChange={(event) => setConfig({ op: event.target.value })}
          />
          <Input
            label={fieldsCopy.value}
            value={
              typeof config.value === 'string' || typeof config.value === 'number'
                ? String(config.value)
                : ''
            }
            onChange={(event) => setConfig({ value: event.target.value || undefined })}
          />
        </div>
      )

    case 'transform.sort':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.array}
            placeholder="{{steps.leer.output}}"
            value={typeof config.array === 'string' ? config.array : ''}
            onChange={(event) => setConfig({ array: event.target.value })}
          />
          <Input
            label={fieldsCopy.field}
            placeholder="total"
            value={typeof config.field === 'string' ? config.field : ''}
            onChange={(event) => setConfig({ field: event.target.value })}
          />
          <Select
            label={fieldsCopy.dir}
            value={typeof config.dir === 'string' ? config.dir : 'asc'}
            options={[
              { value: 'asc', label: copy.sortDirs.asc },
              { value: 'desc', label: copy.sortDirs.desc }
            ]}
            onChange={(event) => setConfig({ dir: event.target.value })}
          />
        </div>
      )

    case 'transform.map':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.array}
            placeholder="{{steps.leer.output}}"
            value={typeof config.array === 'string' ? config.array : ''}
            onChange={(event) => setConfig({ array: event.target.value })}
          />
          <JsonTextarea
            label={fieldsCopy.map}
            value={config.map ?? {}}
            onChange={(value) => setConfig({ map: value })}
            onError={jsonError('map')}
          />
          <p className="ap-field-hint">{copy.mapHint}</p>
        </div>
      )

    case 'transform.pick':
    case 'transform.omit': {
      const keys = Array.isArray(config.keys) ? config.keys.join(', ') : ''
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.source}
            placeholder="{{steps.leer.output}}"
            value={typeof config.source === 'string' ? config.source : ''}
            onChange={(event) => setConfig({ source: event.target.value })}
          />
          <Input
            label={fieldsCopy.keys}
            placeholder="id, nombre"
            value={keys}
            onChange={(event) =>
              setConfig({
                keys: event.target.value
                  .split(',')
                  .map((key) => key.trim())
                  .filter((key) => key.length > 0)
              })
            }
          />
        </div>
      )
    }

    case 'transform.merge':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.mergeItems}
            placeholder="{{steps.leer.output}}"
            value={typeof config.items === 'string' ? config.items : ''}
            onChange={(event) => setConfig({ items: event.target.value })}
          />
        </div>
      )

    case 'transform.jsonParse':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.jsonValue}
            placeholder="{{steps.http.output.body}}"
            value={typeof config.value === 'string' ? config.value : ''}
            onChange={(event) => setConfig({ value: event.target.value })}
          />
        </div>
      )

    case 'text.case':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.textValue}
            placeholder="{{steps.leer.output.nombre}}"
            value={typeof config.value === 'string' ? config.value : ''}
            onChange={(event) => setConfig({ value: event.target.value })}
          />
          <Select
            label={fieldsCopy.textMode}
            value={typeof config.mode === 'string' ? config.mode : 'upper'}
            options={(['upper', 'lower', 'trim'] as const).map((mode) => ({
              value: mode,
              label: copy.textModes[mode]
            }))}
            onChange={(event) => setConfig({ mode: event.target.value })}
          />
        </div>
      )

    case 'text.replace':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.textValue}
            placeholder="{{steps.leer.output.nombre}}"
            value={typeof config.value === 'string' ? config.value : ''}
            onChange={(event) => setConfig({ value: event.target.value })}
          />
          <Input
            label={fieldsCopy.search}
            value={typeof config.search === 'string' ? config.search : ''}
            onChange={(event) => setConfig({ search: event.target.value })}
          />
          <Input
            label={fieldsCopy.replacement}
            value={typeof config.replacement === 'string' ? config.replacement : ''}
            onChange={(event) => setConfig({ replacement: event.target.value })}
          />
        </div>
      )

    case 'text.split':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.textValue}
            placeholder="{{steps.leer.output}}"
            value={typeof config.value === 'string' ? config.value : ''}
            onChange={(event) => setConfig({ value: event.target.value })}
          />
          <Input
            label={fieldsCopy.separator}
            value={typeof config.separator === 'string' ? config.separator : ''}
            onChange={(event) => setConfig({ separator: event.target.value })}
          />
        </div>
      )

    case 'text.join':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.array}
            placeholder="{{steps.dividir.output}}"
            value={typeof config.array === 'string' ? config.array : ''}
            onChange={(event) => setConfig({ array: event.target.value })}
          />
          <Input
            label={fieldsCopy.separator}
            value={typeof config.separator === 'string' ? config.separator : ''}
            onChange={(event) => setConfig({ separator: event.target.value })}
          />
        </div>
      )

    case 'loop':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.loopItems}
            placeholder="{{steps.leer.output}}"
            value={typeof config.items === 'string' ? config.items : ''}
            onChange={(event) => setConfig({ items: event.target.value })}
          />
          <Input
            label={fieldsCopy.loopItemName}
            placeholder="item"
            value={typeof config.itemName === 'string' ? config.itemName : ''}
            onChange={(event) => setConfig({ itemName: event.target.value || undefined })}
          />
          <Input
            label={fieldsCopy.loopIndexName}
            placeholder="index"
            value={typeof config.indexName === 'string' ? config.indexName : ''}
            onChange={(event) => setConfig({ indexName: event.target.value || undefined })}
          />
          <Input
            label={fieldsCopy.loopMaxIterations}
            type="number"
            min={1}
            max={100}
            value={typeof config.maxIterations === 'number' ? String(config.maxIterations) : ''}
            onChange={(event) => {
              const raw = event.target.value
              if (raw.length === 0) setConfig({ maxIterations: undefined })
              else {
                const parsed = Number(raw)
                setConfig({
                  maxIterations:
                    Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : undefined
                })
              }
            }}
          />
        </div>
      )

    case 'condition':
      return (
        <div className="ap-config-grid">
          <Input
            label={copy.condition.left}
            placeholder="{{request.query.tipo}}"
            value={typeof config.left === 'string' ? config.left : ''}
            onChange={(event) => setConfig({ left: event.target.value })}
          />
          <Select
            label={copy.condition.op}
            value={typeof config.op === 'string' ? config.op : 'eq'}
            options={opOptions}
            onChange={(event) => setConfig({ op: event.target.value })}
          />
          <Input
            label={copy.condition.right}
            placeholder="vip"
            value={typeof config.right === 'string' ? config.right : ''}
            onChange={(event) => setConfig({ right: event.target.value || undefined })}
          />
        </div>
      )

    case 'http.request':
      return (
        <div className="ap-config-grid">
          <Select
            label={fieldsCopy.method}
            value={typeof config.method === 'string' ? config.method : 'GET'}
            options={METHODS.map((method) => ({ value: method, label: method }))}
            onChange={(event) => setConfig({ method: event.target.value })}
          />
          <Input
            label={fieldsCopy.url}
            placeholder="https://api.ejemplo.dev/datos"
            value={typeof config.url === 'string' ? config.url : ''}
            onChange={(event) => setConfig({ url: event.target.value })}
          />
          <JsonTextarea
            label={fieldsCopy.headers}
            value={config.headers ?? {}}
            onChange={(value) => setConfig({ headers: value })}
            onError={jsonError('headers')}
            rows={3}
          />
          <JsonTextarea
            label={fieldsCopy.query}
            value={config.query ?? {}}
            onChange={(value) => setConfig({ query: value })}
            onError={jsonError('query')}
            rows={3}
          />
          <JsonTextarea
            label={fieldsCopy.body}
            value={config.body ?? ''}
            onChange={(value) => setConfig({ body: value === '' ? undefined : value })}
            onError={jsonError('body')}
            allowPlainText
          />
          <Input
            label={fieldsCopy.timeoutMs}
            type="number"
            min={1}
            placeholder="10000"
            value={typeof config.timeoutMs === 'number' ? String(config.timeoutMs) : ''}
            onChange={(event) => {
              const raw = event.target.value
              if (raw.length === 0) setConfig({ timeoutMs: undefined })
              else {
                const parsed = Number(raw)
                setConfig({ timeoutMs: Number.isFinite(parsed) && parsed > 0 ? parsed : 1 })
              }
            }}
          />
          <label className="ap-checkbox">
            <input
              type="checkbox"
              checked={config.failOnHttpError === true}
              onChange={(event) =>
                setConfig({ failOnHttpError: event.target.checked || undefined })
              }
            />
            <span>{fieldsCopy.failOnHttpError}</span>
          </label>
        </div>
      )

    case 'response':
      return (
        <div className="ap-config-grid">
          <Input
            label={fieldsCopy.status}
            type="number"
            min={100}
            max={599}
            value={typeof config.status === 'number' ? String(config.status) : '200'}
            onChange={(event) => {
              const parsed = Number(event.target.value)
              setConfig({ status: Number.isFinite(parsed) ? Math.trunc(parsed) : 200 })
            }}
          />
          <Select
            label={fieldsCopy.format}
            value={typeof config.format === 'string' ? config.format : 'json'}
            options={formatOptions}
            onChange={(event) => setConfig({ format: event.target.value })}
          />
          <JsonTextarea
            label={fieldsCopy.headers}
            value={config.headers ?? {}}
            onChange={(value) => setConfig({ headers: value })}
            onError={jsonError('headers')}
            rows={3}
          />
          <JsonTextarea
            label={fieldsCopy.body}
            value={config.body ?? ''}
            onChange={(value) => setConfig({ body: value })}
            onError={jsonError('body')}
            allowPlainText
            rows={6}
          />
        </div>
      )

    default:
      return null
  }
}
