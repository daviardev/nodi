---
title: Constructor de APIs
description: Cómo diseñar APIs con endpoints y flujos visuales, usar el generador CRUD y probar en local.
---

El constructor de APIs vive en [`/app/apis`](/app/apis). En modo invitado las APIs y sus endpoints se guardan en `nodi:v1` y se prueban en local (sandbox).

## Crear una API

1. Pulsa **Nueva API** e indica nombre, slug (`a-z`, `0-9` y guiones, 3–40 caracteres) y descripción opcional.
2. El slug debe ser único y se usa en la URL prevista `/api/d/<slug>`.
3. Desde la lista puedes abrir, duplicar o eliminar APIs, y ver sus endpoints y la última ejecución.

## Generar CRUD desde un nodo

Si tienes un nodo con un arreglo de objetos (idealmente con `id`), pulsa **Generar CRUD desde nodo** y elige el nodo. Nodi crea:

| Método | Ruta | Flujo | Respuesta |
|---|---|---|---|
| GET | `/recurso` | `data.read` | 200 con el arreglo |
| GET | `/recurso/:id` | `data.read` filtrado + `condition` | 200 con el registro o 404 |
| POST | `/recurso` | `data.create` (asigna `id`) | 201 con el registro |
| PUT | `/recurso/:id` | `data.update` + `condition` | 200 actualizado o 404 |
| DELETE | `/recurso/:id` | `data.delete` + `condition` | 204 con `{ deleted, id }` o 404 |

Los endpoints generados son editables después.

## Editor de endpoint

Cada endpoint tiene cuatro pestañas:

- **Entrada:** campos declarativos `{ name, in: path|query|header|body, type, required, default? }`. Se validan antes de ejecutar el flujo y generan la petición de ejemplo.
- **Flujo:** pila vertical de pasos con selector agrupado, **plantillas de flujo** insertables con un clic (leer y filtrar, llamar API y transformar, recorrer y transformar, condición con dos ramas, leer y sumar campo), tarjetas expandibles, drag & drop y botones de subir/bajar, chips de variables usadas, `condition` con ramas `then`/`else` indentadas y `loop` con su cuerpo de pasos indentado.
- **Respuesta:** configuración fallback (estado, formato y cabeceras editables por filas) por si el flujo no termina en un paso `response`.
- **Probar:** ejecuta el endpoint en local con una petición de ejemplo editable y muestra estado, cuerpo serializado, cabeceras, traza y logs. La traza se puede **reproducir paso a paso** (reproducir/pausar, anterior/siguiente). Incluye **comprobaciones de la respuesta** (estado esperado y texto contenido) que se **guardan con el endpoint** y un botón **Ejecutar API completa** en la cabecera que corre todos los endpoints en sandbox con su petición de ejemplo y muestra un informe pas/fail por endpoint y aserción. También se guarda el historial de las últimas pruebas.
- **Flujo:** además de la pila editable, el conmutador **Pila / Mapa / Canvas** muestra un **mapa visual de solo lectura** de los pasos con sus ramas `then/else` y cuerpos de bucle, y un **canvas libre** con tarjetas que se arrastran (o se mueven con las flechas del teclado cuando están enfocadas) y posiciones persistidas con el endpoint. Al seleccionar una tarjeta en Canvas se edita su configuración debajo.

Guarda los cambios del endpoint con **Guardar endpoint** (`⌘S` / `Ctrl+S`). El flujo debe tener al menos un paso `response` y referencias válidas a pasos existentes.

## Pasos disponibles

| Paso | Configuración principal | Salida |
|---|---|---|
| `data.read` | `nodeId`, `path?`, `filter?`, `sort?`, `limit?`, `offset?` | Valor o arreglo filtrado/ordenado |
| `data.create` | `nodeId`, `path?`, `record`, `idField?` | Registro creado (asigna `id` si falta) |
| `data.update` | `nodeId`, `path?`, `id`, `patch`, `idField?` | Registro actualizado o error `not_found` |
| `data.delete` | `nodeId`, `path?`, `id`, `idField?` | `{ deleted: true, id }` o `not_found` |
| `data.count` | `nodeId`, `path?` | Número de elementos del arreglo o claves del objeto |
| `data.aggregate` | `nodeId`, `path?`, `field?`, `op` (`sum`, `avg`, `min`, `max`, `count`) | Agregado numérico de los registros del nodo |
| `transform.set` | `map` | Objeto construido con valores/expresiones |
| `transform.filter` | `array`, `field?`, `op`, `value?` | Arreglo filtrado |
| `transform.sort` | `array`, `field`, `dir` | Arreglo ordenado |
| `transform.find` | `array`, `field?`, `op`, `value?` | Primer elemento que cumple o `null` |
| `transform.map` | `array`, `map` | Arreglo transformado con `{{loop.item}}` y `{{loop.index}}` |
| `transform.pick` | `source`, `keys` | Objeto con solo las claves indicadas |
| `transform.omit` | `source`, `keys` | Objeto sin las claves indicadas |
| `transform.merge` | `items` (arreglo de objetos) | Objeto fusionado de izquierda a derecha |
| `transform.jsonParse` | `value` (texto JSON) | Valor JSON interpretado |
| `text.case` | `value`, `mode` (`upper`, `lower`, `trim`) | Texto transformado |
| `text.replace` | `value`, `search`, `replacement`, `all?` | Texto con reemplazos literales |
| `text.split` | `value`, `separator` | Arreglo de textos |
| `text.join` | `array`, `separator` | Texto unido |
| `loop` | `items` (expresión a arreglo), `itemName?`, `indexName?`, `steps`, `maxIterations?` | Arreglo con la salida del cuerpo en cada iteración |
| `condition` | `left`, `op`, `right?`, `then`, `else?` | Salida de la rama ejecutada |
| `http.request` | `method`, `url`, `headers?`, `query?`, `body?`, `timeoutMs?`, `failOnHttpError?` | `{ status, headers, body, durationMs }` |
| `response` | `status`, `format`, `headers?`, `body` | Termina el flujo y construye la respuesta |

Operadores de filtro/condición: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `contains`, `exists`, `empty`.

## Expresiones

- `{{request.params.id}}`, `{{request.query.estado}}`, `{{request.headers.x-token}}`, `{{request.body.cliente}}`
- `{{steps.<id>.output}}`, `{{steps.<id>.ok}}`, `{{steps.<id>.error.code}}`
- `{{secrets.NOMBRE}}` (solo servidor en APIs publicadas)
- Dentro de un `loop`: `{{loop.item}}` y `{{loop.index}}` (o los nombres que definas en `itemName` e `indexName`); los bucles anidados conservan las variables del bucle exterior y pueden usar `{{request.*}}`, `{{steps.*}}` y `{{secrets.*}}`.

Si una cadena es exactamente una expresión, devuelve el valor tipado (número, objeto, booleano…). Si está mezclada con texto, interpola a string. Un path inexistente resuelve `null` y añade un aviso en la traza. Un bucle con `items` que no sea arreglo devuelve `invalid_array`; superar iteraciones devuelve `loop_limit`. Las expresiones se resuelven con búsqueda segura de propiedades propias: **sin `eval` ni `new Function`**.

## Límites y semántica

- Flujo: máximo 50 pasos, 10 llamadas HTTP y 100 iteraciones por bucle (tope global y opcional por paso con `maxIterations`); cada paso del cuerpo cuenta para el límite de pasos. Timeout por petición HTTP 10 s y total 10 s; respuesta máxima 1 MB. Un `response` dentro del bucle termina la ejecución con la primera respuesta.
- `continueOnError`: si está activo, el flujo sigue y el error queda disponible en `steps.<id>.ok`/`error` para una condición o respuesta.
- Si un paso falla sin `continueOnError`, el flujo se detiene y responde 500 con `{ error: { code, message } }` (504 para timeouts).
- Si el flujo termina sin `response`, se devuelve 200 con `{ ok: true, data: <última salida> }` y un aviso en logs.
- Las pruebas y las llamadas locales del Playground usan un **sandbox** en memoria: los nodos locales no se modifican.


## Exportar, importar y OpenAPI

- **Exportar API:** descarga un backup JSON portable (`<slug>.nodi-api.json`) con la configuración de la API y todos sus endpoints (entrada, flujos y respuesta), sin ids ni fechas.
- **Importar API:** en `/app/apis`, el botón **Importar API** carga un backup `.nodi-api.json` **o un documento OpenAPI 3.x en JSON** (convierte paths, parámetros, requestBody y respuestas de ejemplo en endpoints con su paso `response`). Si el slug ya existe se crea con un sufijo único (`-2`, `-3`…) y los endpoints se validan igual que al crearlos a mano.
- **Exportar OpenAPI:** genera `<slug>.openapi.json` (OpenAPI 3.0.3) con rutas, parámetros de path/query/header, `requestBody` y respuestas, listo para Swagger UI u otros generadores. Las rutas usan `{param}` en OpenAPI; en Nodi se escriben como `:param`.
- **Exportar Postman:** genera una colección Postman 2.1 (`<slug>.postman_collection.json`) con variable `baseUrl`, headers, query y cuerpo de ejemplo por endpoint.
- **Servidor standalone Node:** **Servidor Node** descarga `<slug>-server.mjs`, un servidor HTTP sin dependencias (solo Node 22+) con los nodos referenciados embebidos y el runtime de flujos. Se ejecuta con `node <slug>-server.mjs` (`PORT` opcional, `NODI_DATA_FILE=./data.json` para persistir cambios); sirve las rutas en `/api/d/<slug>/...` y también de forma directa (`/pedidos`). Soporta validación de entrada, CRUD sobre los datos embebidos, transforms, texto, condiciones, bucles y `http.request`.
- **Historial de pruebas:** la pestaña **Probar** guarda en memoria las últimas 5 ejecuciones por endpoint (hora, estado, duración y resultado) para volver a ver cualquiera de ellas.
- **Integridad con nodos:** al eliminar un nodo que usan endpoints locales, el diálogo de confirmación indica qué APIs y endpoints se verán afectados para evitar romper flujos sin avisar.
