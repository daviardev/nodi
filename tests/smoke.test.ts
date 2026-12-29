import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('proyecto', () => {
  it('usa el nombre nodi en package.json', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

    expect(pkg.name).toBe('nodi')
  })
})
