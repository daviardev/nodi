---
title: Contribuir
description: "Cómo proponer cambios, reportar bugs y ejecutar tests en Nodi: guía de contribución open source y buenas prácticas."
---

Nodi es open source bajo licencia MIT y las contribuciones son bienvenidas. Antes de empezar, lee [`CONTRIBUTING.md`](https://github.com/daviardev/nodi/blob/main/CONTRIBUTING.md) y el [`CODE_OF_CONDUCT.md`](https://github.com/daviardev/nodi/blob/main/CODE_OF_CONDUCT.md).

## Flujo recomendado

1. Abre un issue explicando el bug o la mejora (usa las plantillas del repositorio).
2. Crea una rama corta: `feat/editor-...`, `fix/playground-...`, `docs/...`.
3. Haz cambios pequeños y enfocados, con tests del dominio afectado.
4. Ejecuta las verificaciones:

```bash
pnpm format:check
pnpm check
pnpm lint
pnpm test
pnpm build
pnpm test:e2e   # requiere navegadores de Playwright instalados
```

5. Abre un Pull Request pequeño explicando qué cambia y cómo se verificó.

## Dónde vive cada cosa

- `src/domain/`: lógica pura sin React, Astro ni Supabase (nodos, formatos, peticiones, flujos, APIs).
- `src/runtime/`: runners locales, DataStore sandbox y utilidades de ejecución.
- `src/storage/`: persistencia (`LocalStorageAdapter` sobre `nodi:v1`).
- `src/stores/`: estado Zustand de workspace, editor, Playground y APIs.
- `src/components/`: UI React (workspace, editor, Playground, APIs) y Astro (landing y páginas públicas).
- `src/content/docs/`: esta documentación (Starlight).

## Convenciones clave

- UI en español y textos centralizados en `src/i18n/es.ts`.
- `{ ok: true, value } | { ok: false, error }` para errores esperables; `any` prohibido.
- Commits con Conventional Commits en español e imperativo (`feat(apis): ...`, `fix(editor): ...`).
- Toda UI nueva hereda los tokens y el tono visual del hero (Anexo B de `AGENTS.md`).
