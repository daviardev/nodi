import type { Path } from './types'

/** Catálogo de códigos de error del dominio de nodos. */
export type NodeErrorCode =
  | 'invalid_value'
  | 'key_empty'
  | 'key_forbidden'
  | 'key_duplicate'
  | 'number_not_finite'
  | 'max_depth_exceeded'
  | 'cycle_detected'
  | 'invalid_path'
  | 'path_not_found'
  | 'path_exists'
  | 'type_mismatch'
  | 'index_out_of_range'
  | 'invalid_move'
  | 'invalid_root'

export interface DomainError {
  code: NodeErrorCode
  message: string
  path?: Path
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: DomainError }

export const NODE_ERROR_MESSAGES: Record<NodeErrorCode, string> = {
  invalid_value: 'El valor no es un dato válido (JSON-safe).',
  key_empty: 'Las claves no pueden estar vacías.',
  key_forbidden: 'Esa clave está reservada y no se puede usar.',
  key_duplicate: 'Ya existe una clave con ese nombre.',
  number_not_finite: 'Los números deben ser finitos.',
  max_depth_exceeded: 'La estructura supera la profundidad máxima permitida (32).',
  cycle_detected: 'La estructura contiene referencias circulares.',
  invalid_path: 'La ruta no es válida.',
  path_not_found: 'La ruta no existe en el nodo.',
  path_exists: 'Ya existe un valor en esa ruta.',
  type_mismatch: 'El contenedor no coincide con la ruta.',
  index_out_of_range: 'El índice está fuera del rango permitido.',
  invalid_move: 'No se puede mover un valor a esa posición.',
  invalid_root: 'La raíz del nodo no puede quedar vacía en esa operación.'
}

export function ok<T>(value: T): Result<T> {
  return { ok: true, value }
}

export function fail<T = never>(code: NodeErrorCode, path?: Path): Result<T> {
  const error: DomainError = { code, message: NODE_ERROR_MESSAGES[code] }
  if (path && path.length > 0) error.path = [...path]
  return { ok: false, error }
}
