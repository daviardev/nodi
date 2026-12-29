---
title: Publicar APIs
description: Qué incluirá la publicación de APIs en Nodi y cómo funcionará la URL pública.
---

:::caution[En roadmap (F8)]
La publicación de endpoints requiere una cuenta conectada con Supabase configurado y todavía no está activa en esta instancia. En modo invitado puedes diseñar tus APIs y probarlas en local o desde el Playground.
:::

## Qué hará al publicar

Cuando conectes GitHub y Supabase podrás:

- Activar un endpoint para que responda en la **URL pública** `/api/d/<slug>/<ruta>`.
- Elegir **auth** por endpoint: `none` o `api_key` (`x-api-key` o `Authorization: Bearer nodi_...`).
- Configurar **CORS** por API (origen `*` o lista exacta) y **rate limit** (60 req/min por defecto por API key o IP).
- Crear **API keys** que se muestran una sola vez y se guardan hasheadas con SHA-256, y **secretos** cifrados con AES-256-GCM para usar con `{{secrets.NOMBRE}}`.
- Ver **logs** de ejecución (método, ruta, estado, duración, error y referencia de key; nunca cuerpos ni cabeceras sensibles) con retención de 14 días.
- Obtener la URL pública y un ejemplo `curl` sin secretos reales.

## Seguridad prevista

- Las llamadas HTTP salientes del servidor pasarán por un guard SSRF: solo `http/https`, bloqueo de loopback, rangos privados, link-local y metadata cloud, revalidación en redirecciones (máximo 5), timeout y tamaño máximo.
- Solo se accede a nodos del propietario de la API y solo si el endpoint está publicado.
- Los errores públicos serán JSON uniformes `{ error: { code, message } }` y los límites técnicos (256 KB de body, 1 MB de respuesta, 10 s de ejecución) se validarán en el servidor.

Mientras tanto, puedes usar el [constructor de APIs](/docs/apis/) y el [Playground](/docs/playground/) en local, incluyendo la ejecución de tus endpoints locales con todas sus operaciones.
