# Nodi

> **Edita estructuras sin escribir código. Y cuando quieras, escribe el código.**

[![Open source](https://img.shields.io/badge/open%20source-MIT-5B4FE8?style=flat-square)](#licencia)
[![Astro](https://img.shields.io/badge/Astro-7-0E0E0E?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![Versión](https://img.shields.io/badge/versi%C3%B3n-1.0.0-5B4FE8?style=flat-square)](https://github.com/daviardev/nodi/releases/tag/v1.0.0)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-2EBD7E?style=flat-square)](https://github.com/daviardev/nodi/issues)

**Nodi** es un workspace visual de datos y APIs para personas que no quieren (o no saben) escribir código, sin renunciar al código cuando lo necesitan.

Crea y edita *nodos* (documentos de datos con forma de árbol) por clave y valor, expórtalos e impórtalos en **JSON, TOML, XML, CSV y TS**, pruébalos con APIs reales y conviértelos en una **API propia** con CRUD sobre tus nodos, flujos visuales y una URL pública. Todo funciona en local sin cuenta; cuando conectas **GitHub** se suman la nube (**Supabase**), la sincronización de repositorios y la publicación.

Proyecto **open source** y self-hosteable: puedes clonarlo, usarlo en invitado sin configurar nada y desplegar tu propia instancia.

> **Versión actual:** `1.0.0` (2027-01-02), primera release estable del modo invitado/local. **Estado:** F0–F3 completadas, F6 y F7 completas en su parte local/invitado y F9 local completada. Por decisión del proyecto (D-21) se completó primero la experiencia local/invitado antes de conectar GitHub, Supabase y el servidor. El repositorio incluye la landing completa (con una sección sobre tipos de usuarios y casos de uso, un **recorrido interactivo por cada apartado de `/app`** con explicación detallada, casos de uso, pasos con resultado, FAQ, glosario, progreso, conexiones entre secciones y demos jugables ampliadas, y demo en vivo) y navbar píldora animada estilo isla dinámica (HTML/CSS/TS ligero, sin React en la landing) que se expande al hover con nodos y descripciones de cada sección, páginas públicas y legales con SEO/Open Graph/sitemap, documentación en `/docs` (Astro Starlight, 15 páginas con portada splash, tema claro/oscuro y navegación mejorada), workspace invitado en `/app` con **tema claro/oscuro** y **Ajustes** completos (preferencias, backup/restauración, **backup cifrado con contraseña**, **diagnóstico exportable**, gestión de datos, cuenta y APIs locales), dashboard, CRUD de nodos, 10 plantillas integradas + **plantillas propias** (crear, editar, duplicar, usar y eliminar), editor **Árbol · Tabla tipo hoja de cálculo (pegar TSV/CSV, columnas editables/redimensionables, orden, duplicado y relleno) · Código (Monaco) · Grafo** con undo/redo/autosave, búsqueda/reemplazo, pegar contenido, plegar/desplegar, historial de versiones con comparación de cambios e import/export en 5 formatos, Playground de APIs local (variables con autocompletado, carpetas, importar/exportar colecciones Postman/OpenAPI/**HAR**, mocks, **runner de colección con aserciones y extracciones encadenadas**, respuesta → nodo y ejecución en sandbox de tus APIs locales desde `/api/d/<slug>/...`) y constructor de APIs local con flujos visuales, **bucles `loop`**, pasos `data.count`/`transform.find`/`transform.map`, plantillas de flujo, comprobaciones de respuesta, generador CRUD, importar/exportar OpenAPI y Postman, prueba con traza, **runner de API completa con aserciones guardadas**, avisos de **integridad nodos↔APIs** y accesibilidad axe AA. El workspace admite **español/inglés**, tema claro/oscuro, una **isla dinámica flotante** que sustituye a las notificaciones para estados de guardado, errores y fin de procesos (con acciones como **Deshacer** al borrar), **recordatorio de backup** tras 10 cambios, code-splitting por rutas, paginación de nodos grandes, paleta global con búsqueda de nodos/plantillas/peticiones/APIs, atajos `?`, drag & drop para importar y avisos PWA (offline, actualización e instalación); todo con E2E, regresión visual con Playwright, animaciones WebP en la home y GIF de demo. Quedan pendientes de las fases con backend (F4/F5/F8 y automatizaciones v1.1), aparcadas por D-21. La construcción avanza por fases según la [hoja de ruta](#hoja-de-ruta); el detalle operativo y los criterios de terminado viven en [`AGENTS.md`](./AGENTS.md).

## Capturas

![Demo de Nodi: landing, editor, grafo, código, playground, APIs y ajustes](docs/screenshots/demo.gif)

| Landing | Editor · Grafo |
|---|---|
| ![Landing de Nodi](docs/screenshots/landing.jpg) | ![Vista Grafo del editor de nodos](docs/screenshots/grafo-claro.jpg) |
| **Editor · Código (Monaco, tema oscuro)** | **Plantillas** |
| ![Editor de código Monaco en tema oscuro](docs/screenshots/monaco-oscuro.jpg) | ![Galería de plantillas](docs/screenshots/plantillas.jpg) |

## Tabla de contenidos

- [Capturas](#capturas)
- [Qué puedes hacer con Nodi](#qué-puedes-hacer-con-nodi)
- [Dos modos de uso](#dos-modos-de-uso)
- [Stack](#stack)
- [Empezar en local](#empezar-en-local)
- [Variables de entorno](#variables-de-entorno)
- [Self-hosting](#self-hosting)
- [Rendimiento](#rendimiento)
- [Arquitectura](#arquitectura)
- [Hoja de ruta](#hoja-de-ruta)
- [Documentación](#documentación)
- [Contribuir](#contribuir)
- [Seguridad](#seguridad)
- [Licencia](#licencia)

## Qué puedes hacer con Nodi

| Área | Qué hace | Fase |
|---|---|---|
| **Editor de nodos** | CRUD de campos, anidar objetos y arreglos, reordenar con drag & drop, duplicar, colapsar, undo/redo, autosave y validación por tipo. Vistas **Árbol · Tabla · Código (Monaco con tema de marca)** y **Grafo** (nodos conectados plegables con zoom/arrastre, pinza táctil, flechas, volver a la raíz y **exportar SVG/PNG**) siempre sincronizadas. **Buscar y reemplazar** en Árbol/Tabla, **pegar contenido** en el formato activo, **paginación por bloques de 100** para nodos grandes, **validación con JSON Schema** e **historial de versiones local** (etiquetas, versiones automáticas opcionales, restaurar, eliminar con confirmación, comparar versión vs actual o **dos versiones entre sí**, hasta 20 por nodo). | F2/F3 + v1.1 local |
| **5 formatos** | Exportar, importar y cambiar entre JSON, TOML, XML, CSV y TS con avisos cuando el formato no puede representar el árbol (nunca se borran datos para “cuadrar”). | F1/F3 |
| **Plantillas** | Galería integrada de 10 plantillas (`api_config`, `usuarios`, `producto`, `settings`, `tipos_pedido`, `pedidos`, `inventario`, `clientes`, `presupuesto`, `tareas`) y **plantillas propias** guardadas desde tus nodos en `nodi:v1` (crear, editar nombre/descripción, duplicar, reutilizar desde la galería o la hoja de creación, eliminar y **exportar/importar individualmente en JSON**). | F1/F3 + v1.1 local |
| **Modo invitado** | Todo se guarda en `localStorage` (límite 5 MB) con medidor de uso, recuperación de estado corrupto y backup descargable. Sin cuenta. Incluye manifest e iconos instalables y service worker offline para `/app` en producción. | F2/F9 |
| **Ajustes** | Preferencias del workspace (formato por defecto, vista inicial del editor, **tema claro/oscuro/sistema**, **idioma español/inglés**, reducir animaciones), almacenamiento local con métricas, aviso de uso >80 %, **desglose por tipo**, **estado del último backup**, **recordatorio de backup cada 10 cambios**, **exportar/restaurar backup**, **backup cifrado AES-GCM con contraseña**, **diagnóstico exportable sin datos sensibles**, **exportar/importar selección de proyecto**, borrado por ámbitos (incluido historial de versiones), copia de recuperación, estado de cuenta/sincronización y resumen de APIs locales/credenciales. | F9 |
| **Isla dinámica** | Máquina de estados (`idle → visible → leaving → idle`) en la parte superior del workspace que sustituye a las notificaciones: guardado, errores, avisos y fin de procesos (respuesta del Playground, prueba de endpoint, exportaciones…) aparecen solo cuando hace falta, con animaciones suaves, barra de progreso y cierre manual; oculta por defecto. Al pasar el cursor o enfocar se **expande** con una animación tipo isla dinámica mostrando el motivo/detalle y pausa el cierre automático. Incluye acciones rápidas como **Deshacer** tras eliminar un nodo. | F9 |
| **Productividad** | Paleta global (`⌘K`) con búsqueda de nodos, plantillas, peticiones y APIs además de acciones; chuleta de atajos con `?`; orden, filtro, **multiselección con exportación/borrado en bloque** y **buscar/reemplazar en todos los nodos**; drag & drop de archivos JSON/TOML/XML/CSV/TS para importar; errores de dominio traducidos y fechas localizadas según el idioma activo. | F9 |
| **Cuenta + nube** | Login solo con GitHub vía Supabase Auth, nodos en Supabase con RLS y migración de tus nodos locales a la nube. | F4 |
| **GitHub** | Explorar repos, ramas y archivos; abrir un archivo como nodo, vincularlo, editar, ver el diff, commit y push a la rama elegida. | F5 |
| **Playground** | Peticiones REST con método, URL, params, headers, body, auth y variables `{{var}}` con autocompletado; respuesta con estado, tiempo y tamaño; guardar peticiones **en carpetas**, **importar/exportar colecciones Postman** e **importar OpenAPI 3.x como peticiones**, **importar entornos de Postman**, **extraer variables** de la respuesta con ruta JSON para encadenar peticiones, **mocks** para probar sin red, **historial persistente con favoritos y repetir petición**; proxy para CORS; **respuesta → nodo**; snippets **cURL/fetch/JavaScript**, **importar cURL**, copiar/descargar respuesta y pestaña **APIs** para ejecutar tus APIs locales desde `/api/d/<slug>/...` con traza en sandbox. | F6/F7 |
| **Constructor de APIs** | Diseña APIs con endpoints `GET/POST/PUT/PATCH/DELETE`, CRUD sobre nodos, llamadas HTTP a APIs externas o de Nodi, transformaciones (`set/filter/sort/find/map/pick/omit/merge/jsonParse`), texto (`text.case/replace/split/join`), agregados (`data.count/aggregate`), condición `if/else`, **bucles `loop` por elemento** y respuesta. Generador de CRUD desde un nodo, **plantillas de flujo**, cabeceras de respuesta por filas, **comprobaciones de respuesta**, **mapa visual del flujo y canvas libre con tarjetas arrastrables**, **reproducción de la traza paso a paso** y pruebas en local o servidor. En invitado: `/app/apis` con editor de flujos, historial de últimas 5 ejecuciones, **Probar en Playground**, **exportar/importar API en JSON u OpenAPI 3.x**, **exportar OpenAPI 3.0.3**, **Postman 2.1** y **servidor Node standalone sin dependencias**. | F7 |
| **Publicar APIs** | URL pública `/api/d/<apiSlug>/<ruta>`, API keys, CORS, rate limit (60 req/min por defecto), logs de 14 días sin cuerpos, secretos cifrados y protección SSRF. | F8 |
| **Conectar APIs** | Un paso `http.request` puede llamar a una API externa con secreto o a otro endpoint publicado de Nodi. | F7/F8 |
| **Automatizaciones** | Tareas por cron: empujar un nodo a GitHub, traer un archivo, ejecutar una petición o un endpoint. | v1.1 |

## Dos modos de uso

| | **Invitado** | **Conectado** |
|---|---|---|
| **Cómo entra** | “Crear nuevo nodo”, sin cuenta | “Continúa con GitHub” |
| **Dónde guarda** | `localStorage` de este navegador (5 MB) | Supabase (y tu navegador como caché) |
| **Editor y formatos** | Sí | Sí |
| **Playground** | Petición directa desde el navegador | Directo o vía proxy de Nodi para saltar CORS |
| **APIs** | Diseñar y **probar en local** (sandbox en memoria) | Probar también en servidor y **publicar** con URL |
| **GitHub** | No | Repos, archivos, diff, commit y push |
| **Backup** | Exportar/importar archivos | Nube + GitHub |

- Supabase Auth usa **solo** el proveedor GitHub (sin email/contraseña). El registro ocurre en el primer login.
- Los nodos de invitado se pueden migrar a la nube al conectar GitHub, sin borrar el respaldo local hasta que lo confirmes.
- El invitado siempre ve un aviso claro: su trabajo solo vive en ese navegador.
- **Privacidad primero:** la instancia funciona sin variables de Supabase (modo invitado). No hay telemetría obligatoria.

## Stack

| Capa | Tecnología | Estado |
|---|---|---|
| Framework | [Astro 7](https://astro.build) (landing estática + rutas API + isla SPA para `/app`) | En uso |
| Estilos | [Tailwind CSS 4](https://tailwindcss.com) (`@tailwindcss/vite` + `@theme`) + tokens CSS propios | En uso |
| Lenguaje | TypeScript estricto, alias `@/*` | En uso |
| UI de la app | React 19 + `@astrojs/react`, Zustand, React Router, lucide-react, clsx | En uso (F2) |
| Navbar landing | HTML + CSS + módulo TypeScript ligero (`src/lib/pill-navbar.ts`) con transiciones CSS y Web Animations; sin React ni Framer Motion en la landing | En uso (F9) |
| Validación | Zod | En uso (F1) |
| Formatos | JSON nativo, `smol-toml`, `fast-xml-parser`, `papaparse`, parser/emisor TS propio | En uso (F1) |
| Editor de código | Monaco Editor 0.58 (carga diferida, workers locales, temas claro/oscuro de marca) | En uso (F3/v1.1) |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` | En uso (F3) |
| Auth + base de datos | Supabase (Postgres + Auth GitHub + RLS) con `@supabase/ssr` | Planificado (F4) |
| Hosting | Vercel con `@astrojs/vercel` | Planificado (F4) |
| Docs públicas | Astro Starlight 0.43 en `/docs` (tema claro/oscuro de marca, portada splash, header/sidebar propios, búsqueda Pagefind) | En uso (F9) |
| Tests | Vitest + Testing Library + Playwright + `@axe-core/playwright` | En uso (F0–F9) |
| Lint y formato | ESLint 10 + `eslint-plugin-astro` + `typescript-eslint`; Prettier + `prettier-plugin-astro` | En uso (F0) |

**Requisitos:** Node 22 LTS y pnpm 9+ (para desarrollo). Para los E2E: `pnpm exec playwright install chromium`. Para el modo conectado/self-hosting: cuenta de [Supabase](https://supabase.com) y una OAuth App de GitHub.

## Empezar en local

```bash
git clone https://github.com/daviardev/nodi.git
cd nodi
pnpm install
pnpm dev
```

Abre <http://localhost:4321>. No necesitas `.env` ni ningún servicio externo para ver la landing y trabajar en el modo invitado.

### Scripts

| Comando | Qué hace | Disponible |
|---|---|---|
| `pnpm dev` | Servidor de desarrollo de Astro en `http://localhost:4321` | Sí |
| `pnpm build` | Build de producción en `dist/` | Sí |
| `pnpm preview` | Sirve el build de producción en local | Sí |
| `pnpm check` | Comprobación de tipos (`astro check`) | Sí |
| `pnpm lint` / `pnpm format` | ESLint / Prettier (formatea el código) | Sí |
| `pnpm format:check` | Comprueba el formato sin modificar archivos | Sí |
| `pnpm test` / `pnpm test:watch` | Tests unitarios con Vitest | Sí |
| `pnpm test:coverage` | Cobertura de `src/domain/**` con umbrales en CI (actual: ~89,3 % statements / ~80,1 % branches) | Sí |
| `pnpm test:e2e` | Tests end-to-end con Playwright (requiere `pnpm exec playwright install chromium`): **58 pruebas** de editor (incluida Tabla tipo hoja de cálculo y JSON Schema inferido), Playground (incluidos runner con aserciones/variables encadenadas y HAR), APIs locales (incluido runner de API e integridad), públicas/docs, ajustes (backup cifrado, diagnóstico y selección de proyecto), docs UI/UX, navbar píldora, plantillas propias, grafo, tema oscuro, bucles, canvas con teclado, historial de versiones, snippets/cURL, export/OpenAPI, isla dinámica, backup, productividad, rendimiento, multiselección, plantillas portables, versiones automáticas, historial persistente, SEO y accesibilidad; incluye una prueba real con PokéAPI (se omite en CI salvo `RUN_NETWORK_TESTS=1`) y una mini-API CRUD local completa. CI ejecuta E2E + axe en un job aparte | Sí (F9 local) |
| `pnpm check:dist` | Comprueba presupuestos de tamaño (gzip de JS/CSS inicial, fuentes, animaciones), ausencia de CSS de Monaco/Zod en el arranque de `/app`, sitemap filtrado con `lastmod`, robots, JSON-LD, service worker versionado y cabeceras de seguridad | Sí |
| `pnpm test:visual` / `pnpm test:visual:update` | Regresión visual con Playwright (`tests/visual/`): 6 pruebas y 8 capturas (landing escritorio/móvil, inicio, editor Árbol/Grafo, ajustes e isla dinámica plegada y expandida). Las capturas de referencia se guardan por plataforma (`*-chromium-<os>.png`: macOS y Linux); usa `:update` tras cambios visuales intencionados y regenera la baseline Linux con el workflow manual `visual-baseline.yml` | Sí |
| `pnpm demo:gif` | Regenera `docs/screenshots/demo.gif` recorriendo la landing y el workspace con Playwright + sharp | Sí |
| `pnpm gifs:record` | Regenera las animaciones WebP de la home (`public/gifs/demo-{editor,playground,apis,templates}.webp`) | Sí |
| `pnpm supabase:start` / `pnpm supabase:reset` | Supabase local + migraciones | F4 |

> F0–F3, F6 local, F7 local y F9 local están completas: tooling, tests unitarios/de componentes/E2E, CI, dominio, codecs, persistencia local, workspace invitado, editor de nodos, Playground, constructor de APIs, landing, páginas públicas y docs ya funcionan. Los scripts de Supabase se añadirán en F4.

## Variables de entorno

Copia `.env.example` a `.env` y completa solo lo que necesites. **Todas las variables de Supabase son opcionales para el modo invitado**: sin ellas la app compila y funciona en local; las funciones que dependen de la nube muestran un aviso de “instancia no configurada”.

| Variable | Ámbito | Uso |
|---|---|---|
| `PUBLIC_APP_URL` | Público | URL base (`http://localhost:4321` en desarrollo; tu dominio en producción) para redirects OAuth, enlaces, canonical, Open Graph, `robots.txt` y sitemap. |
| `PUBLIC_SUPABASE_URL` | Público | URL del proyecto Supabase. |
| `PUBLIC_SUPABASE_ANON_KEY` | Público | Anon/publishable key (protegida por RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | **Servidor** | Solo en `src/lib/supabase/admin.ts`; runtime público, migraciones y tareas admin. |
| `GITHUB_TOKEN_ENCRYPTION_KEY` | **Servidor** | Clave base64 de 32 bytes para cifrar tokens de GitHub (AES-256-GCM). |
| `SECRETS_ENCRYPTION_KEY` | **Servidor** (opcional) | Clave para secretos de API; si falta se usa `GITHUB_TOKEN_ENCRYPTION_KEY`. |
| `CRON_SECRET` | **Servidor** | Header `Authorization: Bearer <CRON_SECRET>` en `/api/cron/tick` (v1.1). |
| `PROXY_RATE_LIMIT_PER_MIN` | **Servidor** (opcional) | Límite por usuario en `/api/proxy` (por defecto 60). |

- Nunca prefijes con `PUBLIC_` nada secreto: Astro lo expone al cliente.
- `.env`, `.env.local`, `.env.*.local` y `.env.production` están ignorados; `.env.example` sí se versiona.
- La guía completa para obtener cada valor (Supabase, OAuth App de GitHub, clave de cifrado) está en [`/docs/self-hosting/`](https://github.com/daviardev/nodi/blob/main/src/content/docs/docs/self-hosting.md) y `.env.example` incluye valores de ejemplo y cómo generar la clave de cifrado.

## Self-hosting

Nodi está pensado para ser tuyo. La guía paso a paso está en `/docs/self-hosting/` (y en [`src/content/docs/docs/self-hosting.md`](./src/content/docs/docs/self-hosting.md)); el resumen del despliegue es:

1. **Fork** del repositorio e impórtalo en [Vercel](https://vercel.com).
2. Crea un proyecto en **Supabase** y aplica las migraciones de `supabase/migrations/`.
3. Crea una **OAuth App de GitHub** con callback `https://<tu-dominio>/auth/callback` y scope `repo`; configura el proveedor GitHub en Supabase Auth.
4. Define las variables de entorno de la tabla anterior en Vercel (y en local para desarrollo). `vercel.json` ya incluye las cabeceras de caché de assets; en otros hostings puedes usar `public/_headers`.
5. Despliega. La landing se sirve estática y `/app` funciona como SPA; el runtime público de APIs vive en `/api/d/*`.

Mientras no configures Supabase, la instancia funciona solo en modo invitado. No hay funciones de pago ni telemetría obligatoria.

## Rendimiento

Medido sobre `pnpm build` (32 páginas, build 100 % estático). Tamaños sin comprimir de los assets iniciales (los valores entre paréntesis son gzip aproximado):

| Zona | JS inicial | CSS | Notas |
|---|---|---|---|
| Landing `/` | ~28 kB (~10 kB gzip): `page` + navbar vanilla + hero + secciones | ~88 kB (~18 kB gzip): solo tokens/base, chrome del sitio, hero y secciones | Sin React ni CSS de la app. Las fuentes WOFF2 con subconjunto latino suman ~107 kB totales y se precargan; las animaciones son WebP animado (~235 kB totales, carga diferida; ~119 kB al inicio). Los codecs reales de la demo en vivo (~135 kB) se cargan con `import()` **solo al interactuar**. |
| App `/app` | ~391 kB (~129 kB gzip) en 27 chunks iniciales (React 19, router, Zustand y shell; **sin Zod, sin diccionario público ni inglés en el arranque**) | ~89 kB (~17 kB gzip): tokens/base, UI y estilos de la app | El adaptador local con Zod se carga con `import()` al iniciar el almacenamiento; `en-app` se carga solo al cambiar a inglés; `CommandPalette`, `CreateNodeSheet`, `ShortcutsDialog` y `WorkspaceDialogs` van en chunks perezosos. **Monaco** se carga con `import()` **solo al abrir la vista Código** (entrada modular XML/JSON/TS; sin workers css/html) y su CSS (`public/monaco/editor.main.css`, 191 kB / 28 kB gzip + fuente codicon 151 kB) se inyecta al usarlo, fuera del HTML inicial. Los CSS de Playground (20 kB), APIs (23 kB) y Ajustes (10 kB) se inyectan al visitar cada ruta con `?url`. La vista Grafo es SVG propio sin dependencias. Total decodificado inicial ~700 kB (antes 1.267 kB). |
| Docs `/docs` | ~33 kB (~10 kB gzip) de Starlight + Pagefind UI (~95 kB / 28 kB gzip) en `requestIdleCallback` | ~92 kB (~17 kB gzip) de Starlight + tokens | Fuentes WOFF2 precargadas; búsqueda estática generada en build. |

Reglas de mantenimiento: la landing no importa React ni el bundle de la app (navbar propia en `src/lib/pill-navbar.ts` + CSS/WAAPI); los codecs de la demo y Monaco se mantienen en carga diferida; el canvas del hero se pausa fuera de pantalla o con la pestaña oculta y las secciones bajo el hero usan `content-visibility: auto`; `prefers-reduced-motion` desactiva animaciones y blobs; las rutas `/app` se sirven con HTML estático + isla React (sin SSR mientras no se active F4). El CSS de la landing y el de la app están separados (`global.css` solo contiene tokens, fuentes y base). `vercel.json` y `public/_headers` definen **cabeceras de seguridad** (CSP compatible con Astro, Starlight, Pagefind, Monaco y Playground, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`), caché inmutable para `/_astro/*` y caché larga para fuentes, Monaco y animaciones, con `no-cache` para `sw.js`. El service worker (`src/pages/sw.js.ts`) se genera en cada build con una versión de caché automática (`nodi-app-<timestamp>`) y cachea `/monaco/` para uso offline. `pnpm check:dist` valida los presupuestos tras `pnpm build` (también en CI, junto con jobs de E2E + axe y regresión visual Linux). Auditoría tras Astro 7 + sharp 0.35 + Tailwind 4 y overrides (`dompurify`, `domutils`, `css-what`, `esbuild`, `@astrojs/markdown-satteri`): **0 avisos** en `pnpm audit`.

SEO: `Layout.astro` genera canonical, Open Graph/Twitter (imagen `public/og-image.png` 1200×630 con tipo y dimensiones), `theme-color`, `sitemap` y datos estructurados JSON-LD (`WebSite` + `SoftwareApplication`, con `license`, `offers` gratuito y `featureList`); las docs añaden `og:image`/`twitter:image`, precarga de fuentes, JSON-LD `WebSite` + `Organization` y, por página, `TechArticle` + `BreadcrumbList` (en `DocsPageTitle.astro`). El sitemap (generado con `PUBLIC_APP_URL` como dominio) incluye `lastmod`, excluye `/app`, `/producto` y `/apis`; el workspace y las páginas de redirección llevan `noindex, nofollow`, `robots.txt` bloquea `/app` y `/auth/` y enlaza el sitemap, y los títulos/descripciones son únicos y orientados a búsqueda.

## Arquitectura

Principios que guían el código (detalle completo en [`AGENTS.md`](./AGENTS.md)):

- **Dominio puro primero:** `src/domain/**` no importa React, Astro, Supabase ni APIs del navegador; todo es testeable con Vitest sin DOM.
- **Árbol canónico:** los formatos (JSON, TOML, XML, CSV, TS) son vistas y serializaciones. Cambiar de formato nunca muta los datos.
- **Motor isomorfo:** el motor de flujos corre igual en el navegador (`src/runtime/local.ts`) y en el servidor (`src/runtime/server.ts`); inyecta `fetch`, reloj e IDs. **Nunca** usa `eval` ni `new Function`.
- **Adaptadores en los bordes:** persistencia (`StorageAdapter` local vs nube), GitHub, Supabase y HTTP se inyectan; la UI no conoce credenciales ni SDKs.
- **Secretos solo en servidor:** tokens de GitHub cifrados con AES-256-GCM, API keys hasheadas con SHA-256 y `service_role` restringido a rutas de servidor.
- **Invitado primero:** crear, editar, exportar y probar APIs en local no requiere cuenta.

```text
src/
├─ pages/          # landing, páginas públicas, /docs, /app (isla React), auth y API
├─ components/     # Home, ui, app, editor, playground, apis, github, templates
├─ domain/         # node, formats, flows, request, api (TypeScript puro)
├─ storage/        # StorageAdapter: local (nodi:v1) y nube (Supabase)
├─ runtime/        # local, server, data-store, http/ssrf
├─ stores/         # Zustand
├─ lib/            # supabase, github, crypto
├─ i18n/           # es.ts, en.ts, index.ts (cambio de idioma en caliente)
└─ styles/         # tokens.css, global.css
supabase/          # config.toml, migrations/, tests/
tests/e2e/         # Playwright
```

## Hoja de ruta

El proyecto avanza por fases con criterios de terminado verificables. El detalle y los checkboxes viven en [`AGENTS.md` §16](./AGENTS.md#16-hoja-de-ruta-por-fases).

| Fase | Objetivo | Estado |
|---|---|---|
| **F0** | Fundaciones: tooling, tokens, fuentes, landing con header/footer open source y CTAs, base de comunidad y CI. | Completada |
| **F1** | Dominio: nodos, operaciones de árbol, 5 formatos y plantillas con tests. | Completada |
| **F2** | Persistencia local, shell de la app y dashboard en modo invitado. | Completada |
| **F3** | Editor de nodos (Árbol · Tabla · Código), undo/redo, autosave, import/export y E2E. | Completada |
| **F4** | Cuenta GitHub + Supabase + nube: OAuth, RLS, migración invitado → nube y guía de self-hosting. | Pendiente |
| **F5** | Integración GitHub: repos, archivos, diff, commit y push. | Pendiente |
| **F6** | Playground de APIs: peticiones, variables, proxy CORS y respuesta → nodo. | Parcial (local completo) |
| **F7** | Constructor de APIs: motor de flujos, CRUD, generador y prueba local/servidor. | Parcial (local completo) |
| **F8** | Publicar APIs y conectar APIs: URL pública, API keys, CORS, rate limit, logs y secretos. | Pendiente |
| **F9** | Automatizaciones (v1.1), landing completa, páginas públicas, docs, E2E y pulido. | Parcial (local completo; automatizaciones v1.1 pendientes) |

## Documentación

La documentación pública está en **`/docs`** (Astro Starlight, F9): introducción y modos, inicio rápido, plantillas, formatos y pérdidas, editor, ajustes del workspace, Playground (incluidas las APIs locales), constructor de APIs, publicar APIs, automatizaciones v1.1, GitHub, self-hosting con Vercel + Supabase, seguridad, contribuir y FAQ.

La fuente de verdad técnica y operativa del proyecto sigue siendo [`AGENTS.md`](./AGENTS.md): alcance funcional, modelo de dominio, arquitectura, esquema de base de datos, seguridad, convenciones y roadmap.

## Contribuir

¡Las contribuciones son bienvenidas! El proyecto está en una fase temprana, así que es buen momento para proponer ideas o ayudar a construir.

1. Abre un [issue](https://github.com/daviardev/nodi/issues) para reportar un bug o proponer una mejora (si es un cambio grande, acuérdalo antes en el issue).
2. Haz un fork y crea una rama corta: `feat/...`, `fix/...`, `docs/...`.
3. Lee [`AGENTS.md`](./AGENTS.md) antes de tocar código: ahí están el alcance, los patrones y las reglas de seguridad.
4. Ejecuta las comprobaciones (`pnpm check`, `pnpm lint`, `pnpm test`, `pnpm build`) y añade tests si tocas dominio o UI.
5. Abre un Pull Request pequeño con Conventional Commits (`feat(editor): ...`, `fix(api): ...`, `docs: ...`) y explica qué problema resuelve.

Lee también [`CONTRIBUTING.md`](./CONTRIBUTING.md) y [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md); las plantillas de issues y PR ya están en `.github/`. Queremos un espacio abierto y acogedor para todo el mundo.

## Seguridad

- Reporta vulnerabilidades de forma **privada** usando los [GitHub Security Advisories](https://github.com/daviardev/nodi/security/advisories/new) del repositorio; no las publiques en un issue abierto.
- El modelo de seguridad completo está en [`AGENTS.md` §14](./AGENTS.md#14-seguridad-no-negociable): protección SSRF, cifrado de tokens y secretos, RLS obligatorio, API keys hasheadas, rate limiting, límites de tamaño y logs sin cuerpos ni datos sensibles.
- El detalle del reporte privado y el alcance están en [`SECURITY.md`](./SECURITY.md) y en la página pública [`/seguridad`](./src/pages/seguridad.astro).

## Licencia

**MIT.** Nodi es software libre y open source: puedes usarlo, modificarlo, desplegarlo y distribuirlo. Consulta el archivo [`LICENSE`](./LICENSE).

---

Hecho con cariño por la comunidad de Nodi. Si te resulta útil, deja una estrella y cuéntanos qué construirías con él.
