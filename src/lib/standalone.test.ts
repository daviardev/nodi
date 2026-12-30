import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { generateCrudEndpoints } from '@/domain/api/crud'
import { buildStandaloneServer } from './standalone'
import type { ApiEndpoint, ApiProject } from '@/domain/api/types'

const node = {
  id: 'node-1',
  name: 'Pokemones',
  data: [
    { id: 1, nombre: 'Pikachu', tipo: 'eléctrico' },
    { id: 2, nombre: 'Charmander', tipo: 'fuego' }
  ]
}

function makeApi(): {
  api: Pick<ApiProject, 'name' | 'slug' | 'description'>
  endpoints: ApiEndpoint[]
} {
  const draft = generateCrudEndpoints(node)
  const api = { name: draft.suggestedName, slug: draft.suggestedSlug, description: draft.resource }
  const endpoints: ApiEndpoint[] = draft.endpoints.map((endpoint, index) => ({
    ...endpoint,
    id: `endpoint-${index}`,
    apiId: 'api-1',
    input: endpoint.input ?? { fields: [] },
    steps: endpoint.steps ?? [],
    response: endpoint.response ?? {
      status: 200,
      headers: {},
      body: null,
      format: 'json' as const
    },
    published: false,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  }))
  return { api, endpoints }
}

let dir = ''
let child: ChildProcess | null = null
const PORT = 43111
let base = ''

async function waitForServer(url: string) {
  const started = Date.now()
  while (Date.now() - started < 8000) {
    try {
      const response = await fetch(url)
      if (response) return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
  throw new Error('El servidor standalone no arrancó')
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'nodi-standalone-'))
  const { api, endpoints } = makeApi()
  const file = join(dir, 'server.mjs')
  await writeFile(file, buildStandaloneServer({ api, endpoints, nodes: [node] }))
  child = spawn(process.execPath, [file], {
    env: { ...process.env, PORT: String(PORT), NODI_DATA_FILE: join(dir, 'data.json') },
    stdio: 'ignore'
  })
  base = `http://127.0.0.1:${PORT}/api/d/${api.slug}`
  await waitForServer(`${base}/pokemones`)
})

afterAll(async () => {
  child?.kill()
  await rm(dir, { recursive: true, force: true })
})

describe('servidor standalone Node de una API local', () => {
  it('ejecuta el CRUD completo con validación, 404 y 405', async () => {
    const list = await fetch(`${base}/pokemones`)
    expect(list.status).toBe(200)
    expect(await list.json()).toHaveLength(2)

    const one = await fetch(`${base}/pokemones/1`)
    expect(one.status).toBe(200)
    expect((await one.json()) as { nombre: string }).toMatchObject({ nombre: 'Pikachu' })

    const missing = await fetch(`${base}/pokemones/999`)
    expect(missing.status).toBe(404)
    expect(((await missing.json()) as { error: { code: string } }).error.code).toBe('not_found')

    const invalidId = await fetch(`${base}/pokemones/abc`)
    expect(invalidId.status).toBe(400)

    const created = await fetch(`${base}/pokemones`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nombre: 'Bulbasaur', tipo: 'planta' })
    })
    expect(created.status).toBe(201)
    const createdBody = (await created.json()) as { id: string; nombre: string }
    expect(createdBody.nombre).toBe('Bulbasaur')
    expect(createdBody.id).toBeTruthy()

    const updated = await fetch(`${base}/pokemones/1`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nombre: 'Raichu', tipo: 'eléctrico' })
    })
    expect(updated.status).toBe(200)
    expect(((await updated.json()) as { nombre: string }).nombre).toBe('Raichu')

    const removed = await fetch(`${base}/pokemones/1`, { method: 'DELETE' })
    expect(removed.status).toBe(204)
    expect((await fetch(`${base}/pokemones/1`)).status).toBe(404)

    const patch = await fetch(`${base}/pokemones`, { method: 'PATCH' })
    expect(patch.status).toBe(405)

    const unknown = await fetch(`${base}/no-existe`)
    expect(unknown.status).toBe(404)

    const invalidBody = await fetch(`${base}/pokemones`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nombre: 123, tipo: 'planta' })
    })
    expect(invalidBody.status).toBe(400)

    // Ruta directa sin prefijo /api/d/<slug>
    const direct = await fetch(`http://127.0.0.1:${PORT}/pokemones`)
    expect(direct.status).toBe(200)
  })
})
