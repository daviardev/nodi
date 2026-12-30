export interface JsonPathResult {
  found: boolean
  value: unknown
}

type PathSegment = string | number

function parsePath(path: string): PathSegment[] | null {
  const source = path.trim()
  if (source.length === 0) return null
  const segments: PathSegment[] = []
  let index = 0
  while (index < source.length) {
    const char = source[index]
    if (char === '.' || char === '$') {
      index += 1
      continue
    }
    if (char === '[') {
      index += 1
      while (index < source.length && /\s/.test(source[index] as string)) index += 1
      const quote = source[index]
      if (quote === '"' || quote === "'") {
        index += 1
        let key = ''
        let closed = false
        while (index < source.length) {
          const current = source[index] as string
          if (current === '\\') {
            const next = source[index + 1]
            if (next === undefined) return null
            key += next
            index += 2
            continue
          }
          if (current === quote) {
            closed = true
            index += 1
            break
          }
          key += current
          index += 1
        }
        if (!closed) return null
        while (index < source.length && /\s/.test(source[index] as string)) index += 1
        if (source[index] !== ']') return null
        index += 1
        segments.push(key)
        continue
      }
      const numberMatch = /^\d+/.exec(source.slice(index))
      if (numberMatch) {
        index += numberMatch[0].length
        while (index < source.length && /\s/.test(source[index] as string)) index += 1
        if (source[index] !== ']') return null
        index += 1
        segments.push(Number(numberMatch[0]))
        continue
      }
      return null
    }
    let end = index
    while (end < source.length && !'.[]'.includes(source[end] as string)) end += 1
    const key = source.slice(index, end).trim()
    if (key.length === 0) return null
    segments.push(key)
    index = end
  }
  return segments.length > 0 ? segments : null
}

/** Lee una ruta tipo `data.items[0].id` o `["clave con espacio"]` de un valor JSON. */
export function readJsonPath(value: unknown, path: string): JsonPathResult {
  const segments = parsePath(path)
  if (!segments) return { found: false, value: null }
  let current: unknown = value
  for (const segment of segments) {
    if (Array.isArray(current)) {
      if (typeof segment === 'number') {
        if (segment < 0 || segment >= current.length) return { found: false, value: null }
        current = current[segment]
        continue
      }
      if (!/^\d+$/.test(segment)) return { found: false, value: null }
      const index = Number(segment)
      if (index < 0 || index >= current.length) return { found: false, value: null }
      current = current[index]
      continue
    }
    if (current !== null && typeof current === 'object') {
      const record = current as Record<string, unknown>
      if (!Object.prototype.hasOwnProperty.call(record, String(segment))) {
        return { found: false, value: null }
      }
      current = record[String(segment)]
      continue
    }
    return { found: false, value: null }
  }
  return { found: true, value: current ?? null }
}
