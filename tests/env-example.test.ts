import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const envExample = readFileSync(new URL('../.env.example', import.meta.url), 'utf8')

function parseEntries(text: string): Record<string, string> {
  const entries: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const clean = line.trim()
    if (!clean || clean.startsWith('#')) continue
    const index = clean.indexOf('=')
    if (index === -1) continue
    entries[clean.slice(0, index)] = clean.slice(index + 1)
  }
  return entries
}

describe('.env.example', () => {
  const entries = parseEntries(envExample)

  it('documenta todas las variables de AGENTS.md §15', () => {
    const required = [
      'PUBLIC_APP_URL',
      'PUBLIC_SUPABASE_URL',
      'PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
      'GITHUB_TOKEN_ENCRYPTION_KEY',
      'SECRETS_ENCRYPTION_KEY',
      'CRON_SECRET',
      'PROXY_RATE_LIMIT_PER_MIN'
    ]
    for (const key of required) {
      expect(entries, `falta ${key}`).toHaveProperty(key)
    }
  })

  it('explica que Supabase es opcional para invitado', () => {
    expect(envExample).toMatch(/modo invitado/i)
    expect(envExample).toMatch(/opcional/i)
  })

  it('solo usa valores de ejemplo y nunca secretos reales', () => {
    expect(entries.PUBLIC_SUPABASE_URL).toMatch(/^https:\/\/tu-proyecto\.supabase\.co$/)
    expect(entries.PUBLIC_SUPABASE_ANON_KEY).toMatch(/^tu-/)
    expect(entries.SUPABASE_SERVICE_ROLE_KEY).toMatch(/^tu-/)
    expect(entries.GITHUB_TOKEN_ENCRYPTION_KEY).toMatch(/^reemplaza-/)
    expect(entries.CRON_SECRET).toMatch(/^reemplaza-/)
    expect(envExample).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}/)
  })

  it('no está ignorado por git (se versiona)', () => {
    const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8')
    const ignoresExample = gitignore.split('\n').some((line) => line.trim() === '.env.example')
    expect(ignoresExample).toBe(false)
  })
})
