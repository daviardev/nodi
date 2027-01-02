---
title: Playground
description: Cómo enviar peticiones REST, usar variables y entornos, convertir respuestas en nodos y llamar a tus APIs locales.
---

El Playground vive en [`/app/playground`](/app/playground) y funciona en modo invitado sin cuenta.

## Crear y enviar una petición

1. Elige el método HTTP (GET, POST, PUT, PATCH, DELETE, HEAD u OPTIONS) y escribe la URL.
2. Configura **Params**, **Headers**, **Body** (sin cuerpo, JSON, texto o formulario) y **Auth** (none, Bearer, Basic o API key en cabecera/query).
3. Pulsa **Enviar** o `⌘Enter` / `Ctrl+Enter`. Mientras espera puedes pulsar **Cancelar** para abortar con `AbortController`.

La respuesta muestra estado, tiempo, tamaño, cabeceras y cuerpo con resaltado JSON y vista **Árbol** o **Texto**.

## Variables y entornos

- Usa `{{nombre}}` en URL, params, headers, body y auth. Los campos de URL, headers, params y auth sugieren las variables disponibles con autocompletado del navegador.
- **Entornos:** se guardan en `nodi:v1` (sin variables marcadas como secretas). Puedes **importar un entorno de Postman** (JSON) desde **Variables y entornos**: las variables normales se guardan en el entorno y las marcadas como `secret` pasan a variables de sesión en memoria.
- **Variables de sesión:** viven solo en memoria y no se persisten.
- Si falta una variable, el placeholder se conserva y se muestra un aviso con las variables sin definir.

## Peticiones guardadas e historial

- Guarda peticiones con **Guardar** (`⌘S` / `Ctrl+S`), con búsqueda, duplicar y eliminar.
- **Carpetas:** asigna una carpeta a cada petición (con sugerencias de las existentes) y el sidebar las agrupa por carpeta.
- **Colecciones Postman, OpenAPI y HAR:** importa una colección Postman v2.0/v2.1 exportada como JSON (carpetas, método, URL, query, headers, body y auth bearer/basic/apiKey), un documento **OpenAPI 3.x** (convierte paths, query, headers y body de ejemplo en peticiones guardadas con su URL base) o un archivo **HAR** del navegador (convierte peticiones XHR/fetch, agrupadas por host y descartando recursos estáticos) y exporta tus peticiones guardadas como colección Postman (`nodi-coleccion.json`).
- **Mocks:** guarda una respuesta recibida como **mock** en la petición y activa **Usar mock** para volver a probar sin red, incluso si la API no está disponible.
- El historial guarda las últimas **20** ejecuciones en `nodi:v1`, sobrevive a recargas, permite **marcar favoritas**, **repetir la petición** con un clic y se limpia desde el propio historial.

## Pruebas y runner de colección

- **Pruebas guardadas:** el botón **Pruebas** abre un editor de **aserciones** (estado HTTP, texto contenido, ruta JSON o cabecera) y **extracciones de variables** por ruta JSON. Se guardan con la petición en `nodi:v1`.
- **Ejecutar carpeta o todas:** desde el sidebar puedes lanzar **Ejecutar todas** o **Ejecutar carpeta** en una carpeta concreta. Las peticiones se ejecutan en orden de creación, comparten las variables de sesión extraídas (encadenando `{{token}}`, etc.) y respetan los mocks guardados.
- **Informe:** se abre un informe con resumen de superadas/fallidas, estado, duración y el detalle de cada aserción y variable extraída. Sin aserciones, una petición se considera superada si responde con estado < 400.

## Extraer variables de la respuesta

En la pestaña **Body** de una respuesta interpretable como árbol, escribe un nombre y una ruta JSON (`data.token`, `items[0].id`, `["clave con espacio"]`) y pulsa **Guardar variable**: el valor se guarda como variable de sesión `{{nombre}}` para encadenar la siguiente petición.

## Convertir respuesta en nodo

Cuando la respuesta es JSON, XML, CSV o TOML válida, el botón **Convertir en nodo** crea un nodo nuevo con un nombre sugerido `respuesta_<host>_<n>` y lo abre en el editor.

## Errores de red y CORS

Si una petición directa falla por red o CORS, el Playground muestra un aviso. En modo invitado puedes usar APIs que permitan CORS; el proxy de Nodi para saltar CORS se activa al conectar GitHub/Supabase (en roadmap).

## Usar tus APIs locales desde el Playground

Las APIs que creas en [`/app/apis`](/app/apis) se pueden ejecutar en local desde el Playground:

1. Entra en la pestaña **APIs** del sidebar del Playground (lista tus APIs locales con sus endpoints) o pulsa **Probar en Playground** en el editor de una API.
2. Al elegir un endpoint se cargan método, URL `/api/d/<slug>/<ruta>`, headers y body de ejemplo.
3. Pulsa **Enviar**: Nodi detecta la URL local del mismo origen, resuelve la API por slug y ejecuta el endpoint en **sandbox** con validación de entrada.

Puedes cambiar el método o editar la URL a mano (`/api/d/pedidos-api/pedidos/2`). La respuesta muestra el estado real del flujo (200, 201, 204, 400, 404, 405…), el cuerpo serializado según el formato y una pestaña **Traza** con el resultado de cada paso y los logs. Los cambios hechos durante la ejecución no se guardan en tus nodos.


## Snippets, importar cURL y respuesta

- **Código:** genera la petición actual con las variables ya resueltas en formato **cURL**, **fetch** o **JavaScript** y cópiala al portapapeles.
- **Importar cURL:** pega un comando `curl` habitual (`-X`, `-H`, `-d`, `--url`, `-u`, etc.) y se cargan método, URL, headers, auth y cuerpo en la petición actual.
- **Copiar / descargar respuesta:** desde la barra del cuerpo puedes copiar la respuesta o descargarla como archivo (`.json`, `.toml`, `.xml`, `.csv` o `.txt`).
- **Guardar como mock:** guarda la respuesta actual como ejemplo para pruebas sin red.
- La petición guardada sigue viviendo solo en este navegador; los snippets se generan al vuelo con el entorno activo y las variables de sesión.
