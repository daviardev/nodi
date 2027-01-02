/** Nodi · Dominio de peticiones del Playground (AGENTS.md §11). */

import type { RequestAssertion, RequestExtract } from '@/domain/runner/types'

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const
export type RequestMethod = (typeof HTTP_METHODS)[number]

export interface KeyValueEntry {
  key: string
  value: string
  enabled: boolean
}

export const BODY_TYPES = ['none', 'json', 'text', 'form'] as const
export type BodyType = (typeof BODY_TYPES)[number]

export interface RequestBody {
  type: BodyType
  content: string
}

export type AuthConfig =
  | { type: 'none' }
  | { type: 'bearer'; token: string }
  | { type: 'basic'; username: string; password: string }
  | { type: 'apiKey'; key: string; value: string; in: 'header' | 'query' }

export const AUTH_TYPES = ['none', 'bearer', 'basic', 'apiKey'] as const
export type AuthType = (typeof AUTH_TYPES)[number]

export interface SavedRequest {
  id: string
  name: string
  method: RequestMethod
  url: string
  params: KeyValueEntry[]
  headers: KeyValueEntry[]
  body: RequestBody
  auth: AuthConfig
  folder?: string | null
  mock?: MockResponse | null
  /** Aserciones del runner local (opcionales). */
  tests?: RequestAssertion[]
  /** Extracciones de variables para encadenar peticiones del runner. */
  extracts?: RequestExtract[]
  createdAt?: string
  updatedAt?: string
}

export interface HistoryRequestSnapshot {
  method: RequestMethod
  url: string
  params: KeyValueEntry[]
  headers: KeyValueEntry[]
  body: RequestBody
  auth: AuthConfig
  folder?: string | null
}

export interface StoredHistoryEntry {
  id: string
  at: string
  name: string
  method: RequestMethod
  url: string
  status: number | null
  statusText?: string
  durationMs: number
  ok: boolean
  error?: string
  local?: boolean
  favorite?: boolean
  request?: HistoryRequestSnapshot
}

export interface MockResponse {
  status: number
  statusText: string
  headers: KeyValueEntry[]
  body: string
  savedAt: string
}

export type SavedRequestPatch = Partial<Omit<SavedRequest, 'id' | 'createdAt' | 'updatedAt'>>

export interface NewSavedRequestInput {
  name: string
  method?: RequestMethod
  url?: string
  params?: KeyValueEntry[]
  headers?: KeyValueEntry[]
  body?: RequestBody
  auth?: AuthConfig
  folder?: string | null
  mock?: MockResponse | null
  tests?: RequestAssertion[]
  extracts?: RequestExtract[]
}

export interface EnvironmentVariable {
  key: string
  value: string
  enabled: boolean
  /** Las variables secretas solo viven en memoria de sesión, nunca en Supabase. */
  secret?: boolean
}

export interface Environment {
  id: string
  name: string
  variables: EnvironmentVariable[]
  createdAt?: string
  updatedAt?: string
}

export type EnvironmentPatch = Partial<Omit<Environment, 'id' | 'createdAt' | 'updatedAt'>>

export interface NewEnvironmentInput {
  name: string
  variables?: EnvironmentVariable[]
}

export interface RequestWarning {
  code: string
  message: string
}

export function createDefaultRequest(name = 'Nueva petición'): SavedRequest {
  return {
    id: '',
    name,
    method: 'GET',
    url: '',
    params: [],
    headers: [],
    body: { type: 'none', content: '' },
    auth: { type: 'none' },
    mock: null
  }
}

export function createDefaultEnvironment(name = 'Entorno'): Environment {
  return {
    id: '',
    name,
    variables: []
  }
}

export function isRequestMethod(value: string): value is RequestMethod {
  return (HTTP_METHODS as readonly string[]).includes(value)
}
