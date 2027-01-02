# Hoja de ruta de Nodi

Nodi se construye por fases con criterios de terminado verificables. La fuente completa (tareas, checkboxes, decisiones y bitácora) es [`AGENTS.md` §16](./AGENTS.md#16-hoja-de-ruta-por-fases); este archivo es el resumen público.

## Estado actual: v1.0.0 publicada (modo invitado/local) · pendientes F4, F5, F8 y automatizaciones v1.1 (D-21)

Por decisión del proyecto (D-21) se posponen F4 (cuenta GitHub + Supabase), F5 (integración GitHub), el proxy/servidor de F6/F7/F8 y las automatizaciones v1.1; se completó primero la experiencia local/invitado. Hecho: fundaciones, dominio, workspace invitado, editor de nodos, Playground de APIs local, constructor de APIs local con flujos visuales y CRUD, Playground ejecutando APIs locales, navbar píldora vanilla (sin React en la landing, ~28 kB de JS inicial), landing completa con demo en vivo, páginas públicas/legales con SEO/Open Graph/sitemap, docs Starlight en `/docs`, pulido y accesibilidad axe AA (incluido tema oscuro), E2E locales (58 tests) y cierre open source local. Avances de v1.1 local: **plantillas propias** en `nodi:v1` (crear, editar, duplicar, reutilizar y eliminar), **vista Grafo**, **bucles `loop`** en flujos, **tema claro/oscuro** del workspace, editor **Monaco** con temas de marca, **historial de versiones local** de nodos, snippets/import cURL/copiar-descargar en Playground, **exportar/importar API + OpenAPI** e historial de pruebas local. Pendiente: proxy, persistencia en Supabase, runtime servidor, publicación, integración GitHub y automatizaciones, resto de v1.1 local (pasos JS en sandbox). La etiqueta `v1.0.0` ya está publicada. En la última tanda local se añadieron **i18n español/inglés del workspace**, búsqueda/reemplazo y pegado en el editor, comparación de versiones, navegación por teclado y pinza en el grafo, carpetas/colecciones Postman/mocks/autocompletado en Playground, plantillas de flujo y pasos extra en APIs, importación OpenAPI, code-splitting por rutas y avisos PWA. Después se añadieron la **isla dinámica** de avisos con máquina de estados (que se expande al pasar el cursor para mostrar el motivo), el **recordatorio de backup** cada 10 cambios, la **regresión visual con Playwright** (6 capturas) y el **GIF de demo**. Después se añadieron la sección de la home «Para quién y para qué», 4 plantillas nuevas, el canvas libre de flujos y orden/duplicado de filas en Tabla. También se añadieron paginación de nodos grandes, nuevos pasos de flujo, importación OpenAPI/entornos Postman/extracción de variables en Playground, paleta global, atajos `?`, orden/filtro en Nodos, drag & drop, deshacer borrado desde la isla y fechas por idioma (58 E2E). Después se añadieron mejoras de rendimiento y SEO: CSS separado por rutas, fuentes WOFF2 con subconjunto latino, animaciones WebP en la home, Monaco CSS diferido, JSON-LD, sitemap filtrado, `noindex` en `/app`, cabeceras de caché y pausa del canvas fuera de pantalla. Después se optimizó el arranque de `/app` sacando Zod, el adaptador local, el diccionario público, el inglés y los diálogos del bundle inicial, se añadieron backup cifrado con contraseña, diagnóstico exportable, `lastmod` en el sitemap, JSON-LD `TechArticle`/`BreadcrumbList` en docs, cabeceras de seguridad CSP, service worker auto-versionado, `pnpm check:dist` y CI de E2E + axe, además de movimiento por teclado en el canvas de flujos. Después se completó el bloque A de producto local: Tabla tipo hoja de cálculo (pegar TSV/CSV, columnas, teclado y relleno), runner de pruebas local con aserciones/extracciones e informes para Playground y APIs, avisos de integridad nodos↔APIs, importación HAR, inferencia de JSON Schema y export/import selectivo de proyecto. La versión **1.0.0** (2027-01-02) actualiza a Astro 7.5.8 + Starlight 0.43.4 + sharp 0.35.6 (auditoría: 4 avisos, 0 críticos/altos), añade baseline visual Linux en CI y publica la primera release estable del modo invitado/local. La deuda técnica post-1.0.0 migra a Tailwind CSS 4 con `@tailwindcss/vite`, elimina `@astrojs/tailwind` 5 y el workaround de minificación, actualiza las GitHub Actions y deja `pnpm audit` en **0 avisos**.

## Fases

| Fase | Objetivo | Estado |
|---|---|---|
| **F0** | Fundaciones: repo, tooling, tokens, landing open source, comunidad y CI. | Completada |
| **F1** | Dominio puro: nodos, operaciones de árbol, codecs JSON/TOML/XML/CSV/TS, parser de literales TS y plantillas con tests. | Completada |
| **F2** | Persistencia local (`nodi:v1`, límite 5 MB), shell de la app con React y dashboard en modo invitado. | Completada |
| **F3** | Editor de nodos (Árbol · Tabla · Código), undo/redo, autosave, import/export, Monaco y E2E. | Completada |
| **F4** | Cuenta con GitHub + Supabase: OAuth, RLS, migración invitado → nube y guía de self-hosting. | Pendiente |
| **F5** | Integración GitHub: repos, ramas, archivos, diff, commit y push con manejo de conflictos. | Pendiente |
| **F6** | Playground de APIs: peticiones REST, variables, proxy CORS y respuesta → nodo. | Parcial (local completo) |
| **F7** | Constructor de APIs: motor de flujos isomorfo, CRUD sobre nodos, generador y prueba local/servidor. | Parcial (local completo) |
| **F8** | Publicar APIs: URL pública, API keys, CORS, rate limit, logs, secretos cifrados y protección SSRF. | Pendiente |
| **F9** | Automatizaciones (v1.1), landing completa, páginas públicas, docs con Starlight, E2E y pulido de la v1. | Completada en local · **v1.0.0** (automatizaciones y backend pendientes D-21) |

## v1.1 y más allá

Automatizaciones por cron, ramas múltiples y bucles en flujos (los bucles `loop` ya están disponibles en local), pasos de JavaScript en sandbox, plantillas propias (ya disponibles en local en modo invitado), modo oscuro y claro del workspace (ya disponible en `/app`), i18n bilingüe (español/inglés ya disponible en `/app`; landing y docs pendientes), GitHub App con permisos finos, vista grafo del nodo (ya disponible en local), historial de versiones en la nube, colaboración/equipos y adaptador Node/Docker para self-hosting.

## Fuera de alcance en v1

Ejecución de código arbitrario, GraphQL/WebSockets/SSE en el Playground, apps móviles nativas, SSO/SAML, colaboración en tiempo real, pagos, parseo de TypeScript con expresiones y despliegues con Docker/Node adapter propio.

## Cómo seguir el avance

- [`AGENTS.md` §20 — Bitácora](./AGENTS.md#20-bitácora): qué se hizo en cada tarea y cómo se verificó.
- [GitHub Releases](https://github.com/daviardev/nodi/releases) y [`CHANGELOG.md`](./CHANGELOG.md): cambios por versión.
- [Issues](https://github.com/daviardev/nodi/issues) y [Discussions](https://github.com/daviardev/nodi/discussions): propuestas y preguntas.
