/// <reference types="astro/client" />

/**
 * Variables públicas expuestas al cliente (`PUBLIC_`).
 * Todas son opcionales: sin Supabase la app debe funcionar en modo invitado (AGENTS.md §15).
 */
interface ImportMetaEnv {
  /** URL base de la instancia (p. ej. `http://localhost:4321`). */
  readonly PUBLIC_APP_URL?: string
  /** URL del proyecto Supabase. Opcional: sin ella la app corre en invitado. */
  readonly PUBLIC_SUPABASE_URL?: string
  /** Anon/publishable key de Supabase (protegida por RLS). Opcional. */
  readonly PUBLIC_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/**
 * Variables de servidor (nunca prefijadas con `PUBLIC_`).
 * Solo se leen en `src/lib/**`, `src/runtime/server.ts` y rutas `src/pages/api/**` / `src/pages/auth/**`.
 */
/** Módulos internos de Monaco importados como efectos secundarios (features y lenguajes). */
declare module 'monaco-editor/editor/browser/*'
declare module 'monaco-editor/editor/contrib/*'
declare module 'monaco-editor/features/*'
declare module 'monaco-editor/languages/*'

declare namespace NodeJS {
  interface ProcessEnv {
    readonly PUBLIC_APP_URL?: string
    readonly PUBLIC_SUPABASE_URL?: string
    readonly PUBLIC_SUPABASE_ANON_KEY?: string
    /** Solo `src/lib/supabase/admin.ts` (service role de Supabase). */
    readonly SUPABASE_SERVICE_ROLE_KEY?: string
    /** Clave base64 de 32 bytes para cifrar tokens de GitHub (AES-256-GCM). */
    readonly GITHUB_TOKEN_ENCRYPTION_KEY?: string
    /** Opcional; si falta se usa `GITHUB_TOKEN_ENCRYPTION_KEY` para secretos de API. */
    readonly SECRETS_ENCRYPTION_KEY?: string
    /** Secreto del header `Authorization: Bearer` en `/api/cron/tick` (v1.1). */
    readonly CRON_SECRET?: string
    /** Límite por minuto del proxy del Playground (default 60). */
    readonly PROXY_RATE_LIMIT_PER_MIN?: string
  }
}
