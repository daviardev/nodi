import type { FlowResponseFormat, FlowStep } from '@/domain/flows'
import type { DataValue } from '@/domain/node/types'
import type { RequestAssertion } from '@/domain/runner/types'

export const API_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
export type ApiMethod = (typeof API_METHODS)[number]

export const INPUT_LOCATIONS = ['path', 'query', 'header', 'body'] as const
export type InputLocation = (typeof INPUT_LOCATIONS)[number]

export const INPUT_TYPES = ['string', 'number', 'boolean', 'object', 'array'] as const
export type InputType = (typeof INPUT_TYPES)[number]

export interface EndpointInputField {
  name: string
  in: InputLocation
  type: InputType
  required: boolean
  default?: DataValue
}

export interface EndpointInput {
  fields: EndpointInputField[]
}

export interface ResponseConfig {
  status: number
  headers?: Record<string, string>
  body: DataValue
  format: FlowResponseFormat
}

export interface EndpointLastRun {
  at: string
  status: number
  durationMs: number
}

export interface ApiProject {
  id: string
  name: string
  slug: string
  description: string
  corsOrigins: string[]
  rateLimitPerMin: number
  createdAt: string
  updatedAt: string
}

export interface ApiEndpoint {
  id: string
  apiId: string
  name: string
  method: ApiMethod
  path: string
  input: EndpointInput
  steps: FlowStep[]
  response: ResponseConfig
  published: boolean
  tests?: RequestAssertion[]
  lastRun?: EndpointLastRun
  createdAt: string
  updatedAt: string
}

export interface NewApiProjectInput {
  name: string
  slug: string
  description?: string
  corsOrigins?: string[]
  rateLimitPerMin?: number
}

export type ApiProjectPatch = Partial<Omit<ApiProject, 'id' | 'createdAt' | 'updatedAt'>>

export interface NewApiEndpointInput {
  name: string
  method: ApiMethod
  path: string
  input?: EndpointInput
  steps?: FlowStep[]
  response?: ResponseConfig
  published?: boolean
  tests?: RequestAssertion[]
}

export type ApiEndpointPatch = Partial<
  Omit<ApiEndpoint, 'id' | 'apiId' | 'createdAt' | 'updatedAt'>
>

export interface EndpointRequestData {
  params: Record<string, string>
  query: Record<string, string>
  headers: Record<string, string>
  body: unknown
}

export interface InputValidationIssue {
  field: string
  message: string
}

export type InputValidationResult =
  | { ok: true; value: EndpointRequestData }
  | { ok: false; code: 'invalid_input'; issues: InputValidationIssue[] }
