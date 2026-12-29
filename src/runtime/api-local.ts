import { buildSamplePath, validateEndpointRequest } from '@/domain/api'
import type { ApiEndpoint, EndpointRequestData } from '@/domain/api/types'
import type { RunResult } from '@/domain/flows/types'
import { runEndpointLocal, type LocalRunOptions } from './local'

/**
 * Ejecuta un endpoint en el runtime local (invitado o conectado):
 * 1) valida la entrada contra `endpoint.input`,
 * 2) arma la ruta concreta sustituyendo `:params`,
 * 3) corre el flujo sobre una copia sandbox de los nodos locales.
 */
export async function runEndpointRequestLocal(
  endpoint: ApiEndpoint,
  request: EndpointRequestData,
  options: LocalRunOptions = {}
): Promise<RunResult> {
  const validation = validateEndpointRequest(endpoint.input, request)
  if (!validation.ok) {
    return {
      status: 400,
      headers: {},
      body: {
        error: { code: validation.code, message: 'Entrada no válida.', details: validation.issues }
      },
      format: 'json',
      trace: [],
      logs: validation.issues.map((issue) => `${issue.field}: ${issue.message}`)
    }
  }

  const value = validation.value
  const concretePath = buildSamplePath(endpoint.path, value.params)
  return runEndpointLocal(
    endpoint,
    {
      method: endpoint.method,
      path: concretePath,
      params: value.params,
      query: value.query,
      headers: value.headers,
      body: value.body
    },
    options
  )
}
