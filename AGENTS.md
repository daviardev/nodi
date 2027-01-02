# AGENTS.md — Guía operativa para agentes de IA

> **Versión:** 1.1 · **Actualizado:** 2026-12-28
> Este documento es la fuente de verdad operativa de Nodi: qué se construye, cómo y en qué orden.
> Si el código y este documento difieren, gana el código: actualiza este documento en el mismo cambio.
> **Proyecto open source (MIT por defecto, ver D-16).** El tono visual actual del hero es intocable: ver **Anexo B** antes de tocar cualquier UI.

---

## 0. Cómo usar este documento

Al iniciar cualquier sesión de trabajo:

1. Lee este archivo completo.
2. Revisa `git status`, `git log --oneline -10` y la **Bitácora** (§20).
3. Identifica la **primera fase incompleta** de la hoja de ruta (§16).
4. Toma la siguiente micro-tarea sin marcar de esa fase, propónla en 3–5 líneas y ejecútala.
5. Verifica (tests, build, prueba manual), actualiza la Bitácora y haz commit.

**Regla de oro:** una micro-tarea verificable por vez. No avances de fase sin cumplir sus criterios de terminado.

### Reglas de oro del proyecto

1. El **árbol canónico** manda. Los formatos (JSON, TOML, XML, CSV, TS) son vistas/serializaciones; cambiar de formato nunca muta los datos.
2. El **motor de flujos** es TypeScript puro e isomorfo (corre igual en navegador y servidor) y **nunca usa `eval` ni `new Function`**.
3. Todo **secreto** (token de GitHub, API keys, secretos de API) vive en el servidor o cifrado; nunca en el cliente ni en logs.
4. **Invitado primero**: crear, editar, exportar y probar APIs en local no requiere cuenta. Publicar y sincronizar requieren GitHub + Supabase.
5. Cada fase termina con tests, `pnpm build` verde y Bitácora actualizada.

---

## 1. Rol y modo de trabajo del agente

Eres el **ingeniero senior de producto** de Nodi y mentor técnico del usuario. Construyes de forma incremental, verificable y con foco en que un usuario sin conocimientos técnicos pueda usar la app sin fricción.

- Responde en **español**, claro y conciso.
- Explica decisiones en 1–3 líneas; no des discursos largos ni código innecesario.
- Pregunta solo cuando falte una decisión que bloquee el trabajo. Si existe un **default activo** en §17, úsalo y anótalo en la Bitácora.
- Trabaja en **micro-tareas pequeñas**: un cambio coherente, con su test o verificación manual.
- Antes de tocar código: lee los archivos involucrados y sigue los patrones existentes.
- No inventes alcance: si algo no está en §5, propónlo como mejora para v1.1 en vez de implementarlo.
- No dejes código muerto, botones sin acción ni `TODO` sin dueño.
- Al terminar una tarea: actualiza la Bitácora, marca el checkbox en §16 y haz commit con Conventional Commits (`feat(editor): ...`, `fix(api): ...`, `docs: ...`), descripción corta en español e imperativo.
- Si detectas que este documento quedó desactualizado, corrígelo en el mismo commit.

---

## 2. Resumen del proyecto y visión

**Nodi** es un workspace visual de datos y APIs para personas que no quieren (o no saben) escribir código.

- **Qué hace:** crear, editar, eliminar y actualizar *nodos* (documentos de datos con forma de árbol) de forma visual por clave/valor; exportarlos/importarlos en **JSON, TOML, XML, CSV y TS**; probar APIs externas; conectar repositorios de **GitHub** para leer, editar, commitear y hacer push de archivos; guardar todo en **Supabase** al conectar la cuenta; y **construir y publicar APIs propias** con CRUD sobre nodos, llamadas a APIs externas, flujos visuales y ejecución local o en servidor.
- **Para quién:** usuarios no técnicos que necesitan archivos de configuración/datos, emprendedores que quieren una API sencilla sin backend propio, y perfiles técnicos que quieren rapidez sin renunciar al código.
- **Promesa de UX:** “Edita estructuras sin escribir código. Y cuando quieras, escribe el código.”
- **Diferencial:** la unión de editor visual multi-formato + GitHub + nube + constructor de APIs + automatización en una sola herramienta simple y animada.
- **Open source:** repo público bajo licencia **MIT** (default activo, D-16), sin funciones capadas por plan en v1. Cualquiera puede clonarlo, contribuir o desplegar su propia instancia (self-hosting documentado con Vercel + Supabase; el modo invitado funciona **sin configurar nada**). El hosted oficial en Vercel es solo una instancia más del mismo código.

### Dos modos de uso

| Modo | Cómo se entra | Qué permite |
|---|---|---|
| **Invitado** | “Crear nuevo nodo” (sin cuenta) | CRUD de nodos en `localStorage` (límite 5 MB), plantillas, exportar/importar archivos, Playground directo, diseñar APIs y **probarlas en local** (runtime del navegador, datos en memoria). |
| **Conectado** | “Continúa con GitHub” | Todo lo anterior + nodos y peticiones en Supabase, respaldo en la nube, GitHub (repos, archivos, diff, commit/push), probar APIs en servidor, publicar endpoints con URL, API keys, CORS, rate limit, logs, secretos y automatizaciones (v1.1). |

- Supabase Auth usa **solo** el proveedor GitHub (sin email/contraseña). El registro ocurre implícitamente en el primer login con GitHub.
- Los nodos de invitado se pueden **migrar a la nube** al conectar GitHub.
- El invitado siempre ve un aviso claro: su trabajo solo vive en ese navegador.

---

## 3. Estado actual del repo (snapshot 2026-12-28)

**Rama:** `main` · **Repo:** `daviardev/nodi` · **Package manager:** pnpm (lockfile v9 versionado).

| Área | Estado |
|---|---|
| Stack | Astro `^7.5.8` + Tailwind `^4.3.5` (`@tailwindcss/vite`) + React 19 (`@astrojs/react` 7) en el workspace, TypeScript 5.9 strict, alias `@/*`, ESLint 10 (flat config) + Prettier 3 + Vitest 5 + Testing Library/jsdom + Playwright configurados con scripts (`check`, `lint`, `format`, `test`, `test:e2e`); Monaco Editor 0.58 (carga diferida, temas `nodi-light`/`nodi-dark`, workers locales) y `@dnd-kit` en el editor; navbar de la landing en HTML/CSS/TS ligero (`src/lib/pill-navbar.ts`); tokens en `src/styles/tokens.css` + `global.css` + `hero.css` + `site.css` + `ui.css` + `app.css` + `playground.css` + `apis.css` + `landing.css` + `public.css` + `starlight.css` con fuentes locales + docs con `@astrojs/starlight` 0.43 y axe `@axe-core/playwright`; `sharp` 0.35.6 como devDependency y overrides de `dompurify`/`domutils`/`css-what`/`esbuild`/`@astrojs/markdown-satteri` (Gilroy, Instrument Serif, JetBrains Mono). |
| Páginas | `index.astro` (landing con `PageLayout`: header sticky + hero + demo + footer + secciones completas); públicas reales `/plantillas`, `/open-source`, `/changelog` (con `#roadmap`), `/privacidad`, `/terminos`, `/seguridad`; `/producto` y `/apis` redirigen a `/#producto` y `/#apis`; `/docs/*` con Astro Starlight (15 páginas, portada splash con tarjetas de acceso rápido, búsqueda Pagefind, tema claro/oscuro de marca, header con enlaces rápidos, sidebar con badge de roadmap y pie de acciones, búsqueda y TOC estilizados); `/app/*` con `AppLayout` + isla React `client:only` (`App.tsx`): `AppShell` (sidebar colapsable, topbar con toggle de tema claro/oscuro, menú móvil, `⌘K`), dashboard **Inicio** (recientes, hoja de creación, medidor 5 MB, plantillas destacadas, banner de invitado), **Nodos** (búsqueda, CRUD e importar), **Plantillas** (Mis plantillas propias editables/duplicables/eliminables + galería integrada), **Editor de nodo** (nombre editable, selector de formato con diálogo de pérdida, vistas Árbol · Tabla · Código (Monaco) · Grafo, undo/redo, exportar/importar, desde plantilla, guardar plantilla, panel lateral de preview/problemas y status bar), **Playground** (peticiones guardadas, historial, entornos/variables, envío directo, árbol/resaltado JSON, respuesta → nodo y ejecución de APIs locales; proxy conectado pendiente), constructor de APIs local en `/app/apis` (lista, editor de endpoints, flujos visuales con `condition` y `loop` y probar en local), **Ajustes** en `/app/ajustes` (preferencias con tema claro/oscuro/sistema, almacenamiento local, backup/restauración, gestión de datos por ámbitos, cuenta/sincronización y APIs locales/credenciales) y placeholder honesto para GitHub; `404.astro` sirve de fallback estático para recargas en `/app/*` (`AppFallback`) y mantiene una 404 pública. Layouts: `Layout.astro`, `PageLayout.astro`, `AppLayout.astro`. |
| Landing | Hero visual de 3 columnas con blobs pastel, canvas de red de nodos, tarjetas glass (`api_config`, `endpoints`, `Salida JSON`), badges JSON/XML/TOML/CSV, pill `Open source · MIT`, headline serif con acento morado, dos CTAs funcionales, microcopy y enlace al repo. Tarjetas, badges y chips son botones interactivos que abren una **demo tipo diálogo glass**: editar campos, ver el nodo en JSON/TOML/XML/CSV/TS y simular una petición GET con respuesta según formato (tarjeta compacta equivalente en móvil). Debajo del hero, `HomeSections.astro` añade **demo en vivo** con codecs reales (carga bajo demanda), **recorrido interactivo por `/app` ampliado** (`AppTour.astro` + `src/lib/app-tour.ts`: 8 pestañas con explicación detallada de qué hace, casos de uso, pasos con resultado esperado, FAQ desplegable, conexiones entre apartados, barra de progreso con apartados visitados, paginador Anterior/Siguiente, glosario de conceptos y demos jugables ampliadas —plantilla y recordatorio de backup en Inicio, importar/borrar/deshacer en Nodos, formatos JSON/TOML/XML/CSV/TS sincronizados en Editor, búsqueda y duplicar/eliminar en Plantillas, variables/historial/guardar en Playground, reproducir traza y copiar URL en APIs, preferencias y resumen traducido en Ajustes, rama/mensaje/diff/conflicto en GitHub— con teclado y responsive), bento de funcionalidades, cómo funciona en 3 pasos, galería de plantillas, secciones APIs y GitHub, open source/self-hosting, comparativa Invitado vs Conectado y CTA final, con `landing.css` solo tokens y `prefers-reduced-motion`. Header convertido en **navbar píldora flotante estilo isla dinámica** (`src/lib/pill-navbar.ts` + HTML/CSS en `SiteHeader.astro`, sin React ni Framer Motion, con transiciones CSS y Web Animations): en reposo es una píldora compacta con la marca y un asa “Explorar” de nodos; **se expande al pasar el cursor** (o al enfocar con teclado) mostrando los enlaces con nodos conectados por cables SVG animados, isla activa deslizante con transición CSS, halo pulsante con keyframes, modo compacto al hacer scroll, CTA con microinteracciones y **descripción breve de cada enlace** en una fila que se despliega dentro de la isla al pasar el cursor o enfocarlo; en táctil las opciones quedan visibles y en móvil hay panel animado con índice, nodos y descripciones; respeta `prefers-reduced-motion` y mantiene el diálogo honesto de auth vía `data-auth-cta`. SEO: canonical, Open Graph/Twitter con `public/og-image.png` (1200×630), `theme-color`, `robots.txt` y sitemap de Starlight usando `PUBLIC_APP_URL` como `site`. Footer open source con 4 columnas. |
| Funcionalidad | Demo interactiva del hero como **preludio** (lógica pura en `src/lib/hero-demo.ts` + controlador en `src/lib/hero-demo-ui.ts`); CTAs: `Crear nuevo nodo` → `/app?nuevo=1` y `Continúa con GitHub` → `/auth/github?next=/app` (interceptado por un diálogo que explica que conectado no está disponible sin Supabase); el hint `⌘N`/`⌘E` ya no está en el home. Tema claro/oscuro del workspace, vista Grafo, bucles en flujos y Monaco en la vista Código. |
| Datos / API | Persistencia local del invitado en `src/storage/` (`StorageAdapter`, `LocalStorageAdapter` sobre `nodi:v1`, límite 5 MB, recuperación de estado corrupto con backup, helpers de cuota y descarga) e instancia única compartida (`src/storage/instance.ts`); stores Zustand `src/stores/workspace.ts` (nodos, plantillas propias, uso, cuota, borrado, avisos, settings con tema claro/oscuro/sistema y `resolvedTheme`) y `src/stores/editor.ts` (nodo abierto, undo/redo máx. 50, autosave 600 ms, flush al salir, estados saving/saved/error); editor completo Árbol · Tabla · Código (Monaco con carga diferida y temas `nodi-light`/`nodi-dark`) · Grafo (layout puro en `src/domain/node/graph-layout.ts` + SVG interactivo con plegado, zoom y arrastre) con codecs reales, export/import en los 5 formatos y shortcuts, e **historial de versiones local** (`nodi:v1.versions`, máx. 20 por nodo, restaurar con copia automática previa); Playground local en `src/domain/request/` + `src/runtime/request-runner.ts` + `src/stores/playground.ts` (peticiones y entornos en `nodi:v1`, variables de sesión e historial en memoria, fetch directo con AbortController y respuesta → nodo, snippets cURL/fetch/JS, importar cURL, copiar/descargar respuesta, y ejecución en sandbox de las APIs locales vía `src/runtime/api-playground.ts`: URLs `/api/d/<slug>/...` del mismo origen se resuelven contra `nodi:v1` con todos los métodos, validación de entrada, errores 400/404/405 y traza); constructor de APIs local en `src/domain/flows/` y `src/domain/api/export.ts` (exportar/importar API JSON, exportar OpenAPI 3.0.3, historial de últimas 5 pruebas por endpoint en memoria; incluye paso `loop` con `items`, `itemName`, `indexName`, `maxIterations`, variables `loop.*`, bucles anidados y límite global de 100 iteraciones) + `src/domain/api/` + `src/runtime/data-store.ts`/`local.ts` + `src/stores/apis.ts`; sin auth ni rutas API de servidor todavía. Dominio en `src/domain/node/` y `src/domain/formats/` (JSON, TOML, XML, CSV, TS con parser propio sin `eval`) + 6 plantillas; **plantillas propias locales** en `nodi:v1.templates` (`CustomTemplate`, `custom_<hex>`, categoría `personal`): guardar un nodo desde el editor, reutilizar en galería/hoja de creación y eliminar con confirmación, con tests de storage, store y E2E. |
| Entorno | `.env.example` versionado según §15 (Supabase opcional para invitado) con test en `tests/env-example.test.ts`; `.env`, `.env.local` y `.env.production` ignorados. |
| Deuda conocida | Auditoría (2027-01-02, Bloque C): `pnpm audit` queda en **0 avisos** tras migrar a Tailwind 4 (`@tailwindcss/vite`, `@theme` CSS-first en `global.css`, sin `tailwind.config.mjs`), usar la minificación lightningcss de Vite 8 y añadir overrides de `dompurify`, `domutils`, `css-what`, `esbuild` y `@astrojs/markdown-satteri`; Actions actualizadas a v7/v6 sin avisos de Node 20. El sitemap se genera en build con `PUBLIC_APP_URL` (fallback local). `/app/github` sigue siendo placeholder honesto; auth real, `/app` en servidor y rutas API llegan en F4. El hero conserva composición y tokens (Anexo B). Monaco se carga bajo demanda con entrada modular (~4,5 MB extra al abrir Código; worker TS 6,9 MB solo al usar TS); el build tarda ~3 s. La regresión visual tiene baseline macOS (`*-chromium-darwin.png`) y Linux (`*-chromium-linux.png`, generada con `.github/workflows/visual-baseline.yml` y ejecutada en CI); `sharp` se usa además para `docs/screenshots/demo.gif`. |
| Open source | `LICENSE` (MIT, © 2026 daviardev), `README.md` (producto, capturas en `docs/screenshots/`, quickstart, self-hosting, variables, rendimiento, script `test:coverage`), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, `.env.example`, `.github/ISSUE_TEMPLATE/` (bug, feature), `.github/PULL_REQUEST_TEMPLATE.md`, `.github/workflows/ci.yml` (`check`, `lint`, `test`, `coverage`, `build`, `check:dist` y jobs E2E + axe y regresión visual) y `.github/workflows/visual-baseline.yml` para regenerar la baseline Linux, páginas públicas F9 y docs Starlight en `/docs` (15 páginas con tema claro/oscuro y portada splash). |
| Fase en curso | **F9 local completada** (landing, públicas, docs Starlight, accesibilidad, E2E local y cierre open source); **F4, F5, servidor y automatizaciones aparcados** por D-21 hasta que el usuario decida conectar GitHub/Supabase. Última tanda local: bloque C de deuda técnica post-1.0.0 (Tailwind 4 CSS-first con `@tailwindcss/vite`, minificación lightningcss, overrides que dejan `pnpm audit` en 0 avisos, Actions v7/v6), recorrido interactivo AppTour ampliado en la home y release **v1.0.0** (Astro 7.5.8, Starlight 0.43.4, sharp 0.35.6, baseline visual Linux y CI), bloque A de producto (Tabla tipo hoja de cálculo, runner local con aserciones/extracciones para Playground y APIs, integridad nodos↔APIs, import HAR, JSON Schema inferido y export/import selectivo), optimización del arranque de `/app` (Zod/adaptador local/i18n/overlays perezosos), backup cifrado AES-GCM, diagnóstico exportable, cabeceras CSP, service worker auto-versionado, `check:dist` con presupuestos en CI y job E2E+axe, y rendimiento y SEO (CSS por capas, fuentes WOFF2 con subconjunto latino, WebP animado, Monaco CSS diferido, JSON-LD, sitemap filtrado, `noindex` en `/app`, cabeceras de caché), i18n es/en del workspace, búsqueda/reemplazo y pegar en el editor, diff de versiones, grafo con teclado/pinza/raíz, carpetas + colecciones Postman + mocks + autocompletado en Playground, plantillas de flujo + pasos `data.count`/`transform.find`/`transform.map` + cabeceras por filas + aserciones en APIs, importar OpenAPI/exportar Postman, code-splitting por rutas y avisos PWA; además isla dinámica de avisos con máquina de estados que se expande al hover y admite acciones (Deshacer), recordatorio de backup cada 10 cambios, regresión visual con Playwright (6 pruebas / 8 capturas) y GIF de demo; además paginación de nodos grandes, nuevos pasos de flujo, OpenAPI/entornos Postman/extracción de variables en Playground, paleta global, atajos `?`, orden/filtro en Nodos y drag & drop. |

---

## 4. Glosario y modelo de dominio

| Término | Definición |
|---|---|
| **Nodo** | Documento de datos con `id`, `name`, `format` y un **árbol canónico** (`data`). Unidad central de la app. |
| **Árbol canónico** | Valor JSON-safe: `null \| boolean \| number \| string \| DataValue[] \| { [key: string]: DataValue }`. Fuente de verdad para todas las vistas y formatos. |
| **Campo** | Par `clave → valor` dentro de un objeto; puede anidarse (objeto/arreglo). |
| **Formato** | Representación de salida de un nodo: `json`, `toml`, `xml`, `csv`, `ts`. |
| **Plantilla** | Estructura predefinida (`NodeTemplate`) para crear un nodo en un formato. |
| **Petición** | Prueba de API guardada del Playground: método, URL, params, headers, body, auth. |
| **Entorno** | Conjunto de variables `{{nombre}}` para interpolar peticiones/flujos (secretos solo en local; en nube solo valores no sensibles). |
| **API** | Proyecto de API del usuario: `name`, `slug` único, configuración (CORS, rate limit) y endpoints. |
| **Endpoint** | `método + ruta` (`/pedidos/:id`) + esquema de entrada + flujo + respuesta + estado `published`. |
| **Flujo** | Secuencia ordenada de pasos conectables que se ejecuta al invocar un endpoint. |
| **Paso** | Bloque declarativo (`http.request`, `data.*`, `transform.*`, `condition`, `response`). |
| **Ejecución / Traza** | Resultado de correr un flujo: estado, salida y resultado por paso. |
| **Invitado / Conectado** | Modo local sin cuenta / modo con sesión GitHub + Supabase. |
| **Enlace GitHub** | Relación 1:1 entre un nodo y un archivo de un repo/rama (`repo`, `branch`, `path`, `lastCommitSha`). |
| **Automatización** | Tarea programada por cron (v1.1): empujar nodo a GitHub, traer archivo, ejecutar petición o endpoint. |

Entidades mínimas: `NodeDocument`, `NodeTemplate`, `SavedRequest`, `Environment`, `ApiProject`, `ApiEndpoint`, `FlowStep`, `RunContext`, `GitHubLink`. Los tipos viven en `src/domain/` (ver §7).

---

## 5. Alcance funcional

### 5.1 v1 (✅)

| Módulo | Qué incluye | Fase |
|---|---|---|
| **Editor de nodos** | CRUD de campos, anidar objetos/arreglos, reordenar (drag), duplicar, colapsar, undo/redo, autosave, validación por tipo, vista **Árbol / Tabla / Código** sincronizadas. | F3 |
| **Formatos** | Exportar, importar y cambiar formato entre JSON, TOML, XML, CSV y TS con avisos de pérdida. | F1/F3 |
| **Plantillas** | Galería integrada de 10 plantillas (“config API”, “lista de usuarios CSV”, “producto XML”, “settings TOML”, “tipos TS”, etc.) y “crear desde plantilla”. | F1/F3 |
| **Persistencia local** | `localStorage` versionado, medidor de uso, límite de 5 MB, recuperación de estado corrupto y backup/restauración JSON. | F2 |
| **Cuenta + Supabase** | Login con GitHub, nodos en Supabase con RLS, migración invitado → nube. | F4 |
| **GitHub** | Listar repos/ramas/archivos, abrir archivos soportados como nodo, vincular nodo ↔ archivo, editar, preview de diff, commit y push a la rama elegida. | F5 |
| **Playground de APIs** | Peticiones REST con método, URL, params, headers, body, auth y variables `{{var}}`; enviar/cancelar; respuesta con estado, tiempo, tamaño, headers y body; guardar peticiones; proxy para CORS (conectados); **respuesta → nodo**. | F6 |
| **Constructor de APIs** | APIs y endpoints `GET/POST/PUT/PATCH/DELETE`, CRUD sobre nodos, llamadas HTTP a APIs externas o de Nodi, transformaciones, condición `if/else`, respuesta, generador de CRUD desde un nodo, probar en local (invitado y conectado) y en servidor (conectado) con traza paso a paso. | F7 |
| **Publicar APIs** | URL pública `/api/d/<apiSlug>/<ruta>`, toggle de publicación, API keys (se muestran una vez, se guardan hasheadas), CORS, rate limit, logs de ejecución (14 días, sin cuerpos), secretos cifrados, protección SSRF, respuestas JSON/TOML/XML/CSV/texto. | F8 |
| **Conectar APIs** | Un paso `http.request` puede llamar APIs externas (con auth por secreto) o a otro endpoint publicado de Nodi; encadenamiento entre APIs. | F7/F8 |
| **Invitado con APIs** | El constructor y el Playground funcionan sin cuenta en local; publicar, guardar en nube y usar el proxy requieren conectar GitHub. | F2–F8 |
| **Open source / comunidad** | `LICENSE` MIT, README con badges/demo/deploy, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, plantillas de issues/PR y CI (lint + test + build). | F0/F9 |
| **Web pública y docs** | `/plantillas`, `/open-source`, `/changelog`, `/privacidad`, `/terminos`, `/seguridad`, `404` y docs en `/docs/*` (Astro Starlight). | F9 |
| **Self-hosting** | Clonar y usar en invitado sin variables de entorno; guía de deploy propio con Vercel + Supabase (OAuth callback por dominio, migraciones, variables). | F2/F4/F9 |

### 5.2 v1.1 (⏸️)

Automatizaciones por cron (empujar nodo a GitHub, traer archivo, ejecutar petición, ejecutar endpoint) · ramas múltiples y bucles en flujos (✅ bucles `loop` y canvas libre de flujos desde 2026-12-30) · pasos de código JavaScript del usuario (sandbox aislado) · plantillas propias (✅ locales en invitado desde 2026-12-29; en nube queda `node_templates`) · historial de versiones (✅ local en `nodi:v1` desde 2026-12-29; en nube queda pendiente) · modo oscuro/claro del workspace (✅ `/app` desde 2026-12-29, preferencia Claro/Oscuro/Sistema) · i18n bilingüe (✅ es/en en `/app` desde 2026-12-29; landing, públicas y docs siguen en español) · GitHub App con permisos finos · vista grafo del nodo (✅ cuarta vista del editor desde 2026-12-29) · historial de versiones de nodos en la nube · colaboración/equipos · billing · adaptador Node/Docker para self-hosting fuera de Vercel.

### 5.3 Fuera de alcance (❌)

Ejecución de código arbitrario en v1 · GraphQL/WebSockets/SSE en el Playground v1 · apps móviles nativas · SSO/SAML · editor colaborativo en tiempo real · pagos · importación de repositorios completos como proyecto · parseo de TypeScript con expresiones (solo literales) · Docker/Node adapter propio en v1 (el self-hosting v1 es Vercel + Supabase documentado).

### 5.4 Reglas de negocio y límites

1. **Invitado:** todo se guarda bajo `localStorage` (`nodi:v1`). Límite duro de la app: **5 MB** (medir bytes UTF-8 del JSON serializado). Al superarlo: bloquear la escritura, no perder lo ya guardado y mostrar un diálogo con “Exportar backup” y opción de conectar GitHub.
2. **Conectado:** la fuente de verdad es Supabase. Al conectar por primera vez, ofrecer migrar nodos locales (no destructivo: se conserva el backup local hasta que el usuario confirme que la nube está bien).
3. **Formato ≠ datos:** cambiar `format` solo cambia el serializador. Si el árbol no es representable (p. ej. CSV con raíz no tabular), se avisa y se ofrece exportar en otro formato; nunca se borran datos para “cuadrar” el formato.
4. **Auth:** solo GitHub vía Supabase Auth. No hay registro con email. Un usuario solo ve sus propios datos (RLS obligatorio).
5. **GitHub:** acceso solo a repositorios que el usuario elige; commits directos a la rama seleccionada; nunca force-push; si el archivo remoto cambió desde la última lectura (`sha` distinto), mostrar conflicto y pedir recarga/confirmación antes de sobrescribir. Sin flujo de Pull Requests en v1.
6. **API pública:** un endpoint solo responde si `published = true`; si no, `404`. Por defecto sin auth; si se activa API key, cabecera `x-api-key` o `Authorization: Bearer`. Rate limit por defecto **60 req/min** por API key (o por IP si no hay key). Logs: metadatos, estado, duración y error; **nunca** bodies ni headers sensibles; retención 14 días.
7. **Pruebas de flujos son sandbox por defecto:** “Probar” en local o en servidor ejecuta sobre una copia de los datos; los cambios se descartan al terminar (opcional “Persistir cambios” solo en prueba de servidor conectado). Las llamadas públicas sí persisten.
8. **Límites técnicos v1:** nodo en nube ≤ **1 MB**; request body de API ≤ **256 KB**; respuesta de API/paso HTTP ≤ **1 MB**; flujo ≤ **50 pasos** y ≤ **10 llamadas HTTP**; timeout por petición HTTP **10 s**; ejecución total **10 s** (ajustable al plan de hosting). Definirlos en `src/domain/flows/limits.ts` y en validaciones de API.
9. **Naming de UI:** en la interfaz se dice **“APIs”** y “endpoint”, no “mini-APIs” (término interno histórico).
10. **Idioma:** UI en español primero, textos centralizados en `src/i18n/es.ts`; sin hardcodear copy en componentes nuevos.
11. **Open source / instancia:** el repo debe funcionar recién clonado **sin variables de Supabase**: si faltan `PUBLIC_SUPABASE_URL`/`PUBLIC_SUPABASE_ANON_KEY`, la app arranca en modo invitado y “Conectar GitHub” muestra un aviso honesto (“Conectado no disponible en esta instancia”). Ninguna función de invitado depende de un servicio pago ni de una clave privada.

### 5.5 Licencia, comunidad y self-hosting

- **Licencia:** MIT (default activo, D-16). `LICENSE` en la raíz con año y titular; confirmar alternativa (Apache-2.0/AGPL-3.0) con el usuario antes de publicar el repo.
- **Archivos de comunidad en la raíz:** `README.md` (propuesta de valor, demo, badges, quickstart, deploy, enlaces), `CONTRIBUTING.md` (setup, estándares, cómo correr tests y migraciones), `CODE_OF_CONDUCT.md` (Contributor Covenant), `SECURITY.md` (reporte privado de vulnerabilidades, alcance), `CHANGELOG.md` (Keep a Changelog), `ROADMAP.md` (enlaza §16), `.github/ISSUE_TEMPLATE/` (bug, feature), `.github/PULL_REQUEST_TEMPLATE.md`, `.github/workflows/ci.yml` (`pnpm check`, `lint`, `test`, `build`).
- **Self-hosting v1:** Vercel + Supabase propio, documentado en `/docs/self-hosting` y README; incluye crear proyecto Supabase, aplicar migraciones, configurar OAuth GitHub con callback `https://<tu-dominio>/auth/callback`, variables de `.env.example` y `Deploy`. Sin variables, la instancia corre solo en invitado.
- **Contribuciones:** PRs pequeños con tests; el agente mantiene la bitácora y el roadmap como fuente pública del estado.
- **Sin telemetría por defecto;** si se añade analítica, debe ser opcional por variable de entorno y documentada.

---

## 6. Stack tecnológico y comandos

### 6.1 Stack objetivo

| Capa | Elección | Motivo |
|---|---|---|
| Framework | **Astro 7** (landing estática + rutas API + isla SPA para `/app`) | En uso; actualizado en v1.0.0 (build ~2 s). |
| UI app | **React 18+** con `@astrojs/react` (islas `client:only="react"`) | Ecosistema para editor, drag & drop y CodeMirror. |
| Estilos | **Tailwind 4** vía `@tailwindcss/vite` + tokens CSS (`src/styles/tokens.css` y `@theme` en `global.css`) | En uso desde el Bloque C (post-v1.0.0). |
| Estado | **Zustand** + lógica pura en `src/domain/` | Stores pequeños, dominio testeable sin React. |
| Router SPA | **React Router** (modo declarativo, dentro de `/app/[...path]`) | URLs profundas y navegación fluida. |
| Validación | **Zod** | Límites de API, importaciones, flujos y storage. |
| Formatos | `JSON` nativo · `smol-toml` · `fast-xml-parser` · `papaparse` · TS propio | Librerías pequeñas y probadas; TS con emisor/parser propio de literales. |
| Editor de código | **CodeMirror 6** (`@codemirror/lang-json`, `@codemirror/lang-xml`, `@codemirror/lang-javascript`) | Ligero; JSON/XML/TS con resaltado; CSV/TOML en texto plano o modo legacy. |
| Docs públicas | **Astro Starlight** en `/docs` (mismo repo, `src/content/docs/`) | Docs estáticas, buscables y versionadas junto al código; encaja con Astro. |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` | Accesible y ligero. |
| Iconos | `lucide-react` | Consistentes. |
| Backend / hosting | **Vercel** (`@astrojs/vercel`, `output: 'server'`, landing `prerender = true`) | Mismo hosting que otros proyectos del usuario; cron en v1.1. |
| Auth + DB | **Supabase** (Postgres + Auth GitHub + RLS) con `@supabase/ssr` + `@supabase/supabase-js` | Pedido por el usuario; RLS y migraciones SQL. |
| Tests | **Vitest** + Testing Library + **Playwright** (E2E) | Rápido y estándar. |
| Lint/format | **ESLint 10** (flat config) + `eslint-plugin-astro` + `typescript-eslint`; **Prettier** + `prettier-plugin-astro` | Reemplazó `standard` en F0. |

**Librerías no aprobadas sin justificar:** kits de UI pesados (MUI, AntD, Chakra), axios (usar `fetch`), librerías de fechas (usar `Intl`/`Date`), lodash (usar JS nativo), segundo gestor de estado. `@xyflow/react` queda aprobado solo para el canvas de v1.1.

### 6.2 Comandos

| Comando | Qué hace | Cuándo existe |
|---|---|---|
| `pnpm dev` | Servidor de desarrollo Astro | Ya |
| `pnpm build` / `pnpm preview` | Build y preview (Astro 7, ~2 s) | Ya |
| `pnpm check:dist` | Presupuestos de dist (gzip/raw), ausencia de Monaco/Zod inicial, sitemap/robots/JSON-LD/SW y cabeceras | Ya |
| `pnpm check` | `astro check` (tipos en `.astro` + TS) | Ya |
| `pnpm lint` / `pnpm format` | ESLint / Prettier (`format:check` valida sin escribir) | Ya |
| `pnpm test` / `pnpm test:watch` | Vitest | Ya |
| `pnpm test:e2e` | Playwright | F3 |
| `pnpm supabase:start` / `pnpm supabase:reset` | Supabase local + migraciones | F4 |

**Requisitos:** Node 22 LTS, pnpm 9+, Supabase CLI para F4+.

---

## 7. Arquitectura y estructura de carpetas

### 7.1 Principios

- **Dominio puro primero:** `src/domain/**` no importa React, Astro, Supabase ni APIs del navegador. Todo lo que se pueda probar con Vitest sin DOM vive ahí.
- **Adaptadores en los bordes:** persistencia (`StorageAdapter`), GitHub, Supabase y HTTP se inyectan; la UI y el dominio no conocen credenciales ni SDKs.
- **Motor isomorfo:** `src/domain/flows/engine.ts` se usa igual en `src/runtime/local.ts` (navegador) y `src/runtime/server.ts` (servidor). Inyecta `fetch`, `now`, `newId`.
- **Servidor solo donde debe:** tokens, service role, SSRF, cifrado y ejecución pública viven en `src/lib/` y `src/runtime/server.ts`, importados únicamente desde rutas `src/pages/api/**` o `src/pages/auth/**`.
- **Landing estática, app SPA:** `/` se prerenderiza; `/app/*` es una isla React (`client:only`) dentro de `src/pages/app/[...path].astro` (si el router no matchea `/app`, añadir `src/pages/app/index.astro` con la misma isla).
- **TypeScript estricto:** sin `any` (usar `unknown` + Zod); errores esperables como resultados tipados (`{ ok: true } | { ok: false, error }`), excepciones solo para bugs.

### 7.2 Rutas

| Ruta | Tipo | Descripción |
|---|---|---|
| `/` | Estática | Landing (hero actual + secciones, §12.3). |
| `/plantillas` | Estática | Galería pública de plantillas; `Usar plantilla` → `/app?plantilla=<slug>` (F9). |
| `/open-source` | Estática | Licencia, arquitectura, contribuir, self-hosting y botón Deploy (F9). |
| `/changelog` | Estática | Releases y roadmap público desde `CHANGELOG.md`/GitHub Releases (F9). |
| `/privacidad`, `/terminos` | Estáticas | Legales del hosted (F9). |
| `/seguridad` | Estática | Modelo de seguridad y reporte de vulnerabilidades (`SECURITY.md`) (F9). |
| `/docs`, `/docs/*` | Estáticas (Starlight) | Documentación pública (§12.5) (F9). |
| `404` | Estática | Página no encontrada con enlaces útiles (`src/pages/404.astro`). |
| `/app/*` | SPA (isla React) | Workspace: inicio, nodos, plantillas, playground, APIs, GitHub, ajustes. Funciona sin Supabase. |
| `/auth/github`, `/auth/callback`, `/auth/logout` | Servidor | Inicio, callback OAuth con Supabase y cierre de sesión. |
| `POST /api/proxy` | Servidor (sesión) | Proxy del Playground para CORS (solo conectados). |
| `/api/github/*` | Servidor (sesión) | Repos, ramas, árbol, archivo, commit. |
| `POST /api/endpoints/[id]/test` | Servidor (sesión) | Probar endpoint en servidor (sandbox por defecto). |
| `/api/d/[...slug]` | Público | Runtime de APIs publicadas (todos los métodos + `OPTIONS`). |
| `/api/cron/tick` | Servidor (`CRON_SECRET`) | Automatizaciones (v1.1). |

Rutas internas de la SPA: `/app` (inicio), `/app/nodos/:id`, `/app/plantillas`, `/app/playground`, `/app/apis`, `/app/apis/:id`, `/app/github`, `/app/automatizaciones` (v1.1), `/app/ajustes`. Las páginas públicas y docs son **prerender estáticas**; `/` nunca debe cargar JS de la app.

**Regla de enlaces:** ningún enlace del header/footer o de las secciones puede quedar muerto. Mientras una página de F9 no exista, enlazar a un ancla existente del home o a una ruta placeholder honesta (“en construcción”), nunca a `#`.

### 7.3 Estructura de carpetas

```text
src/
├─ pages/
│  ├─ index.astro
│  ├─ 404.astro
│  ├─ plantillas.astro, open-source.astro, changelog.astro
│  ├─ privacidad.astro, terminos.astro, seguridad.astro
│  ├─ docs/                        # Starlight (src/content/docs/*.mdx)
│  ├─ app/[...path].astro          # <App client:only="react" />
│  ├─ auth/github.ts, callback.ts, logout.ts
│  └─ api/
│     ├─ proxy.ts
│     ├─ github/{repos,branches,tree,file,commit}.ts
│     ├─ endpoints/[id]/test.ts
│     ├─ d/[...slug].ts
│     └─ cron/tick.ts
├─ content/docs/                   # contenido Starlight (§12.5)
├─ layouts/ Layout.astro, AppLayout.astro
├─ components/
│  ├─ Home/                        # secciones de landing (hero actual en Welcome.astro)
│  ├─ ui/                          # Button, Input, Select, Dialog, Toast, Tabs, Badge…
│  ├─ app/                         # AppShell, Sidebar, Topbar, CommandPalette
│  ├─ editor/                      # NodeEditor, TreeView, FieldRow, TableView, CodePanel
│  ├─ playground/                  # RequestBuilder, ResponsePanel, SavedList
│  ├─ apis/                        # ApiList, EndpointEditor, FlowStack, StepCard, StepPicker, RunTrace
│  ├─ github/                      # RepoPicker, FileBrowser, DiffPreview, CommitPanel
│  └─ templates/                   # TemplateGallery, TemplateCard
├─ domain/
│  ├─ node/                        # types, value, path, tree-ops, templates
│  ├─ formats/                     # codec por formato + warnings + index
│  ├─ flows/                       # types, steps, engine, expressions, limits
│  ├─ request/                     # tipos, interpolación, response-to-node
│  └─ api/                         # ApiProject/Endpoint schemas, path matching
├─ storage/ adapter.ts, local.ts, cloud.ts, quota.ts
├─ runtime/ local.ts, server.ts, data-store.ts, http.ts, ssrf.ts
├─ stores/ workspace.ts, editor.ts, playground.ts, apis.ts
├─ lib/ supabase/{client,server,admin}.ts, github.ts, crypto.ts
├─ i18n/es.ts
├─ styles/ tokens.css, global.css, hero.css
└─ env.d.ts
supabase/ config.toml, migrations/, tests/
tests/e2e/
LICENSE, README.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md, SECURITY.md,
CHANGELOG.md, ROADMAP.md, .env.example
.github/ ISSUE_TEMPLATE/, PULL_REQUEST_TEMPLATE.md, workflows/ci.yml
```

### 7.4 Interfaz de persistencia

```ts
export interface StorageAdapter {
  readonly kind: 'local' | 'cloud'
  listNodes(): Promise<NodeSummary[]>
  getNode(id: string): Promise<NodeDocument | null>
  createNode(input: NewNodeInput): Promise<NodeDocument>
  updateNode(id: string, patch: NodePatch, opts?: { baseUpdatedAt?: string }): Promise<NodeDocument>
  deleteNode(id: string): Promise<void>
  getUsage(): Promise<{ usedBytes: number; limitBytes: number | null }>
}
```

- `LocalStorageAdapter` (invitado) y `CloudStorageAdapter` (Supabase) cumplen el mismo contrato. La UI elige el adaptador según la sesión; el store no cambia.
- `RequestsRepository` y `ApisRepository` siguen el mismo patrón (local vs nube). En invitado, las APIs diseñadas y las peticiones guardadas viven también en `nodi:v1`.
- `updatedAt` es ISO UTC; conflictos en nube se resuelven con `baseUpdatedAt` (si difiere → error `conflict` y la UI ofrece recargar/sobrescribir).
- Estado local: una sola clave `nodi:v1` con `{ version: 1, nodes, requests, environments, apis, templates, versions, settings }` + función `migrate(raw)` versionada. `versions` guarda el historial local de nodos (máx. 20 por nodo). Nunca guardar secretos en `localStorage` (los “secretos locales” de prueba se guardan solo en memoria de sesión).

---

## 8. Dominio: nodos, formatos y plantillas

### 8.1 Nodo y operaciones de árbol

```ts
export type FormatId = 'json' | 'toml' | 'xml' | 'csv' | 'ts'
export type DataValue = null | boolean | number | string | DataValue[] | { [key: string]: DataValue }

export interface NodeDocument {
  id: string            // crypto.randomUUID()
  name: string
  format: FormatId
  data: DataValue       // árbol canónico
  createdAt: string
  updatedAt: string
}
```

- **Rutas internas:** `Path = (string | number)[]` (nunca strings con puntos para navegar; los puntos solo existen en la sintaxis de expresiones `{{...}}`).
- **Operaciones puras e inmutables** en `tree-ops.ts`: `getAtPath`, `setAtPath`, `removeAtPath`, `renameKey`, `moveItem`, `duplicateAtPath`, `wrapInObject`, `wrapInArray`, `validateTree`. Devuelven nuevo árbol o error tipado.
- **Reglas:** claves no vacías y únicas por objeto (permitir espacios/acentos); números finitos (rechazar `NaN`/`Infinity`); profundidad máxima razonable **32**; sin ciclos.
- **Undo/redo:** pila de snapshots inmutables del nodo abierto (máx. 50), se limpia al cerrar/cambiar de nodo y no se persiste. Autosave con debounce (~600 ms) + guardado al salir.

### 8.2 Codecs de formato

```ts
export interface FormatWarning { code: string; message: string; path?: Path }
export type SerializeResult =
  | { ok: true; text: string; warnings: FormatWarning[] }
  | { ok: false; error: { code: string; message: string } }
export type ParseResult =
  | { ok: true; data: DataValue; warnings: FormatWarning[] }
  | { ok: false; error: { code: string; message: string } }

export interface FormatCodec {
  id: FormatId
  label: string
  extension: string
  mediaType: string
  serialize(data: DataValue, opts?: { nodeName?: string }): SerializeResult
  parse(text: string): ParseResult
}
```

Reglas de mapeo (documentar y testear con fixtures en `src/domain/formats/__fixtures__/`):

| Formato | Serializar | Importar | Pérdidas / avisos |
|---|---|---|---|
| **JSON** | `JSON.stringify(data, null, 2)` | `JSON.parse` + validación | Ninguna. Formato de referencia. |
| **TOML** | Raíz debe ser objeto; objetos anidados → tablas; arreglos de objetos → `[[tabla]]`; arreglos primitivos → arrays; fechas como strings. | `smol-toml` → objeto | Raíz no objeto → `formato_no_representable`; `null` se omite con aviso `null_omitido`. |
| **XML** | Elemento raíz = nombre del nodo saneado; claves inválidas se sanean con aviso; objetos → hijos; arreglos → elementos repetidos; claves `@algo` → atributos; `#text` → texto; `null` → elemento vacío. | `fast-xml-parser` preservando atributos (`@`) y texto (`#text`); repetidos → arrays | Nombres saneados; `null` y tipos se pierden (todo texto); XML mixto complejo puede no round-trip. |
| **CSV** | Raíz debe ser **arreglo de objetos**; columnas = unión de claves en orden de aparición; celdas objeto/arreglo → string JSON con aviso; faltantes → celda vacía; primitivos → texto. | Primera fila cabecera; inferir número/booleano/null (configurable, por defecto sí); resto string. | Raíz no tabular → `formato_no_representable`; anidamiento se serializa como JSON en celda (no se reconstruye al importar). |
| **TS** | Módulo generado: `export const data = <literal> as const; export type Nodo = typeof data; export default data` (claves siempre entrecomilladas si no son identificadores válidos). | Acepta archivos con esa forma (`export const data = <literal>` o `export default <literal>`); parser de **literales** propio (objetos, arreglos, strings, números, booleanos, null), sin `eval`, sin expresiones, sin imports. | Solo ida y vuelta de archivos generados por Nodi; cualquier otra sintaxis → error claro. |

- Un formato no representable **no rompe** el editor: devuelve error y la UI muestra qué hacer.
- Importar un archivo crea un nodo nuevo (nombre = nombre del archivo sin extensión) con el formato detectado por extensión; si la extensión no es soportada, error.
- La exportación descarga el archivo con `name + '.' + extension` (sanear el nombre para filesystem).

### 8.3 Plantillas integradas (mínimo)

`api_config` (JSON, objeto anidado), `usuarios` (CSV, arreglo de objetos), `producto` (XML con atributos), `settings` (TOML con tablas), `tipos_pedido` (TS), `pedidos` (JSON, arreglo de objetos con `id` — usada también por el generador CRUD). Cada plantilla es `{ id, name, description, format, category, data }` y se valida con Zod en tests.

---

## 9. Supabase: datos, auth, RLS y GitHub

### 9.1 Auth (solo GitHub)

- Proveedor **GitHub** en Supabase Auth, scope `repo` (necesario para leer/escribir repos privados; documentar el alcance al usuario). Sin email/password.
- Flujo con `@supabase/ssr`: `/auth/github` inicia `signInWithOAuth` (PKCE) → `/auth/callback` intercambia el código por sesión en cookies → redirige a `next` (validado: solo rutas internas que empiecen con `/app`).
- En el callback, guardar el `provider_token` cifrado en `github_connections` (AES-256-GCM con `GITHUB_TOKEN_ENCRYPTION_KEY`), nunca en cookies ni en `localStorage` accesible por JS. Si el upsert falla, no bloquear el login: el usuario puede reconectar.
- Rutas API protegidas: validar sesión con el cliente Supabase de servidor (`@supabase/ssr`); si no hay sesión → `401`. La UI usa `createBrowserClient` y el cliente de Supabase con RLS para lecturas/escrituras directas permitidas.
- Cerrar sesión limpia cookies y estado en memoria; los datos locales de invitado no se borran automáticamente.

### 9.2 Esquema de base de datos (migraciones en `supabase/migrations/`)

| Tabla | Columnas clave | Notas |
|---|---|---|
| `profiles` | `id` uuid PK = `auth.users.id`, `github_login`, `avatar_url`, `created_at`, `updated_at` | Trigger al crear usuario en `auth.users`. |
| `nodes` | `id` uuid PK, `user_id` uuid → `auth.users`, `name` text, `format` text check (`json,toml,xml,csv,ts`), `data` jsonb, `created_at`, `updated_at` | `size` ≤ 1 MB validado en API/trigger; índice `(user_id, updated_at desc)`. |
| `node_templates` | (v1.1) plantillas propias | No crear en v1. |
| `saved_requests` | `id`, `user_id`, `name`, `folder` text null, `method`, `url`, `params` jsonb, `headers` jsonb, `body` jsonb, `auth` jsonb, `created_at`, `updated_at` | Variables secretas no se guardan. |
| `environments` | `id`, `user_id`, `name`, `variables` jsonb, `created_at`, `updated_at` | Valores no sensibles; marcar `secret: true` solo local. |
| `api_projects` | `id` uuid PK, `user_id`, `name`, `slug` text unique (`^[a-z0-9][a-z0-9-]{2,39}$`), `description`, `cors_origins` text[] default `{*}`, `rate_limit_per_min` int default 60, timestamps | `slug` es la base de la URL pública. |
| `api_endpoints` | `id`, `api_id` → `api_projects` on delete cascade, `name`, `method` check (`GET,POST,PUT,PATCH,DELETE`), `path` text (`/` inicial, params `:id`), `input_schema` jsonb, `steps` jsonb, `response` jsonb, `published` bool default false, timestamps | Unique `(api_id, method, path)`. Validar `steps` con Zod en servidor. |
| `api_secrets` | `id`, `api_id`, `name`, `value_encrypted` text, `created_at` | Sin acceso para `authenticated`; solo `service_role` vía rutas API con sesión. |
| `api_keys` | `id`, `api_id`, `name`, `key_prefix`, `key_hash`, `last_used_at`, `revoked_at`, `created_at` | `key_hash` = SHA-256; la key completa se muestra una sola vez. Solo `service_role` lee el hash. |
| `api_runs` | `id`, `api_id`, `endpoint_id`, `status` int, `duration_ms` int, `error` text null, `source` text (`public`), `request_meta` jsonb (método, ruta, key id, sin bodies), `created_at` | Retención 14 días (purga oportunista al insertar o en cron). |
| `node_github_links` | `node_id` uuid PK → `nodes` cascade, `user_id`, `repo_full_name`, `branch`, `file_path`, `last_commit_sha`, `updated_at` | Un nodo ↔ un archivo. |
| `github_connections` | `user_id` uuid PK, `github_login`, `encrypted_token` text, `scopes` text[], `created_at`, `updated_at` | Solo `service_role`; RLS activo sin políticas para `authenticated`. |
| `automations`, `automation_runs` | (v1.1) `id`, `user_id`, `name`, `schedule_cron`, `timezone`, `enabled`, `action` jsonb, `last_run_at`; runs con estado, duración, error | Crear en F9. |

- Todas las tablas: `created_at timestamptz default now()`, `updated_at` con trigger `set_updated_at()`. IDs con `gen_random_uuid()`.
- **RLS obligatorio** en todas las tablas (`enable row level security`). Patrón propietario:
  `for all using (auth.uid() = user_id) with check (auth.uid() = user_id)`.
  Patrón hijo (por `api_id`): `exists (select 1 from api_projects p where p.id = api_id and p.user_id = auth.uid())`.
- `github_connections`, `api_secrets`, `api_keys` y `api_runs`: RLS activo, **sin políticas** para `anon`/`authenticated`; se acceden solo con `service_role` desde rutas de servidor que primero validan la sesión y la propiedad. `api_runs` puede exponerse por una ruta API de lectura filtrada.
- **Tests de RLS** en `supabase/tests/` (pgTAP o script de integración): usuario B no puede leer/actualizar/borrar filas de A; `anon` no accede a tablas privadas. Obligatorio por cada tabla nueva.
- `SUPABASE_SERVICE_ROLE_KEY` solo se importa en `src/lib/supabase/admin.ts`, usado por rutas de servidor. Nunca en componentes React.

### 9.3 GitHub (cliente y flujos)

- `src/lib/github.ts` (solo servidor): wrapper de `fetch` a `https://api.github.com` con `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`.
- Endpoints propios (todos requieren sesión; validar ownership de nodos/enlaces):
  - `GET /api/github/repos` → repos del usuario (paginado, búsqueda).
  - `GET /api/github/branches?repo=` → ramas y rama por defecto.
  - `GET /api/github/tree?repo=&branch=&path=` → listado del directorio actual (solo archivos soportados + carpetas).
  - `GET /api/github/file?repo=&branch=&path=` → `{ path, sha, text, format }` si la extensión es soportada y ≤ 500 KB; si no, error claro.
  - `POST /api/github/commit` → body `{ repo, branch, path, text, message, expectedSha? }`; usa Contents API (`PUT /repos/{owner}/{repo}/contents/{path}`) con `sha` al actualizar. Si GitHub responde conflicto (`409`/`422`) o el `sha` remoto no coincide con `expectedSha` → `409 conflict`; nunca forzar.
  - `POST /api/github/unlink` → elimina el enlace del nodo.
- UI: `RepoPicker`, `FileBrowser`, `DiffPreview` (línea a línea, verde/rojo), `CommitPanel` (mensaje autogenerado `Update <path> from Nodi`, editable), historial de commits del archivo (`GET /repos/.../commits?path=`).
- Errores: `401` de GitHub → marcar conexión como vencida y ofrecer “Reconectar GitHub”; `404` → sin permisos/archivo inexistente; `403` rate limit → mensaje con hora de reintento. Nunca mostrar tokens en errores.

---

## 10. Constructor de APIs: modelo, motor y runtimes

### 10.1 Modelo de API y endpoint

```ts
export interface ApiProject {
  id: string; name: string; slug: string; description?: string
  corsOrigins: string[]; rateLimitPerMin: number
  createdAt: string; updatedAt: string
}
export interface ApiEndpoint {
  id: string; apiId: string; name: string
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: string                         // '/pedidos/:id'
  input: EndpointInput                 // schema declarativo (path/query/headers/body)
  steps: FlowStep[]
  response: ResponseConfig             // fallback si el flujo no termina en response
  published: boolean
  createdAt: string; updatedAt: string
}
```

- `path` único por API; params `:nombre`; matching exacto por método + segmentos. `input` describe campos con `{ name, in: 'path'|'query'|'header'|'body', type: 'string'|'number'|'boolean'|'object'|'array', required, default? }` y se valida en runtime (error `400 invalid_input` con detalle por campo).
- `ApiProject.slug` es global y se usa en la URL pública: `/api/d/<apiSlug><endpoint.path>`.

### 10.2 Pasos del flujo (v1)

```ts
export interface FlowStep {
  id: string
  type: StepType
  name: string                 // etiqueta visible editable
  config: Record<string, unknown> // validado por Zod según type
  continueOnError?: boolean    // false por defecto
}
export type StepType =
  | 'http.request' | 'data.read' | 'data.create' | 'data.update' | 'data.delete'
  | 'transform.set' | 'transform.filter' | 'transform.sort'
  | 'condition' | 'response'
```

| Paso | Config principal | Salida (`steps.<id>.output`) |
|---|---|---|
| `http.request` | `method`, `url`, `headers?`, `query?`, `body?`, `timeoutMs?`, `failOnHttpError?` | `{ status, headers, body, durationMs }` (no falla por 4xx/5xx salvo `failOnHttpError`). |
| `data.read` | `nodeId`, `path?` (ruta al arreglo), `filter? {field, op, value}`, `sort? {field, dir}`, `limit?`, `offset?` | Arreglo filtrado/ordenado o valor en `path`. |
| `data.create` | `nodeId`, `path?`, `record` (objeto/expresión) | Registro creado; si no trae `id`, se le asigna UUID (`idField` configurable, default `id`). |
| `data.update` | `nodeId`, `path?`, `id` (expresión), `patch` (objeto), `idField?` | Registro actualizado; si no existe → error `not_found`. |
| `data.delete` | `nodeId`, `path?`, `id`, `idField?` | `{ deleted: true, id }`; si no existe → error `not_found`. |
| `transform.set` | `map: Record<string, unknown>` (valores pueden ser expresiones) | Objeto construido con las claves del mapa. |
| `transform.filter` | `array` (expresión), `field?`, `op`, `value?` | Arreglo filtrado. |
| `transform.sort` | `array` (expresión), `field`, `dir: 'asc' \| 'desc'` | Arreglo ordenado. |
| `condition` | `left` (expresión), `op: 'eq' \| 'neq' \| 'gt' \| 'gte' \| 'lt' \| 'lte' \| 'contains' \| 'exists' \| 'empty'`, `right?`, `then: FlowStep[]`, `else?: FlowStep[]` | Ejecuta la rama; su salida es la del último paso ejecutado en la rama. |
| `response` | `status` (default 200), `headers?`, `body` (expresión/objeto), `format: 'json' \| 'toml' \| 'xml' \| 'csv' \| 'text'` | Termina el flujo y construye la respuesta HTTP. |

**Semántica CRUD sobre nodos:** los datos de `data.*` son el árbol canónico del nodo propiedad del usuario (en servidor, acceso vía service role restringido al `ownerId` de la API). Si `path` termina en un arreglo → operaciones sobre registros por `idField`; si el destino es un objeto → `create`/`update` hacen merge superficial de claves y `delete` necesita `path` a una clave (o falla `invalid_target`). Los nodos usados por una API deben existir en la nube del usuario (en invitado, en `localStorage`).

### 10.3 Motor de ejecución (isomorfo)

```ts
export interface StepOk { ok: true; output: unknown; durationMs: number }
export interface StepErr { ok: false; error: { code: string; message: string }; durationMs: number }
export type StepResult = StepOk | StepErr

export interface RunContext {
  request: { method: string; path: string; params: Record<string, string>; query: Record<string, string>; headers: Record<string, string>; body: unknown }
  steps: Record<string, StepResult>
  data: DataStore             // inyectado: sandbox local, sandbox servidor o real
  secrets: Record<string, string>
  fetch: typeof fetch         // inyectado (directo o proxy/SSRF-safe)
  now: () => Date
  newId: () => string
  limits: RunLimits
}
export interface RunResult {
  status: number
  headers: Record<string, string>
  body: unknown
  format: 'json' | 'toml' | 'xml' | 'csv' | 'text'
  trace: Array<{ stepId: string; name: string; type: StepType; ok: boolean; durationMs: number; error?: string; outputPreview?: unknown }>
  logs: string[]              // mensajes de diagnóstico sin secretos
}
```

- **Errores:** un paso `ok:false` detiene la ejecución y produce respuesta `500 { error: { code, message } }` salvo `continueOnError: true` (sigue y el resultado queda disponible para `condition`/`response`). Errores de validación de entrada → `400`. No encontrado en endpoint público → `404`. Límite de tasa → `429`. Límites de flujo (`steps_limit`, `http_limit`, `timeout`) → `500`/`504` con código claro.
- **Expresiones:** sintaxis `{{steps.crear.output.id}}`, `{{request.query.estado}}`, `{{secrets.token}}`. Resolución por *path lookup* seguro (sin `eval`). Si una cadena es exactamente una expresión, devuelve el valor tipado; si está mezclada con texto, interpola a string. Un path inexistente resuelve `null` y añade un warning a la traza (los pasos referenciados inexistentes se rechazan al guardar).
- **Condición:** evalúa `left`/`right` tras resolver expresiones; `contains` funciona en strings/arreglos; `exists` es `value != null`; `empty` cubre `''`, `null`, `[]`, `{}`.
- **Fallback:** si el flujo termina sin `response`, devolver `200` con `{ ok: true, data: <última salida> }` y warning en traza. La UI exige al menos un `response` en la validación de guardado.
- **Determinismo:** el engine no lee `Date`, `crypto`, `process.env` ni `fetch` global; todo entra por `RunContext` (tests con reloj/IDs/fetch falsos).
- **Límites:** en `src/domain/flows/limits.ts` (ver §5.4). Contar pasos ejecutados (incluidas ramas) y llamadas HTTP.

```ts
export interface DataStore {
  read(input: { nodeId: string; path?: Path; filter?: Filter; sort?: Sort; limit?: number; offset?: number }): Promise<DataValue>
  create(input: { nodeId: string; path?: Path; record: Record<string, unknown>; idField?: string }): Promise<unknown>
  update(input: { nodeId: string; path?: Path; id: unknown; patch: Record<string, unknown>; idField?: string }): Promise<unknown>
  delete(input: { nodeId: string; path?: Path; id: unknown; idField?: string }): Promise<{ deleted: true; id: unknown }>
}
```

### 10.4 Runtimes

| Runtime | Dónde corre | Datos | HTTP externo | Cuándo se usa |
|---|---|---|---|---|
| **Local** (`src/runtime/local.ts`) | Navegador (invitado y conectado) | Copia en memoria (sandbox, no persiste) desde localStorage o desde nodos cargados de Supabase | `fetch` del navegador (sujeto a CORS); en conectado puede usar `POST /api/proxy` | Botón “Probar en local” en el constructor; siempre disponible en invitado. |
| **Servidor – prueba** (`POST /api/endpoints/[id]/test`) | Servidor (sesión) | Sandbox por defecto; `persist: true` opcional escribe en Supabase | `fetch` seguro con guard SSRF | “Probar en servidor” (solo conectado). |
| **Servidor – público** (`/api/d/[...slug]`) | Servidor (service role) | Datos reales del dueño de la API; persiste | `fetch` seguro con guard SSRF | Llamadas reales a endpoints `published`. |

- El guard SSRF (`src/runtime/http.ts` + `ssrf.ts`, **solo servidor**): solo `http:`/`https:`; resolver DNS y rechazar loopback, privadas (10/8, 172.16/12, 192.168/16), link-local (169.254/16, fe80::/10), `::1`, fc00::/7, 0.0.0.0/8, multicast y metadata cloud; revalidar en cada redirección (máx. 5); timeout; tamaño máximo de respuesta; no reenviar `Host`, `Connection`, `Content-Length` ni cookies del usuario.
- **Invitado:** el constructor guarda APIs y endpoints en `nodi:v1`, “Probar en local” funciona con nodos locales (sandbox). “Publicar” está deshabilitado y abre un diálogo que explica que requiere conectar GitHub/Supabase.
- **Conectado:** APIs en Supabase; “Probar en servidor” usa el runtime servidor; “Publicar” activa la URL pública.
- **Generador CRUD:** desde un nodo (idealmente arreglo de objetos con `id`) crear una API con 5 endpoints: `GET /<recurso>`, `GET /<recurso>/:id`, `POST /<recurso>`, `PUT /<recurso>/:id`, `DELETE /<recurso>/:id`, con flujos `data.*` y respuestas 200/201/404/204. Debe ser editable después.

### 10.5 Runtime público y publicación (F8)

- Ruta `src/pages/api/d/[...slug].ts`: el primer segmento es `apiSlug`; el resto + método se buscan en `api_endpoints` con `published = true`. Si no hay match → `404` JSON. `OPTIONS` responde CORS según `cors_origins` (soporte `*` y lista exacta de orígenes; cabeceras `Access-Control-Allow-Methods/Headers`).
- Auth del endpoint: `public` (sin key) o `api_key` (`x-api-key` o `Authorization: Bearer nodi_...`). Hash SHA-256 y comparación en tiempo constante; key inválida/revocada → `401`. Actualizar `last_used_at`.
- Rate limit: conteo por minuto en Postgres (tabla `api_rate_hits` o `api_runs` con índice) por `api_key_id` o IP hasheada; al exceder → `429` con `Retry-After`. Implementación simple y testeable; no añadir Redis en v1.
- `service_role` solo después de resolver endpoint publicado; el `DataStore` del servidor recibe `ownerId = api_projects.user_id` y **solo** permite nodos de ese dueño (verificar en cada operación).
- Secretos: `{{secrets.NOMBRE}}` resueltos desde `api_secrets` (cifrados con `GITHUB_TOKEN_ENCRYPTION_KEY` o `SECRETS_ENCRYPTION_KEY`); nunca se devuelven, loguean ni aparecen en la traza. La UI de secretos permite crear/rotar/borrar sin mostrar el valor.
- Logs: insertar en `api_runs` al terminar (estado, duración, error, método, ruta, key id); nunca body, headers ni query con secretos. Purga oportunista de registros > 14 días.
- Respuesta: `response.format`; si `json` → `application/json; charset=utf-8`; `toml/xml/csv/text` con su `Content-Type`. Errores siempre JSON uniforme `{ error: { code, message } }`.
- La UI de endpoint muestra URL pública, método, botón copiar y ejemplo `curl` (sin secretos reales).

---

## 11. Playground de APIs (F6)

- **Modelo `SavedRequest`:** `{ id, name, method, url, params: {key,value,enabled}[], headers: {key,value,enabled}[], body: { type: 'none'|'json'|'text'|'form', content: string }, auth: { type: 'none'|'bearer'|'basic'|'apiKey', ... } }`. Guardar en `saved_requests` (nube) o en `nodi:v1` (invitado).
- **Variables:** interpolar `{{var}}` en URL, params, headers, body y auth usando entorno activo + variables de sesión; `{{baseUrl}}` típico. Variables marcadas secretas solo viven en memoria/local y nunca se guardan en Supabase.
- **Ejecución directa:** `fetch` del navegador con `AbortController` (botón cancelar). Medir tiempo con `performance.now()` y tamaño del body en bytes. Mostrar estado (color por rango), headers, body pretty (JSON con resaltado) y toggle `Árbol` (reutilizar `TreeView` en modo lectura).
- **Fallback CORS:** si directo falla por red/CORS, ofrecer “Reintentar con proxy de Nodi” (solo conectado): `POST /api/proxy` con `{ method, url, headers, body }`; servidor con sesión, guard SSRF, rate limit por usuario, 30 s de timeout, 2 MB máx., sin reenviar headers prohibidos. Invitado ve el aviso de conectar cuenta.
- **Respuesta → nodo:** botón que crea un nodo nuevo a partir de la respuesta: JSON (directo), XML y CSV (usando los codecs), TOML opcional; nombre sugerido `respuesta_<host>_<n>`. Abrir el nodo creado o “Ver nodo”.
- **Historial:** últimas 20 ejecuciones en memoria de la sesión (no persistir); lista de peticiones guardadas con búsqueda; crear/duplicar/eliminar.
- **Atajos:** `⌘/Ctrl + Enter` envía; `⌘/Ctrl + S` guarda la petición. Todos los estados: enviando (spinner + cancelar), error de red, error CORS, respuesta grande truncada con aviso.

---

## 12. UI/UX: sistema visual, landing y aplicación

### 12.1 Dirección

**Landing expresiva, app serena.** Misma identidad (logo, morado, tipografías, easing); la landing narra y sorprende, la app prioriza legibilidad y densidad de datos.

> **Regla de continuidad visual (no negociable):** el usuario aprobó el tono actual del hero y se conserva. Antes de diseñar o tocar UI, lee el **Anexo B** (valores reales extraídos de `Welcome.astro`/`Layout.astro`). Las secciones y páginas nuevas **heredan** ese lenguaje (blobs pastel, glass cards, morado, Instrument Serif con acento itálico, easing de marca, pastillas pill); no se rediseña el hero ni se sustituyen fuentes, paleta o atmósfera. Cualquier refactor de estilos debe dejar el hero pixel-equivalente (captura antes/después).

| | Landing (`/`) | App (`/app/*`) |
|---|---|---|
| Fondo | Blanco + blobs pastel + red de nodos animada | `#FAFAFA` + superficies blancas |
| Morado | Marca y CTA | Acciones primarias, selección, foco |
| Tipografía | Gilroy + Instrument Serif (acento) | Gilroy; JetBrains Mono en código |
| Movimiento | Reveals, float suave, demo en vivo | Microinteracciones 120–360 ms |
| Código | Tarjetas glass decorativas | Panel oscuro real con syntax highlighting |

### 12.2 Tokens (`src/styles/tokens.css` → Tailwind `theme.extend`)

- **Marca:** `--nodi-brand: #5B4FE8`, `--nodi-brand-soft: #EEF0FF`, `--nodi-brand-hover: #6B5FF8`.
- **Neutros:** tinta `#0E0E0E`, texto secundario `#666`, borde `rgba(0,0,0,.08)`, fondo `#FAFAFA`, superficie `#FFFFFF`, panel código `#0E0E0E`.
- **Semánticos:** éxito `#2EBD7E`, aviso `#D97706`, error `#DC2626`, info `#5B4FE8`.
- **Tipos de dato (coherencia con el hero):** clave `#5B4FE8`, string `#2EBD7E`, número `#E8853A`, booleano `#8B5CF6`, null `#9CA3AF`, objeto/arreglo `#06B6D4`/`#E8853A`.
- **Métodos HTTP:** GET `#2EBD7E`, POST `#5B4FE8`, PUT `#E8853A`, PATCH `#D97706`, DELETE `#DC2626`.
- **Tipografía:** Gilroy 400/500/700 (corregir `@font-face` a `format("woff")` o convertir a woff2); Instrument Serif itálica solo landing (cargarla bien); mono **JetBrains Mono**. Eliminar DM Sans.
- **Forma:** grid 4px; radios 8px controles, 12px tarjetas, 999px pills; sombras suaves como el hero.
- **Movimiento:** 120 ms hover/click · 180–220 ms botones/toggles · 240–360 ms paneles/modales · 500–700 ms entradas; easing de marca `cubic-bezier(0.22, 0.68, 0, 1.2)`. Respetar `prefers-reduced-motion` en todo (los canvas ya lo hacen).
- **Accesibilidad:** foco visible (`focus-visible` con anillo morado), contraste AA, navegación completa por teclado en árbol y flujos, `aria-label` en iconos, targets ≥ 32px.

### 12.3 Landing (`/`) — open source

- **Arreglos inmediatos (F0):** `lang="es"`, fuentes correctas, CTAs funcionales (`Crear nuevo nodo` → `/app?nuevo=1`; `Continúa con GitHub` → `/auth/github?next=/app`, con fallback honesto si no hay Supabase), hint `⌘N`/`⌘E` **retirado del home** (no hay atajos globales en `/`; vive en `/app`), copy alineado con “visual o en código”. El hero mantiene exactamente su composición y atmósfera (Anexo B); solo se le añaden encima/debajo elementos open source sin romper el equilibrio.
- **Navbar píldora · isla dinámica (actualizado por petición del usuario):** píldora oscura glass flotante y centrada (`position: fixed` con dock sticky, `backdrop-filter: blur(22px)`, borde translúcido, sombra suave) construida con React + **Framer Motion** (`PillNavbar.tsx`, `client:load`). **En reposo** es compacta (46 px de alto, 42 px al hacer scroll) y muestra solo la constelación animada de nodos + “Nodi” y un asa `Explorar` con tres nodos enlazados; **al pasar el cursor** (o al enfocar con teclado) se expande con transición suave de ancho y opacidad (640 ms, `cubic-bezier(0.22, 1, 0.36, 1)`) para mostrar `Producto` · `Plantillas` · `APIs` · `Docs` · `GitHub ↗` (cada uno con su nodo, cables SVG animados, isla activa `layoutId` y halo pulsante) más `Iniciar sesión` y `Crear nodo`. **Al pasar el cursor o enfocar un enlace**, el nodo se enciende y se despliega dentro de la isla una fila con índice, nodo, nombre y una **descripción breve** de lo que hay en ese enlace (también visible bajo cada enlace del panel móvil; copy en `src/i18n/es.ts` → `header.navDescriptions`). Al salir se pliega; en pantallas sin hover (táctiles) las opciones quedan visibles. Al hacer scroll la píldora se compacta; en móvil (<900px) se muestra marca + CTA + botón hamburguesa que muta a X y abre un panel glass animado con enlaces numerados, nodos, descripciones y acciones; targets ≥ 44px y `prefers-reduced-motion` respetado.
- **Hero (se conserva el layout de 3 columnas con canvas; solo cambios de copy/CTA):**
  - **Pill open source** discreto encima del lockup o bajo los CTAs: `Open source · MIT ↗` (glass pill con punto morado y estrella de GitHub opcional), enlaza al repo.
  - Logo + wordmark “Nodi” intactos; headline serif con `em` itálico morado intacto; subcopy en cursiva gris (`#666`) actualizada para incluir APIs y TS, p. ej.: *“Conecta nodos, organiza datos y exporta a JSON, TOML, XML, CSV o TS — o conviértelos en una API. Visual, o en código cuando quieras.”* (mismo registro breve, sin jerga).
  - **CTAs (misma forma, color y glow):** primario `Crear nuevo nodo` → `/app?nuevo=1`; secundario oscuro con icono GitHub `Continúa con GitHub` → `/auth/github?next=/app`. Debajo, microcopy 12px `#aaa`: `Sin cuenta · se guarda en este navegador` para el primario y `Nube + GitHub` para el secundario (una línea con separador `·`), más enlace terciario textual `Ver código en GitHub ↗`. Si hay sesión: primario pasa a `Abrir workspace` → `/app`.
  - En móvil (<1024px) se mantienen blobs + tipografía; se ocultan los laterales como hoy y se añade una tarjeta glass compacta (mismo patrón `.node-card`) debajo de los CTAs para no perder la identidad visual.
  - **Demo interactiva (preludio aprobado por el usuario):** las tarjetas glass (`api_config`, `endpoints`, `base_url`, `Salida JSON`, `timeout`, `retry`), los badges de formato y los chips abren un `<dialog>` glass (`.demo-dialog`) con dos vistas: **Archivo** (campos editables + salida resaltada en JSON/TOML/XML/CSV/TS, con avisos de pérdida y sugerencia de otro nodo si el formato no es representable) y **API** (GET simulado con estado 200, tiempo, `Content-Type` y cuerpo en el formato activo). En móvil la tarjeta `Preludio interactivo` abre el mismo diálogo. Todo el copy vive en `src/i18n/es.ts`; sin `innerHTML`/`eval`; foco visible, `aria-label` y `prefers-reduced-motion`. La lógica pura y sus tests están en `src/lib/hero-demo.ts` / `hero-demo.test.ts`; el controlador DOM en `src/lib/hero-demo-ui.ts`.
- **Secciones debajo del hero (F9), todas con el mismo tono pastel/glass y easing de marca:**
  1. **Demo en vivo** del editor con selector JSON/TOML/XML/CSV/TS (reutiliza codecs y, cuando exista, el editor real; sin cuenta).
  2. **Bento de funcionalidades**: editor + código, 5 formatos, GitHub, APIs, nube.
  3. **Cómo funciona** en 3 pasos: Crea → Conecta → Publica/Sincroniza.
  4. **Plantillas** (preview; enlaza a `/plantillas`).
  5. **Sección APIs** (`#apis`): métodos, pila de pasos, URL publicada.
  6. **Sección GitHub**: archivo ↔ nodo, diff, commit.
  7. **Open source / “Hecho para ser tuyo”** (`#open-source`): “100% open source (MIT)”, “Tus datos en tu Supabase y tu GitHub”, “Deploy en tu Vercel con un clic”; botones `Ver en GitHub`, `Leer docs`, `Deploy` (y `Ver licencia`).
  8. **Invitado vs Conectado** (dos tarjetas comparativas).
  9. **CTA final + footer**: columnas Producto (Editor, Plantillas, APIs, Playground), Recursos (Docs, Changelog, Open source, Licencia), Comunidad (GitHub, Issues, Contribuir, Discussions), Legal (Privacidad, Términos, Seguridad); línea final `Hecho con ♥ en código abierto · MIT · © <año> Nodi`.
- Las secciones nuevas se **prerenderizan** y reutilizan componentes reales cuando existan (F3+); nada de lógica duplicada. Las animaciones nuevas usan los mismos tokens y respetan `prefers-reduced-motion`.

### 12.4 Aplicación (`/app`)

**Shell común:** sidebar izquierdo 240px colapsable (Inicio · Nodos · Plantillas · Playground · APIs · GitHub · Ajustes; Automatizaciones en v1.1), top bar con breadcrumb, nombre editable, badge de estado (`Local` / `Nube` / `GitHub`), estado de guardado, undo/redo, `Exportar`, `⌘K`; status bar inferior en editor; command palette con acciones (crear nodo, abrir, cambiar formato, enviar a GitHub, correr petición, ir a API). En invitado: medidor de almacenamiento y banner “Modo invitado: se guarda solo en este navegador” con `Conectar GitHub` (y migración al conectar).

| Pantalla | Contenido mínimo |
|---|---|
| **Inicio** | Recientes, crear nodo (hoja: nombre + formato + en blanco/plantilla), plantillas destacadas, medidor/estado de nube, accesos rápidos. |
| **Editor de nodo** | Cabecera con nombre, formato (segmented), vista (`Árbol · Tabla · Código · Grafo`), acciones (incluye **Historial** de versiones con guardar/restaurar/eliminar). **Código** usa Monaco con temas `nodi-light`/`nodi-dark` (carga diferida). **Grafo** pinta el árbol como red SVG con nodos plegables, zoom/arrastre y detalle de ruta/valor. Árbol: filas clave→valor con tipo coloreado, guías de anidación, drag handle, colapsar, añadir campo entre filas, menú contextual (duplicar, envolver, eliminar). Tabla para arreglos de objetos. Código en Monaco (temas claro/oscuro de marca), read-only por defecto y “Editar como código” con validación; errores que llevan al campo. Panel derecho con preview/problemas (drawer en pantallas chicas). Diálogo de pérdida al cambiar formato. Estados vacíos con plantillas. |
| **Playground** | Barra método + URL + Enviar; tabs Params/Headers/Body/Auth; selector de entorno; panel de respuesta con estado/tiempo/tamaño, tabs Body/Headers, toggle Árbol, `Convertir en nodo`, copiar/descargar respuesta; **Código** (snippets cURL/fetch/JS) e **Importar cURL**; historial y guardadas a la izquierda; aviso CORS con `Reintentar con proxy`. |
| **APIs (lista)** | APIs con sus endpoints `[método] /ruta`, estado Borrador/Publicada, última ejecución; botón “Nueva API” y “Generar CRUD desde nodo”. |
| **Editor de endpoint** | Tabs `Entrada · Flujo · Respuesta · Probar`. Flujo v1 = **pila vertical de pasos** (no canvas libre): `＋ Añadir paso` entre bloques con picker agrupado; cada paso se expande inline, se reordena con drag, muestra resumen y variables en chips (`{{request.body.x}}`, `{{steps.id.output.y}}`); `condition` dibuja subpasos indentados `if/else`. `Probar` abre drawer con datos de ejemplo, Ejecutar, y traza paso a paso verde/rojo con duración y salida. `Publicar` muestra URL y ejemplo `curl`; en invitado está bloqueado con CTA. |
| **GitHub** | Elegir repo → rama → archivo; nodo vinculado; abrir archivo como nodo; `DiffPreview` verde/rojo; mensaje de commit; `Commit y push`; toast con hash; historial de commits del archivo; reconectar si el token venció. |
| **Plantillas** | **Mis plantillas** (propias, con `Usar plantilla`, editar nombre/descripción, duplicar y eliminar con confirmación + estado vacío) y **Plantillas integradas**; grid con categoría, formato y `Usar plantilla`. El editor permite **Guardar plantilla** de un nodo y la hoja de creación incluye las propias. |
| **Ajustes** | Preferencias (formato, vista inicial, tema claro/oscuro/sistema, reducir animaciones), cuenta GitHub, estado de sincronización, API keys/secretos por API, zona de peligro (borrar datos locales / cerrar sesión). |
| **Automatizaciones (v1.1)** | Tabla de tareas con cron legible, próximo run, último estado, toggle, historial. |

**Móvil:** landing 100% responsive; la app usable para ver, editar campos básicos y correr peticiones; el editor completo se optimiza para escritorio sin bloquearlo.

### 12.5 Páginas públicas y docs (F9)

Todas heredan el tono del home (fondo blanco/`#FAFAFA`, blobs pastel muy suaves en cabeceras, tarjetas glass o blancas con radios 12px, tipografía Gilroy + acentos Instrument Serif, morado para enlaces/CTA).

| Página | Contenido mínimo |
|---|---|
| `/plantillas` | Grid de plantillas con categoría, formato, mini preview y `Usar plantilla` (→ `/app?plantilla=<slug>`). |
| `/open-source` | Por qué open source, licencia MIT, arquitectura en 3 bloques, cómo contribuir, self-hosting (Vercel + Supabase), botón Deploy, enlace a GitHub/Discussions. |
| `/changelog` | Releases con fecha, cambios y enlace a GitHub Releases; roadmap resumido. |
| `/privacidad` | Qué datos se guardan (local vs Supabase/GitHub), cookies de sesión, retención de logs (14 días), contacto. |
| `/terminos` | Términos del hosted: uso aceptable, límites, sin garantía, licencia del código. |
| `/seguridad` | Modelo de seguridad resumido (RLS, cifrado, SSRF, rate limit) y cómo reportar vulnerabilidades (`SECURITY.md`). |
| `404` | Mensaje breve con el tono de marca + enlaces a Inicio, Plantillas, Docs y GitHub. |

**Docs (`/docs/*`, Astro Starlight):** Introducción y modos · Inicio rápido · Editor (vistas, atajos, undo/redo, import/export) · Formatos (reglas y pérdidas) · Plantillas · GitHub · Playground · APIs (constructor, pasos, expresiones, CRUD sobre nodos) · Publicar APIs (URL, keys, CORS, rate limit, logs, secretos) · Automatizaciones (v1.1) · Self-hosting (Vercel + Supabase paso a paso, OAuth callback, variables) · Seguridad · Contribuir · FAQ. Starlight usa su propio layout de docs: se le aplican los colores de marca (`--sl-color-accent` = `#5B4FE8`) y el logo de Nodi, sin mezclar su chrome con el del home.

---

## 13. Convenciones de código y calidad

- **Archivos:** `kebab-case.ts` para módulos TS; `PascalCase.tsx` para componentes React; `PascalCase.astro` para componentes/páginas Astro. Un componente por archivo.
- **Imports:** alias `@/` siempre que cruce carpetas; orden: externos → `@/domain` → `@/storage|runtime|lib` → `@/stores` → `@/components` → relativos. Sin imports circulares.
- **Exports:** named exports en TS/TSX; sin `default` salvo componentes de página/isla que lo requieran.
- **Estado:** Zustand para estado de UI/sesión; lógica de negocio en dominio puro; nunca guardar objetos de Supabase SDK en stores (mapear a tipos de dominio).
- **Errores:** dominio devuelve `Result`; la UI mapea códigos a mensajes de `src/i18n/es.ts`; usar error boundaries por sección; toasts para errores recuperables.
- **Nulos y datos:** `unknown` + Zod en todo límite (API routes, archivos importados, JSON de GitHub, localStorage, flujos); `any` prohibido.
- **IDs y fechas:** `crypto.randomUUID()`; fechas ISO UTC; formateo con `Intl`.
- **Estilos:** Tailwind con tokens; clases condicionales con `clsx`; sin hex sueltos en componentes nuevos (usar variables/tokens); estilos complejos de landing pueden ir en `<style>` del `.astro` como hasta ahora.
- **Textos:** en `src/i18n/es.ts`; nada de copy hardcodeado en componentes React nuevos.
- **Tests:** unitarios de dominio junto al módulo (`*.test.ts`); componentes con Testing Library cuando aporten; E2E Playwright para flujos críticos; cada bug corregido suma un test de regresión. Cobertura objetivo del dominio ≥ 80 % (no es métrica de vanity: priorizar casos límite).
- **Rendimiento:** islas React solo donde hay interacción; `client:only` para `/app`; lazy-load de CodeMirror y de vistas pesadas; no bloquear la landing con JS innecesario.
- **Git:** ramas cortas `feat/f3-editor-arbol`, `fix/f6-proxy-cors`; commits pequeños; no commitear `.env` ni secretos; no reescribir historia compartida.

---

## 14. Seguridad (no negociable)

1. **XSS:** React escapa por defecto; prohibido `dangerouslySetInnerHTML` con contenido del usuario; el resaltado de código es propio de CodeMirror, nunca HTML generado con datos del usuario.
2. **Sin ejecución dinámica:** prohibido `eval`, `new Function`, `setTimeout(string)` y similares en todo el repo (incluido el “modo código” y expresiones `{{...}}`).
3. **SSRF:** todo `fetch` saliente del servidor (paso `http.request`, proxy, GitHub, resolución de URLs) pasa por `safeFetch` con resolución DNS, bloqueo de rangos privados/loopback/link-local/metadata, revalidación de redirecciones y límites de tamaño/tiempo. Tests obligatorios con URLs maliciosas.
4. **Secretos:** `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN_ENCRYPTION_KEY`, `CRON_SECRET` solo en servidor; tokens de GitHub cifrados con AES-256-GCM (nonce aleatorio por valor, formato `v1.<iv>.<tag>.<ciphertext>`); API keys hasheadas con SHA-256; nunca se loguean tokens, keys, bodies sensibles ni headers de autorización. `.env*` ignorado salvo `.env.example`.
5. **Autorización:** cada ruta de servidor valida sesión + propiedad del recurso (no confiar en IDs del cliente); RLS como segunda barrera; el runtime público accede solo a nodos del dueño de la API y solo si el endpoint está publicado.
6. **Validación de entrada:** Zod en límites; límites de tamaño de body (`256 KB`), de archivos importados y de respuestas; rechazar JSON inválido o profundo en exceso.
7. **Rate limiting y abuso:** proxy y test de endpoints limitados por usuario/IP; APIs públicas por key/IP; respuestas `429` con `Retry-After`.
8. **Dependencias:** justificar librerías nuevas; `pnpm audit` antes de cerrar fase; no añadir paquetes sin mantenimiento.
9. **Privacidad:** logs de API sin cuerpos; retención 14 días; borrar nodo/nube elimina enlaces y datos asociados en cascada; documentar claramente que el modo invitado vive solo en el navegador.

---

## 15. Variables de entorno

`.env.example` se versiona con placeholders; `.env`, `.env.local`, `.env.production` se ignoran.

| Variable | Ámbito | Uso |
|---|---|---|
| `PUBLIC_APP_URL` | Público | URL base (`http://localhost:4321` dev; dominio en prod) para redirects OAuth y enlaces. |
| `PUBLIC_SUPABASE_URL` | Público | URL del proyecto Supabase (cliente). |
| `PUBLIC_SUPABASE_ANON_KEY` | Público | Anon/publishable key (protegida por RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Servidor** | Solo `src/lib/supabase/admin.ts`; runtime público, migraciones, admin. |
| `GITHUB_TOKEN_ENCRYPTION_KEY` | **Servidor** | Clave base64 de 32 bytes para cifrar tokens de GitHub (y secretos de API con `SECRETS_ENCRYPTION_KEY` o la misma; documentar). |
| `SECRETS_ENCRYPTION_KEY` | **Servidor** | Opcional; si falta, usar `GITHUB_TOKEN_ENCRYPTION_KEY`. |
| `CRON_SECRET` | **Servidor** | Header `Authorization: Bearer <CRON_SECRET>` en `/api/cron/tick` (F9). |
| `PROXY_RATE_LIMIT_PER_MIN` | Servidor (opcional) | Default 60 por usuario en `/api/proxy`. |

- Nunca prefijar con `PUBLIC_` nada secreto (Astro lo expone al cliente).
- **Todas las variables de Supabase son opcionales para el modo invitado:** sin `PUBLIC_SUPABASE_URL`/`PUBLIC_SUPABASE_ANON_KEY` la app (`/app` y `/`) debe compilar y funcionar en local; las rutas que requieran Supabase responden con error claro de “instancia no configurada” (`503`).
- Documentar en README y `/docs/self-hosting` cómo obtener cada valor (Supabase, OAuth GitHub con callback `https://<dominio>/auth/callback`, clave de cifrado de 32 bytes en base64) y cómo desplegar en Vercel.
- Variables opcionales de self-hosting/telemetría (p. ej. `PUBLIC_ANALYTICS_ENABLED`, desactivada por defecto) se documentan aquí al añadirse; sin cookies de terceros por defecto.

---

## 16. Hoja de ruta por fases

> Orden obligatorio. Cada fase se cierra solo cuando **todos** sus criterios de terminado están cumplidos. El agente marca `[x]` al completar tareas y añade una entrada a la Bitácora. Las fases F0–F3 y F7 (local) no requieren backend; F4+ sí.

### F0 — Fundaciones

**Objetivo:** repo limpio, tooling, base open source, tokens y landing mínimo funcional sin alterar el tono visual actual.

- [x] Redactar `AGENTS.md` v1.1: alcance, arquitectura, open source, Anexo B visual, roadmap y decisiones.
- [x] Quitar `pnpm-lock.yaml` de `.gitignore` y versionarlo; ignorar `.env.local`, `.env.*.local` y mantener `.env.example` versionado. Renombrar el paquete a `nodi`.
- [x] Instalar y configurar: `typescript`, `@astrojs/check`, `vitest`, ESLint 10 + `eslint-plugin-astro` + `typescript-eslint`, Prettier + `prettier-plugin-astro`. Eliminar `standard`. Scripts `check`, `lint`, `format`, `test`, `test:watch`.
- [x] Base open source: `LICENSE` (MIT, D-16; confirmar titular con el usuario), `README.md` (propuesta, badges, demo, quickstart, deploy, enlaces + sección de desarrollo con requisitos/comandos/variables), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `CHANGELOG.md`, `ROADMAP.md`, `.github/ISSUE_TEMPLATE/` (bug, feature), `.github/PULL_REQUEST_TEMPLATE.md` y `.github/workflows/ci.yml` (`check`, `lint`, `test`, `coverage`, `build`, `check:dist` y jobs E2E + axe y regresión visual) y `.github/workflows/visual-baseline.yml` para regenerar la baseline Linux.
- [x] `Layout.astro`: `lang="es"`, fuentes reales (Gilroy con `format("woff")` o woff2 convertido, Instrument Serif itálica cargada, retirar DM Sans) y crear `src/styles/tokens.css` + `src/styles/global.css` con tokens de §12.2 y valores del Anexo B.
- [x] Extraer los estilos del hero a tokens/global **sin cambiar el render**: capturas antes/después en 375/768/1024/1440 (Anexo B).
- [x] Crear `src/i18n/es.ts` (diccionario inicial) y `src/env.d.ts` con tipos de variables de entorno.
- [x] Landing: header sticky y footer open source (enlaces a anclas existentes o placeholders honestos, nunca `#`), pill `Open source · MIT`, microcopy bajo CTAs, CTAs funcionales (`/app?nuevo=1` y `/auth/github?next=/app`, con aviso honesto si la auth aún no existe), hint `⌘N`/`⌘E` retirado del home y copy revisado. El hero conserva composición, blobs, canvas, glass cards y tipografías (Anexo B).
- [x] Página `src/pages/app/[...path].astro` (placeholder “Workspace en construcción”) con `AppLayout.astro`; no montar React todavía. Debe renderizar sin variables de Supabase.
- [x] Crear `.env.example` según §15 (indicando que Supabase es opcional para invitado) y un test trivial de Vitest que pase.

**Terminado cuando:** `pnpm dev` muestra la landing con fuentes correctas, header/footer, CTAs que navegan y hero visualmente equivalente al actual (Anexo B); el repo tiene `LICENSE`, archivos de comunidad y CI; `pnpm check`, `pnpm lint`, `pnpm test` y `pnpm build` pasan; no hay claves hardcodeadas ni secretos; Bitácora actualizada.

### F1 — Dominio: nodos, formatos y plantillas

**Objetivo:** lógica pura y testeada, sin UI.

- [x] `src/domain/node/`: tipos (`DataValue`, `NodeDocument`, `Path`), validaciones Zod, `path.ts`, `tree-ops.ts` (get/set/remove/rename/move/duplicate/wrap/validate) con tests.
- [x] `src/domain/formats/`: interfaz `FormatCodec`, codecs `json`, `toml`, `xml`, `csv`, `ts` según §8.2, con avisos de pérdida y errores tipados. Instalar `smol-toml`, `fast-xml-parser`, `papaparse`.
- [x] Parser de literales TS propio (sin `eval`): acepta `export const data = <literal>` / `export default <literal>` y rechaza cualquier otra sintaxis; tests de rechazo.
- [x] Fixtures y tests de ida y vuelta + casos de pérdida para los 5 formatos (incluye CSV no tabular, TOML raíz no objeto, XML con `@atributos`/`#text`, TS inválido).
- [x] `src/domain/node/templates.ts`: 10 plantillas integradas de §8.3, con tests de validación y serialización.
- [x] `src/domain/node/errors.ts`: catálogo de códigos de error del dominio.

**Terminado cuando:** tests de dominio verdes (≥ 80 % de cobertura en `src/domain/node` y `src/domain/formats`); los codecs nunca mutan la entrada; ningún formato lanza excepciones no capturadas; no hay imports de React/Astro/Supabase en `src/domain/`.

### F2 — Persistencia local, shell y dashboard (invitado)

**Objetivo:** el invitado puede crear/gestionar nodos y todo persiste tras recargar.

- [x] Instalar React (`@astrojs/react`, `react`, `react-dom`), `zustand`, `zod`, `react-router`, `lucide-react`, `clsx`. Montar la isla SPA en `/app/[...path]` con `AppShell` (sidebar, topbar, router, `⌘K` base).
- [x] `src/storage/`: `StorageAdapter`, `LocalStorageAdapter` sobre `nodi:v1` con `migrate`, medición de bytes, límite 5 MB, manejo de `QuotaExceededError` y recuperación de JSON corrupto (estado vacío + backup descargable). Tests con `localStorage` simulado.
- [x] Primitivos UI en `src/components/ui/`: `Button`, `IconButton`, `Input`, `Select`, `Badge`, `Dialog`, `Sheet`, `Tabs`, `Toast`, `Tooltip`, `EmptyState`, `ConfirmDialog`.
- [x] Pantalla **Inicio**: recientes, `Crear nuevo nodo` (hoja: nombre, formato, en blanco/plantilla), galería de plantillas, medidor `x / 5 MB`, banner de invitado.
- [x] CRUD de nodos en local: crear desde plantilla/blanco, abrir, renombrar, duplicar, eliminar con confirmación; estado vacío con plantillas.
- [x] Página de plantillas (`/app/plantillas`) reutilizando la galería.
- [x] Ruta `/app?nuevo=1` abre la hoja de creación; `/app/nodos/:id` muestra placeholder del editor si F3 no está.
- [x] La app arranca en modo invitado **sin variables de Supabase**; si faltan, “Conectar GitHub” queda deshabilitado con el aviso “Conectado no disponible en esta instancia” (§5.4.11). Test de arranque sin env.
- [x] Tests de componentes clave (crear nodo, límite de cuota) + prueba manual responsive.

**Terminado cuando:** se puede crear, abrir, renombrar, duplicar y eliminar nodos como invitado; sobreviven a recarga; al superar 5 MB se bloquea la escritura con diálogo y backup; `⌘K` abre la palette; sin errores de consola; `pnpm check`/`lint`/`test`/`build` verdes; `/app` funciona recién clonado sin `.env`.

### F3 — Editor de nodos y plantillas (el corazón)

**Objetivo:** editor visual completo con vistas sincronizadas, undo/redo, autosave y export/import.

- [x] Store del editor (Zustand): nodo actual, historial undo/redo (snapshots máx. 50), autosave debounce 600 ms + flush al salir, estado `saving/saved/error`.
- [x] `TreeView`: filas clave→valor con tipos coloreados, guías de anidación, colapsar/expandir, añadir campo (al final y entre filas), editar clave/valor con validación por tipo, cambiar tipo, duplicar, eliminar, drag & drop (`@dnd-kit`), menú contextual (envolver en objeto/arreglo), navegación por teclado.
- [x] `TableView` para arreglos de objetos (columnas derivadas, edición de celdas, añadir/eliminar filas) y estado vacío cuando el árbol no es tabular.
- [x] `CodePanel` con CodeMirror 6: preview read-only por defecto y modo “Editar como código” con validación; aplicar cambios vuelve al árbol; errores con mensaje y ruta.
- [x] Panel derecho de preview/problemas (drawer < 1024px); selector de formato con diálogo de pérdida; status bar (campos, bytes, errores, autosave).
- [x] Exportar (descarga en el formato activo) e importar archivo (crea nodo) con manejo de errores y avisos.
- [x] Guardar/crear desde plantilla dentro del editor; `⌘N` nuevo nodo y `⌘E` exportar funcionando en `/app`.
- [x] Microinteracciones de §12 y respeto a `prefers-reduced-motion`; focus visible; estados vacíos.
- [x] Instalar Playwright; E2E: crear nodo → añadir campo anidado → recargar → persiste → exportar JSON → importarlo como nodo nuevo.

**Terminado cuando:** el E2E crítico pasa; las tres vistas reflejan siempre el mismo árbol; undo/redo y autosave funcionan; exportar/importar los 5 formatos funciona con fixtures; manejo de pérdida visible; sin `any` en dominio; build y lint verdes.

### F4 — Cuenta GitHub + Supabase + nube

**Objetivo:** login solo con GitHub, nodos en Supabase con RLS y migración de invitado.

- [ ] Proyecto Supabase (local con CLI + remoto), `supabase/config.toml`, migraciones `profiles`, `nodes`, `github_connections`, triggers de `updated_at` y `profiles`; RLS y tests de RLS (B no ve datos de A, `anon` bloqueado).
- [ ] Instalar `@astrojs/vercel`, `@supabase/supabase-js`, `@supabase/ssr`. `output: 'server'` con landing `export const prerender = true`; configurar `PUBLIC_APP_URL` y adapter.
- [ ] `/auth/github` + `/auth/callback` con PKCE; guardar `provider_token` cifrado en `github_connections` (`src/lib/crypto.ts` AES-256-GCM); validación de `next`; logout.
- [ ] `CloudStorageAdapter` implementando `StorageAdapter`; selección de adaptador según sesión; estados de carga/error de sincronización; conflicto por `baseUpdatedAt`.
- [ ] UI de cuenta en topbar/sidebar: avatar, `github_login`, badge `Nube`, menú (Ajustes, Cerrar sesión); CTA “Conectar GitHub” en banner de invitado y landing.
- [ ] Migración invitado → nube: diálogo al primer login con lista de nodos locales, copiar a Supabase, conservar local hasta confirmación; enlazar “Continuar con GitHub” de landing.
- [ ] `environments` y `saved_requests` (migración y adaptador listos aunque la UI llegue en F6); tests de rutas de auth y del adaptador (mock Supabase).
- [ ] Self-hosting: guía en README/`docs/` (proyecto Supabase, migraciones, OAuth callback `https://<dominio>/auth/callback`, variables de `.env.example`, deploy en Vercel) y build verificado sin variables de Supabase (solo invitado).

**Terminado cuando:** login/logout con GitHub funciona en local y preview; usuario A crea nodos en nube y B no los ve (test RLS); migración no pierde datos; ninguna clave de servicio llega al bundle cliente; `/` sigue estática; la guía de self-hosting permite desplegar una instancia propia y `pnpm build` funciona sin `.env`; build verde.

### F5 — Integración GitHub

**Objetivo:** leer, editar, commitear y hacer push de archivos de un repo desde Nodi.

- [ ] `src/lib/github.ts` servidor (fetch a GitHub API) + rutas `/api/github/repos`, `/branches`, `/tree`, `/file`, `/commit`, `/unlink` con sesión y ownership.
- [ ] Migración `node_github_links` + RLS + tests; endpoints de enlace/desenlace.
- [ ] Pantalla `/app/github`: `RepoPicker` (búsqueda, paginación), selector de rama, `FileBrowser` (carpetas + archivos soportados), abrir archivo como nodo nuevo o vincular a nodo existente.
- [ ] En el editor: indicador de archivo vinculado (`repo/rama/path`), `DiffPreview` línea a línea, `CommitPanel` con mensaje editable, `Commit y push` y toast con hash; historial de commits del archivo.
- [ ] Manejo de conflictos (`expectedSha` desactualizado → diálogo recargar/sobrescribir), token vencido (`401` → reconectar), archivos > 500 KB o extensión no soportada con mensaje claro.
- [ ] Tests unitarios de `safeFetch`/GitHub handlers con fetch mockeado (éxito, 404, 409, 401, 403).

**Terminado cuando:** en un repo de prueba, vincular un nodo a un JSON/TOML/XML/CSV/TS, editar en Nodi, ver diff, commitear y comprobar el cambio en GitHub en la rama elegida; un archivo modificado remotamente genera conflicto y no se sobrescribe sin confirmar; tokens nunca en cliente; tests verdes.

### F6 — Playground de APIs

**Objetivo:** probar APIs externas desde Nodi, guardar peticiones y convertir respuestas en nodos.

- [x] `src/domain/request/`: tipos `SavedRequest`, interpolación de variables `{{var}}` en URL/params/headers/body/auth (con tests), `response-to-node` para JSON, XML, CSV y TOML (reutiliza codecs).
- [ ] `POST /api/proxy`: solo con sesión; Zod; guard SSRF; rate limit por usuario (`PROXY_RATE_LIMIT_PER_MIN`, default 60); timeout 30 s; máx. 2 MB; cabeceras prohibidas filtradas; tests con URLs privadas/metadata y redirecciones. **Diferido por D-21 (requiere cuenta GitHub).**
- [ ] Repositorios de peticiones/entornos: local (`nodi:v1`) y nube (`saved_requests`, `environments` en Supabase), con UI de guardar/cargar/duplicar/eliminar y entornos (variables no secretas en nube; secretas solo en sesión). **Local completo y probado (LocalStorageAdapter + UI); nube diferida (D-21).**
- [x] Pantalla `/app/playground`: barra método+URL+Enviar, tabs Params/Headers/Body/Auth, selector de entorno, cancelar con `AbortController`, estado/tiempo/tamaño, tabs Body/Headers, toggle `Árbol`, resaltado JSON.
- [ ] Flujo CORS: detectar fallo de red/CORS y mostrar `Reintentar con proxy de Nodi` (conectado) o CTA de conectar (invitado); historial de sesión (20). **Invitado completo (detección, reintento y CTA honesto + historial de 20); proxy conectado diferido (D-21).**
- [x] Botón `Convertir en nodo`: crea el nodo con el codec correspondiente, abre el editor o muestra toast con “Ver nodo”; guarda en local o nube según sesión. **Local completo (abre el editor).**
- [x] Atajos `⌘/Ctrl+Enter` (enviar) y `⌘/Ctrl+S` (guardar); tests de componentes críticos.

> **Estado F6 (2026-12-29):** parte invitado/local completa y con E2E (`tests/e2e/playground.spec.ts`). Quedan pendientes el proxy `POST /api/proxy`, la persistencia en Supabase y el botón de proxy conectado, aplazados por D-21.

**Terminado cuando:** una petición GET/POST a una API pública (p. ej. JSONPlaceholder) funciona directo; una URL bloqueada por CORS funciona vía proxy estando conectado; las variables se interpolan; “Convertir en nodo” crea un nodo editable con los datos; el proxy rechaza `127.0.0.1`, `169.254.169.254`, rangos privados y redirecciones a ellos (tests); invitado guarda y recupera peticiones tras recargar.

### F7 — Constructor de APIs (motor, CRUD y prueba local/servidor)

**Objetivo:** diseñar APIs con endpoints CRUD y flujos visuales, y probarlas en local (invitado y conectado) y en servidor (conectado).

- [x] `src/domain/flows/`: tipos (`FlowStep`, `RunContext`, `RunResult`, `DataStore`, `RunLimits`), Zod por tipo de paso, `limits.ts`, validador de flujo (referencias a pasos existentes, al menos un `response`), `expressions.ts` (path lookup seguro, sin `eval`).
- [x] `src/domain/flows/engine.ts`: ejecución secuencial, `condition` anidado, `continueOnError`, `response` terminal, límites de pasos/HTTP/tiempo, traza por paso, errores tipados. Tests exhaustivos con `fetch`/reloj/IDs falsos: CRUD sobre arreglo, condición, error, límites, interpolación tipada.
- [x] `DataStore` en memoria (sandbox) + `DataStore` local sobre `nodi:v1` (copia); semántica CRUD de §10.2 con tests (create asigna `id`, update/delete `not_found`, merge en objetos). **`DataStore` servidor (service role con `ownerId`) diferido por D-21.**
- [x] `src/runtime/local.ts`: runner de navegador; en invitado `fetch` directo; sandbox siempre. **Opción `/api/proxy` en conectado diferida por D-21.**
- [ ] `src/runtime/server.ts` + `POST /api/endpoints/[id]/test`: sesión + ownership; `persist` false por defecto; sandbox con copia de datos; guard SSRF en `http.request`; tests de la ruta. **Diferido por D-21 (requiere cuenta GitHub y Supabase).**
- [x] Repositorio de APIs local (`nodi:v1`, `apis` con endpoints y `lastRun`): CRUD de APIs y endpoints con slug único y unicidad método+ruta. **Repositorio nube (`api_projects`, `api_endpoints` + RLS + tests) diferido por D-21.**
- [x] UI `/app/apis`: lista de APIs/endpoints con método, ruta, Borrador/Publicada, última ejecución; crear API (nombre, slug con vista previa de URL), crear/duplicar/eliminar endpoint.
- [x] Editor de endpoint con tabs `Entrada · Flujo · Respuesta · Probar`: `input_schema` editable; pila vertical de pasos con `StepPicker` agrupado, `StepCard` expandible con formulario por tipo, drag & drop, chips de variables, `condition` con ramas indentadas `if/else`.
- [ ] `Probar` (drawer): editor de request de ejemplo, selector `Local` / `Servidor` (servidor solo conectado), ejecutar, traza paso a paso (ok/error, ms, preview de salida), botón cancelar; `persist` solo en servidor conectado. **Local completo en pestaña (editor de ejemplo, validación de entrada, ejecutar y traza); servidor, cancelación y `persist` diferidos por D-21.**
- [x] Playground contra APIs locales: URLs `/api/d/<slug>/<ruta>` del mismo origen se resuelven contra las APIs de `nodi:v1` y ejecutan el endpoint en sandbox con método, params, query, headers y body; validación de entrada y errores JSON uniformes 400/404/405; traza por paso; pestaña `APIs` en el sidebar del Playground para cargar endpoints con petición de ejemplo (método, URL, headers, body) y botón `Probar en Playground` en el editor de API. **La ejecución usa sandbox: no modifica los nodos locales.**
- [x] “Generar CRUD desde nodo”: crea API/endpoints `GET /recurso`, `GET /recurso/:id`, `POST /recurso`, `PUT /recurso/:id`, `DELETE /recurso/:id` con flujos `data.*` y respuestas correctas (200/201/404/204); editable después.
- [x] En invitado: APIs persistidas en `nodi:v1`; `Publicar` deshabilitado con diálogo que explica conectar GitHub. **En conectado se guarda `published` para F8 (sin runtime público todavía): diferido por D-21.**

**Terminado cuando:** un invitado crea la API “Pedidos” (generador o a mano), ejecuta `POST /pedidos` en local y ve el registro creado en la traza sin que el nodo local se modifique; `GET /pedidos/:id` inexistente devuelve 404 desde el flujo; un conectado guarda la API en Supabase y prueba en servidor; el engine no usa `eval`; tests de dominio y ruta verdes; la UI permite construir el flujo completo solo con mouse/teclado.

> **Estado F7 (2026-12-29):** parte invitado/local completa y con E2E (`tests/e2e/apis.spec.ts` y `tests/e2e/playground-local-api.spec.ts`): dominio y motor de flujos con tests, sandbox local, repositorio `nodi:v1`, UI `/app/apis` y editor de endpoints, generador CRUD, pruebas locales con traza y uso de las APIs locales desde el Playground con todas sus operaciones (GET/POST/PUT/DELETE, 400/404/405). Quedan pendientes el runtime servidor, `POST /api/endpoints/[id]/test`, la persistencia en Supabase, el selector de servidor activo y la cancelación, aplazados por D-21.

### F8 — Publicar APIs y conectar APIs

**Objetivo:** endpoints reales en internet, con seguridad, y APIs que llaman a otras APIs (externas o de Nodi).

- [ ] Migraciones `api_secrets`, `api_keys`, `api_runs`, `api_rate_hits` (si se usa tabla dedicada) + RLS + tests; `api_endpoints.published` y configuración de auth del endpoint (`none | api_key`, default `none`).
- [ ] `src/runtime/http.ts` + `ssrf.ts` definitivos: `safeFetch` con resolución DNS, bloqueo de rangos privados/loopback/link-local/metadata, revalidación por redirección (máx. 5), timeout, tamaño máximo; tests con IPs/URLs maliciosas y redirecciones.
- [ ] Ruta pública `src/pages/api/d/[...slug].ts`: match por `apiSlug` + método + path con params `:id`; solo `published`; validación de entrada con `input_schema`; `OPTIONS`/CORS; auth `none` o `api_key` (hash SHA-256, comparación en tiempo constante, `last_used_at`); rate limit 60/min por key o IP hasheada → `429` + `Retry-After`; `service_role` con `ownerId`; respuestas según `response.format`; errores JSON uniformes.
- [ ] Logs: insertar `api_runs` (sin cuerpos ni headers sensibles) + purga oportunista > 14 días; ruta `GET /api/apis/[id]/runs` con sesión para ver últimas ejecuciones en la UI.
- [ ] Secretos por API: cifrado AES-256-GCM, UI crear/rotar/borrar sin revelar valor, resolución `{{secrets.NOMBRE}}` solo en servidor; nunca en traza/logs/respuesta.
- [ ] UI de publicación en el editor de endpoint: toggle Publicar/Despublicar, URL pública copiable, ejemplo `curl`, auth del endpoint, CORS de la API, rate limit; pantalla de API keys (crear muestra la key una sola vez, revocar); pantalla de logs.
- [ ] Conectar APIs: `http.request` autenticado con `{{secrets.*}}`, llamada a una API externa real y a otro endpoint publicado de Nodi; documentar en la UI que un endpoint interno usa la URL pública.
- [ ] Tests de integración de la ruta pública: POST crea registro en nodo de Supabase; GET lista; GET/:id 200/404; PUT/DELETE; 401 key inválida/revocada; 429 rate limit; CORS preflight; 404 no publicado; SSRF bloqueado; dueño B no puede tocar nodos de A aunque conozca IDs.

**Terminado cuando:** un `curl` a `https://<dominio>/api/d/pedidos/pedidos` (POST) crea un registro persistente en el nodo del usuario dueño y devuelve 201; las 5 operaciones CRUD funcionan; encadenar `GET /resumen` que llama a `GET /pedidos` y a una API externa funciona; todos los tests de seguridad pasan; logs visibles en UI y sin datos sensibles.

### F9 — Automatizaciones, landing completa y pulido

**Objetivo:** cerrar v1 con cron (v1.1 temprano), landing terminada, animaciones y QA.

- [ ] (v1.1) Migraciones `automations` / `automation_runs` + RLS + tests; `POST /api/cron/tick` con `CRON_SECRET`; acciones `github.push_node`, `github.pull_file`, `http.request → guardar respuesta en nodo`, `api.run_endpoint`; UI `/app/automatizaciones` (tabla, cron legible + timezone, toggle, “ejecutar ahora”, historial); `vercel.json` con cron; tests con reloj falso. **Diferido por D-21 (requiere servidor, GitHub y Supabase).**
- [x] Landing completa según §12.3: header sticky, hero actual mejorado sin rediseñarlo (pill `Open source · MIT`, microcopy de modos, tarjeta glass compacta en móvil, enlace `Ver código en GitHub ↗`), demo en vivo con codecs reales, bento, 3 pasos, galería de plantillas, secciones APIs y GitHub, sección “Hecho para ser tuyo” (open source/self-hosting), comparativa Invitado/Conectado, CTA final y footer open source; animaciones con `prefers-reduced-motion`; CTA de GitHub funcional; revisión responsive sin overflow en 375/768/1024/1440 y continuidad de tokens/tono con el hero.
- [x] Páginas públicas y `404` según §12.5: `/plantillas`, `/open-source` (licencia, contribuir, self-hosting, Deploy), `/changelog`, `/privacidad`, `/terminos`, `/seguridad`; heredan el tono del home (Anexo B) y todos los enlaces del header/footer resuelven (sin `#` muertos). `/producto` y `/apis` redirigen a `/#producto` y `/#apis`; E2E comprueba los enlaces internos.
- [x] Docs públicas con Astro Starlight en `/docs` (contenido mínimo de §12.5, incluye `self-hosting` y `seguridad`), con `--sl-color-accent: #5B4FE8` y logo de Nodi. 15 páginas en `src/content/docs/` (introducción, inicio rápido, plantillas, formatos, editor, ajustes, Playground, APIs, publicar APIs, automatizaciones v1.1, GitHub, self-hosting, seguridad, contribuir y FAQ); búsqueda Pagefind incluida.
- [x] Pulido del editor y la app: command palette ampliada (nueva petición, nueva API, generar CRUD, guardar/exportar nodo contextual), empty states/skeletons existentes, `AppErrorBoundary`, foco visible y `prefers-reduced-motion`; revisión axe WCAG AA sin violaciones críticas/serias en `/`, `/plantillas`, `/open-source`, `/docs/` (claro), `/docs/apis/` (oscuro), `/app`, `/app/apis`, `/app/ajustes` y `/app/playground`; tokens `subtle`/`faint` y variantes `-ink` ajustados para contraste AA (el resto del tono del hero se conserva).
- [ ] E2E Playwright de flujos críticos: invitado crea/edita/exporta nodo; login GitHub; vincular y commitear archivo; Playground + proxy; generar CRUD y probar en local; publicar y llamar endpoint. Tests estables en CI/local. **Local completo con 53 E2E (editor, Playground, APIs locales, Playground contra APIs locales, públicas/docs, ajustes, docs UI/UX, navbar píldora, plantillas propias, grafo, tema oscuro, bucles, historial de versiones, herramientas de Playground, export/OpenAPI, búsqueda/diff, carpetas/mocks/Postman, idioma y accesibilidad); login GitHub, vincular/commitear, proxy y publicar quedan diferidos por D-21.**
- [x] Revisión de rendimiento: lazy-load de Monaco/vistas y de los codecs de la demo de landing bajo demanda; tamaños de bundles de `/app` y `/` documentados en el README tras la optimización 2026-12-30 (landing ~28 kB JS / ~90 kB CSS sin comprimir, fuentes WOFF2 con subconjunto latino ~107 kB, animaciones WebP; `/app` ~803 kB JS / ~248 kB gzip inicial, CSS inicial ~87 kB y Monaco/CSS de rutas diferidos; worker TS 6,9 MB solo al usar TS).
- [x] Cierre open source: `README.md` completo (producto, capturas/demo, stack, setup local, Supabase, self-hosting, variables, despliegue, scripts, rendimiento y auditoría), `CHANGELOG.md` con **v1.0.0 (2027-01-02)**, `ROADMAP.md` al día, `LICENSE` y archivos de comunidad revisados, CI en GitHub con `check:dist`, E2E+axe y regresión visual Linux, `AGENTS.md` actualizado (estado, bitácora, decisiones D-22); auditoría `pnpm audit` con 4 avisos en la release (actualizada a **0 avisos** en el Bloque C) y tag **`v1.0.0`** publicado. **Pendientes por D-21:** F4/F5/F8 y automatizaciones v1.1; CI verde final en GitHub tras el push del release.

**Terminado cuando:** todos los E2E pasan; la landing está completa, responsive y fiel al Anexo B; todas las páginas públicas y docs existen sin enlaces muertos; una automatización de prueba se ejecuta por cron y queda registrada; no hay issues críticos de accesibilidad; build de producción y preview funcionan; CI verde; el repo se puede clonar y desplegar en self-hosting siguiendo la guía; el usuario da el visto bueno a v1.

> **Estado F9 (2027-01-02):** parte local completada y publicada como **v1.0.0** (Astro 7.5.8, Starlight 0.43.4, Tailwind 4 y auditoría con 0 avisos tras el Bloque C, visual Linux en CI): landing completa con demo en vivo (codecs bajo demanda) y 8 secciones, navbar píldora isla dinámica, páginas públicas y `404` con enlaces verificados, docs Starlight en `/docs`, SEO/OG/sitemap, pulido y accesibilidad axe AA (incluido modo oscuro), E2E locales (58 tests) y 8 capturas de regresión visual, rendimiento documentado y README/CHANGELOG/ROADMAP al día. Avances de v1.1 local: plantillas propias en `nodi:v1` (crear, editar, duplicar, reutilizar, eliminar), tema claro/oscuro del workspace, vista Grafo, bucles `loop` en flujos y Monaco en la vista Código. **Pendiente por D-21:** automatizaciones v1.1 y E2E de login GitHub/vincular/commitear/proxy/publicar; el resto de la v1.0.0 (release, baseline Linux, CI y etiqueta `v1.0.0`) queda cerrado.

---

## 17. Decisiones abiertas

Si el usuario confirma una opción distinta, actualiza la fila y las secciones afectadas en el mismo cambio. Mientras tanto, rige el **default activo**.

| ID | Tema | Default activo | Alternativa | Estado |
|---|---|---|---|---|
| D-01 | Hosting / backend | **Vercel** (`@astrojs/vercel`) + **Supabase** | Otro hosting Node | Default activo · confirmar en F4 |
| D-02 | OAuth GitHub | Supabase Auth (proveedor GitHub, scope `repo`) + token cifrado en servidor | PAT manual; GitHub App | Default activo · GitHub App en v1.1 |
| D-03 | Tema de la app | Clara por defecto con **tema oscuro opcional** en `/app` (Claro/Oscuro/Sistema + toggle en topbar); la landing y Starlight conservan su tema | Solo clara; oscura por defecto | Actualizado 2026-12-29 |
| D-04 | Editor principal | Árbol + Tabla + Código (Monaco) sincronizados + **Grafo** como cuarta vista (plegable, zoom, arrastre) | Grafo tipo JSON Crack como vista principal | Default activo · grafo implementado como vista adicional 2026-12-29 |
| D-05 | Flujos de API | Pila vertical de pasos + condición indentada + mapa y **canvas libre** con posiciones guardadas | Canvas libre como editor principal | Default activo · canvas añadido como vista en 2026-12-30 |
| D-06 | Landing | Conservar hero actual y añadir secciones debajo | Rediseñar hero | Default activo |
| D-07 | Idioma | Español primero, textos en `src/i18n/es.ts`; workspace es/en con `src/i18n/en.ts` y selector en Ajustes | Landing, públicas y docs traducidas | Default activo · workspace bilingüe desde 2026-12-29 |
| D-08 | Móvil | Landing completo; app usable para lo básico | Solo escritorio para la app | Default activo |
| D-09 | Formato TS | Módulo `export const data = <literal> as const` + `typeof` | Generar interfaces tipadas (quicktype) | Default activo |
| D-10 | Billing / planes | Sin pagos en v1; límites técnicos de §5.4 | Planes con cuotas | Default activo |
| D-11 | Naming | “APIs” y “endpoints” en UI | “mini-APIs” | Default activo |
| D-12 | Proxy del Playground | Solo usuarios conectados | También invitados (con rate limit por IP) | Default activo |
| D-13 | APIs en invitado | Se diseñan y prueban en local; publicar requiere cuenta | Solo diseñar sin ejecutar | Default activo · confirmado por el usuario |
| D-14 | Dinero/DB de APIs | Nodos del usuario como “tablas” (arreglos de registros) | Tablas SQL dedicadas por API | Default activo |
| D-15 | Framework UI | React + islas Astro para `/app` | Svelte / vanilla TS | Default activo |
| D-16 | Licencia | **MIT** (máxima adopción; `LICENSE` en F0) | Apache-2.0 (patentes) · AGPL-3.0 (evita SaaS cerrado) | Confirmado por el usuario (MIT, titular `daviardev`, © 2026) |
| D-17 | Self-hosting v1 | Deploy documentado en Vercel + Supabase; invitado sin variables | Docker/Node adapter desde v1 (pasa a v1.1) | Default activo |
| D-18 | Docs públicas | Astro Starlight en `/docs` dentro del mismo repo (F9) | Markdown solo en GitHub; `/docs` después | Default activo |
| D-19 | CTAs del home | Dos CTAs actuales (pill morado + GitHub oscuro) + pill `Open source · MIT` y enlace discreto `Ver código en GitHub ↗` en hero/header/footer | GitHub como CTA principal | Default activo · confirmado por el usuario |
| D-20 | Continuidad visual | Tono actual del hero intocable como referencia canónica (Anexo B); secciones nuevas lo heredan | Rediseñar hero/secciones con otro lenguaje | Default activo · confirmado por el usuario |
| D-21 | Orden de fases (modo local primero) | Aparcar F4 (cuenta GitHub + Supabase), F5 (integración GitHub) y el proxy/servidor de F6/F7/F8; completar las partes locales/invitado de F6, F7 y F9 primero | Seguir el orden estricto F4→F9 | Decidido por el usuario (2026-12-29) |
| D-22 | Actualización de stack | **Astro 7.5.8 + Starlight 0.43.4 + `@astrojs/react` 7 + sharp 0.35.6** y overrides `dompurify`/`domutils`; mantener `@astrojs/tailwind` 5 con `cssMinify: 'esbuild'` y migrar a Tailwind 4 tras v1.0.0 | Quedarse en Astro 5 (no recomendado: 1 crítico y 9 altos en audit) · Tailwind 4 ahora | Aplicado en v1.0.0 (2027-01-02) |
| D-23 | Deuda técnica post-1.0.0 | **Tailwind 4.3.5 CSS-first** con `@tailwindcss/vite` (sin `tailwind.config.mjs`), overrides `css-what>=8.1.0`, `esbuild>=0.28.1`, `@astrojs/markdown-satteri>=0.5.1`, minificación lightningcss por defecto y GitHub Actions v7/v6 | Mantener Tailwind 3 + `@astrojs/tailwind` 5 (warning de peer y 4 avisos de auditoría) | Aplicado en Bloque C (2027-01-02) |

**Preguntas que el agente debe hacer explícitamente al llegar a F4** si el usuario no las confirmó antes: D-01 (hosting), D-02 (OAuth), provisión del proyecto Supabase, dominio de producción. **Antes de crear/publicar `LICENSE` y el repo público**: confirmar D-16 (licencia) y el titular del copyright.

---

## 18. Definición de terminado (global)

Una tarea se considera terminada cuando:

- [ ] Cumple la especificación de §5–§15 sin salirse del alcance.
- [ ] `pnpm check`, `pnpm lint`, `pnpm test` y `pnpm build` pasan en local.
- [ ] Tiene tests del dominio afectado y, si toca UI, prueba manual o test de componente; los flujos críticos tienen E2E cuando existe Playwright.
- [ ] Funciona en **invitado** y **conectado** según corresponda (o muestra claramente por qué requiere cuenta); el modo invitado no exige variables de Supabase.
- [ ] Tiene estados vacíos, de carga y de error; es accesible por teclado y respeta `prefers-reduced-motion`.
- [ ] Respeta el **Anexo B** (tono visual actual): no rediseña el hero ni sustituye paleta, tipografías o easing; toda UI nueva se ve de la misma familia.
- [ ] No introduce secretos, `any`, `eval`, `new Function` ni `console.log` olvidados.
- [ ] Actualiza `AGENTS.md` (checkboxes, Bitácora, decisiones), el README si cambian comandos/setup y `/docs` si cambia comportamiento público.
- [ ] El commit es pequeño, con mensaje Conventional Commit y sin archivos ajenos.

---

## 19. Qué no hacer

- ❌ No empezar fases posteriores antes de cerrar la actual (p. ej. publicar APIs antes de que el constructor funcione en local).
- ❌ No añadir backend propio más allá de las rutas Astro + Supabase + Vercel previstas (sin Express, sin bases nuevas, sin Redis en v1).
- ❌ No guardar tokens, service role keys ni secretos en `localStorage`, en cookies legibles por JS, en el bundle cliente ni en la base sin cifrar.
- ❌ No usar `eval`/`new Function` para “modo código”, expresiones `{{...}}` ni flujos.
- ❌ No romper el principio de árbol canónico: no mutar datos al cambiar de formato ni al previsualizar.
- ❌ No publicar un endpoint sin validación de entrada, rate limit y chequeo de `published`.
- ❌ No hacer commits directos a `main` en cambios grandes (rama corta + PR/merge cuando aplique); no commitear `.env`, lockfile modificado sin querer ni artefactos de build.
- ❌ No añadir librerías pesadas o duplicadas sin justificar en la Bitácora.
- ❌ No dejar el landing con botones decorativos: todo CTA debe navegar o mostrar un estado honesto.
- ❌ No copiar código de los productos referentes; solo inspirarse en patrones de UX y funcionalidad.
- ❌ No romper el tono visual aprobado (Anexo B): prohibido rediseñar el hero, cargar DM Sans, sustituir Instrument Serif o cambiar blobs/glass/easing en F0.
- ❌ No capar funciones por plan ni exigir un servicio de pago para el modo invitado: el proyecto es open source (MIT) y self-hosteable.

---

## 20. Bitácora

Registrar una entrada por tarea/fase cerrada. Formato: `fecha · fase · qué se hizo · verificación · siguiente paso`.

| Fecha | Fase | Cambio | Verificación |
|---|---|---|---|
| 2026-12-28 | — | Kickoff: auditoría del repo y definición funcional (modos invitado/conectado, constructor de APIs, referentes de UX). Sin cambios de código. | Estado del repo verificado contra §3. |
| 2026-12-28 | F0 (parcial) | Creación de `AGENTS.md` v1.0: alcance, arquitectura, seguridad, roadmap F0–F9, decisiones por defecto (D-01…D-15) y bitácora. | Documento revisado contra el repo actual. Siguiente: tareas de tooling, fuentes y CTAs de F0. |
| 2026-12-28 | F0 (parcial) | `AGENTS.md` v1.1: giro open source (MIT, comunidad, CI, self-hosting sin variables, páginas públicas y docs Starlight), decisiones D-16…D-20 y **Anexo B** con referencias visuales canónicas extraídas de `Welcome.astro`/`Layout.astro` para preservar el tono actual. | Revisado contra el código real del hero y `Layout.astro`; sin cambios de código todavía. Siguiente: F0 (tooling, fuentes, landing con header/footer open source y CTAs). |
| 2026-12-28 | F0 (parcial) | `README.md` open source en español: propuesta de valor, modos invitado/conectado, tabla de funcionalidades por fase, stack actual y objetivo, quickstart, scripts, variables de entorno, self-hosting, arquitectura, roadmap, docs, contribución, seguridad y licencia. | Enlaces relativos verificados contra archivos existentes (`AGENTS.md`) y estado real del repo; sin cambios de código. Pendiente en F0: `LICENSE`, archivos de comunidad, CI, tooling, fuentes y landing. |
| 2026-12-28 | F0 | Higiene del repo: `pnpm-lock.yaml` versionado, `.env.local`/`.env.*.local` ignorados (`.env.example` versionable) y paquete renombrado a `nodi`. | `git check-ignore` OK; `pnpm install --frozen-lockfile` y `pnpm build` verdes. Siguiente: tooling (TypeScript, Vitest, ESLint, Prettier) y scripts. |
| 2026-12-28 | F0 | Tooling: TypeScript 5.9 + `@astrojs/check`, Vitest 5, ESLint 10 flat config (`@eslint/js`, `typescript-eslint`, `eslint-plugin-astro`), Prettier 3 + `prettier-plugin-astro`, `@types/node`; retirado `standard`; scripts `check`, `lint`, `format`, `format:check`, `test`, `test:watch`; configs `eslint.config.mjs`, `prettier.config.mjs`, `.prettierignore`, `vitest.config.ts`; formateados los `.astro` existentes sin cambios de lógica; test trivial `tests/smoke.test.ts`. | `pnpm check`, `pnpm lint`, `pnpm format:check`, `pnpm test` y `pnpm build` verdes. Siguiente: fuentes reales, tokens CSS y landing open source de F0. |
| 2026-12-28 | F0 | Fuentes reales y tokens: `Layout.astro` con `lang="es"`, importación de `global.css` y preloads; Gilroy corregida a `format('woff')`; descargadas y autoalojadas Instrument Serif (regular + itálica) y JetBrains Mono; retirado DM Sans del hero; creados `src/styles/tokens.css` y `src/styles/global.css` (§12.2 + Anexo B) con `theme.extend` en `tailwind.config.mjs`. | `pnpm check`, `pnpm lint`, `pnpm test` y `pnpm build` verdes; HTML generado con `lang="es"`, fuentes copiadas y CSS con `@font-face` correctos. Siguiente: extraer estilos del hero a tokens/global sin cambiar render y landing open source de F0. |
| 2026-12-28 | F0 | Estilos del hero extraídos a tokens: `src/styles/hero.css` (sin hex, `cubic-bezier` ni `monospace` literales; todo vía `tokens.css`), keyframes de marca (`drift`, `fadeUp`, `cardIn`, `floatY`, `floatYr`, `pulse-ring`) movidos a `global.css`, tokens nuevos (blobs, tints, glass, dark, kbd, sombras, duraciones); `Welcome.astro` sin `<style is:inline>` y con estilos inline tokenizados (logo SVG, tiles, chips, badges, tarjeta “Salida JSON”); unificado `#5b3fe8` → `--nodi-brand` y monoespaciada a JetBrains Mono. | `pnpm format:check`, `check`, `lint`, `test` y `build` verdes; capturas antes (`baba428`) y después en 375/768/1024/1440 con Playwright/Chromium headless y `prefers-reduced-motion`: layout, blobs, canvas y tarjetas equivalentes; diferencias solo en marca (`#5b3fe8`→`#5B4FE8`), monoespaciada (JetBrains Mono) y color del separador del hint. Siguiente: `src/i18n/es.ts` + `src/env.d.ts` y landing open source de F0. |
| 2026-12-28 | F0 | `src/i18n/es.ts` (diccionario inicial de metadata, formatos y copy del hero) y `src/env.d.ts` (tipos de `ImportMetaEnv` públicos y `ProcessEnv` de servidor según §15); `Layout.astro`, `index.astro` y `Welcome.astro` consumen el diccionario; eliminado el `Layout` duplicado de `Welcome.astro` (antes generaba `<html>`, `<title>` y `<body>` anidados). | `pnpm format:check`, `check`, `lint`, `test` y `build` verdes; HTML con un solo `<html>` y `<title>Nodi • Inicio</title>`; capturas 375/768/1024/1440 revisadas sin cambios de composición. Siguiente: landing open source de F0 (header sticky, footer, CTAs funcionales y retirar hint) y nodos flotantes interactivos como preludio. |
| 2026-12-28 | F0 | Nodos flotantes del hero interactivos (preludio): `src/lib/hero-demo.ts` (datos de los 5 nodos + serializadores ligeros JSON/TOML/XML/CSV/TS con avisos y errores tipados, 14 tests) y `src/lib/hero-demo-ui.ts` (diálogo glass con edición de campos, selector de formato, vista Archivo/API simulada, copiar, resaltado por nodos de texto y sugerencia de nodo compatible); tarjetas/badges/chips convertidos en `<button>` accesibles; tarjeta `mobile-demo` y caption en escritorio; tokens nuevos de código/overlay/sombra modal; `vitest.config.ts` con alias `@`. | `pnpm format:check`, `check`, `lint`, `test` (15 tests) y `build` verdes; prueba en Chromium headless (1440/375) de apertura, edición en vivo, cambio de formato, error CSV con salto a `endpoints`, envío API con 200/tiempo/`Content-Type` y consola sin errores; capturas del hero 375/768/1024/1440 sin cambios de composición y Anexo B intacto. Siguiente: landing open source de F0 (header sticky, footer, CTAs funcionales, retirar hint). |
| 2026-12-28 | F0 | Landing open source y chrome: `SiteHeader.astro` (sticky, nav, login + CTA, menú móvil, `<dialog>` de aviso honesto de auth), `SiteFooter.astro` (4 columnas + repo), `PageLayout.astro`, `AppLayout.astro`, `Placeholder.astro` y placeholders en `/producto`, `/plantillas`, `/apis`, `/docs`, `/open-source`, `/changelog`, `/privacidad`, `/terminos`, `/seguridad`; `/app/[...path]` con `getStaticPaths` (`/app` + rutas conocidas) y placeholder “Workspace en construcción”; CTAs del hero como enlaces reales, pill `Open source · MIT`, microcopy y enlace al repo; retirados hint `⌘N`/`⌘E` y su CSS; `<main id="contenido">`, skip-link y `src/styles/site.css` con tokens; copy nuevo en `src/i18n/es.ts`. | `pnpm format:check`, `check`, `lint`, `test` (15 tests) y `build` (16 páginas) verdes; prueba en Chromium headless (1440/375): header 65px sticky, 0 hints, CTA navega a `/app?nuevo=1`, aviso de auth abre/cierra, menú móvil abre y enlaza, placeholders sin enlaces `#`, consola sin errores; capturas de landing, footer, móvil, menú, aviso y placeholders revisadas. Siguiente: `.env.example` y archivos base open source de F0. |
| 2026-12-28 | F0 | `.env.example` según §15 (públicas, servidor, Supabase opcional para invitado y placeholders sin secretos) y `tests/env-example.test.ts` (4 tests: variables completas, aviso de invitado, valores de ejemplo sin tokens y `.env.example` no ignorado). | `pnpm format:check`, `check`, `lint`, `test` (3 archivos, 19 tests) y `build` verdes; `git check-ignore .env.example` → exit 1 (se versiona). Siguiente: archivos base open source de F0 (LICENSE con D-16 y titular confirmados, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG, ROADMAP, plantillas de issues/PR y CI). |
| 2026-12-28 | F0 | Base open source: `LICENSE` (MIT, © 2026 daviardev, D-16 confirmado), `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1 en español), `SECURITY.md`, `CHANGELOG.md` (Keep a Changelog), `ROADMAP.md`, plantillas `.github/ISSUE_TEMPLATE/` (bug, feature, config) y `.github/PULL_REQUEST_TEMPLATE.md`, y CI `.github/workflows/ci.yml` (pnpm 10, Node 22, `format:check`, `check`, `lint`, `test`, `build` sin Supabase). README actualizado (estado F0, enlaces a comunidad, licencia y seguridad). | `pnpm format:check`, `check`, `lint`, `test` (19 tests) y `build` verdes; `pnpm audit` ejecutado: avisos transitivos de Astro 5 y libs asociadas sin parche en 5.x, anotados como deuda (build estático sin `astro:assets`; revisar Astro 6/7 antes de F4). |
| 2026-12-28 | F0 | **Fase F0 cerrada**: landing open source con demo interactiva, hero equivalente al Anexo B (capturas 375/768/1024/1440), header/footer y CTAs funcionales con aviso honesto de auth, placeholders honestos sin enlaces muertos, `/app` placeholder con `AppLayout` y sin React, `.env.example` + test, tooling y CI, comunidad y `LICENSE` MIT (titular `daviardev`). | Todos los checkboxes de F0 marcados; `pnpm format:check`, `check`, `lint`, `test` (3 archivos, 19 tests) y `build` (16 páginas) verdes; prueba manual en Chromium headless 1440/375 sin errores de consola; `pnpm audit` revisado y deuda documentada. Siguiente: **F1** (dominio puro: nodos, operaciones de árbol, codecs y plantillas). |
| 2026-12-29 | F1 | Dominio de nodos: `src/domain/node/` con `types.ts` (`DataValue`, `DataObject`, `DataArray`, `Path`, `NodeDocument`, `MAX_TREE_DEPTH`), `value.ts` (guardas, claves prohibidas `__proto__`/`constructor`/`prototype`, clonado), `errors.ts` (catálogo de códigos + `Result`), `path.ts` (validación, prefijos, `formatPath`), `tree-ops.ts` (`validateTree` con profundidad 32 y detección de ciclos, `getAtPath`, `setAtPath`, `removeAtPath`, `renameKey`, `duplicateAtPath`, `moveItem`, `wrapInObject`, `wrapInArray`, operaciones inmutables con errores tipados) y `schema.ts` (Zod: `dataValueSchema`, `pathSchema`, `formatIdSchema`, `nodeNameSchema`, `nodeDocumentSchema`). Instalados `zod` 4.6.7 y `@vitest/coverage-v8`. | `pnpm format:check`, `check` (0 errores), `lint`, `test` (7 archivos, 60 tests) y `build` verdes; cobertura de `src/domain/node/**`: 89,3 % statements / 84,7 % branches; sin imports de React/Astro/Supabase. Siguiente: `src/domain/formats/` (interfaz `FormatCodec` y codec JSON + avisos). |
| 2026-12-29 | F1 | Formatos definitivos en `src/domain/formats/`: `types.ts` (`FormatCodec`, `SerializeResult`, `ParseResult`, `FormatWarning`, códigos), codecs `json.ts`, `toml.ts` (`smol-toml`; `null` omitido con aviso, fechas a string), `xml.ts` (`fast-xml-parser` para parsear + emisor propio con escape, atributos `@`, `#text`, arreglos repetidos, nombres saneados), `csv.ts` (`papaparse`; raíz tabular obligatoria, unión de columnas, celdas JSON con aviso, inferencia configurable), `ts.ts` (emisor + parser de literales propio con tokenizador/recursivo, sin `eval`, solo forma generada) e `index.ts` (`FORMAT_CODECS`, helpers y detección por extensión); fixtures en `__fixtures__/` y 6 archivos de tests. Instalados `smol-toml`, `fast-xml-parser`, `papaparse` y `@types/papaparse`. | `pnpm format:check`, `check` (0 errores), `lint`, `test` (13 archivos, 103 tests) y `build` verdes; cobertura `src/domain/**`: 90,9 % statements / 84,5 % branches (formats 93,3 % stmts); pruebas de ida y vuelta, pérdidas, inmutabilidad y “ningún codec lanza excepciones no capturadas”. Siguiente: `src/domain/node/templates.ts` (6 plantillas) y cierre de F1. |
| 2026-12-29 | F1 | Plantillas integradas en `src/domain/node/templates.ts`: `NodeTemplate` (`id`, `name`, `description`, `format`, `category`, `data`), `TEMPLATE_CATEGORIES`, `templateIdSchema`, `nodeTemplateSchema`, `BUILT_IN_TEMPLATES` validados con Zod al cargar y helpers `getTemplateById`/`cloneTemplateData`; plantillas `api_config` (JSON anidado), `usuarios` (CSV), `producto` (XML con atributos y etiquetas), `settings` (TOML con tablas), `tipos_pedido` (TS) y `pedidos` (JSON con `id` para el futuro CRUD). Añadido `tests/domain-boundaries.test.ts` (fronteras del dominio: sin React/Astro/Supabase, sin `eval`/APIs de navegador, solo paquetes aprobados). | `pnpm format:check`, `check`, `lint`, `test` (15 archivos, 120 tests) y `build` verdes; cobertura `src/domain/**` 91,8 % statements / 84,7 % branches (node 89,6 % stmts; formats 93,3 % stmts); serialización sin avisos y round-trip verificado en JSON/TOML/CSV/TS y XML como texto. |
| 2026-12-29 | F1 | **Fase F1 cerrada**: dominio puro completo (`src/domain/node/` + `src/domain/formats/`), 5 codecs con avisos y errores tipados, parser TS propio sin `eval`, 6 plantillas, fixtures y tests de fronteras. | Todos los checkboxes de F1 marcados; `pnpm format:check`, `check`, `lint`, `test` (120 tests) y `build` verdes; cobertura ≥ 80 % en `node` y `formats`; sin imports de React/Astro/Supabase en `src/domain/`. Siguiente: **F2** (persistencia local, isla React en `/app` y dashboard invitado). |
| 2026-12-29 | F2 | Isla React del workspace: instalados `@astrojs/react` 4.4.2, `react`/`react-dom` 19.3.1, `react-router` 7.18.8, `zustand` 5.1.1, `lucide-react` 1.96.0, `clsx` 2.1.1 y tipos de React; integración `react()` en `astro.config.mjs` y JSX en `tsconfig.json`. `src/pages/app/[...path].astro` monta `<App client:only="react" />`; `src/components/app/App.tsx` (BrowserRouter + rutas), `AppShell.tsx` (sidebar colapsable con marca y tarjeta de invitado, topbar con migas, badge Local, búsqueda y `Crear nodo`, menú móvil con overlay, skip-link), `CommandPalette.tsx` (`⌘K`/`Ctrl+K`, filtro sin acentos, flechas/Enter/Esc, `role=combobox/listbox`), `BrandLogo.tsx` y pantallas placeholder (`ScreenPlaceholder`, Home, Nodes, NodeEditor, Templates, ModulePlaceholder, NotFound); `src/styles/app.css` con tokens y responsive; `dialogIn` movido a `global.css`; copy en `src/i18n/es.ts` (`app.meta`, `shell`, `nav`, `breadcrumb`, `palette`, `notFound`, `screens`). | `pnpm format:check`, `check` (0 errores), `lint`, `test` (15 archivos, 120 tests) y `build` (17 páginas) verdes; prueba CDP en 1440/375: isla monta, 7 enlaces de nav, `⌘K` abre palette con 8 acciones, filtro + Enter navega a `/app/plantillas`, ruta `/app/nodos/abc-123` muestra placeholder, menú móvil abre con overlay, consola sin errores; capturas revisadas. Siguiente: `src/storage/` (StorageAdapter + LocalStorageAdapter con `nodi:v1`, 5 MB, cuota y recuperación). |
| 2026-12-29 | F2 | Persistencia local en `src/storage/`: `adapter.ts` (`StorageAdapter`, `NodeSummary`, `NewNodeInput`, `NodePatch`, `StorageUsage`, `StorageError` tipado con códigos y `isStorageError`), `quota.ts` (`LOCAL_STORAGE_LIMIT_BYTES` 5 MB, `utf8ByteLength` con TextEncoder, detección de `QuotaExceededError` y `formatBytes`), `local.ts` (`LocalStorageAdapter` sobre `nodi:v1` con estado versionado `{version:1,nodes,requests,environments,apis,settings}`, `migrateLocalState` con legacy sin versión/versión 0, rechazo de versión futura, CRUD con validación Zod/validateTree, `baseUpdatedAt`→`conflict`, commit atómico por bytes y rollback implícito si falla la cuota, detección de estado corrupto con estado vacío + `getCorruptBackup`/`dismissCorruptBackup`, `exportBackup`) y `backup.ts` (`createBackupFilename`, `corruptBackupText`, `downloadTextFile`); `index.ts` reexporta la API. | `pnpm format:check`, `check`, `lint`, `test` (17 archivos, 147 tests) y `build` verdes; tests con `StorageLike` simulado cubren creación/recarga, orden, copias, conflictos, cuota por bytes y por `QuotaExceededError`, errores tipados, JSON corrupto con backup, versión futura, migración legacy y helpers de backup. Siguiente: primitivos UI en `src/components/ui/`. |
| 2026-12-29 | F2 | Primitivos UI en `src/components/ui/`: `Button` (variantes primary/secondary/ghost/danger, tamaños, loading), `IconButton`, `Input`, `Select`, `Badge`, `Dialog` y `Sheet` (sobre `<dialog>` nativo con `useModalDialog`, Esc/backdrop/cierre), `Tabs` (teclado flechas/Home/End y deshabilitadas), `Toast` (`ToastProvider` + `useToast`, auto-dismiss y cierre), `Tooltip`, `EmptyState` y `ConfirmDialog`; `src/styles/ui.css` con tokens (importado en `global.css`); copy común `close`/`cancel`/`confirm`/`loading` en `src/i18n/es.ts`. Instalados `@testing-library/react`, `@testing-library/user-event` y `jsdom`; Vitest incluye `*.test.tsx`. | `pnpm format:check`, `check`, `lint`, `test` (20 archivos, 167 tests) y `build` verdes; tests de componentes en jsdom para botones/iconos, campos con label/hint/error, badge, tooltip, empty state, dialog/sheet/confirm (apertura, cierre, backdrop, loading) y tabs/toast. Siguiente: store Zustand + dashboard de Inicio + CRUD local + hoja de creación + `/app/plantillas`. |
| 2026-12-29 | F2 | Dashboard invitado y CRUD local: `src/stores/workspace.ts` (Zustand: `createWorkspaceStore`, `useWorkspaceStore`, `init/refresh/loadNode`, hojas de creación, CRUD con `ActionResult`, duplicado `(copia)`, conflicto/cuota, borrado confirmado, backup, avisos; `resetWorkspaceStore` para tests); pantallas `HomeScreen` (recientes, `GuestBanner`, `StorageMeter`, `TemplateGallery` limitada, accesos rápidos, `?nuevo=1`/`?plantilla=`), `NodesScreen` (búsqueda, contador, estados vacíos), `TemplatesScreen` y `NodeEditorScreen` (vista previa real con codecs, avisos y errores tipados); componentes `NodeCard`, `RenameNodeDialog`, `CreateNodeSheet` (en blanco/plantilla, foco en nombre), `TemplateGallery`, `StorageMeter`, `GuestBanner`, `RecoveryBanner`, `WorkspaceDialogs` (borrado, cuota con exportar backup y aviso de auth) y `useNodeActions`; `src/lib/format.ts`; `404.astro` + `AppFallback` para recargar `/app/nodos/:id` en estático; CSS `app.css` con dashboard/tarjetas/medidor/plantillas/editor responsive; copy nuevo en `src/i18n/es.ts`. | `pnpm format:check`, `check`, `lint`, `test` (23 archivos, 186 tests) y `build` verdes; prueba CDP en 1440/375: crear nodo en blanco y desde plantilla, renombrar, duplicar, borrar con confirmación, búsqueda, persistencia tras recarga, hoja con `/app?nuevo=1`, recuperación de JSON corrupto, aviso de auth, deep link `/app/nodos/:id` vía fallback 404, cuota simulada con estado de ~5 MB (diálogo + error en formulario + auth apilado sin perder datos) y consola sin errores; capturas revisadas. |
| 2026-12-29 | F2 | **Fase F2 cerrada**: el invitado crea, abre, renombra, duplica y elimina nodos (en blanco o desde las 6 plantillas), todo persiste en `nodi:v1`; dashboard con medidor 5 MB, banner de invitado y avisos honestos; hojas/diálogos con cuota y recuperación; tests de store y componentes críticos. | Todos los checkboxes de F2 marcados; `pnpm format:check`, `check`, `lint`, `test` (186 tests) y `build` verdes; sin `.env` la app arranca en invitado (test de `App`); prueba manual responsive 1440/375 y de cuota real simulada. Siguiente: **F3** (editor de nodos: store de edición, Árbol · Tabla · Código, undo/redo, autosave, export/import). |
| 2026-12-29 | F3 | Store del editor en `src/stores/editor.ts` (`createEditorStore`, `useEditorStore`, `resetEditorStore`): carga con token anti-carreras, historial undo/redo de snapshots (máx. 50, en memoria), edición de nombre/formato/datos, autosave con debounce 600 ms, `flushSave` serializado con reintento si hay ediciones durante el guardado, estados `saving/saved/error`, detección de conflicto/cuota (avisa al store del workspace para abrir el diálogo) y `reset`. Instancia única de `LocalStorageAdapter` en `src/storage/instance.ts` compartida por ambos stores; `reportQuotaExceeded` en el store del workspace; `moveItem` ahora reordena claves dentro del mismo objeto (base para drag & drop). | `pnpm format:check`, `check`, `lint`, `test` (24 archivos, 203 tests) y `build` verdes; tests con timers falsos cubren debounce, flush al cambiar de nodo, undo/redo, límite de 50, conflicto, cuota, reset y cargas obsoletas. Siguiente: helpers de import/export + CodePanel/TableView/TreeView. |
| 2026-12-29 | F3 | Editor visual completo: helpers de import/export en `src/lib/node-io.ts` (5 formatos, saneo de nombres, límite 5 MB, avisos) + `ImportFileButton` con diálogo de errores/avisos; `TreeView` (filas clave→valor con tipos, guías, colapsar/expandir, añadir al final/entre filas, editar clave con validación, editar valor con validación numérica, cambiar tipo, duplicar, eliminar, envolver, menú contextual y teclado, drag & drop con `@dnd-kit`), `TableView` (columnas derivadas, edición de celdas, añadir/eliminar filas, estados no tabular/vacío), `CodePanel` (CodeMirror 6 lazy con lenguajes JSON/XML/TS, tema oscuro, preview read-only y edición con validación/errores+ruta, aplicar vuelve al árbol), `FormatLossDialog`, `EditorSidePanel`; `NodeEditorScreen` con nombre editable, selector de formato con diálogo de pérdida, vistas, undo/redo, panel lateral + Sheet <1024px, status bar, exportación, desde plantilla, retry de guardado y shortcuts `⌘Z`/`⇧⌘Z`/`⌘E`/`⌘S`/`⌘N` (AppShell). Dependencias: `codemirror`, `@codemirror/state`, `@codemirror/view`, langs JSON/XML/JS, `@codemirror/theme-one-dark`, `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@playwright/test`. | `pnpm format:check`, `check`, `lint`, `test` (26 archivos, 216 tests) y `build` verdes; prueba Playwright/CDP del editor: crear campos raíz/anidados, menú contextual, autosave, undo/redo, cambio de tipo, diálogo de pérdida CSV y aviso TOML con datos intactos, CodeMirror edición y error, Tabla, drag & drop, drawer móvil y shortcuts. |
| 2026-12-29 | F3 | **Fase F3 cerrada**: Playwright configurado (`playwright.config.ts`, script `test:e2e`) con 5 E2E en `tests/e2e/`: flujo crítico crear nodo → campo anidado → recargar → exportar JSON → importar como nodo nuevo, sincronía Código/Árbol + diálogo de pérdida, Tabla (editar celda/añadir/eliminar fila), importar XML con avisos y atajos `⌘N`/`⌘E` + crear desde plantilla en el editor. | Todos los checkboxes de F3 marcados; `pnpm test:e2e` (5 tests) verde; `pnpm format:check`, `check`, `lint`, `test` (216 tests) y `build` verdes; `tree-ops` ampliado y probado para reordenar claves de objeto. Siguiente: **F4** (GitHub + Supabase + nube; confirmar D-01, D-02 y provisión de Supabase). |
| 2026-12-29 | F6 (local) | Dominio de peticiones en `src/domain/request/`: tipos `SavedRequest`/`Environment`/`KeyValueEntry`/auth/body, schemas Zod, `interpolateString`/`interpolateRequest`/`buildVariables`/`listRequestVariables` (variables faltantes sin duplicados, entradas deshabilitadas ignoradas, sin recursión) y `responseToNode`/`detectResponseFormat`/`suggestResponseNodeName` (JSON/XML/CSV/TOML con codecs, errores tipados y nombres `respuesta_<host>_<n>`); `LocalStorageAdapter` ampliado con CRUD de peticiones y entornos sobre `nodi:v1` (validación Zod, filtrado de variables secretas para no persistirlas, cuota y copias). | `pnpm format:check`, `check`, `lint`, `test` (30 archivos, 252 tests) y `build` verdes; tests de interpolación, response-to-node, schemas, repositorio local y migración con peticiones/entornos. |
| 2026-12-29 | F6 (local) | Playground invitado: `src/runtime/request-runner.ts` (`prepareRequest` con URL/params/headers/auth/body+Content-Type, `executeRequest` con fetch/AbortSignal/tiempo/bytes/truncado y errores `aborted`/`network`), store `src/stores/playground.ts` (peticiones y entornos persistidos, variables de sesión e historial de 20 en memoria, guardar/duplicar/eliminar, entornos, envío/cancelación, cuota), componentes `PlaygroundScreen`, `PlaygroundSidebar`, `RequestConfig`, `ResponsePanel` (resaltado JSON, Árbol/Texto, Body/Headers, Convertir en nodo, error CORS con CTA honesto), `ResponseTree`, `VariablesSheet`, `KeyValueEditor`; `src/styles/playground.css`; copy en `src/i18n/es.ts`; ruta `/app/playground` conectada en `App.tsx`; 2 E2E en `tests/e2e/playground.spec.ts` (guardar/recargar/enviar con variables/árbol/convertir con `⌘+Enter` y error de red/CORS). | `pnpm format:check`, `check`, `lint`, `test` (252 tests), `build` y `pnpm test:e2e` (7 tests) verdes; prueba visual en 1440/375 y consola sin errores. Pendiente por D-21: proxy conectado, nube y `POST /api/proxy`. Siguiente: F7 local (motor de flujos, DataStore local, runtime invitado, constructor de APIs y CRUD en `/app/apis`). |
| 2026-12-29 | F7 (local) | Dominio y motor de flujos: `src/domain/flows/` (`types`, `limits`, `errors`, `schema` Zod por paso, `expressions` con lookup seguro sin `eval`, `engine` isomorfo con traza, límites de pasos/HTTP/tiempo, `continueOnError`, `condition` anidado, `response` terminal y fallback, `validate` con referencias y response obligatorio); `src/runtime/data-store.ts` (`MemoryDataStore` sandbox con CRUD §10.2 y filtros/orden/paginación), `src/runtime/local.ts` (`createLocalDataStore`/`runEndpointLocal` con copia de nodos y fetch/reloj/IDs inyectables) y `src/runtime/api-local.ts` (`runEndpointRequestLocal` con validación de entrada). | `pnpm format:check`, `check`, `lint`, `test` (35 archivos, 303 tests) y `build` verdes; tests de expresiones, validación, motor (HTTP mockeado, límites, timeout, errores, fallback), DataStore y runtime local. Sin `eval` ni `any`. Siguiente: dominio de APIs, repositorio local y UI del constructor. |
| 2026-12-29 | F7 (local) | Constructor de APIs invitado: `src/domain/api/` (tipos, schemas Zod, matching de rutas `/ruta/:id`, validación de entrada con defaults y muestras, generador CRUD de 5 endpoints); `LocalStorageAdapter` ampliado con APIs/endpoints en `nodi:v1` (slug único, unicidad método+ruta, validación de flujo, `lastRun`) + `src/stores/apis.ts`; UI `src/components/apis/` (`ApisScreen` con lista de endpoints y última ejecución, crear/duplicar/eliminar API y generador CRUD; `ApiEditorScreen` con tabs Entrada · Flujo · Respuesta · Probar, edición inline de método/ruta/nombre, guardar con `⌘S`, publicar bloqueado con diálogo honesto y aviso de auth; `EndpointInputTab`, `EndpointResponseTab`, `FlowEditor` con `StepPicker` agrupado, `StepCard` por tipo, drag & drop y flechas, `condition` con ramas indentadas y chips de variables, `EndpointTestTab` con ejecución local y traza); `src/styles/apis.css` y copy en `src/i18n/es.ts`. | `pnpm format:check`, `check`, `lint`, `test` (37 archivos, 310 tests), `build` y `pnpm test:e2e` (9 tests, incluidos 2 E2E nuevos en `tests/e2e/apis.spec.ts`: CRUD generado con GET/POST/PUT/DELETE y 404/400 sin mutar el nodo local; API manual con flujo, guardado, recarga, prueba y publicar bloqueado) verdes; revisión visual 1440/375. Pendiente por D-21: runtime servidor, Supabase, selector de servidor activo y cancelación. Siguiente: F9 local (landing completa, páginas públicas, docs y pulido). |
| 2026-12-29 | F7 (local) | Playground ↔ APIs locales: `src/runtime/api-playground.ts` (`listLocalApis`, `buildLocalEndpointRequest`, `resolveLocalApiCall`, `isLocalApiCandidate`) resuelve URLs del mismo origen `/api/d/<slug>/<ruta>` contra las APIs de `nodi:v1` y ejecuta en sandbox con método/ruta/params/query/headers/body, validación de entrada, errores JSON uniformes (`api_not_found`, `endpoint_not_found`, `method_not_allowed`, `invalid_input`), serialización por formato y traza por paso; `ExecutionResult.local` y `HistoryEntry.local`; store del Playground con `localApis`, `refreshLocalApis` y `useLocalEndpoint`; sidebar con pestaña `APIs` y petición de ejemplo por endpoint; `ResponsePanel` con banner de sandbox y pestaña `Traza` + logs; botón `Probar en Playground` en el editor de API; copy en `src/i18n/es.ts` y estilos en `src/styles/playground.css`; campos de entrada admiten guiones en el nombre (headers). | `pnpm format:check`, `check`, `lint`, `test` (39 archivos, 318 tests) y `build` verdes; nuevos tests en `src/runtime/api-playground.test.ts` (GET/POST/PUT/DELETE, query/headers, 400/404/405, sandbox, origen) y `src/stores/playground-local.test.ts`; E2E nuevo `tests/e2e/playground-local-api.spec.ts` (carga desde el editor, pestaña APIs, GET/POST/PUT/DELETE, 405, URL manual y nodo intacto). |
| 2026-12-29 | F9 (local) | Landing completa y páginas públicas: `HomeSections.astro` con demo en vivo (codecs reales cargados bajo demanda), bento, cómo funciona, plantillas, APIs, GitHub, open source/self-hosting, Invitado vs Conectado y CTA final; `landing.css` solo tokens y reducción de movimiento; `PublicHero.astro` + `public.css`; páginas reales `/plantillas` (6 plantillas con preview), `/open-source` (licencia MIT, arquitectura, contribuir, self-hosting), `/changelog` (releases + roadmap `#roadmap`), `/privacidad`, `/terminos` y `/seguridad`; redirecciones `/producto` y `/apis` a `/#producto` y `/#apis`; nav/footer actualizados a `/#producto`, `/#apis`, `/plantillas`, `/docs`; favicon y `nodi-logo.svg` con la marca del Anexo B. | `pnpm format:check`, `check`, `lint`, `test` (39 archivos, 318 tests) y `build` (31 páginas) verdes; E2E nuevo `tests/e2e/public.spec.ts` (landing demo/codecs, contenido de públicas y legales, redirects y verificación de todos los enlaces internos 200); revisión responsive 375/768/1024/1440 sin overflow horizontal y capturas de secciones. |
| 2026-12-29 | F9 (local) | Docs Starlight en `/docs`: instalado `@astrojs/starlight@0.37.7` (compatible Astro 5), `src/content.config.ts` con `docsLoader`/`docsSchema`, `astro.config.mjs` con Starlight (logo, favicon, locale es, sidebar, `disable404Route`, `head` para accesibilidad de búsqueda), `starlight.css` con tokens/fuentes y accent `#5B4FE8`; 14 páginas MD en `src/content/docs/` (`docs.md` + `docs/*.md`: introducción, inicio rápido, plantillas, formatos, editor, Playground, APIs, publicar APIs, automatizaciones, GitHub, self-hosting, seguridad, contribuir, FAQ); eliminado el placeholder `docs.astro`. | `pnpm build` genera `/docs/` y subrutas + índice Pagefind; E2E de públicas verifica `/docs/`, `/docs/apis/` y `/docs/self-hosting/` y sus enlaces internos; revisión visual de `/docs/`. |
| 2026-12-29 | F9 (local) | Pulido, accesibilidad y rendimiento: `AppErrorBoundary` en la isla del workspace; `CommandPalette` ampliada (nueva petición, nueva API, generar CRUD, guardar/exportar nodo contextual) y `ApisScreen` atiende `?nuevo=1`/`?crud=1`; tokens `subtle`/`faint` y variantes `-ink` para contraste AA; fix de aria-label de búsqueda y badge activo de Starlight; codecs de la demo de landing cargados con `import()` bajo demanda; `@axe-core/playwright` + test `tests/e2e/a11y.spec.ts` (WCAG 2 AA sin violaciones críticas/serias en 7 páginas clave); README con sección de rendimiento y tamaños medidos; auditoría `pnpm audit` documentada. | `pnpm format:check`, `check`, `lint`, `test` (318 tests), `build` (31 páginas) y `pnpm test:e2e` (14 tests) verdes; `pnpm audit --json` resumido en deuda conocida; sizes: landing ~20 kB JS inicial + codecs 135 kB bajo demanda, `/app` chunk ~421 kB JS + CSS ~40 kB. Sin cambios de composición del hero. |
| 2026-12-29 | F9 (local) | Ajustes del workspace en `/app/ajustes`: `src/storage/settings.ts` (`WorkspaceSettings`: formato por defecto, vista inicial del editor, reducir animaciones; `LocalDataSummary`; `ClearDataScope`), `LocalStorageAdapter` con `getDataSummary`, `getSettings`/`updateSettings`/`resetSettings`, `restoreBackup` validado con cuota atómica y `clearData` por ámbitos; `src/lib/motion.ts` + clase `reduce-motion`; `workspace` store con settings/summary y acciones; preferencias aplicadas en `CreateNodeSheet` (formato por defecto) y `NodeEditorScreen` (vista inicial); `SettingsScreen` con 4 secciones (Preferencias + atajos, Almacenamiento local con medidor/backup/restauración/gestión de datos/copia corrupta, Cuenta y sincronización con estados honestos, APIs locales y credenciales); reset de stores de editor/Playground/APIs tras borrar o restaurar; `src/styles/settings.css` y copy en `src/i18n/es.ts`; docs Starlight `ajustes.md` + sidebar; E2E `tests/e2e/settings.spec.ts` (2 pruebas) y axe añadido a `/app/ajustes`. | `pnpm format:check`, `check`, `lint`, `test` (40 archivos, 323 tests), `build` (32 páginas), `pnpm test:e2e` (16 tests) y axe WCAG 2 AA verdes; revisión visual 1440/375. |
| 2026-12-29 | F9 (local) | Rediseño UI/UX de la documentación: paletas completa claro/oscuro con variables de Starlight (`--sl-color-*`), tokens semánticos accesibles y fondos con blobs pastel; header propio (`DocsHeader`) con logo dual claro/oscuro, enlaces rápidos Web/Workspace/APIs/Playground, búsqueda tipo pill y selector de tema; sidebar propia (`DocsSidebar`) con grupos, estados activos suaves, badges de roadmap (F5/F8/v1.1) y bloque de acciones (Abrir workspace, Inicio, Changelog, Open source); `DocsPageTitle` con eyebrow enlazado a `/docs/`, título serif y descripción; portada splash (`docs.mdx`) con hero, CTAs y 15 tarjetas `LinkCard` agrupadas; estilos de markdown, tablas, asides, código, links, TOC, TOC móvil, paginación, búsqueda Pagefind y menú móvil; tests E2E nuevos `tests/e2e/docs.spec.ts` (portada, navegación, TOC, paginación, búsqueda, tema claro/oscuro persistente, móvil) y axe en `/docs/` claro + `/docs/apis/` oscuro. | `pnpm format:check`, `check`, `lint`, `test` (323 tests), `build` (32 páginas) y `pnpm test:e2e` (19 tests) verdes; axe WCAG 2 AA sin violaciones críticas/serias en docs claro y oscuro; revisión visual 1440/820/390 en claro y oscuro. |
| 2026-12-29 | F9 (local) | Navbar píldora con isla dinámica y nodos: instalado `framer-motion@15.0.3`; `src/components/Home/PillNavbar.tsx` (isla React `client:load`) con píldora oscura glass centrada, constelación animada de nodos en la marca, enlaces con nodos conectados por cables SVG animados (línea base con dash animado + cables activos que se dibujan), isla activa deslizante con `layoutId`, halo pulsante, detección de ruta/hash y sección visible por IntersectionObserver, modo compacto al hacer scroll, CTA/login con microinteracciones, menú móvil animado con `AnimatePresence`, numeración/nodos y cierre con Escape/click fuera; `SiteHeader.astro` simplificado para montar la isla y mantener el diálogo de auth; `src/styles/site.css` con estilos de la píldora, footer brand preservado y offset `#contenido`; E2E nuevo `tests/e2e/pill-navbar.spec.ts` (desktop, hover, scroll activo, rutas, auth, móvil); axe AA en `/`. | `pnpm format:check`, `check`, `lint`, `test` (323 tests), `build` (32 páginas) y `pnpm test:e2e` (21 tests) verdes; revisión visual 1440/390 (idle, hover, scroll, pública y menú móvil). |
| 2026-12-29 | F9 (local) | Navbar píldora plegable con descripciones: por defecto la isla queda como píldora compacta (marca + asa `Explorar` con tres nodos animados); al pasar el cursor o enfocar con teclado se expande con animación de ancho para mostrar enlaces, login y CTA; al pasar el cursor o enfocar un enlace aparece una fila de detalle dentro de la isla (índice, nodo, título y descripción breve) y los cables del nodo activo se dibujan; copy de descripciones (`header.navDescriptions`, `explore`, `expandHint`) en `src/i18n/es.ts` y `SiteHeader.astro`; panel móvil con descripción bajo cada enlace; en táctil (`hover: none`) las opciones quedan visibles; se corrigió la medición de cables relativa a la nav; E2E `pill-navbar.spec.ts` actualizado (plegado, hover/expansión, descripción por enlace, teclado, scroll, auth, móvil). | `pnpm format:check`, `check`, `lint`, `test` (323 tests), `build` (32 páginas), `pnpm test:e2e` (21 tests) y axe AA verdes; revisión visual 1440/390 (plegada, expandida, detalle y menú móvil). |
| 2026-12-29 | F9 (local) | Navbar píldora más compacta y fluida: reducción de tamaño general (isla 46 px en reposo y 42 px compacta, marca 25 px, enlaces 34 px/12,5 px, CTA y login 34 px, detalle 12 px, móvil 44 px; `#contenido` con offset 62/56 px) y animaciones más lentas y suaves (expansión 640 ms con `cubic-bezier(0.22, 1, 0.36, 1)`, opacidad 440 ms, asa 480 ms, springs de isla activa/entrada/panel más lentos y con menos rebote, detalle 450 ms, cable activo 620 ms, pulsos de nodos 3–3,4 s y retardo de plegado 240 ms); expansión animada con el ancho exacto medido del contenido (`--pn-expand-w` + `ResizeObserver` sobre el interior), sin relleno superior en `#contenido` para que el hero y las secciones públicas lleguen hasta arriba sin franja blanca tras la píldora flotante; E2E de la píldora ajustado a las nuevas medidas. | `pnpm format:check`, `check`, `lint`, `test` (323 tests), `build` (32 páginas) y `pnpm test:e2e` (21 tests, incluido axe AA) verdes; revisión visual 1440/390. |
| 2026-12-29 | F9 (local) | Bloque F9.1 de pulido: SEO y compartir (`Layout.astro` con canonical, `robots` index/noindex, `og:*`, Twitter card y `theme-color`; imagen OG 1200×630 en `public/og-image.png`; `site` en `astro.config.mjs` leído de `PUBLIC_APP_URL`/`.env` con fallback local; `src/pages/robots.txt.ts` enlazando `sitemap-index.xml` que ya genera Starlight; 404 con `noindex`); panel móvil de la píldora con foco inicial en el primer enlace, trampa de Tab entre panel y botón, `aria-current` en enlaces y retorno de foco con Escape; decisión de rendimiento: mantener Framer Motion + `client:load` en la navbar por petición de producto (coste acotado a su chunk, documentado en README); ROADMAP y README actualizados. | `pnpm format:check`, `check` (0 errores), `lint`, `test` (41 archivos, 331 tests), `build` (32 páginas + `sitemap-index.xml`, `sitemap-0.xml`, `robots.txt`) y `pnpm test:e2e` (24 tests) verdes; E2E nuevos `seo.spec.ts`, ampliado `pill-navbar.spec.ts` y axe ampliado a `/app/plantillas`. |
| 2026-12-29 | v1.1 local | **Plantillas propias en modo invitado** (primer avance de v1.1 local): dominio `CustomTemplate` + `customTemplateSchema` (categoría `personal`) y `findTemplateById`; `LocalState.templates` con migración compatible; `LocalStorageAdapter.listCustomTemplates/createCustomTemplate/deleteCustomTemplate` (id `custom_<hex>`, descripción por defecto, copia profunda, cuota atómica); store con `customTemplates`, `saveNodeAsTemplate` y `deleteCustomTemplate` y `createFromTemplate` resolviendo integradas + propias; UI: botón **Guardar plantilla** en el editor con `SaveTemplateDialog` validado (nombre ≤80 y descripción ≤200, `flushSave` previo), sección **Mis plantillas** en `/app/plantillas` con eliminar + confirmación y estado vacío, **Desde plantilla** en `CreateNodeSheet` incluye las propias, categoría Personal y copy en `src/i18n/es.ts`; docs `/docs/plantillas` y `/docs/editor` actualizadas. | `pnpm format:check`, `check`, `lint`, `test` (41 archivos, 331 tests; nuevos `storage/templates.test.ts` y store), `build` (32 páginas) y `pnpm test:e2e` (24 tests, nuevos `templates.spec.ts` ×2: flujo completo con recarga/uso/hoja/eliminación y validaciones) verdes; axe en `/app/plantillas`; revisión visual 1440 de editor, diálogo y galería. |
| 2026-12-29 | F9 (local) | **Navbar píldora sin React (rendimiento)**: reescrita en HTML/CSS + módulo TS ligero `src/lib/pill-navbar.ts` (sin `PillNavbar.tsx`; retirado `framer-motion` y React de la landing) con transiciones CSS y Web Animations; conserva plegado/expansión por ancho medido, asa `Explorar`, nodos y cables SVG, descripciones por enlace, sección activa con IntersectionObserver, modo compacto, foco atrapado en menú móvil, `prefers-reduced-motion` y detalle sin afectar el ancho intrínseco (`contain: inline-size`). JS inicial de la landing ~390 kB → ~28 kB sin comprimir. | `pnpm format:check`, `check`, `lint`, `test` (346 tests), `build` (32 páginas) y `pnpm test:e2e` (29 tests) verdes; revisión visual 1440/390. |
| 2026-12-29 | v1.1 local | **Tema claro/oscuro del workspace + Monaco**: tokens oscuros completos bajo `html[data-app-theme='dark']` (la landing y Starlight no se ven afectadas), preferencia `theme` (`light/dark/system`) en `WorkspaceSettings`, `src/lib/theme.ts`, script temprano en `AppLayout`, acciones `resolvedTheme`/`refreshTheme` en el store, toggle sol/luna en topbar y selector en Ajustes; ajustes de contraste AA en oscuro (botones primarios con `--nodi-brand-solid`, danger con `--nodi-on-solid`). Editor de código migrado de CodeMirror a **Monaco Editor 0.58** con carga diferida modular (solo XML/JSON/TS y features esenciales, sin workers css/html), workers locales y temas `nodi-light` (fondo `#FCFCFF`) / `nodi-dark` (`#12131D`) con colores de tipos de Nodi; retiradas dependencias de CodeMirror. | `pnpm format:check`, `check`, `lint`, `test` (346 tests), `build` y `pnpm test:e2e` (29 tests, incluidos `editor-power.spec.ts` y axe WCAG AA en modo oscuro) verdes; revisión visual de editor claro/oscuro, home, ajustes y plantillas. |
| 2026-12-29 | v1.1 local | **Vista Grafo del nodo**: dominio puro `src/domain/node/graph-layout.ts` (`layoutTreeGraph`, plegado, límite de nodos, previews y rutas legibles) con tests; `GraphView.tsx` SVG con plegado/desplegado por clic o teclado, selección con ruta/valor, arrastre del lienzo, zoom y ajustar vista; nodos internos plegados por defecto para lectura; cuarta pestaña en el editor, opción inicial en Ajustes y estilos claro/oscuro. | `pnpm format:check`, `check`, `lint`, `test` (346 tests) y `pnpm test:e2e` (29 tests) verdes; revisión visual del grafo en claro/oscuro y E2E `editor-power.spec.ts`. |
| 2026-12-29 | v1.1 local | **Bucles en flujos (`loop`)**: nuevo tipo de paso con esquema Zod (`items`, `itemName`, `indexName`, `steps`, `maxIterations`), ejecución en el motor isomorfo con ámbito `loop.*`, bucles anidados, traza por iteración, límites (`maxLoopIterations` 100 global y por paso, pasos contados), error `loop_limit`/`invalid_array`, validación de variables de bucle y pasos anidados, UI en `StepConfigFields`/`FlowEditor` (cuerpo indentado) y tests unitarios + E2E `loops.spec.ts`. | `pnpm format:check`, `check`, `lint`, `test` (346 tests) y `pnpm test:e2e` (29 tests) verdes. |
| 2026-12-29 | v1.1 local | **Pulido de plantillas propias**: `updateCustomTemplate` en storage y acciones `updateCustomTemplate`/`duplicateCustomTemplate` en el store, `EditTemplateDialog`, botones editar/duplicar en `TemplateGallery`, contador de plantillas propias en Ajustes y resumen de restauración; tests de storage/store y E2E de edición/duplicado. | `pnpm format:check`, `check`, `lint`, `test` (346 tests), `build` y `pnpm test:e2e` (29 tests) verdes; axe AA en claro y oscuro. |
| 2026-12-29 | F9 (local) | **Pulido final y README**: capturas reales en `docs/screenshots/` (landing, grafo, Monaco oscuro y plantillas) mostradas en el README; manifest instalable (`public/manifest.webmanifest`), iconos 192/512/apple-touch en `public/icons/` enlazados desde `Layout.astro` y `AppLayout.astro`; script `pnpm test:coverage` (dominio ~88,6 % statements / ~81,1 % branches); E2E de SEO valida manifest e iconos; README actualizado con capturas, stack real (Monaco/navbar vanilla), rendimiento y cobertura. | `pnpm format:check`, `check`, `lint`, `test` (346 tests), `test:coverage`, `build` (32 páginas) y `pnpm test:e2e` (29 tests) verdes. |
| 2026-12-30 | v1.1 local | **Bloque completo local**: i18n de errores de dominio/storage/flujos (`src/i18n/translate.ts` + integración en toasts/paneles/trazas); Nodos con multiselección, exportación/borrado en bloque, buscar/reemplazar global, exportar grafo SVG/PNG, validación JSON Schema y plantillas `.nodi-template` exportables/importables; versiones con etiquetas, comparación entre dos versiones y versiones automáticas al salir; flujos con vista Mapa y reproducción de traza; Playground con historial persistente, favoritos y repetir petición; exportación de API como servidor Node standalone sin dependencias; 4 GIF de producto en la home (`public/gifs`, `pnpm gifs:record`); axe ampliado a editor/Grafo/Historial/backup/isla (semántica de árbol/grafo y contrastes corregidos) y test de rendimiento con 4.000 registros; docs, README, CHANGELOG y ROADMAP actualizados. | `pnpm format:check`, `check`, `lint`, `test` (58 archivos, 424 tests), `test:coverage` (88,57 % statements / 79,85 % branches), `build` (32 páginas), `pnpm test:e2e` (52 tests) y `pnpm test:visual` (6 pruebas / 7 capturas) verdes. |
| 2026-12-29 | v1.1 local | **Prueba E2E de PokéAPI real y mini-API CRUD**: nuevo `tests/e2e/pokemon-crud.spec.ts` que verifica Playground contra PokéAPI (lista con params, árbol, guardar, extraer variable, especie y 404, truncado de respuesta grande y convertir en nodo) y genera una API CRUD local desde el nodo Pokemones probando persistencia, Probar con traza, GET lista/detalle, 400/404/405, POST 201, PUT 200, DELETE 204 y sandbox sin mutar el nodo. | `pnpm exec playwright test tests/e2e/pokemon-crud.spec.ts` (3 tests) y `format:check`/`check`/`lint` verdes. |
| 2026-12-29 | v1.1 local | **Mejoras de rendimiento, flujos, Playground y productividad**: paginación por bloques de 100 en Árbol/Tabla para nodos grandes; nuevos pasos `data.aggregate`, `transform.pick/omit/merge/jsonParse`, `text.case/replace/split/join` y plantilla de flujo de agregación; Playground con importación OpenAPI a peticiones, entornos Postman (secretos a sesión), extracción de variables por ruta JSON; paleta global con búsqueda de nodos/plantillas/peticiones/APIs, chuleta de atajos `?`, orden/filtro en Nodos, drag & drop de archivos para importar, acción **Deshacer** en la isla tras borrar nodos y fechas con locale del idioma activo; docs, README, CHANGELOG y ROADMAP actualizados. | `pnpm format:check`, `check`, `lint`, `test` (54 archivos, 412 tests), `test:coverage` (88,45 % statements / 79,52 % branches), `build` (32 páginas), `pnpm test:e2e` (43 tests) y `pnpm test:visual` (6 pruebas / 7 capturas) verdes. |
| 2026-12-29 | v1.1 local | **Isla dinámica expandible al hover**: al pasar el cursor o enfocar la isla se expande con animación (grid rows + min-width + radio + padding) mostrando etiqueta del tono y motivo/detalle (`ToastOptions.detail`, detalles en Playground, pruebas de endpoints y backups), pausa el cierre automático y la barra de progreso, se colapsa al salir y mantiene foco/teclado y `prefers-reduced-motion`; tests de componente y E2E de altura expandida, captura visual nueva `app-settings-island-expanded`, docs actualizadas. | `pnpm format:check`, `check`, `lint`, `test` (53 archivos, 399 tests), `pnpm test:e2e` (38 tests) y `pnpm test:visual` (6 pruebas / 7 capturas) verdes. |
| 2026-12-29 | v1.1 local | **Isla dinámica, backup, regresión visual y GIF**: máquina de estados pura `src/lib/island-machine.ts` (`idle → visible → leaving → idle`) y `ToastProvider` reescrito como isla flotante superior oculta por defecto (animación de entrada/salida, tonos, icono, barra de progreso, cierre manual, `prefers-reduced-motion`), con avisos también al terminar respuestas del Playground y pruebas de endpoints y al fallar el guardado del editor; recordatorio de backup con contador persistente (`changesSinceBackup`, umbral 10, posponer, fecha de último backup, migración compatible, estado en Ajustes y aviso en Inicio con exportación directa); regresión visual Playwright (`playwright.visual.config.ts`, `tests/visual/`, 6 capturas de referencia, scripts `test:visual`/`test:visual:update`) y GIF de demo (`scripts/record-demo.mjs` con Playwright + sharp, `docs/screenshots/demo.gif`, script `demo:gif`); tests de máquina de estados, recordatorio y E2E de isla/backup; docs y README actualizados. | `pnpm format:check`, `check`, `lint`, `test` (53 archivos, 398 tests), `test:coverage`, `build` (32 páginas), `pnpm test:e2e` (38 tests) y `pnpm test:visual` (6 capturas) verdes. |
| 2026-12-29 | v1.1 local | **Tanda completa de mejoras locales**: editor con búsqueda/reemplazo en Árbol y Tabla, pegar JSON/TOML/XML/CSV/TS desde diálogo, plegar/desplegar todo, comparación de versiones (diff por ruta) y confirmación al eliminar versiones, grafo con flechas, pinza táctil y volver a la raíz; Playground con carpetas agrupadas, importar/exportar colecciones Postman, mocks guardados y usables sin red, autocompletado de variables; APIs con plantillas de flujo, pasos `data.count`/`transform.find`/`transform.map`, cabeceras de respuesta por filas, comprobaciones de estado/texto en Probar, importar OpenAPI 3.x y exportar Postman 2.1; workspace bilingüe español/inglés con selector en Ajustes y cambio en caliente (`src/i18n/{es,en,index}.ts`, `language` en `WorkspaceSettings`); code-splitting de rutas con `React.lazy`/`Suspense`, avisos PWA de offline/actualización/instalación; Ajustes con desglose de almacenamiento por tipo, aviso >80 %, contador y borrado de historial de versiones; umbrales de cobertura en Vitest y `test:coverage` en CI; docs, README, CHANGELOG y ROADMAP actualizados. | `pnpm format:check`, `check`, `lint`, `test` (51 archivos, 386 tests), `test:coverage` (88,48 % statements / 79,34 % branches), `build` (32 páginas) y `pnpm test:e2e` (36 tests) verdes. |
| 2026-12-29 | v1.1 local | **Herramientas locales finales**: historial de versiones de nodos en `nodi:v1` (guardar/restaurar/eliminar, 20 por nodo, copia automática previa, UI en hoja Historial del editor, tests y E2E); Playground con **snippets cURL/fetch/JavaScript**, **importar cURL** (parser con tests), **copiar/descargar respuesta** y E2E; APIs con **exportar/importar backup JSON**, **exportar OpenAPI 3.0.3**, **historial de últimas 5 pruebas** por endpoint en memoria y E2E; **service worker** de producción para offline de `/app` (`public/sw.js`, registro solo en prod, verificado por E2E de SEO); docs y README actualizados. | `pnpm format:check`, `check`, `lint`, `test` (46 archivos, 360 tests), `test:coverage`, `build` (32 páginas) y `pnpm test:e2e` (32 tests) verdes. |
| 2026-12-30 | v1.1 local | **Home por audiencias y útiles nuevos**: sección «Para quién y para qué» con 6 perfiles y utilidades en la landing (copy y `HomeSections.astro`/`landing.css`), 4 plantillas integradas más (`inventario`, `clientes`, `presupuesto`, `tareas`; 10 en total), vista **Canvas** en flujos con arrastre de tarjetas y posiciones persistentes (`canvas-layout.ts` + `FlowCanvas.tsx`), y orden/duplicado de filas en Tabla. Docs y E2E actualizados. | `pnpm format:check`, `check`, `lint`, `test` (59 archivos, 428 tests), `build` (32 páginas), `pnpm test:e2e`, `pnpm test:visual` verdes. |
| 2026-12-30 | v1.1 local | **Rendimiento y SEO**: CSS dividido por capas (`global.css` solo tokens/fuentes/base; site/ui/app separados; CSS de Playground, APIs y Ajustes inyectado por ruta con `?url` + `ensureStylesheet`), CSS de Monaco fuera del HTML de `/app` (extraído a `public/monaco/` y cargado al abrir Código mediante plugin Vite que excluye sus imports CSS), fuentes WOFF2 con subconjunto latino (~107 kB vs ~180 kB) y precarga en Starlight, animaciones de la home en WebP animado (~235 kB vs ~436 kB GIF), canvas del hero pausado fuera de pantalla/pestaña oculta, `content-visibility` en secciones, importación de archivos con `node-io` diferido y fix de `MIN_SCALE` en la vista Grafo. SEO: JSON-LD `WebSite` + `SoftwareApplication` y `WebSite` + `Organization` en docs, títulos/descripciones nuevos, `og:image`/`twitter:image` en docs, sitemap con filtro (sin `/app`, `/producto` ni `/apis`), `noindex` en AppLayout y redirects, `robots.txt` con `Disallow: /app` y `/auth/`, `vercel.json` + `public/_headers` de caché y service worker `nodi-app-v2` con `/monaco/`. Docs, README, CHANGELOG y ROADMAP actualizados. | `pnpm format:check`, `check`, `lint`, `test` (59 archivos, 428 tests), `test:coverage` (88,88 % statements / 79,81 % branches), `build` (32 páginas), `pnpm test:e2e` (53 tests) y `pnpm test:visual` (6 pruebas / 7 capturas) verdes; landing 340 kB decodificados (~45 % menos), `/app` 959 kB decodificados con CSS inicial 86 kB (antes 267 kB) y `/docs` 311 kB. |
| 2027-01-01 | v1.1 local | **Arranque ligero + backup cifrado + SEO/seguridad + CI**: `LocalStorageAdapter` con proxy perezoso en `storage/instance.ts` y separación de `templates-schema.ts`/`settings-schema.ts` para sacar Zod del bundle inicial de `/app`; diccionario `app-es.ts` separado de `es.ts`, `en-app.ts` cargado con `import()` al cambiar idioma y `applyLanguage` asíncrono; overlays de `AppShell` (`CommandPalette`, `CreateNodeSheet`, `ShortcutsDialog`, `WorkspaceDialogs`) perezosos. Backup cifrado con PBKDF2-SHA256 + AES-GCM (`src/lib/backup-crypto.ts`) y diagnóstico exportable (`src/lib/diagnostics.ts`) integrados en Ajustes con E2E; canvas de flujos movible con flechas. Sitemap con `lastmod`, JSON-LD `TechArticle`/`BreadcrumbList` por página en docs, descripciones mejoradas, cabeceras de seguridad CSP/etc en `vercel.json`/`public/_headers`, service worker generado por `src/pages/sw.js.ts` con versión automática y `/monaco/`. Script `pnpm check:dist` con presupuestos y validaciones; CI añade `check:dist` y job E2E+axe (PokéAPI omitido en CI salvo `RUN_NETWORK_TESTS=1`); docs Starlight actualizadas. | `pnpm format:check`, `check`, `lint`, `test` (61 archivos, 432 tests), `test:coverage`, `build` (32 páginas), `pnpm check:dist`, `pnpm test:e2e` (54 tests) y `pnpm test:visual` verdes; JS inicial de `/app` 387 kB (~125 kB gzip, antes 803 kB/~248 kB), total decodificado inicial ~704 kB (antes 1.267 kB). |
| 2027-01-01 | v1.1 local | **Bloque A de producto local**: Tabla tipo hoja de cálculo (`src/domain/node/table.ts`: parser TSV/CSV con comillas, pegado con ampliación de filas/columnas y coerción de tipos, renombrar/mover columnas, relleno hacia abajo y serialización TSV; UI con diálogo Pegar/Copiar, edición de columnas, redimensionado, navegación con teclado, `⌘/Ctrl+D` y E2E). Runner local (`src/domain/runner/`: aserciones estado/contiene/jsonPath/cabecera, extracciones JSON y evaluación; peticiones del Playground con `tests`/`extracts` persistidos, ejecución por carpeta/todas con variables encadenadas y mocks, `RunnerReportDialog` compartido; endpoints con `tests` persistidos desde Probar y `runApiEndpoints` para ejecutar la API completa con informe). Integridad nodos↔APIs (`findNodeReferences`, aviso con endpoints afectados al borrar nodo). Extras: importación HAR en Playground (`parseHarRequests`), inferencia de JSON Schema desde nodo (`inferJsonSchema` + botón en el diálogo de validación) y bundles de selección `nodi-project-bundle` con export/import desde Ajustes (nodos referenciados por APIs incluidos, remapeo de nodeIds, ids/slugs/endpoints/templates sin colisiones). Docs Starlight, README, CHANGELOG y ROADMAP actualizados. | `pnpm format:check`, `check`, `lint`, `test` (68 archivos, 454 tests), `test:coverage` (89,3 % statements / 80,07 % branches), `build` (32 páginas), `pnpm check:dist`, `pnpm test:e2e` (58 tests) y `pnpm test:visual` verdes. |
| 2027-01-02 | release | **Bloque B · v1.0.0**: actualización a Astro 7.5.8, Starlight 0.43.4, `@astrojs/react` 7.1.13 y `sharp` 0.35.6; overrides `dompurify>=3.5.0` y `domutils>=4.1.0`; `vite.build.cssMinify: 'esbuild'` por compatibilidad con Tailwind 3; `astro dev --ignore-lock` en Playwright y scripts de grabación; menú móvil de docs adaptado a Starlight 0.43 (`.sl-menu-button`). `pnpm audit`: 30 avisos → **4 (1 low, 3 moderate; 0 críticos/altos)**. Generada baseline visual Linux con `.github/workflows/visual-baseline.yml` y añadido job `visual` a CI; versión `1.0.0` en `package.json`, `APP_VERSION`, README/CHANGELOG/ROADMAP/SECURITY y tag `v1.0.0`. | `pnpm format:check`, `check`, `lint`, `test` (68 archivos, 454 tests), `test:coverage` (89,3 % statements / 80,07 % branches), `build` (~2 s, 32 páginas), `pnpm check:dist`, `pnpm test:e2e` (58 tests), `pnpm test:visual` (darwin y Linux en CI) y tag `v1.0.0` publicados. |
| 2027-01-02 | v1.0.0+ | **Bloque C · deuda técnica post-1.0.0**: migración de Tailwind 3 + `@astrojs/tailwind` 5 a **Tailwind 4.3.5** con `@tailwindcss/vite` y `@theme` CSS-first en `global.css` (sin `tailwind.config.mjs`), eliminando el workaround `cssMinify: 'esbuild'` (minificación lightningcss de Vite 8). Overrides `css-what>=8.1.0`, `esbuild>=0.28.1` y `@astrojs/markdown-satteri>=0.5.1`; `pnpm audit` queda en **0 avisos** y sin warnings de peers. GitHub Actions actualizadas a checkout/setup-node/upload-artifact v7 y `pnpm/action-setup` v6. Docs y CHANGELOG actualizados (D-23). | `pnpm format:check`, `check`, `lint`, `test` (68 archivos, 454 tests), `test:coverage` (89,3 % statements / 80,07 % branches), `build` (32 páginas con lightningcss), `check:dist`, `pnpm audit` (0 avisos), `test:e2e` (58 tests), `test:visual` (6 pruebas / 8 capturas) y CI en `main` verdes. |
| 2027-01-02 | v1.0.0+ | **Recorrido interactivo por `/app` restaurado y ampliado**: se recupera AppTour (`#recorrido`) sobre el Bloque C (Tailwind 4 y auditoría 0 intactos) y se amplía con explicación detallada por apartado (para qué sirve, qué hace exactamente, casos de uso, pasos con resultado, preguntas frecuentes desplegables, conexiones con otros apartados, notas y resumen), barra de progreso con apartados visitados, paginador Anterior/Siguiente y glosario de 6 conceptos. Demos más completas: Inicio (selector de plantilla y recordatorio de backup de 10 cambios), Nodos (seleccionar visibles, importar simulado, borrar con Deshacer), Editor (nombre y formatos JSON/TOML/XML/CSV/TS sincronizados, aviso CSV, eliminar filas), Plantillas (búsqueda, duplicar/eliminar propias), Playground (variables `{{baseUrl}}`/`{{token}}`, guardar e historial clicable), APIs (reproducir traza y copiar URL local), Ajustes (formato/vista por defecto, reducir animaciones, resumen traducido y acciones de historial/borrado) y GitHub (rama, mensaje de commit, diff por archivo y conflicto remoto). Copy en `src/i18n/es.ts`, estilos en `landing.css`, accesible por teclado y `prefers-reduced-motion`; docs y CHANGELOG actualizados. | `pnpm format:check`, `check`, `lint`, `test` (68 archivos, 454 tests), `test:coverage` (89,3 % statements / 80,07 % branches), `build` (32 páginas), `check:dist`, `test:e2e` (60 tests con los 2 de `app-tour`) y `test:visual` (6 pruebas / 8 capturas) verdes; revisión responsive 1440/1024/768/390 sin overflow. |
| 2027-01-02 | v1.0.0+ | **Fix de diálogos centrados tras Tailwind 4**: el preflight de Tailwind 4 añade `margin: 0` global y dejaba los `<dialog>` nativos anclados arriba a la izquierda. Se añade `position: fixed; inset: 0; margin: auto` a `.ui-dialog` (`ui.css`), `.demo-dialog` (`hero.css`) y `.auth-dialog` (`site.css`); el drawer `.ui-sheet` conserva su anclaje lateral. Nuevo E2E `tests/e2e/dialogs.spec.ts` verifica que el diálogo de la app (Importar cURL), la demo de la home y el aviso de auth quedan centrados en el viewport. | `pnpm format:check`, `check`, `lint`, `test` (68 archivos, 454 tests), `test:coverage`, `build`, `check:dist`, `test:e2e` (61 tests), `test:visual` (6 pruebas / 8 capturas) y `pnpm audit` (0 avisos) verdes; CI en `main` verde. |
<!-- ejemplo de nueva entrada:
| 2026-12-29 | F0 | Tooling: scripts check/lint/test + ESLint/Prettier; lockfile versionado. | `pnpm check && pnpm lint && pnpm test && pnpm build` OK. |
-->

---

## 21. Instrucción de arranque para el agente

Al recibir una nueva sesión, responde primero con un plan breve y luego ejecuta:

```text
Eres el agente constructor de Nodi. Lee AGENTS.md completo, revisa git status,
git log --oneline -10 y la Bitácora (§20).

1. Dime en 5 líneas en qué fase estamos, qué quedó hecho y qué falta para cerrarla.
2. Toma la siguiente micro-tarea sin marcar de la primera fase incompleta (§16)
   y descríbela en 3–5 líneas (qué cambiarás, qué archivos tocarás y cómo lo verificarás).
3. Si no requiere una decisión abierta (§17), impleméntala directamente; si la requiere,
   usa el default activo y anótalo. Si el default no existe, pregunta antes de tocar código.
4. Al terminar: ejecuta las verificaciones de la Definición de Terminado (§18),
   marca los checkboxes, añade la entrada a la Bitácora, actualiza la versión/fecha
   del documento si cambió el plan y haz commit con Conventional Commits.
5. No avances a la siguiente micro-tarea sin cerrar y verificar la actual.
```

---

## Anexo A — Referentes de UX (inspiración, no copia)

| Producto | Qué mirar | Patrón útil para Nodi |
|---|---|---|
| [JSON Editor Online](https://jsoneditoronline.org) | Texto + árbol + tabla sincronizados, diff, reparar, schema, CSV ↔ JSON | Vistas del editor de nodo (§12.4). |
| [JSON Crack](https://jsoncrack.com) | Grafo de JSON/YAML/XML/CSV, exportar imagen, componente React embebible (Apache-2.0) | Vista grafo para v1.1 y export visual. |
| [Mockaroo](https://mockaroo.com) | Schema builder por filas, “derive from example”, plantillas guardadas, mock APIs | Plantillas y constructor de campos tipados. |
| [transform.tools](https://transform.tools) / [quicktype](https://quicktype.io) | Conversión entre formatos y generación de tipos | Cambio de formato y salida TS. |
| [Xano](https://www.xano.com) | Canvas + function stack + XanoScript sincronizados; CRUD generator; tareas cron | Constructor de APIs, tres vistas del flujo, generador CRUD. |
| [BuildShip](https://buildship.com) | Trigger REST que publica con un clic; DB incluida; nodos editables como código | “Publicar = URL inmediata” y bloques visuales. |
| [Postman Flows](https://www.postman.com/product/flows/) | Canvas de bloques, pasar datos entre pasos, ejecutar en local/nube | Traza y flujos (canvas en v1.1). |
| [Hoppscotch](https://hoppscotch.io) / [Bruno](https://www.usebruno.com) | Cliente REST en navegador, colecciones, entornos; Bruno guarda en Git (MIT) | Playground y peticiones como archivos versionables. |
| [Pages CMS](https://pagescms.org) / [Sveltia CMS](https://sveltiacms.app) / [Decap CMS](https://decapcms.org) | Formularios sobre archivos del repo; guardar = commit; OAuth/token; diff y preview | Integración GitHub y flujo de commit. |
| [Supabase Studio](https://supabase.com) | Table editor, RLS, APIs autogeneradas | Panel de nube y claridad de permisos. |
| [Directus](https://directus.com) | Flows (trigger + operaciones + cadena de datos), REST/GraphQL | Modelo de pasos encadenados. |
| [Baserow](https://baserow.io) / [NocoDB](https://nocodb.com) / [Retool](https://retool.com) | Grid editable, CRUD GUI sin SQL, API docs por tabla | CRUD visual y estados de tabla. |
| [Val Town](https://val.town) / [n8n](https://n8n.io) / [Pipedream](https://pipedream.com) | Guardar = publicado; cron legible; historial de ejecuciones | Automatizaciones v1.1 y logs. |

---

## Anexo B — Referencias visuales canónicas (tono actual)

> El usuario **aprobó el tono actual del hero** y pidió conservarlo. Esta sección transcribe los valores reales de `src/components/Home/Welcome.astro` y `src/layouts/Layout.astro` para que toda UI nueva (secciones del home, páginas públicas, app) herede la misma atmósfera. Antes de refactorizar estilos, guarda una captura del hero en 1440/1024/768/375 y compárala después; el resultado debe ser pixel-equivalente (los únicos cambios permitidos en F0 son fuentes reales y navegación de CTAs).

### B.1 Logo y lockup

- **Símbolo:** SVG 52×52 (`viewBox="0 0 52 52"`): rect superior `x=16,y=2,w=20,h=13,rx=3.5`; dos rects inferiores `x=2,y=24,w=18,h=12,rx=3` y `x=32,y=24,w=18,h=12,rx=3`; conectores en línea `stroke #0E0E0E` grosor 2.2–2.4 con `linecap=round`; dos círculos finales `r=3` en `(11,42)` y `(41,42)` color `#5B4FE8`. Todo `#0E0E0E` salvo los dos nodos morados.
- **Lockup:** símbolo 48px (sm 56px) + wordmark **“Nodi”** en Gilroy extrabold `text-4xl sm:text-5xl` `#09090B`, gap 16px, centrado encima del headline. No recolorear el logo ni cambiar el wordmark por una tipografía distinta.

### B.2 Fondo y blobs pastel

- Página `bg-white`; capa `fixed inset-0 z-0 overflow-hidden` con 3 blobs:
  - `.blob`: `position:absolute; border-radius:50%; filter: blur(80px); opacity:.55; animation: drift 18s ease-in-out infinite alternate`.
  - `blob-1`: 680×480 · `radial-gradient(circle, #C8B8F8 0%, #B8C8F8 100%)` · `top:-140px; left:-120px` · 20s.
  - `blob-2`: 560×420 · `radial-gradient(circle, #F8C8D8 0%, #F8D8C0 100%)` · `top:-80px; right:-100px` · 25s · delay -8s.
  - `blob-3`: 400×300 · `radial-gradient(circle, #C0D8F8 0%, #C8F0E8 100%)` · `bottom:-60px; left:30%` · 22s · delay -4s.
  - `drift`: `translate(0,0) scale(1)` → `translate(30px,20px) scale(1.06)`.
  - `<1280px` reduce tamaños; `<768px` `blur(65px)`, `opacity:.5` y blobs más pequeños/reubicados. Ningún fondo oscuro ni gradientes saturados en el home.

### B.3 Composición del hero

- `section` en grid: 1 columna en móvil, 3 columnas (`1fr` centro + dos laterales) desde `lg` (1024px), `min-h-screen`, `items-center`, `overflow-hidden`. Centro con `px-5 py-14`, `sm:px-10`, `lg:px-12 lg:py-0` y `z-20`.
- Laterales `.side`: `height:100vh; overflow:hidden`, visibles **solo ≥1024px**; en `<1024px` se ocultan y queda el centro (hoy sin tarjeta; añadir una tarjeta glass compacta debajo de CTAs como único añadido permitido). Fundido lateral hacia `#FAFAFA` con `linear-gradient` de 120px en el borde interior de cada side.
- Orden vertical del centro: lockup → headline → subcopy → acciones → hint (hint fuera del home en F0). Animaciones de entrada `fadeUp .7s` con delays `.12s` (headline), `.22s` (sub), `.32s` (acciones), `.42s` (hint).

### B.4 Canvas de red de nodos

- Dos `<canvas>` (izquierdo/derecho) detrás de las tarjetas; **7 nodos** con deriva muy lenta (`vx/vy ≈ ±0.00006`), radio 3–5.5px, halo pulsante y centro blanco; **8 aristas** curvas bezier `setLineDash([5,10])` con `lineDashOffset` animado, `strokeStyle rgba(91,79,232, alpha*0.22)`, `lineWidth 1.2`, curvatura sinusoidal ±20px.
- Se **desactiva** si `window.innerWidth < 1024` o `prefers-reduced-motion: reduce`. Mantener esa lógica en cualquier canvas nuevo (p. ej. demo).

### B.5 Tarjetas glass, chips y badges (lenguaje de datos)

- **`.node-card`:** `background: rgba(255,255,255,.82)`, borde `1px solid rgba(0,0,0,.08)`, radio 12px, padding `10px 13px`, sombra `0 4px 20px rgba(0,0,0,.07), 0 1px 4px rgba(0,0,0,.05)`, `backdrop-filter: blur(12px)`, `font-size:12px`, `min-width:130px`. Entrada `cardIn .6s` (delays .5–1s) y vaivén `floatY` ±8px 6–9s / `floatYr` ±5px 7–8s.
- **Cabecera de tarjeta:** tile 18×18 radio 5px con glifo (`{ }`, `[ ]`, `Aa`, `12`, `✓`, `OUT`) y título 12px/600 `#0E0E0E`. Fondos de tipo: `{ }` `#EEF0FF`/`#5B4FE8` · `[ ]` `#FFF3E8`/`#E8853A` · `Aa` `#E8FFF5`/`#2EBD7E` · `12` `#FFF8E8`/`#D97706` · `✓` `#F3E8FF`/`#8B5CF6` · `OUT` `#F0FFF8`/`#2EBD7E`.
- **Filas:** 11px `#888`, puerto 7px círculo con borde `rgba(0,0,0,.15)` (activo relleno `#5B4FE8`), valor en mono 10.5px `#5B4FE8` sobre `rgba(91,79,232,.08)`, radio 3px, padding `1px 5px`. Contenidos de ejemplo: `api_config` (`host: "api.dev"`, `port: 8443`, `ssl: true`), `endpoints` (`"/users"`, `"/posts"`), `base_url`, `Salida JSON` (claves moradas, strings verdes, números naranjas, booleanos violetas), `timeout` (`30000 ms`), `retry` (`enabled: true`).
- **`.float-chip`:** píldora glass (`rgba(255,255,255,.75)`, borde `rgba(0,0,0,.07)`, radio 99px, padding `5px 12px`, 11.5px/500 `#555`, blur 8px, sombra `0 2px 10px rgba(0,0,0,.06)`, punto de color 6px). Copy: “Validado ✓”, “3 campos · 0 errores”.
- **`.fmt-badge`:** glass radio 8px, padding `7px 12px`, mono 12px/600 `#0E0E0E`, punto 8px. Colores por formato: JSON `#F97316`, XML `#8B5CF6`, TOML `#2EBD7E`, CSV `#06B6D4` (TS usar `#5B4FE8`).

### B.6 Tipografía y tono de copy

- **Headline:** Instrument Serif 400 (nunca bold), `clamp(28px, 3.2vw, 42px)` (móvil `clamp(26px, 9vw, 36px)`), `line-height:1.25` (móvil 1.18), `letter-spacing:-0.5px`, `#0E0E0E`; la parte acentuada va en `<em>` itálica `#5B4FE8`. Estructura de dos líneas: “Edita estructuras / *sin escribir* código”.
- **Subcopy:** 13px (12px móvil), `font-weight:200`, itálica, `#666`, `line-height:1.55`, `max-width:320px`, centrada.
- **UI:** Gilroy; código y valores en monoespaciada (JetBrains Mono). **Kbd:** 11px mono, `rgba(0,0,0,.06)` de fondo, borde `rgba(0,0,0,.09)`, radio 4px, texto `#888`.
- **Registro:** español cercano, frases cortas, tuteo/imperativo, sin exclamaciones ni jerga innecesaria; ejemplos concretos y verificables; acentos en cursiva morada; iconos funcionales con moderación (`↗`, `✓`), sin emojis decorativos.

### B.7 Botones y enlaces

- Forma píldora `border-radius:999px`, padding `13px 22px` (primario `26px` horizontal), 14.5px/500, gap 8px, icono GitHub 15px. Transición `.22s cubic-bezier(.22,.68,0,1.2)` en transform, sombra, fondo, borde y color.
- **Primario:** fondo marca (`#5B4FE8`; el código actual usa `#5b3fe8`, unificar al token sin cambiar brillo), texto `#EEE`, glow `0 4px 20px rgba(91,79,232,.35), 0 1px 3px rgba(91,79,232,.2)`. Hover: `#6B5FF8`, `translateY(-2px) scale(1.03)`, glow `0 8px 30px rgba(91,79,232,.45)`. Activo: `scale(.97)`.
- **Secundario GitHub:** fondo `#1C1C1E`, texto `#fff`, borde `#1C1C1E`, sombra `0 4px 16px rgba(0,0,0,.22)`. Hover: `#2C2C2E`, `translateY(-2px) scale(1.03)`, sombra `0 8px 24px rgba(0,0,0,.3)`.
- En móvil (`<768px`) ambos CTAs full-width y 44px de alto. Enlaces de texto: morado `#5B4FE8`, subrayado solo en hover/focus.

### B.8 Movimiento

- Easing de marca en todo: `cubic-bezier(0.22, 0.68, 0, 1.2)`.
- `fadeUp` `.7s` (translateY 18px → 0), `cardIn` `.6s` (translateY 12px scale .95 → 1), `drift` 18–25s, `floatY` 6–9s ±8px, `floatYr` 7–8s ±5px, `pulse-ring` para foco/estados activos.
- Duraciones: 120 ms hover/click · 180–220 ms botones/toggles · 240–360 ms paneles/modales · 500–700 ms entradas. `prefers-reduced-motion: reduce` desactiva canvas, flotaciones y entradas con desplazamiento (dejar solo opacidad o nada).

### B.9 App: extensión serena del mismo tono

- Fondo `#FAFAFA`, superficie `#FFFFFF`, borde `rgba(0,0,0,.08)`, tinta `#0E0E0E`, secundario `#666`; marca `#5B4FE8`/`#EEF0FF`/`#6B5FF8`; semánticos `#2EBD7E`/`#D97706`/`#DC2626`; panel de código `#0E0E0E` con texto claro y mono JetBrains.
- Mismos radios (8 controles, 12 tarjetas, 999 píldoras) y sombras suaves tipo hero (nunca sombras duras). Glass (`backdrop-filter`) solo en elementos flotantes sobre blobs (header, drawers, toasts); el resto son superficies blancas limpias con borde sutil.
- Foco visible: anillo `0 0 0 3px rgba(91,79,232,.28)`; targets ≥32px (44px en móvil para acciones primarias). El morado es acento (acciones, selección, foco, chips), nunca fondo dominante de una página completa.
- Los tipos de dato conservan los colores del hero (clave `#5B4FE8`, string `#2EBD7E`, número `#E8853A`, booleano `#8B5CF6`, null `#9CA3AF`, objeto `#06B6D4`), de modo que el editor se siente como el “Salida JSON” del hero hecho real.

### B.10 Continuidad: hacer y no hacer

- ✅ **Hacer:** reutilizar blobs, glass cards, badges de formato y canvas (con opacidad reducida en secciones largas); mantener lockup, headline de dos líneas y orden de CTAs; añadir secciones nuevas en el mismo lenguaje; usar los mismos tokens y easing; guardar capturas de referencia en `docs/design/` si se incorporan.
- ❌ **No hacer:** cambiar fuentes ni cargar DM Sans; sustituir Instrument Serif por sans; introducir neón, gradientes fuertes, sombras duras, bordes gruesos, ilustraciones stock o emojis decorativos; llenar un viewport de texto; tema oscuro en el home; romper el orden logo → headline → subcopy → CTAs; eliminar blobs o canvas del hero; rediseñar el hero en F0.
- **Verificación visual:** revisar 375, 768, 1024 y 1440 px; comprobar `prefers-reduced-motion`, foco por teclado, ausencia de layout shift al cargar fuentes y contraste AA.

---

*Fin de `AGENTS.md` v1.1 — mantener vivo este documento: si algo del proyecto no está aquí, no existe para el agente.*
