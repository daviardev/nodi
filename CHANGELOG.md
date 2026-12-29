# Changelog

Todos los cambios relevantes de Nodi se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [Versionado Semántico](https://semver.org/lang/es/). Mientras no exista la v1.0.0, los cambios se agrupan en `Unreleased`.

## [Unreleased]

### Añadido

- **Playground contra APIs locales (F7):** las URLs `/api/d/<slug>/...` del mismo origen se ejecutan contra las APIs creadas en `nodi:v1` con todos sus métodos (GET/POST/PUT/DELETE/PATCH), params, query, headers y body; validación de entrada y errores JSON uniformes 400/404/405; respuesta serializada por formato y pestaña **Traza** con logs; pestaña **APIs** en el sidebar del Playground con petición de ejemplo por endpoint; botón **Probar en Playground** en el editor de API. Todo en sandbox: los nodos locales no se modifican.
- **Constructor de APIs en modo invitado (F7 local):** motor de flujos isomorfo sin `eval` (pasos `http.request`, `data.read/create/update/delete`, `transform.set/filter/sort`, `condition` con ramas if/else y `response`; expresiones `{{request.*}}`, `{{steps.*}}`, `{{secrets.*}}` con path lookup seguro; límites de pasos, llamadas HTTP, timeout y tamaño; traza por paso); `DataStore` sandbox en memoria sobre una copia de los nodos locales; APIs y endpoints persistidos en `nodi:v1` con slug único, unicidad método+ruta y registro de última ejecución; UI `/app/apis` con lista, crear/duplicar/eliminar API, generador CRUD de 5 endpoints desde un nodo y editor por pestañas **Entrada · Flujo · Respuesta · Probar** con pila vertical de pasos, selector agrupado, tarjetas expandibles, drag & drop + flechas, condición indentada, chips de variables, ejecución local con traza y `⌘S` para guardar; `Publicar` explicado con diálogo honesto de conectar GitHub.
- **E2E de APIs (F7):** 2 pruebas nuevas en `tests/e2e/apis.spec.ts` (CRUD generado con 200/201/204/404/400 sin mutar el nodo local; API manual con flujo, guardado, recarga, prueba y publicar bloqueado); total 9 E2E.
- **Playground de APIs en modo invitado (F6 local):** peticiones REST con método, URL, params, headers, body y auth; interpolación `{{variables}}` con entornos locales y variables de sesión en memoria; envío directo con `fetch` + cancelación; respuesta con estado, tiempo, tamaño, cabeceras, resaltado JSON, vista Árbol/Texto y **Convertir en nodo**; peticiones guardadas con búsqueda, duplicar y eliminar; historial de sesión de 20; atajos `⌘/Ctrl+Enter` y `⌘/Ctrl+S`; aviso de red/CORS con CTA honesto de GitHub (proxy conectado pendiente).
- **Editor de nodos (F3):** vistas sincronizadas **Árbol · Tabla · Código**; árbol con tipos coloreados, claves editables, validación, cambio de tipo, añadir/duplicar/eliminar/envolver, menú contextual, teclado y drag & drop (`@dnd-kit`); tabla para arreglos de objetos con celdas editables y añadir/eliminar filas; CodeMirror 6 con preview read-only y modo «Editar como código» validado; undo/redo (máx. 50), autosave con debounce de 600 ms y flush al salir; selector de formato con diálogo de pérdida; panel de preview/problemas (drawer en <1024px); status bar; exportar/importar los 5 formatos con avisos y errores; atajos `⌘N`, `⌘E`, `⌘S`, `⌘Z`/`⇧⌘Z`; crear desde plantilla dentro del editor.
- **E2E (F3):** Playwright configurado con `pnpm test:e2e` y 5 pruebas: flujo crítico crear → campo anidado → recargar → exportar JSON → importar; Código/Árbol y pérdida de formato; Tabla; importar XML con avisos; atajos y crear desde plantilla.
- **Workspace invitado (F2):** isla React en `/app` con sidebar colapsable, topbar, menú móvil y command palette `⌘K`; dashboard **Inicio** con nodos recientes, hoja de creación (en blanco o desde plantilla), medidor de 5 MB, plantillas destacadas y banner de invitado; pantallas **Nodos** (búsqueda y CRUD con renombrar, duplicar y eliminar con confirmación), **Plantillas** (galería de las 6 integradas) y **Nodo** (vista previa real con los codecs); recuperación de JSON corrupto con backup descargable; diálogo de cuota con exportar backup y aviso honesto de auth; fallback 404 para recargar `/app/nodos/:id` en estático.
- **Persistencia local (F2):** `StorageAdapter`/`LocalStorageAdapter` sobre `nodi:v1` con migración versionada, límite duro de 5 MB medido en bytes UTF-8, manejo de `QuotaExceededError` sin escrituras parciales, conflicto por `baseUpdatedAt` y helpers de backup.
- **Primitivos UI (F2):** `Button`, `IconButton`, `Input`, `Select`, `Badge`, `Dialog`, `Sheet`, `Tabs`, `Toast`, `Tooltip`, `EmptyState` y `ConfirmDialog` con tokens y tests de componentes.
- **Dominio de nodos (F1):** tipos `DataValue`, `NodeDocument` y `Path`; operaciones de árbol inmutables (`getAtPath`, `setAtPath`, `removeAtPath`, `renameKey`, `moveItem`, `duplicateAtPath`, `wrapInObject`, `wrapInArray`, `validateTree`) con errores tipados, profundidad máxima 32 y protección frente a claves de prototipo.
- **Formatos (F1):** codecs JSON, TOML (`smol-toml`), XML (`fast-xml-parser` + emisor propio), CSV (`papaparse`) y TS con emisor y parser de literales propio sin `eval`; avisos de pérdida (`null_omitido`, `xml_tipos_como_texto`, `xml_nombres_saneados`, `celda_json`) y detección por extensión.
- **Plantillas integradas (F1):** `api_config`, `usuarios`, `producto`, `settings`, `tipos_pedido` y `pedidos`, validadas con Zod.
- **Landing open source:** hero con demo interactiva de formatos y API simulada; tarjetas glass, badges y chips abren un diálogo para editar campos y ver la salida en JSON, TOML, XML, CSV y TS (con avisos de pérdida y sugerencia de formato/nodo compatible).
- **Chrome del sitio:** header sticky con navegación, menú móvil, `Iniciar sesión` y `Crear nodo`; footer open source; pill `Open source · MIT`; CTAs funcionales hacia `/app?nuevo=1` y `/auth/github?next=/app` (con aviso honesto cuando Supabase no está configurado).
- **Páginas placeholder honestas** para `/producto`, `/plantillas`, `/apis`, `/docs`, `/open-source`, `/changelog`, `/privacidad`, `/terminos`, `/seguridad` y `/app/*` (“Workspace en construcción”, sin React todavía).
- **Sistema de diseño:** tokens en `src/styles/tokens.css`, fuentes autoalojadas (Gilroy, Instrument Serif y JetBrains Mono), keyframes de marca y estilos del hero/demo/sitio con solo tokens.
- **Copy centralizado** en `src/i18n/es.ts` y variables de entorno tipadas en `src/env.d.ts`.
- **`LICENSE` MIT**, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1), `SECURITY.md`, `ROADMAP.md`, plantillas de issues/PR, CI de GitHub Actions y `.env.example` con Supabase opcional para invitado.
- **Tooling:** TypeScript estricto, `astro check`, Vitest, ESLint 10 (flat config) + `typescript-eslint` + `eslint-plugin-astro`, Prettier 3 + `prettier-plugin-astro` y alias `@`.

### Cambiado

- El paquete pasa a llamarse `nodi` y `pnpm-lock.yaml` se versiona.
- `Layout.astro` usa `lang="es"`, fuentes locales y `PageLayout`/`AppLayout` como layouts de landing y workspace.
- El hero mantiene su composición y atmósfera originales, ahora construido con tokens y sin estilos inline con hex.
- Se retiran el hint `⌘N`/`⌘E` del home y la fuente DM Sans.

[Unreleased]: https://github.com/daviardev/nodi/commits/main
