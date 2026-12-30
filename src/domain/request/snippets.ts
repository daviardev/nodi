export interface SnippetRequest {
  method: string
  url: string
  headers: Record<string, string>
  body?: string
}

function shellSingleQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`
}

export function buildCurlSnippet(request: SnippetRequest): string {
  const lines = [`curl -X ${request.method} ${shellSingleQuote(request.url)}`]
  for (const [key, value] of Object.entries(request.headers)) {
    lines.push(`-H ${shellSingleQuote(`${key}: ${value}`)}`)
  }
  if (request.body !== undefined && request.body.length > 0) {
    lines.push(`--data-raw ${shellSingleQuote(request.body)}`)
  }
  return lines.join(' \\\n  ')
}

export function buildFetchSnippet(request: SnippetRequest): string {
  const init: Record<string, unknown> = { method: request.method }
  if (Object.keys(request.headers).length > 0) init.headers = request.headers
  if (request.body !== undefined && request.body.length > 0) init.body = request.body
  return [
    `const response = await fetch(${JSON.stringify(request.url)}, ${JSON.stringify(init, null, 2)})`,
    'if (!response.ok) throw new Error(`HTTP ${response.status}`)',
    'const data = await response.json()',
    'console.log(data)'
  ].join('\n')
}

export function buildJsSnippet(request: SnippetRequest): string {
  const init: Record<string, unknown> = { method: request.method }
  if (Object.keys(request.headers).length > 0) init.headers = request.headers
  if (request.body !== undefined && request.body.length > 0) init.body = request.body
  return [
    'async function main() {',
    `  const response = await fetch(${JSON.stringify(request.url)}, ${JSON.stringify(init, null, 2)})`,
    '  if (!response.ok) throw new Error(`HTTP ${response.status}`)',
    '  const data = await response.json()',
    '  console.log(data)',
    '}',
    '',
    'main().catch(console.error)'
  ].join('\n')
}
