---
title: Plantillas
description: Las seis plantillas integradas de Nodi y cómo usarlas como punto de partida.
---

Nodi incluye seis plantillas validadas con Zod. Puedes verlas en [`/plantillas`](/plantillas) o dentro del workspace en `/app/plantillas`.

| Plantilla | Formato | Categoría | Para qué sirve |
|---|---|---|---|
| `api_config` | JSON | Configuración | Objeto anidado con API, auth y rate limit |
| `usuarios` | CSV | Datos | Arreglo de usuarios (id, nombre, email, activo) |
| `producto` | XML | Comercio | Producto con atributos y etiquetas |
| `settings` | TOML | Configuración | Ajustes con tablas y valores tipados |
| `tipos_pedido` | TS | Tipos | Literal `export const data` con pedidos |
| `pedidos` | JSON | Datos | Arreglo de pedidos con `id`, usado por el generador CRUD |

## Usar una plantilla

- Desde la landing o la galería pública: pulsa **Usar plantilla**; se abre `/app?plantilla=<id>` y se crea el nodo en tu navegador.
- Desde el workspace: en **Inicio** o **Plantillas**, pulsa **Usar plantilla**.
- Dentro del editor de un nodo existente puedes crear otro nodo desde plantilla con el botón **Desde plantilla**.

Las plantillas se copian (clon profundo), así que editar tu nodo nunca modifica la plantilla original.
