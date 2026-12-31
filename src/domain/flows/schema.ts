import { z } from 'zod'
import { FILTER_OPS, FLOW_RESPONSE_FORMATS, STEP_TYPES, type FlowStep } from './types'

export const flowStepSchema: z.ZodType<FlowStep> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    type: z.enum(STEP_TYPES),
    name: z.string(),
    config: z.record(z.string(), z.unknown()),
    continueOnError: z.boolean().optional(),
    position: z.object({ x: z.number(), y: z.number() }).optional()
  })
)

const pathSchema = z.array(z.union([z.string(), z.number().int().nonnegative()]))
const stringRecordSchema = z.record(z.string(), z.unknown())

const filterSchema = z.object({
  field: z.string().min(1),
  op: z.enum(FILTER_OPS),
  value: z.unknown().optional()
})

const sortSchema = z.object({
  field: z.string().min(1),
  dir: z.enum(['asc', 'desc'])
})

const requiredUnknown = z.unknown().refine((value) => value !== undefined, {
  message: 'Campo obligatorio'
})

export const stepConfigSchemas = {
  'http.request': z.object({
    method: z.string().min(1),
    url: z.string().min(1),
    headers: stringRecordSchema.optional(),
    query: stringRecordSchema.optional(),
    body: z.unknown().optional(),
    timeoutMs: z.number().positive().optional(),
    failOnHttpError: z.boolean().optional()
  }),
  'data.read': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional(),
    filter: filterSchema.optional(),
    sort: sortSchema.optional(),
    limit: z.number().int().nonnegative().optional(),
    offset: z.number().int().nonnegative().optional()
  }),
  'data.create': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional(),
    record: stringRecordSchema,
    idField: z.string().min(1).optional()
  }),
  'data.update': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional(),
    id: requiredUnknown,
    patch: stringRecordSchema,
    idField: z.string().min(1).optional()
  }),
  'data.delete': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional(),
    id: requiredUnknown,
    idField: z.string().min(1).optional()
  }),
  'data.count': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional()
  }),
  'data.aggregate': z.object({
    nodeId: z.string().min(1),
    path: pathSchema.optional(),
    field: z.string().min(1).optional(),
    op: z.enum(['sum', 'avg', 'min', 'max', 'count'])
  }),
  'transform.set': z.object({
    map: stringRecordSchema
  }),
  'transform.filter': z.object({
    array: z.unknown(),
    field: z.string().min(1).optional(),
    op: z.enum(FILTER_OPS),
    value: z.unknown().optional()
  }),
  'transform.sort': z.object({
    array: z.unknown(),
    field: z.string().min(1),
    dir: z.enum(['asc', 'desc'])
  }),
  'transform.find': z.object({
    array: z.unknown(),
    field: z.string().min(1).optional(),
    op: z.enum(FILTER_OPS),
    value: z.unknown().optional()
  }),
  'transform.map': z.object({
    array: z.unknown(),
    map: stringRecordSchema
  }),
  'transform.pick': z.object({
    source: requiredUnknown,
    keys: z.array(z.string().min(1)).min(1)
  }),
  'transform.omit': z.object({
    source: requiredUnknown,
    keys: z.array(z.string().min(1)).min(1)
  }),
  'transform.merge': z.object({
    items: requiredUnknown
  }),
  'transform.jsonParse': z.object({
    value: requiredUnknown
  }),
  'text.case': z.object({
    value: requiredUnknown,
    mode: z.enum(['upper', 'lower', 'trim'])
  }),
  'text.replace': z.object({
    value: requiredUnknown,
    search: z.string(),
    replacement: z.string(),
    all: z.boolean().optional()
  }),
  'text.split': z.object({
    value: requiredUnknown,
    separator: z.string()
  }),
  'text.join': z.object({
    array: requiredUnknown,
    separator: z.string()
  }),
  loop: z.object({
    items: requiredUnknown,
    itemName: z
      .string()
      .regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/, 'Usa un identificador simple para itemName.')
      .optional(),
    indexName: z
      .string()
      .regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/, 'Usa un identificador simple para indexName.')
      .optional(),
    steps: z.array(flowStepSchema),
    maxIterations: z.number().int().positive().optional()
  }),
  condition: z.object({
    left: z.unknown(),
    op: z.enum(FILTER_OPS),
    right: z.unknown().optional(),
    then: z.array(flowStepSchema),
    else: z.array(flowStepSchema).optional()
  }),
  response: z.object({
    status: z.number().int().min(100).max(599).default(200),
    headers: stringRecordSchema.optional(),
    body: z.unknown().optional(),
    format: z.enum(FLOW_RESPONSE_FORMATS).default('json')
  })
} as const

export type StepConfigSchemaMap = typeof stepConfigSchemas
