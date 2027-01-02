import { z } from 'zod'
import { storedApiProjectSchema } from '@/domain/api/schema'
import { nodeDocumentSchema } from '@/domain/node/schema'
import { customTemplateSchema } from '@/domain/node/templates-schema'
import { environmentSchema, savedRequestSchema } from '@/domain/request/schema'

export const PROJECT_BUNDLE_KIND = 'nodi-project-bundle'
export const PROJECT_BUNDLE_VERSION = 1

export const projectBundleSchema = z.object({
  kind: z.literal(PROJECT_BUNDLE_KIND),
  version: z.literal(PROJECT_BUNDLE_VERSION),
  exportedAt: z.string().optional(),
  nodes: z.array(nodeDocumentSchema).default([]),
  requests: z.array(savedRequestSchema).default([]),
  environments: z.array(environmentSchema).default([]),
  apis: z.array(storedApiProjectSchema).default([]),
  templates: z.array(customTemplateSchema).default([])
})

export type ProjectBundle = z.infer<typeof projectBundleSchema>

export interface ProjectSelection {
  nodeIds?: string[]
  requestIds?: string[]
  environmentIds?: string[]
  apiIds?: string[]
  templateIds?: string[]
}

export interface ProjectImportSummary {
  nodes: number
  requests: number
  environments: number
  apis: number
  templates: number
}
