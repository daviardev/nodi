---
title: Plantillas
description: Las diez plantillas integradas de Nodi, las plantillas propias y cómo usarlas como punto de partida.
---

Nodi incluye diez plantillas integradas validadas con Zod y permite guardar tus propios nodos como plantillas locales. Puedes verlas en [`/plantillas`](/plantillas) o dentro del workspace en `/app/plantillas`.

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

## Plantillas propias (modo invitado)

Puedes convertir cualquier nodo en una plantilla reutilizable:

1. Abre el nodo en el editor y pulsa **Guardar plantilla**.
2. Elige un nombre (máximo 80 caracteres) y una descripción breve (máximo 200).
3. La plantilla aparece en **Plantillas → Mis plantillas**, en la hoja **Crear nuevo nodo → Desde plantilla** y se puede usar con **Usar plantilla** para crear un nodo nuevo.

Las plantillas propias se guardan en `nodi:v1` dentro de este navegador, cuentan para el límite de 5 MB y se incluyen en el backup JSON. Desde **Mis plantillas** puedes **editar** nombre y descripción, **duplicarlas** (se crea «… (copia)»), **eliminarlas** con confirmación (los nodos ya creados no se modifican) o usarlas para crear un nodo nuevo. También aparecen en la hoja **Crear nuevo nodo → Desde plantilla**. En el modo conectado/nube llegarán en una fase posterior (`node_templates` está prevista para v1.1).
