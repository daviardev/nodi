# Contribuir a Nodi

¡Gracias por querer ayudar! Nodi se construye en público y por fases, con foco en que cualquier persona pueda usar la app sin saber programar. Antes de tocar código, lee [`AGENTS.md`](./AGENTS.md): ahí viven el alcance, la arquitectura, las convenciones y las reglas de seguridad.

## Formas de contribuir

- **Reportar bugs** con la plantilla de issue (pasos para reproducir, resultado esperado y real, navegador y sistema).
- **Proponer mejoras** pequeñas y concretas. Si es un cambio grande, ábrelo antes como issue para acordar el enfoque.
- **Mejorar documentación**, textos o traducciones del copy centralizado.
- **Enviar Pull Requests** pequeños, con tests y una descripción clara.

## Entorno local

**Requisitos:** Node 22 LTS o superior y pnpm 9+.

```bash
git clone https://github.com/daviardev/nodi.git
cd nodi
pnpm install
pnpm dev
```

Abre <http://localhost:4321>. No necesitas `.env` ni servicios externos para trabajar en la landing o en el modo invitado. Para el modo conectado, copia `.env.example` a `.env` y sigue las instrucciones de [`README.md`](./README.md#variables-de-entorno).

## Flujo de trabajo

1. Crea una rama corta desde `main`: `feat/...`, `fix/...`, `docs/...`, `refactor/...`, `test/...`.
2. Haz cambios **pequeños y enfocados** en una sola cosa.
3. Añade o actualiza tests cuando toques dominio o UI.
4. Pasa todas las comprobaciones locales antes de abrir el PR:

```bash
pnpm format:check
pnpm check
pnpm lint
pnpm test
pnpm build
```

5. Actualiza [`AGENTS.md`](./AGENTS.md) si cambia el estado, una decisión, un comando o el setup. La Bitácora y los checkboxes de la hoja de ruta deben reflejar la realidad.
6. Abre un Pull Request con el resumen del problema, la solución, cómo lo verificaste y capturas si toca UI.

## Estándares del código

- **Idioma:** UI en español, copy centralizado en `src/i18n/es.ts`. Sin texto visible hardcodeado en componentes nuevos.
- **TypeScript estricto:** sin `any`; usa `unknown` + Zod en los límites (archivos, JSON, API, storage).
- **Dominio puro primero:** `src/domain/**` no importa React, Astro, Supabase ni APIs del navegador.
- **Sin ejecución dinámica:** prohibido `eval`, `new Function` y similares en todo el repo. Las expresiones `{{...}}` se resuelven con path lookup seguro.
- **Invitado primero:** nada del modo invitado debe depender de variables de Supabase ni de un servicio de pago.
- **Secretos:** nunca en el cliente, en `localStorage`, en logs ni en commits. `.env.example` solo lleva placeholders.
- **Estilos:** usa tokens de `src/styles/tokens.css` y el lenguaje visual del hero (Anexo B de `AGENTS.md`). Nada de hex sueltos en componentes nuevos.
- **Accesibilidad:** foco visible, navegación por teclado, `aria-label` en iconos y respeto a `prefers-reduced-motion`.
- **Commits:** [Conventional Commits](https://www.conventionalcommits.org/es) en español e imperativo: `feat(editor): ...`, `fix(api): ...`, `docs: ...`.
- **Formato:** Prettier + ESLint ya configurados; ejecuta `pnpm format` antes de commitear.

## Tests

- Unitarios de dominio junto al módulo (`*.test.ts`) con Vitest.
- Componentes con Testing Library cuando aporten valor.
- E2E con Playwright para flujos críticos (a partir de F3).
- Cada bug corregido debería sumar un test de regresión.

## Seguridad

No abras issues públicos con detalles de vulnerabilidades. Sigue [`SECURITY.md`](./SECURITY.md) para reportarlas de forma privada.

## Código de conducta

Al participar aceptas [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md). Queremos un espacio abierto, respetuoso y acogedor para todo el mundo.

## Licencia

Al contribuir, aceptas que tus aportes se publiquen bajo la licencia [MIT](./LICENSE) de Nodi.
