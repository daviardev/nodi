---
title: Self-hosting
description: Guía paso a paso para desplegar tu propia instancia de Nodi con Vercel + Supabase y activar GitHub.
---

Nodi es open source (MIT) y se puede desplegar como instancia propia. **Sin variables de entorno, la app funciona en modo invitado** (todos los nodos, peticiones y APIs viven en el navegador). Para activar la nube y GitHub necesitas Supabase y una OAuth App de GitHub.

## Requisitos

- Node 22 LTS y pnpm 9+.
- Cuenta de Vercel (o cualquier hosting con soporte para Astro).
- Proyecto de Supabase.
- App OAuth de GitHub.

## 1. Clona e instala

```bash
git clone https://github.com/daviardev/nodi.git
cd nodi
pnpm install
```

Comprueba que funciona en invitado:

```bash
pnpm dev
# http://localhost:4321
```

## 2. Configura Supabase

1. Crea un proyecto en Supabase.
2. Aplica las migraciones de `supabase/migrations/` (cuando F4 esté disponible) con la CLI de Supabase o desde el SQL editor.
3. Copia la URL del proyecto y la anon/publishable key.
4. Guarda la service role key y una clave base64 de 32 bytes para cifrado solo en el servidor.

## 3. Configura OAuth de GitHub

1. En GitHub, crea una OAuth App.
2. Usa como callback:
   - Local: `http://localhost:4321/auth/callback`
   - Producción: `https://<tu-dominio>/auth/callback`
3. En Supabase Auth, activa el proveedor GitHub y pega Client ID y Client Secret.
4. Añade las URLs de callback y origen de tu dominio en la configuración de Auth.

## 4. Variables de entorno

Copia `.env.example` a `.env` y rellena:

| Variable | Ámbito | Uso |
|---|---|---|
| `PUBLIC_APP_URL` | Público | URL base para redirects OAuth y enlaces |
| `PUBLIC_SUPABASE_URL` | Público | URL del proyecto Supabase |
| `PUBLIC_SUPABASE_ANON_KEY` | Público | Anon/publishable key (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Servidor | Solo rutas de servidor; nunca en el cliente |
| `GITHUB_TOKEN_ENCRYPTION_KEY` | Servidor | Clave base64 de 32 bytes (AES-256-GCM) |
| `SECRETS_ENCRYPTION_KEY` | Servidor | Opcional; si falta se usa la anterior |
| `CRON_SECRET` | Servidor | Header Bearer para `/api/cron/tick` (v1.1) |
| `PROXY_RATE_LIMIT_PER_MIN` | Servidor | Límite por usuario del proxy (default 60) |

Nunca prefijes con `PUBLIC_` nada secreto: Astro expone esas variables al cliente.

## 5. Despliega en Vercel

1. Importa el repositorio en Vercel.
2. Define las variables de entorno del paso anterior.
3. Despliega. La landing se sirve estática y `/app` funciona como isla React; el modo invitado no necesita Supabase. `vercel.json` aplica **cabeceras de seguridad** (CSP compatible con Astro, Starlight, Monaco y Playground, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`), caché inmutable a `/_astro/*` y caché larga a fuentes, Monaco y animaciones, con `no-cache` para `sw.js`; en otros hostings usa `public/_headers`.

## Estado actual del roadmap

La cuenta con GitHub, la nube con Supabase, la integración GitHub y la publicación de APIs están planificadas en las fases F4, F5 y F8 (aparcadas temporalmente por decisión D-21 para completar primero la experiencia local/invitado). Consulta el [roadmap](/changelog/#roadmap).
