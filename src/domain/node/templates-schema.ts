import { z } from 'zod'
import { dataValueSchema, formatIdSchema } from './schema'
import { TEMPLATE_CATEGORIES, type CustomTemplate, type NodeTemplate } from './templates'

export const templateIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{1,39}$/, 'El id debe ser un slug en minúsculas (a-z, 0-9, _).')

const nodeTemplateBaseSchema = z.object({
  id: templateIdSchema,
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(200),
  format: formatIdSchema,
  category: z.enum(TEMPLATE_CATEGORIES),
  data: dataValueSchema
})

export const nodeTemplateSchema: z.ZodType<NodeTemplate> = nodeTemplateBaseSchema

export const customTemplateSchema: z.ZodType<CustomTemplate> = nodeTemplateBaseSchema.extend({
  category: z.literal('personal'),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1)
})
