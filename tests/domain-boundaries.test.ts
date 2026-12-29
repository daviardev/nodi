import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const domainRoot = fileURLToPath(new URL('../src/domain', import.meta.url))

function listSourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) {
      if (entry === '__fixtures__') continue
      files.push(...listSourceFiles(full))
    } else if (entry.endsWith('.ts') && !entry.endsWith('.test.ts')) {
      files.push(full)
    }
  }
  return files
}

const sourceFiles = listSourceFiles(domainRoot)

describe('fronteras del dominio (AGENTS.md §7.1)', () => {
  it('encuentra los módulos del dominio', () => {
    expect(sourceFiles.length).toBeGreaterThan(10)
  })

  it('no importa React, Astro, Supabase ni SDKs de navegador/servidor', () => {
    const forbidden = [
      /from\s+['"]react['"]/,
      /from\s+['"]astro/,
      /@supabase/,
      /from\s+['"]zustand['"]/
    ]
    for (const file of sourceFiles) {
      const text = readFileSync(file, 'utf8')
      for (const pattern of forbidden) {
        expect(pattern.test(text), `${file} coincide con ${pattern}`).toBe(false)
      }
    }
  })

  it('no usa eval, new Function ni APIs del navegador', () => {
    const forbidden = [
      /\beval\s*\(/,
      /new\s+Function\s*\(/,
      /\bwindow\./,
      /\bdocument\./,
      /\blocalStorage\b/
    ]
    for (const file of sourceFiles) {
      const text = readFileSync(file, 'utf8')
      for (const pattern of forbidden) {
        expect(pattern.test(text), `${file} coincide con ${pattern}`).toBe(false)
      }
    }
  })

  it('solo importa paquetes aprobados en el dominio', () => {
    const allowedPackages = new Set(['zod', 'smol-toml', 'fast-xml-parser', 'papaparse'])
    for (const file of sourceFiles) {
      const text = readFileSync(file, 'utf8')
      const imports = [...text.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(
        (match) => match[1] as string
      )
      for (const specifier of imports) {
        if (specifier.startsWith('.') || specifier.startsWith('@/')) continue
        expect(allowedPackages.has(specifier), `${file} importa ${specifier}`).toBe(true)
      }
    }
  })
})
