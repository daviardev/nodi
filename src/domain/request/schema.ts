import { z } from 'zod'
import { ASSERTION_KINDS } from '@/domain/runner/types'
import { AUTH_TYPES, BODY_TYPES, HTTP_METHODS } from './types'

export const requestMethodSchema = z.enum(HTTP_METHODS)

export const keyValueEntrySchema = z.object({
  key: z.string(),
  value: z.string(),
  enabled: z.boolean().default(true)
})

export const requestBodySchema = z.object({
  type: z.enum(BODY_TYPES),
  content: z.string()
})

export const authConfigSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('none') }),
  z.object({ type: z.literal('bearer'), token: z.string() }),
  z.object({ type: z.literal('basic'), username: z.string(), password: z.string() }),
  z.object({
    type: z.literal('apiKey'),
    key: z.string(),
    value: z.string(),
    in: z.enum(['header', 'query'])
  })
])

export const authTypeSchema = z.enum(AUTH_TYPES)

export const mockResponseSchema = z.object({
  status: z.number().int().min(100).max(599),
  statusText: z.string(),
  headers: z.array(keyValueEntrySchema),
  body: z.string(),
  savedAt: z.string()
})

export const historyRequestSnapshotSchema = z.object({
  method: requestMethodSchema,
  url: z.string(),
  params: z.array(keyValueEntrySchema),
  headers: z.array(keyValueEntrySchema),
  body: requestBodySchema,
  auth: authConfigSchema,
  folder: z.string().nullable().optional()
})

export const storedHistoryEntrySchema = z.object({
  id: z.string().min(1),
  at: z.string().min(1),
  name: z.string(),
  method: requestMethodSchema,
  url: z.string(),
  status: z.number().int().nullable(),
  statusText: z.string().optional(),
  durationMs: z.number().nonnegative(),
  ok: z.boolean(),
  error: z.string().optional(),
  local: z.boolean().optional(),
  favorite: z.boolean().optional(),
  request: historyRequestSnapshotSchema.optional()
})

export const requestAssertionSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(ASSERTION_KINDS),
  target: z.string().optional(),
  value: z.string().optional(),
  enabled: z.boolean().default(true)
})

export const requestExtractSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  path: z.string().trim().min(1),
  enabled: z.boolean().default(true)
})

export const savedRequestSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  method: requestMethodSchema,
  url: z.string(),
  params: z.array(keyValueEntrySchema),
  headers: z.array(keyValueEntrySchema),
  body: requestBodySchema,
  auth: authConfigSchema,
  folder: z.string().nullable().optional(),
  mock: mockResponseSchema.nullable().optional(),
  tests: z.array(requestAssertionSchema).optional(),
  extracts: z.array(requestExtractSchema).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
})

export const environmentVariableSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
  enabled: z.boolean().default(true),
  secret: z.boolean().optional()
})

export const environmentSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  variables: z.array(environmentVariableSchema),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional()
})
