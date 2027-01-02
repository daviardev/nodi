---
title: Inicio rápido
description: Crea tu primer nodo, cámbialo de formato y conviértelo en una API local en pocos minutos.
---

## Recorrido interactivo en la home

Antes de entrar al workspace, la portada incluye la sección **Recorrido por `/app`** con 8 pestañas: Inicio, Nodos, Editor, Plantillas, Playground, APIs, Ajustes y GitHub. Cada una está pensada para que entiendas el apartado completo antes de abrirlo:

- **Para qué sirve y qué hace exactamente:** explicación ampliada y lista de capacidades concretas.
- **Casos de uso reales y cómo se usa paso a paso:** cada paso incluye el resultado que obtienes.
- **Preguntas frecuentes desplegables y notas de límites:** por ejemplo, el límite de 5 MB en invitado, el sandbox de APIs o qué requiere conectar GitHub.
- **Se conecta con:** botones que saltan al apartado relacionado para seguir el flujo (por ejemplo Editor → Plantillas → APIs).
- **Tu recorrido:** barra de progreso con apartados explorados, botones Anterior/Siguiente con el nombre del siguiente apartado y un glosario desplegable con los conceptos clave (nodo, árbol canónico, plantilla, API local, sandbox, invitado/conectado).
- **Demo interactiva:** cada apartado tiene su propia simulación (crear nodos y ver el medidor de 5 MB, importar/borrar/deshacer nodos, cambiar formatos sincronizados, buscar y duplicar plantillas, probar variables e historial del Playground, reproducir la traza de una API, cambiar preferencias de Ajustes y simular un diff/commit con conflicto en GitHub) sin guardar datos ni modificar tu workspace.

Navega con el ratón o con teclado: las pestañas admiten flechas, Inicio y Fin, y los paneles mantienen el foco visible.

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

## Productividad del workspace

- **Paleta global (`⌘K` / `Ctrl+K`):** busca y ejecuta acciones, y encuentra nodos, plantillas, peticiones guardadas y APIs por nombre.
- **Atajos (`?`):** abre la chuleta de atajos de teclado desde cualquier pantalla del workspace.
- **Nodos:** ordena por fecha, nombre o formato y filtra por formato; selecciona varios para exportarlos o eliminarlos en bloque, usa **Buscar y reemplazar** para cambiar texto en todos los nodos a la vez y, si eliminas un nodo, la isla dinámica ofrece **Deshacer** para restaurarlo al instante.
- **Plantillas:** exporta una plantilla propia como JSON portable e impórtala en otro navegador desde **Mis plantillas**.
- **Importar arrastrando:** suelta un archivo `.json`, `.toml`, `.xml`, `.csv` o `.ts` sobre el workspace para crear un nodo con él.
- **Nodos grandes:** Árbol y Tabla renderizan por bloques de 100 filas/elementos con **Mostrar más**, para que un nodo de varios MB siga siendo ágil.

## Atajos útiles

| Atajo | Acción |
|---|---|
| `⌘K` / `Ctrl+K` | Abrir la paleta de comandos en `/app` |
| `?` | Ver la chuleta de atajos |
| `⌘N` / `Ctrl+N` | Crear un nodo nuevo |
| `⌘E` / `Ctrl+E` | Exportar el nodo abierto |
| `⌘S` / `Ctrl+S` | Guardar (nodo, petición o endpoint) |
| `⌘Enter` / `Ctrl+Enter` | Enviar petición en el Playground |
| `⌘Z` / `Ctrl+Z` | Deshacer en el editor |
| `⇧⌘Z` / `Ctrl+Y` | Rehacer en el editor |
