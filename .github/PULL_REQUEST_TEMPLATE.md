## Qué cambia

<!-- Una o dos frases sobre el problema y la solución. Enlaza el issue si existe: Closes #123 -->

## Cómo probarlo

<!-- Pasos concretos para verificar el cambio. Si toca UI, incluye capturas. -->

## Checklist

- [ ] He leído [`AGENTS.md`](../AGENTS.md) y el cambio respeta el alcance y el tono visual (Anexo B).
- [ ] `pnpm format:check`, `pnpm check`, `pnpm lint`, `pnpm test` y `pnpm build` pasan en local.
- [ ] Añadí o actualicé tests (dominio y/o componente) y, si es un bug, un test de regresión.
- [ ] No incluyo secretos, tokens, `any`, `eval`/`new Function` ni `console.log` olvidados.
- [ ] El cambio funciona en modo invitado (sin variables de Supabase).
- [ ] Actualicé `AGENTS.md` (checkbox, Bitácora, decisiones) y README/docs si cambian comandos o comportamiento.
- [ ] El copy nuevo vive en `src/i18n/es.ts` (si toca UI) y la UI es accesible por teclado y respeta `prefers-reduced-motion`.
