import type { DataValue } from '@/domain/node/types'
import type { ApiEndpoint, ApiProject } from '@/domain/api/types'

export interface StandaloneServerInput {
  api: Pick<ApiProject, 'name' | 'slug' | 'description'>
  endpoints: readonly ApiEndpoint[]
  nodes: ReadonlyArray<{ id: string; name: string; data: DataValue }>
}

export const STANDALONE_SERVER_FILENAME = 'server.mjs'

const RUNTIME = String.raw`
const NODES = __NODES__;
const ENDPOINTS = __ENDPOINTS__;
const API = __API__;
const DATA_FILE = process.env.NODI_DATA_FILE || '';
let store = new Map(Object.entries(structuredClone(NODES)).map(([id, data]) => [id, data]));

function persistStore() {
  if (!DATA_FILE) return;
  const data = {};
  for (const [id, value] of store) data[id] = value;
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

if (DATA_FILE && fs.existsSync(DATA_FILE)) {
  try {
    const loaded = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    store = new Map(Object.entries(loaded).map(([id, value]) => [id, value]));
  } catch {
    /* usa los datos embebidos si el archivo no se puede leer */
  }
}

function flowError(code, message) {
  const error = new Error(message);
  error.flowCode = code;
  return error;
}

function isObj(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function parseExprPath(source) {
  const path = [];
  let index = 0;
  const text = source.trim();
  while (index < text.length) {
    const char = text[index];
    if (char === '.' || char === '$') { index += 1; continue; }
    if (char === '[') {
      index += 1;
      const quote = text[index];
      if (quote === '"' || quote === "'") {
        index += 1;
        let value = '';
        while (index < text.length && text[index] !== quote) { value += text[index++]; }
        index += 1;
        if (text[index] !== ']') throw new Error('bad expression');
        index += 1;
        path.push(value);
      } else {
        let num = '';
        while (index < text.length && /\d/.test(text[index])) num += text[index++];
        if (!num || text[index] !== ']') throw new Error('bad expression');
        index += 1;
        path.push(Number(num));
      }
      continue;
    }
    let key = '';
    while (index < text.length && !'.[]'.includes(text[index])) key += text[index++];
    if (!key) throw new Error('bad expression');
    path.push(key);
  }
  return path;
}

function lookup(context, expression) {
  let current = context;
  for (const segment of parseExprPath(expression)) {
    if (current === null || current === undefined || typeof current !== 'object') return null;
    const key = String(segment);
    if (!Object.prototype.hasOwnProperty.call(current, key)) return null;
    current = current[key];
  }
  return current === undefined ? null : current;
}

function toText(value) {
  if (value === null || value === undefined) return '';
  return typeof value === 'string' ? value : typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function resolve(value, context) {
  if (typeof value === 'string') {
    const exact = value.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
    if (exact) return clone(lookup(context, exact[1]));
    return value.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, expr) => toText(lookup(context, expr)));
  }
  if (Array.isArray(value)) return value.map((item) => resolve(item, context));
  if (isObj(value)) {
    const out = {};
    for (const key of Object.keys(value)) out[key] = resolve(value[key], context);
    return out;
  }
  return value;
}

function fieldValue(item, field) {
  if (field === undefined) return item;
  return isObj(item) && Object.prototype.hasOwnProperty.call(item, field) ? item[field] : undefined;
}

function compare(left, op, right) {
  if (op === 'eq') return left === right || String(left) === String(right);
  if (op === 'neq') return !(left === right || String(left) === String(right));
  if (op === 'gt') return Number(left) > Number(right);
  if (op === 'gte') return Number(left) >= Number(right);
  if (op === 'lt') return Number(left) < Number(right);
  if (op === 'lte') return Number(left) <= Number(right);
  if (op === 'contains') {
    if (typeof left === 'string') return left.includes(String(right));
    if (Array.isArray(left)) return left.some((item) => item === right || String(item) === String(right));
    return false;
  }
  if (op === 'exists') return left !== null && left !== undefined;
  if (op === 'empty') return left === null || left === undefined || left === '' || (Array.isArray(left) && left.length === 0) || (isObj(left) && Object.keys(left).length === 0);
  return false;
}

function compareField(item, config) {
  return compare(fieldValue(item, config.field), config.op, config.value);
}

function sortValues(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a === b) return 0;
  if (a === undefined || a === null) return -1;
  if (b === undefined || b === null) return 1;
  const at = typeof a === 'string' ? a : JSON.stringify(a);
  const bt = typeof b === 'string' ? b : JSON.stringify(b);
  return at === bt ? 0 : at < bt ? -1 : 1;
}

function getNode(nodeId) {
  if (!store.has(nodeId)) throw flowError('not_found', 'No existe el nodo ' + nodeId);
  return store.get(nodeId);
}

function getAt(root, path) {
  let current = root;
  for (const segment of path || []) {
    if (current === null || typeof current !== 'object') throw flowError('invalid_target', 'Ruta no válida');
    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) throw flowError('invalid_target', 'Ruta no válida');
      current = current[index];
    } else {
      const key = String(segment);
      if (!Object.prototype.hasOwnProperty.call(current, key)) throw flowError('invalid_target', 'Ruta no válida');
      current = current[key];
    }
  }
  return current;
}

function storeRead(config) {
  const target = config.path ? getAt(getNode(config.nodeId), config.path) : getNode(config.nodeId);
  let list = clone(target);
  if (Array.isArray(list)) {
    if (config.filter && config.filter.field) list = list.filter((item) => compareField(item, config.filter));
    if (config.sort && config.sort.field) {
      const dir = config.sort.dir === 'desc' ? -1 : 1;
      list.sort((a, b) => sortValues(fieldValue(a, config.sort.field), fieldValue(b, config.sort.field)) * dir);
    }
    if (typeof config.offset === 'number') list = list.slice(config.offset);
    if (typeof config.limit === 'number') list = list.slice(0, config.limit);
  }
  return list;
}

let idCounter = 0;
function newId() {
  idCounter += 1;
  return 'id-' + Date.now() + '-' + idCounter;
}

function storeCreate(config) {
  const root = getNode(config.nodeId);
  const target = config.path ? getAt(root, config.path) : root;
  const record = clone(config.record);
  if (!isObj(record)) throw flowError('invalid_config', 'data.create necesita record.');
  if (Array.isArray(target)) {
    const idField = config.idField || 'id';
    if (record[idField] === undefined) record[idField] = newId();
    target.push(record);
    persistStore();
    return clone(record);
  }
  if (isObj(target)) {
    Object.assign(target, record);
    persistStore();
    return clone(target);
  }
  throw flowError('invalid_target', 'data.create necesita un arreglo u objeto como destino.');
}

function storeUpdate(config) {
  const root = getNode(config.nodeId);
  const target = config.path ? getAt(root, config.path) : root;
  const patch = clone(config.patch || {});
  const idField = config.idField || 'id';
  if (Array.isArray(target)) {
    const found = target.find((item) => String(fieldValue(item, idField)) === String(config.id));
    if (!found) throw flowError('not_found', 'Registro no encontrado.');
    Object.assign(found, patch);
    persistStore();
    return clone(found);
  }
  if (isObj(target)) {
    Object.assign(target, patch);
    persistStore();
    return clone(target);
  }
  throw flowError('invalid_target', 'data.update necesita un arreglo u objeto como destino.');
}

function storeDelete(config) {
  const root = getNode(config.nodeId);
  const target = config.path ? getAt(root, config.path) : root;
  const idField = config.idField || 'id';
  if (Array.isArray(target)) {
    const index = target.findIndex((item) => String(fieldValue(item, idField)) === String(config.id));
    if (index === -1) throw flowError('not_found', 'Registro no encontrado.');
    target.splice(index, 1);
    persistStore();
    return { deleted: true, id: config.id };
  }
  throw flowError('invalid_target', 'data.delete necesita un arreglo de registros como destino.');
}

function resolveConfig(step, context) {
  const config = step.config || {};
  if (step.type === 'condition') {
    return { ...config, left: resolve(config.left, context), right: resolve(config.right, context) };
  }
  if (step.type === 'loop') return { ...config, items: resolve(config.items, context) };
  if (step.type === 'transform.map') return { ...config, array: resolve(config.array, context) };
  return resolve(config, context);
}

async function executeStep(step, context, state) {
  state.stepCount += 1;
  if (state.stepCount > 50) throw flowError('steps_limit', 'El flujo superó el límite de pasos.');
  const config = resolveConfig(step, context);
  switch (step.type) {
    case 'data.read':
      return storeRead(config);
    case 'data.create':
      return storeCreate(config);
    case 'data.update':
      return storeUpdate(config);
    case 'data.delete':
      return storeDelete(config);
    case 'data.count': {
      const value = config.path ? getAt(getNode(config.nodeId), config.path) : getNode(config.nodeId);
      if (Array.isArray(value)) return value.length;
      if (isObj(value)) return Object.keys(value).length;
      return value === null || value === undefined ? 0 : 1;
    }
    case 'data.aggregate': {
      const value = config.path ? getAt(getNode(config.nodeId), config.path) : getNode(config.nodeId);
      const entries = Array.isArray(value) ? value : isObj(value) ? Object.values(value) : [value];
      if (config.op === 'count') return entries.length;
      const numbers = entries.map((item) => fieldValue(item, config.field)).filter((item) => item !== undefined && item !== null && item !== '').map(Number).filter(Number.isFinite);
      if (numbers.length === 0) return config.op === 'sum' ? 0 : null;
      if (config.op === 'sum') return numbers.reduce((a, b) => a + b, 0);
      if (config.op === 'avg') return numbers.reduce((a, b) => a + b, 0) / numbers.length;
      if (config.op === 'min') return Math.min(...numbers);
      return Math.max(...numbers);
    }
    case 'transform.set':
      if (!isObj(config.map)) throw flowError('invalid_config', 'transform.set necesita map.');
      return resolve(step.config.map, context);
    case 'transform.filter':
      if (!Array.isArray(config.array)) throw flowError('invalid_array', 'transform.filter necesita un arreglo en array.');
      return config.array.filter((item) => compareField(item, config));
    case 'transform.sort': {
      if (!Array.isArray(config.array)) throw flowError('invalid_array', 'transform.sort necesita un arreglo en array.');
      const sorted = [...config.array];
      const dir = config.dir === 'desc' ? -1 : 1;
      sorted.sort((a, b) => sortValues(fieldValue(a, config.field), fieldValue(b, config.field)) * dir);
      return sorted;
    }
    case 'transform.find': {
      if (!Array.isArray(config.array)) throw flowError('invalid_array', 'transform.find necesita un arreglo en array.');
      const found = config.array.find((item) => compareField(item, config));
      return found === undefined ? null : found;
    }
    case 'transform.map': {
      if (!Array.isArray(config.array)) throw flowError('invalid_array', 'transform.map necesita un arreglo en array.');
      const map = config.map;
      if (!isObj(map)) throw flowError('invalid_config', 'transform.map necesita map.');
      return config.array.map((item, index) => resolve(map, { ...context, loop: { ...(context.loop || {}), item, index } }));
    }
    case 'transform.pick': {
      if (!isObj(config.source)) throw flowError('invalid_config', 'transform.pick necesita un objeto en source.');
      const out = {};
      for (const key of config.keys || []) if (Object.prototype.hasOwnProperty.call(config.source, key)) out[key] = config.source[key];
      return out;
    }
    case 'transform.omit': {
      if (!isObj(config.source)) throw flowError('invalid_config', 'transform.omit necesita un objeto en source.');
      const excluded = new Set(config.keys || []);
      const out = {};
      for (const key of Object.keys(config.source)) if (!excluded.has(key)) out[key] = config.source[key];
      return out;
    }
    case 'transform.merge': {
      if (!Array.isArray(config.items) || !config.items.every(isObj)) throw flowError('invalid_config', 'transform.merge necesita un arreglo de objetos en items.');
      const out = {};
      for (const item of config.items) Object.assign(out, item);
      return out;
    }
    case 'transform.jsonParse': {
      if (typeof config.value !== 'string') throw flowError('invalid_config', 'transform.jsonParse necesita un texto JSON.');
      try { return JSON.parse(config.value); } catch { throw flowError('invalid_config', 'El texto de transform.jsonParse no es un JSON válido.'); }
    }
    case 'text.case': {
      const text = toText(config.value);
      return config.mode === 'upper' ? text.toUpperCase() : config.mode === 'lower' ? text.toLowerCase() : text.trim();
    }
    case 'text.replace': {
      const text = toText(config.value);
      return config.all === false ? text.replace(String(config.search), String(config.replacement)) : text.split(String(config.search)).join(String(config.replacement));
    }
    case 'text.split':
      return toText(config.value).split(String(config.separator));
    case 'text.join':
      if (!Array.isArray(config.array)) throw flowError('invalid_array', 'text.join necesita un arreglo en array.');
      return config.array.map((item) => (item === null || item === undefined ? '' : String(item))).join(String(config.separator));
    case 'condition': {
      const passes = compare(config.left, config.op, config.right);
      const branch = passes ? config.then || [] : config.else || [];
      return executeSteps(branch, context, state);
    }
    case 'loop': {
      if (!Array.isArray(config.items)) throw flowError('invalid_array', 'loop necesita un arreglo en items.');
      const itemName = config.itemName || 'item';
      const indexName = config.indexName || 'index';
      const max = Math.min(config.maxIterations || 100, 100);
      if (config.items.length > max) throw flowError('loop_limit', 'El bucle supera el máximo de iteraciones.');
      const results = [];
      for (let index = 0; index < config.items.length; index += 1) {
        const iteration = { ...context, loop: { ...(context.loop || {}), item: config.items[index], index, [itemName]: config.items[index], [indexName]: index } };
        const output = await executeSteps(config.steps || [], iteration, state);
        if (output && output.__response) return output;
        results.push(output);
      }
      return results;
    }
    case 'http.request': {
      state.httpCount += 1;
      if (state.httpCount > 10) throw flowError('http_limit', 'El flujo superó el límite de llamadas HTTP.');
      const method = String(config.method || 'GET').toUpperCase();
      let url = String(config.url || '');
      if (!/^https?:\/\//i.test(url)) throw flowError('invalid_config', 'La URL de http.request debe ser http:// o https://.');
      if (isObj(config.query)) {
        const parsed = new URL(url);
        for (const [key, value] of Object.entries(config.query)) if (value !== null && value !== undefined) parsed.searchParams.append(key, toText(value));
        url = parsed.toString();
      }
      const headers = {};
      if (isObj(config.headers)) for (const [key, value] of Object.entries(config.headers)) headers[key] = toText(value);
      const init = { method, headers, signal: AbortSignal.timeout(config.timeoutMs || 10000) };
      if (config.body !== undefined && config.body !== null && method !== 'GET' && method !== 'HEAD') {
        if (typeof config.body === 'string') init.body = config.body;
        else {
          init.body = JSON.stringify(config.body);
          if (!Object.keys(headers).some((key) => key.toLowerCase() === 'content-type')) headers['content-type'] = 'application/json';
        }
      }
      const started = Date.now();
      const response = await fetch(url, init);
      const text = await response.text();
      if (text.length > 1_000_000) throw flowError('response_too_large', 'La respuesta HTTP supera el tamaño máximo.');
      let body = text;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
        try { body = JSON.parse(text); } catch { body = text; }
      }
      const output = { status: response.status, headers: Object.fromEntries(response.headers.entries()), body, durationMs: Date.now() - started };
      if (config.failOnHttpError && !response.ok) throw flowError('http_error', 'La petición HTTP respondió ' + response.status);
      return output;
    }
    case 'response': {
      return { __response: true, status: config.status ?? 200, headers: config.headers || {}, body: config.body ?? null, format: config.format || 'json' };
    }
    default:
      throw flowError('invalid_config', 'Tipo de paso desconocido: ' + step.type);
  }
}

async function executeSteps(steps, context, state) {
  let last = null;
  for (const step of steps) {
    try {
      const output = await executeStep(step, context, state);
      if (output && output.__response) return output;
      state.steps[step.id] = { ok: true, output };
      last = output;
    } catch (error) {
      state.steps[step.id] = { ok: false, error: { code: error.flowCode || 'step_error', message: error.message } };
      if (step.continueOnError) continue;
      throw error;
    }
  }
  return last;
}

function coerce(value, type, fieldName, location) {
  if (type === 'number') {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
    throw flowError('invalid_input', 'El campo ' + fieldName + ' (' + location + ') debe ser number.');
  }
  if (type === 'boolean') {
    if (typeof value === 'boolean') return value;
    if (value === 'true') return true;
    if (value === 'false') return false;
    throw flowError('invalid_input', 'El campo ' + fieldName + ' (' + location + ') debe ser boolean.');
  }
  if (type === 'object') {
    if (isObj(value)) return value;
    throw flowError('invalid_input', 'El campo ' + fieldName + ' (' + location + ') debe ser object.');
  }
  if (type === 'array') {
    if (Array.isArray(value)) return value;
    throw flowError('invalid_input', 'El campo ' + fieldName + ' (' + location + ') debe ser array.');
  }
  if (typeof value === 'string') return value;
  throw flowError('invalid_input', 'El campo ' + fieldName + ' (' + location + ') debe ser string.');
}

function buildRequest(endpoint, method, concretePath, params, query, headers, body) {
  const request = { method, path: concretePath, params: {}, query: {}, headers, body: null };
  for (const field of endpoint.input?.fields || []) {
    let value;
    if (field.in === 'path') value = params[field.name];
    else if (field.in === 'header') value = headers[field.name.toLowerCase()];
    else if (field.in === 'query') value = query[field.name];
    if (field.in === 'body') continue;
    if (value === undefined || value === '') {
      if (field.default !== undefined) value = field.default;
      else if (field.required) throw flowError('invalid_input', 'Falta el campo ' + field.name + ' (' + field.in + ').');
      else continue;
    }
    const coerced = coerce(value, field.type, field.name, field.in);
    if (field.in === 'path') request.params[field.name] = coerced;
    else if (field.in === 'header') request.headers[field.name.toLowerCase()] = coerced;
    else request.query[field.name] = coerced;
  }
  const bodyFields = (endpoint.input?.fields || []).filter((field) => field.in === 'body');
  if (bodyFields.length > 0 || body !== null) {
    if (body !== null && !isObj(body)) throw flowError('invalid_input', 'El cuerpo debe ser un objeto JSON.');
    const record = isObj(body) ? { ...body } : {};
    for (const field of bodyFields) {
      let value = record[field.name];
      if (value === undefined) {
        if (field.default !== undefined) value = field.default;
        else if (field.required) throw flowError('invalid_input', 'Falta el campo ' + field.name + ' (body).');
        else continue;
      }
      record[field.name] = coerce(value, field.type, field.name, 'body');
    }
    request.body = record;
  }
  return request;
}

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function toXml(value, name) {
  if (Array.isArray(value)) return value.map((item) => toXml(item, name)).join('');
  if (isObj(value)) return Object.keys(value).map((key) => toXml(value[key], key.replace(/[^A-Za-z0-9_.-]/g, '_') || 'item')).join('');
  return '<' + name + '>' + escapeXml(value === null || value === undefined ? '' : value) + '</' + name + '>';
}
function toCsv(value) {
  if (!Array.isArray(value) || value.length === 0) return '';
  const columns = Array.from(new Set(value.flatMap((row) => (isObj(row) ? Object.keys(row) : []))));
  if (columns.length === 0) return value.map(String).join('\n');
  const escape = (cell) => {
    const text = cell === null || cell === undefined ? '' : typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  };
  return [columns.join(','), ...value.map((row) => columns.map((column) => escape(isObj(row) ? row[column] : '')).join(','))].join('\n');
}
function toToml(value) {
  const lines = [];
  const scalars = (obj, prefix) => {
    for (const [key, item] of Object.entries(obj)) {
      if (isObj(item)) continue;
      if (Array.isArray(item) && item.some(isObj)) continue;
      lines.push(key + ' = ' + JSON.stringify(item));
    }
    for (const [key, item] of Object.entries(obj)) {
      if (isObj(item)) {
        lines.push('', '[' + (prefix ? prefix + '.' : '') + key + ']');
        scalars(item, prefix ? prefix + '.' + key : key);
      } else if (Array.isArray(item) && item.every(isObj)) {
        for (const row of item) {
          lines.push('', '[[' + (prefix ? prefix + '.' : '') + key + ']]');
          scalars(row, '');
        }
      }
    }
  };
  if (isObj(value)) scalars(value, '');
  else return JSON.stringify(value);
  return lines.join('\n').trimStart();
}

function serialise(format, body) {
  if (format === 'text') return { type: 'text/plain; charset=utf-8', text: toText(body) };
  if (format === 'xml') return { type: 'application/xml; charset=utf-8', text: toXml(body, 'root') };
  if (format === 'csv') return { type: 'text/csv; charset=utf-8', text: toCsv(body) };
  if (format === 'toml') return { type: 'application/toml; charset=utf-8', text: toToml(body) };
  return { type: 'application/json; charset=utf-8', text: JSON.stringify(body === undefined ? null : body, null, 2) };
}

function sendJson(res, status, payload) {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(text),
    'access-control-allow-origin': '*'
  });
  res.end(text);
}

function matchEndpoint(method, pathname) {
  const segments = pathname.split('/').filter(Boolean);
  let pathMatched = false;
  const allowed = [];
  for (const endpoint of ENDPOINTS) {
    const route = endpoint.path.split('/').filter(Boolean);
    if (route.length !== segments.length) continue;
    const params = {};
    let matches = true;
    for (let index = 0; index < route.length; index += 1) {
      const part = route[index];
      if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(segments[index]);
      else if (part !== segments[index]) { matches = false; break; }
    }
    if (!matches) continue;
    pathMatched = true;
    allowed.push(endpoint.method);
    if (endpoint.method === method) return { endpoint, params, allowed };
  }
  if (pathMatched) return { methodNotAllowed: true, allowed };
  return null;
}

async function handle(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
      'access-control-allow-headers': 'content-type,authorization,x-api-key'
    });
    res.end();
    return;
  }
  const url = new URL(req.url || '/', 'http://localhost');
  const base = '/api/d/' + API.slug;
  let pathname = url.pathname;
  if (pathname === base || pathname.startsWith(base + '/')) pathname = pathname.slice(base.length) || '/';
  const match = matchEndpoint(method, pathname);
  if (!match) return sendJson(res, 404, { error: { code: 'endpoint_not_found', message: 'No existe un endpoint para ' + method + ' ' + pathname } });
  if (match.methodNotAllowed) return sendJson(res, 405, { error: { code: 'method_not_allowed', message: 'Método no permitido. Disponibles: ' + match.allowed.join(', ') } });
  const endpoint = match.endpoint;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 262144) return sendJson(res, 413, { error: { code: 'payload_too_large', message: 'El cuerpo supera 256 KB.' } });
    chunks.push(chunk);
  }
  const rawBody = Buffer.concat(chunks).toString('utf8');
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  let body = null;
  if (rawBody.trim().length > 0) {
    if (contentType.includes('json') || rawBody.trim().startsWith('{') || rawBody.trim().startsWith('[')) {
      try { body = JSON.parse(rawBody); } catch { return sendJson(res, 400, { error: { code: 'invalid_input', message: 'El cuerpo no es un JSON válido.' } }); }
    } else body = rawBody;
  }
  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) headers[key] = Array.isArray(value) ? value.join(', ') : String(value ?? '');
  const query = {};
  for (const [key, value] of url.searchParams) query[key] = value;
  let request;
  try {
    request = buildRequest(endpoint, method, pathname, match.params, query, headers, body);
  } catch (error) {
    return sendJson(res, 400, { error: { code: error.flowCode || 'invalid_input', message: error.message } });
  }
  const stepsMap = {};
  const context = { request, steps: stepsMap, secrets: {}, loop: undefined };
  const state = { steps: stepsMap, stepCount: 0, httpCount: 0 };
  try {
    const outcome = await executeSteps(endpoint.steps || [], context, state);
    if (outcome && outcome.__response) {
      const serialised = serialise(outcome.format, outcome.body);
      const responseHeaders = { 'access-control-allow-origin': '*' };
      for (const [key, value] of Object.entries(outcome.headers || {})) responseHeaders[key.toLowerCase()] = toText(value);
      if (!Object.keys(responseHeaders).some((key) => key.toLowerCase() === 'content-type')) responseHeaders['content-type'] = serialised.type;
      if (outcome.status === 204) {
        res.writeHead(204, responseHeaders);
        res.end();
        return;
      }
      res.writeHead(outcome.status, responseHeaders);
      res.end(serialised.text);
      return;
    }
    const text = JSON.stringify({ ok: true, data: outcome === undefined ? null : outcome });
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' });
    res.end(text);
  } catch (error) {
    sendJson(res, 500, { error: { code: error.flowCode || 'step_error', message: error.message } });
  }
}

const PORT = Number(process.env.PORT || 3000);
const server = http.createServer((req, res) => { handle(req, res).catch((error) => sendJson(res, 500, { error: { code: 'step_error', message: error.message } })); });
server.listen(PORT, () => {
  console.log('Nodi standalone · ' + API.name);
  console.log('Escuchando en http://localhost:' + PORT + '/api/d/' + API.slug + ' (y rutas directas /<recurso>)');
});
`

/** Genera un servidor Node sin dependencias que ejecuta la API local. */
export function buildStandaloneServer(input: StandaloneServerInput): string {
  const nodes: Record<string, DataValue> = {}
  for (const node of input.nodes) nodes[node.id] = node.data
  const endpoints = input.endpoints.map((endpoint) => ({
    id: endpoint.id,
    name: endpoint.name,
    method: endpoint.method,
    path: endpoint.path,
    input: endpoint.input,
    steps: endpoint.steps,
    response: endpoint.response
  }))
  const runtime = RUNTIME.replace('__NODES__', JSON.stringify(nodes))
    .replace('__ENDPOINTS__', JSON.stringify(endpoints))
    .replace('__API__', JSON.stringify(input.api))
  return `#!/usr/bin/env node
// Servidor standalone generado por Nodi para «${input.api.name}».
// Uso: node server.mjs  (PORT=3000 por defecto; NODI_DATA_FILE=./data.json para persistir cambios)
import http from 'node:http';
import fs from 'node:fs';
${runtime}`
}
