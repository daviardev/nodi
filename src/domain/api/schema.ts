import { z } from 'zod'
import { FLOW_RESPONSE_FORMATS } from '@/domain/flows/types'
import { flowStepSchema } from '@/domain/flows/schema'
import { dataValueSchema } from '@/domain/node/schema'
import { requestAssertionSchema } from '@/domain/request/schema'
import { API_METHODS, INPUT_LOCATIONS, INPUT_TYPES } from './types'

export const apiSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9][a-z0-9-]{2,39}$/, 'El slug debe tener entre 3 y 40 caracteres (a-z, 0-9, -).')

export const apiNameSchema = z
  .string()
  .trim()
  .min(1, 'El nombre no puede estar vacío.')
  .max(80, 'El nombre admite como máximo 80 caracteres.')

export const apiDescriptionSchema = z.string().trim().max(240).optional().default('')

const apiProjectBaseSchema = z.object({
  id: z.string().min(1),
  name: apiNameSchema,
  slug: apiSlugSchema,
  description: z.string().max(240).default(''),
  corsOrigins: z.array(z.string().min(1)).default(['*']),
  rateLimitPerMin: z.number().int().min(1).max(10_000).default(60),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1)
})

export const apiProjectSchema: z.ZodType<import('./types').ApiProject> = apiProjectBaseSchema

export const apiMethodSchema = z.enum(API_METHODS)

export const endpointPathSchema = z
  .string()
  .trim()
  .min(1, 'La ruta no puede estar vacía.')
  .max(200)
  .refine((value) => value.startsWith('/'), 'La ruta debe empezar por «/».')
  .refine((value) => !/\s/.test(value), 'La ruta no puede contener espacios.')

export const endpointInputFieldSchema = z.object({
  name: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z_][A-Za-z0-9_-]*$/,
      'El nombre del campo debe ser un identificador simple (letras, números, _ o -).'
    ),
  in: z.enum(INPUT_LOCATIONS),
  type: z.enum(INPUT_TYPES),
  required: z.boolean().default(false),
  default: dataValueSchema.optional()
})

export const endpointInputSchema = z.object({
  fields: z.array(endpointInputFieldSchema).default([])
})

export const responseConfigSchema = z.object({
  status: z.number().int().min(100).max(599).default(200),
  headers: z.record(z.string(), z.string()).optional(),
  body: dataValueSchema.optional().default(null),
  format: z.enum(FLOW_RESPONSE_FORMATS).default('json')
})

export const apiEndpointSchema: z.ZodType<import('./types').ApiEndpoint> = z.object({
  id: z.string().min(1),
  apiId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  method: apiMethodSchema,
  path: endpointPathSchema,
  input: endpointInputSchema.default({ fields: [] }),
  steps: z.array(flowStepSchema).default([]),
  response: responseConfigSchema,
  published: z.boolean().default(false),
  tests: z.array(requestAssertionSchema).optional(),
  lastRun: z
    .object({
      at: z.string().min(1),
      status: z.number().int(),
      durationMs: z.number().nonnegative()
    })
    .optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1)
})

export const storedApiProjectSchema = apiProjectBaseSchema.extend({
  endpoints: z.array(apiEndpointSchema).default([])
})

export type StoredApiProject = z.infer<typeof storedApiProjectSchema>
