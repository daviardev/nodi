import type { LocalStorageAdapter } from './local'

/**
 * Instancia única de `LocalStorageAdapter` cargada de forma perezosa: así el
 * código de validación (Zod y esquemas) no entra en el bundle inicial de `/app`.
 */
let instance: LocalStorageAdapter | null = null
let loading: Promise<LocalStorageAdapter> | null = null
let proxy: LocalStorageAdapter | null = null

function load(): Promise<LocalStorageAdapter> {
  if (instance) return Promise.resolve(instance)
  if (!loading) {
    loading = import('./local')
      .then(({ LocalStorageAdapter }) => {
        if (!instance) instance = new LocalStorageAdapter()
        return instance
      })
      .catch((error) => {
        loading = null
        throw error
      })
  }
  return loading
}

/** Precarga el adaptador local (lo usa `workspace.init`). */
export function preloadLocalAdapter(): Promise<LocalStorageAdapter> {
  return load()
}

export function getLocalAdapter(): LocalStorageAdapter {
  if (!proxy) {
    proxy = new Proxy({} as LocalStorageAdapter, {
      get(_target, prop) {
        if (prop === 'kind') return 'local'
        if (prop === 'then') return undefined
        return (...args: unknown[]) => {
          if (instance) {
            const value = Reflect.get(instance, prop, instance)
            if (typeof value === 'function') return value.apply(instance, args)
            return value
          }
          return load().then((adapter) => {
            const value = Reflect.get(adapter, prop, adapter)
            if (typeof value === 'function') return value.apply(adapter, args)
            return value
          })
        }
      }
    })
  }
  return proxy
}

/** Reinicia la instancia (tests). */
export function resetLocalAdapter(): void {
  instance = null
  loading = null
  proxy = null
}
