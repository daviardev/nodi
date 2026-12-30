/**
 * Nodi · Tipos del dominio de nodos (AGENTS.md §8.1).
 * TypeScript puro: sin React, Astro, Supabase ni APIs del navegador.
 */

export const FORMAT_IDS = ['json', 'toml', 'xml', 'csv', 'ts'] as const
export type FormatId = (typeof FORMAT_IDS)[number]

/** Valor JSON-safe: la fuente de verdad de un nodo (árbol canónico). */
export type DataValue = null | boolean | number | string | DataValue[] | DataObject

export type DataArray = DataValue[]

export interface DataObject {
  [key: string]: DataValue
}

/** Ruta interna al árbol: claves de objeto (string) o índices de arreglo (number). */
export type Path = (string | number)[]

/** Profundidad máxima de anidamiento permitida (nivel del árbol canónico). */
export const MAX_TREE_DEPTH = 32

export interface NodeDocument {
  id: string
  name: string
  format: FormatId
  data: DataValue
  /** ISO 8601 UTC */
  createdAt: string
  /** ISO 8601 UTC */
  updatedAt: string
}

export const NODE_NAME_MAX_LENGTH = 120

/** Snapshot local de un nodo para el historial de versiones (`nodi:v1`). */
export interface NodeVersion {
  id: string
  nodeId: string
  name: string
  format: FormatId
  data: DataValue
  /** Etiqueta opcional para identificar la versión. */
  label?: string
  createdAt: string
}
