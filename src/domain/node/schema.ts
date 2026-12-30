import { z } from 'zod'
import { validateTree } from './tree-ops'
import {
  FORMAT_IDS,
  NODE_NAME_MAX_LENGTH,
  type DataValue,
  type NodeDocument,
  type Path
} from './types'
import { isValidPath } from './path'

export const formatIdSchema = z.enum(FORMAT_IDS)

export const pathSchema: z.ZodType<Path> = z
  .array(z.union([z.string(), z.number().int().nonnegative()]))
  .refine((path) => isValidPath(path), { message: 'Ruta no válida' })

/**
 * Árbol canónico validado con las reglas de dominio (JSON-safe, claves,
 * profundidad y ciclos). Se valida sobre la entrada original para no perder
 * claves como `__proto__` que un parseo estructural podría descartar.
 */
export const dataValueSchema: z.ZodType<DataValue> = z.custom<DataValue>(
  (value) => validateTree(value).ok,
  { message: 'El árbol no es un dato JSON-safe válido.' }
)

export const nodeNameSchema = z
  .string()
  .trim()
  .min(1, 'El nombre no puede estar vacío')
  .max(NODE_NAME_MAX_LENGTH, `El nombre admite como máximo ${NODE_NAME_MAX_LENGTH} caracteres`)

export const nodeDocumentSchema: z.ZodType<NodeDocument> = z.object({
  id: z.uuid(),
  name: nodeNameSchema,
  format: formatIdSchema,
  data: dataValueSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime()
})

export const nodeVersionSchema: z.ZodType<import('./types').NodeVersion> = z.object({
  id: z.string().min(1),
  nodeId: z.string().min(1),
  name: nodeNameSchema,
  format: formatIdSchema,
  data: dataValueSchema,
  label: z.string().trim().max(80).optional(),
  createdAt: z.string().min(1)
})
