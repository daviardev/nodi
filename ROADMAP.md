# Hoja de ruta de Nodi

Nodi se construye por fases con criterios de terminado verificables. La fuente completa (tareas, checkboxes, decisiones y bitácora) es [`AGENTS.md` §16](./AGENTS.md#16-hoja-de-ruta-por-fases); este archivo es el resumen público.

## Estado actual: F2 completada · siguiente F3 — Editor de nodos

Base cerrada: tooling, tokens, fuentes, landing open source (hero interactivo, header y footer), páginas placeholder honestas, archivos de comunidad, CI y `LICENSE` MIT. Dominio puro completo (operaciones de árbol, codecs JSON/TOML/XML/CSV/TS con parser TS propio sin `eval`, 6 plantillas) y workspace invitado en `/app`: dashboard, CRUD local de nodos, galería de plantillas, persistencia en `localStorage` (`nodi:v1`, límite 5 MB) con recuperación de estado corrupto y avisos de cuota. Sin backend todavía. Siguiente: editor de nodos con vistas Árbol · Tabla · Código, undo/redo, autosave y export/import.

## Fases

| Fase | Objetivo | Estado |
|---|---|---|
| **F0** | Fundaciones: repo, tooling, tokens, landing open source, comunidad y CI. | Completada |
| **F1** | Dominio puro: nodos, operaciones de árbol, codecs JSON/TOML/XML/CSV/TS, parser de literales TS y plantillas con tests. | Completada |
| **F2** | Persistencia local (`nodi:v1`, límite 5 MB), shell de la app con React y dashboard en modo invitado. | Completada |
| **F3** | Editor de nodos (Árbol · Tabla · Código), undo/redo, autosave, import/export, CodeMirror y E2E. | Pendiente |
| **F4** | Cuenta con GitHub + Supabase: OAuth, RLS, migración invitado → nube y guía de self-hosting. | Pendiente |
| **F5** | Integración GitHub: repos, ramas, archivos, diff, commit y push con manejo de conflictos. | Pendiente |
| **F6** | Playground de APIs: peticiones REST, variables, proxy CORS y respuesta → nodo. | Pendiente |
| **F7** | Constructor de APIs: motor de flujos isomorfo, CRUD sobre nodos, generador y prueba local/servidor. | Pendiente |
| **F8** | Publicar APIs: URL pública, API keys, CORS, rate limit, logs, secretos cifrados y protección SSRF. | Pendiente |
| **F9** | Automatizaciones (v1.1), landing completa, páginas públicas, docs con Starlight, E2E y pulido de la v1. | Pendiente |

## v1.1 y más allá

Automatizaciones por cron, ramas múltiples y bucles en flujos, pasos de JavaScript en sandbox, plantillas propias, modo oscuro, i18n bilingüe, GitHub App con permisos finos, vista grafo del nodo, historial de versiones en la nube, colaboración/equipos y adaptador Node/Docker para self-hosting.

## Fuera de alcance en v1

Ejecución de código arbitrario, GraphQL/WebSockets/SSE en el Playground, apps móviles nativas, SSO/SAML, colaboración en tiempo real, pagos, parseo de TypeScript con expresiones y despliegues con Docker/Node adapter propio.

## Cómo seguir el avance

- [`AGENTS.md` §20 — Bitácora](./AGENTS.md#20-bitácora): qué se hizo en cada tarea y cómo se verificó.
- [GitHub Releases](https://github.com/daviardev/nodi/releases) y [`CHANGELOG.md`](./CHANGELOG.md): cambios por versión.
- [Issues](https://github.com/daviardev/nodi/issues) y [Discussions](https://github.com/daviardev/nodi/discussions): propuestas y preguntas.
