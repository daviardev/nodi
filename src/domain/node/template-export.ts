import { z } from 'zod'
import { customTemplateSchema } from './templates-schema'
import type { CustomTemplate } from './templates'
import { formatIdSchema, dataValueSchema } from './schema'

export const TEMPLATE_BUNDLE_KIND = 'nodi-template'
export const TEMPLATE_BUNDLE_VERSION = 1

export const templateImportSchema = z.object({
  kind: z.literal(TEMPLATE_BUNDLE_KIND).optional(),
  version: z.number().int().positive().optional(),
  template: z.object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(200).default(''),
    format: formatIdSchema,
    data: dataValueSchema
  })
})

export type TemplateImport = {
  name: string
  description: string
  format: CustomTemplate['format']
  data: CustomTemplate['data']
}

export function createTemplateExport(template: CustomTemplate): Record<string, unknown> {
  return {
    kind: TEMPLATE_BUNDLE_KIND,
    version: TEMPLATE_BUNDLE_VERSION,
    template: {
      name: template.name,
      description: template.description,
      format: template.format,
      data: template.data
    }
  }
}

export function parseTemplateExport(
  text: string
): { ok: true; value: TemplateImport } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }
  const parsed = templateImportSchema.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue?.message ?? 'Plantilla no válida.' }
  }
  return { ok: true, value: parsed.data.template }
}

export { customTemplateSchema }
