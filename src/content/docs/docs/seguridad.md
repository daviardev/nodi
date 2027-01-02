---
title: Seguridad
description: "Modelo de seguridad de Nodi: RLS, cifrado, protección SSRF, límites y reporte de vulnerabilidades."
---

La seguridad de Nodi se apoya en aislamiento de datos, ausencia de ejecución dinámica, validación en los límites y límites técnicos explícitos.

## Principios

- **Sin ejecución dinámica:** prohibido `eval`, `new Function` o `setTimeout(string)` en todo el repositorio, incluidas expresiones `{{...}}` y flujos. Las rutas se resuelven con búsqueda segura de propiedades propias.
- **Sin HTML de usuario:** React escapa por defecto; no se inyecta HTML generado con datos del usuario.
- **Invitado primero y local:** en invitado no hay backend; los datos viven en `localStorage` (`nodi:v1`) con límite de 5 MB y recuperación de estado corrupto con backup.
- **Secretos fuera del cliente:** tokens de GitHub y secretos de API nunca van al bundle, a `localStorage` ni a logs.
- **Backup cifrado opcional:** las copias locales pueden protegerse con contraseña usando WebCrypto (PBKDF2-SHA256 + AES-GCM) antes de descargarlas; la contraseña no se persiste. El diagnóstico exportable excluye el contenido de los datos y secretos.
- **Cabeceras de seguridad:** CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y `X-Frame-Options` en `vercel.json`/`public/_headers`; el service worker se sirve con `no-cache` y se versiona en cada build.

## En modo conectado (previsto F4/F5/F8)

- **RLS obligatorio** en todas las tablas de Supabase con políticas por propietario (`auth.uid() = user_id`) o por relación con el proyecto de API. Tablas sensibles (`github_connections`, `api_secrets`, `api_keys`, `api_runs`) sin políticas para `anon`/`authenticated`; solo `service_role` desde rutas de servidor que validan sesión y propiedad.
- **Tokens de GitHub** cifrados con AES-256-GCM (nonce aleatorio por valor, formato `v1.iv.tag.ciphertext`).
- **API keys** hasheadas con SHA-256, mostradas una sola vez, con comparación en tiempo constante.
- **SSRF:** todo fetch saliente del servidor pasa por `safeFetch`: solo `http`/`https`, resolución DNS bloqueando loopback, rangos privados, link-local, multicast y metadata cloud; revalidación en cada redirección (máx. 5), timeout y tamaño máximo; sin reenviar `Host`, `Connection`, `Content-Length` ni cookies del usuario.
- **Validación de entrada con Zod** y límites de tamaño: body ≤ 256 KB, respuesta ≤ 1 MB, flujo ≤ 50 pasos y ≤ 10 llamadas HTTP, timeout de 10 s.
- **Rate limit:** 60 req/min por defecto en APIs públicas y proxy; respuestas `429` con `Retry-After`.

## Reportar una vulnerabilidad

No abras un issue público con detalles explotables. Consulta [`SECURITY.md`](https://github.com/daviardev/nodi/blob/main/SECURITY.md) en el repositorio y usa las alertas privadas de seguridad de GitHub para reportar la vulnerabilidad con pasos de reproducción e impacto.
