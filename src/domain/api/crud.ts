import type { FlowResponseFormat, FlowStep } from '@/domain/flows'
import type { DataObject, DataValue } from '@/domain/node/types'
import { isPlainObject } from '@/domain/node/value'
import type { EndpointInputField, InputType, NewApiEndpointInput } from './types'

export interface CrudDraft {
  resource: string
  suggestedName: string
  suggestedSlug: string
  endpoints: NewApiEndpointInput[]
}

const RESOURCE_SEPARATOR = /[^a-z0-9]+/g

/** Slug legible para recurso/API a partir del nombre del nodo. */
export function slugifyResource(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const slug = normalized
    .replace(RESOURCE_SEPARATOR, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
  return slug.length > 0 ? slug : 'recurso'
}

function inputTypeOf(value: DataValue | undefined): InputType {
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  if (Array.isArray(value)) return 'array'
  if (value !== null && typeof value === 'object') return 'object'
  return 'string'
}

function bodyFieldsFromRow(row: DataObject): EndpointInputField[] {
  const fields: EndpointInputField[] = []
  for (const key of Object.keys(row)) {
    if (key === 'id') continue
    const value = row[key] as DataValue
    fields.push({
      name: key,
      in: 'body',
      type: inputTypeOf(value),
      required: false,
      default: value === undefined ? null : value
    })
  }
  return fields
}

function idFieldFromRow(row: DataObject): EndpointInputField {
  const value = row.id
  return {
    name: 'id',
    in: 'path',
    type: inputTypeOf(value) === 'number' ? 'number' : 'string',
    required: true,
    default: value === undefined || value === null ? '1' : value
  }
}

function responseStep(
  id: string,
  status: number,
  body: unknown,
  format: FlowResponseFormat = 'json'
): FlowStep {
  return {
    id,
    name: status === 204 ? 'Sin contenido' : 'Responder',
    type: 'response',
    config: { status, body, format }
  }
}

function notFoundResponse(id: string, resourceLabel: string): FlowStep {
  return responseStep(
    id,
    404,
    { error: { code: 'not_found', message: `${resourceLabel} no encontrado` } },
    'json'
  )
}

function bodyRecord(bodyFields: EndpointInputField[]): Record<string, string> {
  const record: Record<string, string> = {}
  for (const field of bodyFields) record[field.name] = `{{request.body.${field.name}}}`
  return record
}

function conditionStep(
  id: string,
  left: string,
  then: FlowStep[],
  otherwise: FlowStep[]
): FlowStep {
  return {
    id,
    name: 'Comprobar resultado',
    type: 'condition',
    config: {
      left,
      op: 'eq',
      right: false,
      then,
      else: otherwise
    }
  }
}

/**
 * Genera los 5 endpoints CRUD (GET lista, GET :id, POST, PUT :id, DELETE :id)
 * sobre un nodo que contiene un arreglo de objetos con `id`.
 */
export function generateCrudEndpoints(node: {
  id: string
  name: string
  data: DataValue
}): CrudDraft {
  const resource = slugifyResource(node.name)
  const sampleRow: DataObject =
    Array.isArray(node.data) && isPlainObject(node.data[0]) ? (node.data[0] as DataObject) : {}
  const bodyFields = bodyFieldsFromRow(sampleRow)
  const idField = idFieldFromRow(sampleRow)
  const record = bodyRecord(bodyFields)
  const basePath = `/${resource}`
  const resourceLabel = node.name

  const listEndpoint: NewApiEndpointInput = {
    name: `Listar ${resourceLabel}`,
    method: 'GET',
    path: basePath,
    input: { fields: [] },
    steps: [
      {
        id: 'listar',
        name: `Listar ${resourceLabel}`,
        type: 'data.read',
        config: { nodeId: node.id }
      },
      responseStep('responder', 200, '{{steps.listar.output}}')
    ],
    response: { status: 200, headers: {}, body: null, format: 'json' },
    published: false
  }

  const getEndpoint: NewApiEndpointInput = {
    name: `Obtener ${resourceLabel}`,
    method: 'GET',
    path: `${basePath}/:id`,
    input: { fields: [idField] },
    steps: [
      {
        id: 'buscar',
        name: 'Buscar por id',
        type: 'data.read',
        config: {
          nodeId: node.id,
          filter: { field: 'id', op: 'eq', value: '{{request.params.id}}' }
        }
      },
      {
        id: 'comprobar',
        name: '¿Existe?',
        type: 'condition',
        config: {
          left: '{{steps.buscar.output}}',
          op: 'empty',
          then: [notFoundResponse('no_encontrado', resourceLabel)],
          else: [responseStep('encontrado', 200, '{{steps.buscar.output[0]}}')]
        }
      }
    ],
    response: { status: 200, headers: {}, body: null, format: 'json' },
    published: false
  }

  const createEndpoint: NewApiEndpointInput = {
    name: `Crear ${resourceLabel}`,
    method: 'POST',
    path: basePath,
    input: { fields: bodyFields },
    steps: [
      {
        id: 'crear',
        name: 'Crear registro',
        type: 'data.create',
        config: { nodeId: node.id, record }
      },
      responseStep('responder', 201, '{{steps.crear.output}}')
    ],
    response: { status: 201, headers: {}, body: null, format: 'json' },
    published: false
  }

  const updateEndpoint: NewApiEndpointInput = {
    name: `Actualizar ${resourceLabel}`,
    method: 'PUT',
    path: `${basePath}/:id`,
    input: { fields: [idField, ...bodyFields] },
    steps: [
      {
        id: 'actualizar',
        name: 'Actualizar registro',
        type: 'data.update',
        config: {
          nodeId: node.id,
          id: '{{request.params.id}}',
          patch: record
        },
        continueOnError: true
      },
      conditionStep(
        'comprobar',
        '{{steps.actualizar.ok}}',
        [notFoundResponse('no_encontrado', resourceLabel)],
        [responseStep('actualizado', 200, '{{steps.actualizar.output}}')]
      )
    ],
    response: { status: 200, headers: {}, body: null, format: 'json' },
    published: false
  }

  const deleteEndpoint: NewApiEndpointInput = {
    name: `Eliminar ${resourceLabel}`,
    method: 'DELETE',
    path: `${basePath}/:id`,
    input: { fields: [idField] },
    steps: [
      {
        id: 'borrar',
        name: 'Eliminar registro',
        type: 'data.delete',
        config: { nodeId: node.id, id: '{{request.params.id}}' },
        continueOnError: true
      },
      conditionStep(
        'comprobar',
        '{{steps.borrar.ok}}',
        [notFoundResponse('no_encontrado', resourceLabel)],
        [responseStep('eliminado', 204, '{{steps.borrar.output}}')]
      )
    ],
    response: { status: 204, headers: {}, body: null, format: 'json' },
    published: false
  }

  const endpointList = [listEndpoint, getEndpoint, createEndpoint, updateEndpoint, deleteEndpoint]
  return {
    resource,
    suggestedName: `${resourceLabel} API`.slice(0, 80),
    suggestedSlug: slugifyResource(`${resourceLabel} API`) || `${resource}-api`,
    endpoints: endpointList
  }
}
