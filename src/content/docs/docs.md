---
title: Introducción y modos
description: Qué es Nodi, qué puedes hacer como invitado y qué se suma al conectar GitHub y Supabase.
---

**Nodi** es un workspace visual de datos y APIs para personas que no quieren (o no saben) escribir código, sin renunciar al código cuando lo necesitan.

Crea y edita *nodos* (documentos con forma de árbol) por clave y valor, expórtalos e impórtalos en **JSON, TOML, XML, CSV y TS**, pruébalos con APIs en el **Playground** y conviértelos en una **API propia** con endpoints CRUD y flujos visuales.

## Dos modos de uso

| | **Invitado** | **Conectado** |
|---|---|---|
| Cómo se entra | Botón «Crear nuevo nodo» (sin cuenta) | «Conectar GitHub» (requiere Supabase configurado) |
| Dónde se guarda | `localStorage` de tu navegador (`nodi:v1`, límite 5 MB) | Supabase (nube) + GitHub |
| Nodos y formatos | Sí | Sí |
| Playground local | Sí, con variables y respuesta → nodo | Sí + proxy CORS |
| APIs propias | Diseñar, CRUD y **probar en local (sandbox)** | Guardar en Supabase y **publicar** |
| GitHub | No | Repos, archivos, diff y commit (en roadmap) |

### Invitado primero

En modo invitado todo funciona sin configurar variables de entorno ni crear una cuenta. Las peticiones guardadas, entornos (sin secretos), APIs y endpoints también viven en `nodi:v1`.

:::note
En invitado las ejecuciones de endpoints y flujos son **sandbox**: se trabaja sobre una copia en memoria y los nodos locales no se modifican.
:::

### Open source

Nodi es open source bajo licencia **MIT**. Puedes clonarlo, contribuir o desplegar tu propia instancia con Vercel + Supabase siguiendo la guía de [Self-hosting](/docs/self-hosting/).

## Siguientes pasos

- [Inicio rápido](/docs/inicio-rapido/)
- [Editor de nodos](/docs/editor/)
- [Playground](/docs/playground/)
- [Constructor de APIs](/docs/apis/)
