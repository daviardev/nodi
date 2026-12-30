import { getLanguage } from './index'

const WARNING_EN: Record<string, string> = {
  null_omitido: 'Keys with a null value are omitted in TOML.',
  xml_tipos_como_texto: 'XML stores values as text: types may change when reimported.',
  xml_nombres_saneados: 'Some tag names are not valid in XML and were sanitized.',
  celda_json: 'Cells with objects or lists are stored as JSON.',
  csv_cabecera_duplicada: 'There are duplicate CSV headers: the last column with that name is kept.'
}

const EXACT_EN: Record<string, string> = {
  'El CSV está vacío.': 'The CSV is empty.',
  'El CSV no tiene cabecera.': 'The CSV has no header row.',
  'El XML está vacío.': 'The XML is empty.',
  'El XML debe tener exactamente un elemento raíz.': 'XML must have exactly one root element.',
  'No se encontró un elemento raíz en el XML.': 'No root element was found in the XML.',
  'XML no válido': 'Invalid XML',
  'JSON no válido': 'Invalid JSON',
  'TOML no válido': 'Invalid TOML',
  'TS inválido': 'Invalid TS',
  'El archivo TS está vacío.': 'The TS file is empty.',
  'El árbol no es un dato JSON-safe válido.': 'The tree is not a valid JSON-safe value.',
  'Entrada no válida.': 'Invalid input.',
  'Registro no encontrado.': 'Record not found.',
  'Ruta no válida': 'Invalid path',
  'Petición cancelada.': 'Request cancelled.',
  'Campo obligatorio': 'Required field',
  'Campo obligatorio.': 'Required field.',
  'Debe ser booleano.': 'Must be a boolean.',
  'Debe ser texto.': 'Must be text.',
  'Debe ser true o false.': 'Must be true or false.',
  'Debe ser un arreglo JSON.': 'Must be a JSON array.',
  'Debe ser un arreglo.': 'Must be an array.',
  'Debe ser un número.': 'Must be a number.',
  'Debe ser un objeto JSON.': 'Must be a JSON object.',
  'Debe ser un objeto.': 'Must be an object.',
  'El cuerpo debe ser un objeto JSON.': 'The body must be a JSON object.',
  'El cuerpo no es un JSON válido.': 'The body is not valid JSON.',
  'El almacenamiento local no está disponible.': 'Local storage is not available.',
  'El navegador no tiene espacio para guardar más datos locales.':
    'The browser has no space left to store more local data.',
  'No se pudo guardar en el almacenamiento local.': 'Could not save to local storage.',
  'No se pudo leer el almacenamiento local.': 'Could not read local storage.',
  'No se pudo guardar la versión.': 'Could not save the version.',
  'El nodo no existe.': 'The node does not exist.',
  'El nodo cambió desde la última lectura. Recarga antes de sobrescribir.':
    'The node changed since it was last read. Reload before overwriting.',
  'La API no existe.': 'The API does not exist.',
  'La petición no existe.': 'The request does not exist.',
  'El entorno no existe.': 'The environment does not exist.',
  'La plantilla no existe.': 'The template does not exist.',
  'La versión no existe.': 'The version does not exist.',
  'El endpoint no existe.': 'The endpoint does not exist.',
  'El flujo aún no tiene pasos.': 'The flow has no steps yet.',
  'El flujo necesita al menos un paso response.': 'The flow needs at least one response step.',
  'Hay un paso sin id.': 'There is a step without an id.',
  'data.create necesita record.': 'data.create needs record.',
  'data.create necesita un arreglo u objeto como destino.':
    'data.create needs an array or object as target.',
  'data.delete necesita un arreglo de registros como destino.':
    'data.delete needs an array of records as target.',
  'data.read necesita un arreglo para filtrar, ordenar o paginar.':
    'data.read needs an array to filter, sort or paginate.',
  'data.update necesita patch.': 'data.update needs patch.',
  'data.update necesita un arreglo u objeto como destino.':
    'data.update needs an array or object as target.',
  'http.request necesita method.': 'http.request needs method.',
  'loop necesita un arreglo en items.': 'loop needs an array in items.',
  'response necesita un format válido.': 'response needs a valid format.',
  'response necesita un status entre 100 y 599.': 'response needs a status between 100 and 599.',
  'text.join necesita un arreglo en array.': 'text.join needs an array in array.',
  'text.replace necesita un texto en search.': 'text.replace needs text in search.',
  'transform.filter necesita un arreglo en array.': 'transform.filter needs an array in array.',
  'transform.find necesita un arreglo en array.': 'transform.find needs an array in array.',
  'transform.jsonParse necesita un texto JSON.': 'transform.jsonParse needs JSON text.',
  'transform.map necesita map.': 'transform.map needs map.',
  'transform.map necesita un arreglo en array.': 'transform.map needs an array in array.',
  'transform.merge necesita un arreglo de objetos en items.':
    'transform.merge needs an array of objects in items.',
  'transform.omit necesita un objeto en source.': 'transform.omit needs an object in source.',
  'transform.pick necesita un objeto en source.': 'transform.pick needs an object in source.',
  'transform.set necesita map.': 'transform.set needs map.',
  'transform.sort necesita field.': 'transform.sort needs field.',
  'transform.sort necesita un arreglo en array.': 'transform.sort needs an array in array.',
  'El texto de transform.jsonParse no es un JSON válido.':
    'The transform.jsonParse text is not valid JSON.',
  'La URL de http.request no es válida.': 'The http.request URL is not valid.',
  'La URL de http.request debe ser http:// o https://.':
    'The http.request URL must be http:// or https://.',
  'La URL debe empezar por http://, https:// o /.':
    'The URL must start with http://, https:// or /.',
  'La URL no es válida.': 'The URL is not valid.',
  'La URL relativa necesita una URL base.': 'A relative URL needs a base URL.',
  'Escribe una URL para enviar.': 'Write a URL to send.',
  'Solo se admiten URLs http:// o https://.': 'Only http:// or https:// URLs are supported.',
  'No se pudo detectar el formato de la respuesta. Elige JSON, XML, CSV o TOML manualmente.':
    'Could not detect the response format. Choose JSON, XML, CSV or TOML manually.'
}

const RULES: Array<[RegExp, (...groups: string[]) => string]> = [
  [/^No se pudo leer el JSON: (.+)$/, (detail) => `Could not read JSON: ${detail}`],
  [/^No se pudo leer el TOML: (.+)$/, (detail) => `Could not read TOML: ${detail}`],
  [/^No se pudo leer el XML: (.+)$/, (detail) => `Could not read XML: ${detail}`],
  [/^No se pudo leer el CSV: (.+)$/, (detail) => `Could not read CSV: ${detail}`],
  [
    /^TOML no puede representar esta estructura: (.+)$/,
    (detail) => `TOML cannot represent this structure: ${detail}`
  ],
  [
    /^XML no puede representar esta estructura: (.+)$/,
    (detail) => `XML cannot represent this structure: ${detail}`
  ],
  [/^La URL relativa necesita una URL base\.?$/, () => 'A relative URL needs a base URL.'],
  [/^No existe la url (.+)$/i, (url) => `URL does not exist: ${url}`],
  [/^(.+) no encontrado$/, (label) => `${label} not found`],
  [/^No existe el nodo «(.+)»\.$/, (id) => `Node "${id}" does not exist.`],
  [/^No existe una API local con slug «(.+)»\.$/, (slug) => `No local API with slug "${slug}".`],
  [
    /^No existe un endpoint para (.+) en la API «(.+)»\.$/,
    (methodPath, api) => `No endpoint for ${methodPath} in API "${api}".`
  ],
  [
    /^El método (.+) no está definido para (.+)\. Disponibles: (.+)\.$/,
    (method, path, allowed) => `Method ${method} is not defined for ${path}. Available: ${allowed}.`
  ],
  [/^El slug «(.+)» ya está en uso\.$/, (slug) => `The slug "${slug}" is already in use.`],
  [
    /^Ya existe un endpoint (.+) en esta API\.$/,
    (methodPath) => `An endpoint ${methodPath} already exists in this API.`
  ],
  [/^La petición HTTP respondió (.+)$/, (status) => `The HTTP request responded ${status}`],
  [
    /^La petición HTTP superó el tiempo máximo de (.+) ms\.$/,
    (ms) => `The HTTP request exceeded the maximum time of ${ms} ms.`
  ],
  [
    /^La respuesta HTTP supera el máximo de (.+) bytes\.$/,
    (bytes) => `The HTTP response exceeds the maximum of ${bytes} bytes.`
  ],
  [
    /^El flujo superó el tiempo máximo de (.+) ms\.$/,
    (ms) => `The flow exceeded the maximum time of ${ms} ms.`
  ],
  [
    /^El flujo superó el límite de (.+) pasos\.$/,
    (n) => `The flow exceeded the limit of ${n} steps.`
  ],
  [
    /^El flujo supera el máximo de (.+) pasos\.$/,
    (n) => `The flow exceeds the maximum of ${n} steps.`
  ],
  [
    /^El flujo superó el límite de (.+) llamadas HTTP\.$/,
    (n) => `The flow exceeded the limit of ${n} HTTP calls.`
  ],
  [
    /^El bucle supera el máximo de (.+) iteraciones\.$/,
    (n) => `The loop exceeds the maximum of ${n} iterations.`
  ],
  [
    /^transform\.map supera el máximo de (.+) elementos\.$/,
    (n) => `transform.map exceeds the maximum of ${n} elements.`
  ],
  [/^El id de paso «(.+)» está repetido\.$/, (id) => `Step id "${id}" is duplicated.`],
  [/^Tipo de paso desconocido: (.+)\.?$/, (type) => `Unknown step type: ${type}`],
  [
    /^El almacenamiento local supera el límite de (.+) bytes\.$/,
    (bytes) => `Local storage exceeds the limit of ${bytes} bytes.`
  ],
  [
    /^La versión del estado local \((.+)\) es más nueva que esta app \((.+)\)\.$/,
    (found, current) => `The local state version (${found}) is newer than this app (${current}).`
  ],
  [/^El estado local está corrupto(.*)$/, (where) => `The local state is corrupt${where}`],
  [/^Paso no válido: (.+)$/, (detail) => `Invalid step: ${detail}`],
  [
    /^Configuración no válida en «(.+)»: (.+)$/,
    (name, detail) => `Invalid configuration in "${name}": ${detail}`
  ],
  [
    /^La variable «\{\{loop\.(.+)\}\}» no está definida en este bucle\.$/,
    (name) => `The variable "{{loop.${name}}}" is not defined in this loop.`
  ],
  [
    /^El paso «(.+)» referencia un paso inexistente: «(.+)»\.$/,
    (name, ref) => `Step "${name}" references a missing step: "${ref}".`
  ],
  [
    /^Ámbito desconocido en «\{\{(.+)\}\}»; usa request, steps, secrets o loop\.$/,
    (expr) => `Unknown scope in "{{${expr}}}"; use request, steps, secrets or loop.`
  ],
  [
    /^Expresión no válida «(.+)»: (.+)$/,
    (expr, detail) => `Invalid expression "${expr}": ${detail}`
  ],
  [/^(.+) necesita un texto\.$/, (label) => `${label} needs text.`],
  [/^(.+) necesita un arreglo en (.+)\.$/, (label, key) => `${label} needs an array in ${key}.`],
  [/^(.+) necesita un objeto en (.+)\.$/, (label, key) => `${label} needs an object in ${key}.`],
  [/^(.+) debe ser un objeto\.$/, (field) => `${field} must be an object.`],
  [
    /^La raíz «(.+)» no era un nombre XML válido; se usó «(.+)»\.$/,
    (from, to) => `The root "${from}" was not a valid XML name; "${to}" was used.`
  ],
  [/^El campo «(.+)» debe ser texto\.$/, (field) => `The field "${field}" must be text.`],
  [
    /^Forma no admitida: usa «export const data = <literal>» o «export default <literal>»\.$/,
    () => 'Unsupported shape: use "export const data = <literal>" or "export default <literal>".'
  ],
  [
    /^TS inválido \(línea (.+), columna (.+)\): (.+)$/,
    (line, col, detail) => `Invalid TS (line ${line}, column ${col}): ${detail}`
  ],
  [/^Formato no válido: (.+)\.$/, (format) => `Invalid format: ${format}.`],
  [/^No se pudo leer el archivo\.$/, () => 'Could not read the file.']
]

/** Traduce mensajes de error de dominio/storage al inglés sin cambiar el dominio puro. */
export function localizeMessage(message: string): string {
  if (getLanguage() === 'es' || message.length === 0) return message
  const exact = EXACT_EN[message]
  if (exact) return exact
  for (const [pattern, build] of RULES) {
    const match = pattern.exec(message)
    if (match) return build(...match.slice(1))
  }
  // Mensajes compuestos con prefijo en español + detalle: traduce el detalle conocido.
  const colon = message.lastIndexOf(': ')
  if (colon > 0) {
    const head = localizeMessage(message.slice(0, colon))
    const tail = localizeMessage(message.slice(colon + 2))
    if (head !== message.slice(0, colon) || tail !== message.slice(colon + 2)) {
      return `${head}: ${tail}`
    }
  }
  return message
}

/** Traduce avisos de formato por código estable cuando no hay texto propio. */
export function localizeWarning(warning: { code: string; message: string }): string {
  if (getLanguage() === 'es') return warning.message
  return WARNING_EN[warning.code] ?? localizeMessage(warning.message)
}
