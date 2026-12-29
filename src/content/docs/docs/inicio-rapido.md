---
title: Inicio rápido
description: Crea tu primer nodo, cámbialo de formato y conviértelo en una API local en pocos minutos.
---

## 1. Crea un nodo

1. Entra en [`/app`](/app) y pulsa **Crear nuevo nodo** (o usa una plantilla desde la galería).
2. Escribe un nombre y elige formato: JSON, TOML, XML, CSV o TS.
3. Añade campos por clave y valor en la vista **Árbol**, o edita como tabla o código.

Los cambios se guardan automáticamente en tu navegador (autosave con debounce de 600 ms).

## 2. Cambia de formato y exporta

En el editor, cambia el selector de formato. Si el formato elegido no puede representar todos los datos, Nodi te avisa de las pérdidas sin romper el árbol. Pulsa **Exportar** (`⌘E` / `Ctrl+E`) para descargar el archivo en el formato activo.

## 3. Prueba una API en el Playground

Abre [`/app/playground`](/app/playground), escribe una URL, elige método y añade params, headers, body o auth. Usa variables `{{nombre}}` con entornos o variables de sesión y pulsa **Enviar** (`⌘Enter` / `Ctrl+Enter`).

## 4. Genera una API local

1. Crea un nodo con un arreglo de objetos (por ejemplo con la plantilla **Pedidos**).
2. Ve a [`/app/apis`](/app/apis) y pulsa **Generar CRUD desde nodo**.
3. Nodi crea una API con 5 endpoints: `GET /recurso`, `GET /recurso/:id`, `POST /recurso`, `PUT /recurso/:id` y `DELETE /recurso/:id`.
4. Abre la pestaña **Probar** o pulsa **Probar en Playground** para ejecutarla en local con traza paso a paso.

## Atajos útiles

| Atajo | Acción |
|---|---|
| `⌘K` / `Ctrl+K` | Abrir la paleta de comandos en `/app` |
| `⌘N` / `Ctrl+N` | Crear un nodo nuevo |
| `⌘E` / `Ctrl+E` | Exportar el nodo abierto |
| `⌘S` / `Ctrl+S` | Guardar (nodo, petición o endpoint) |
| `⌘Enter` / `Ctrl+Enter` | Enviar petición en el Playground |
