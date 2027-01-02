import { readJsonPath } from '@/domain/request/json-path'
import type { AssertionResult, RequestAssertion, RequestExtract, RunnerResponse } from './types'

function stringifyValue(value: unknown): string {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

function parseJsonBody(bodyText: string): unknown {
  try {
    return JSON.parse(bodyText) as unknown
  } catch {
    return undefined
  }
}

function findHeader(headers: Record<string, string>, name: string): string | undefined {
  const wanted = name.trim().toLowerCase()
  if (wanted.length === 0) return undefined
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) return value
  }
  return undefined
}

/** Evalúa las aserciones activas contra una respuesta normalizada. */
export function evaluateAssertions(
  assertions: readonly RequestAssertion[] | undefined,
  response: RunnerResponse
): AssertionResult[] {
  const active = (assertions ?? []).filter((assertion) => assertion.enabled)
  return active.map((assertion) => {
    const expected = assertion.value ?? ''
    if (assertion.kind === 'status') {
      const wanted = Number(expected.trim())
      const passed = Number.isFinite(wanted) && response.status === wanted
      return {
        assertion,
        passed,
        detail: `Esperado ${expected} · recibido ${response.status}`
      }
    }
    if (assertion.kind === 'contains') {
      const passed = expected.length === 0 || response.bodyText.includes(expected)
      return {
        assertion,
        passed,
        detail: passed ? `Contiene "${expected}"` : `No contiene "${expected}"`
      }
    }
    if (assertion.kind === 'jsonPath') {
      const path = assertion.target?.trim() ?? ''
      const parsed = parseJsonBody(response.bodyText)
      if (parsed === undefined) {
        return { assertion, passed: false, detail: 'La respuesta no es JSON válido' }
      }
      const found = readJsonPath(parsed, path)
      if (!found.found) {
        return { assertion, passed: false, detail: `No existe la ruta "${path}"` }
      }
      const actual = stringifyValue(found.value)
      const passed = actual === expected
      return {
        assertion,
        passed,
        detail: `${path} = ${actual}${passed ? '' : ` · esperado ${expected}`}`
      }
    }
    const headerName = assertion.target?.trim() ?? ''
    const actual = findHeader(response.headers, headerName)
    if (actual === undefined) {
      return { assertion, passed: false, detail: `Falta la cabecera "${headerName}"` }
    }
    const passed = expected.trim().length === 0 || actual === expected
    return {
      assertion,
      passed,
      detail: `${headerName}: ${actual}${passed ? '' : ` · esperado ${expected}`}`
    }
  })
}

/** Extrae variables de la respuesta JSON según las reglas activas. */
export function extractVariables(
  extracts: readonly RequestExtract[] | undefined,
  response: RunnerResponse
): Record<string, string> {
  const active = (extracts ?? []).filter((extract) => extract.enabled)
  if (active.length === 0) return {}
  const parsed = parseJsonBody(response.bodyText)
  if (parsed === undefined) return {}
  const values: Record<string, string> = {}
  for (const extract of active) {
    const name = extract.name.trim()
    const path = extract.path.trim()
    if (name.length === 0 || path.length === 0) continue
    const found = readJsonPath(parsed, path)
    if (!found.found) continue
    values[name] = stringifyValue(found.value)
  }
  return values
}

/** Una petición pasa si respondió < 400 y todas sus aserciones activas pasan. */
export function itemPassed(responseOk: boolean, assertions: readonly AssertionResult[]): boolean {
  return responseOk && assertions.every((result) => result.passed)
}
