---
title: Editor de nodos
description: Vistas Árbol, Tabla y Código, undo/redo, autosave, import/export y atajos del editor.
---

El editor mantiene sincronizadas tres vistas sobre el mismo árbol canónico:

- **Árbol:** filas clave → valor con tipos coloreados, guías de anidación, colapsar/expandir, añadir campos al final o entre filas, cambiar tipo, duplicar, eliminar, envolver en objeto/arreglo, menú contextual, navegación por teclado y **drag & drop**.
- **Tabla:** para raíces que son arreglos de objetos. Edita celdas, añade o elimina filas. Si la raíz no es tabular se muestra un estado vacío con acceso al árbol.
- **Código:** panel oscuro con CodeMirror 6, vista previa de solo lectura por defecto y modo **Editar como código** validado; los errores indican mensaje y ruta.

## Undo / redo y guardado

- Historial de snapshots de hasta **50** movimientos (en memoria, no se persiste).
- Autosave con debounce de **600 ms** y guardado forzado al salir o cambiar de nodo.
- Estados de guardado visibles: `Guardando…`, `Guardado` o error (conflicto/cuota).
- `⌘Z` / `Ctrl+Z` deshace; `⇧⌘Z` / `Ctrl+Y` rehace.

## Formato y pérdida de datos

Al cambiar el formato del nodo se muestra un diálogo si el formato elegido no puede representar todo el árbol o si pierde tipos. Puedes mantener el formato actual o cambiarlo conservando el árbol intacto.

## Panel lateral y problemas

En pantallas grandes hay un panel lateral con la vista previa serializada y los problemas/avisos del formato activo. En pantallas menores se abre como panel deslizante.

## Importar y exportar

- **Exportar** (`⌘E` / `Ctrl+E`): descarga el nodo en el formato activo.
- **Importar archivo:** crea un nodo nuevo en el formato detectado por la extensión y muestra avisos si hubo pérdidas.
- **Desde plantilla:** crea un nodo nuevo a partir de una plantilla sin salir del editor.
- **Guardar plantilla:** guarda el nodo actual como plantilla local reutilizable (con nombre y descripción) en **Plantillas → Mis plantillas**.

## Huella de almacenamiento

En modo invitado todo se guarda en `nodi:v1` con un límite duro de **5 MB** medido en bytes UTF-8. Si superas la cuota se bloquea la escritura sin perder lo guardado y se ofrece exportar un backup o conectar GitHub. Si el estado local está corrupto, Nodi arranca con un estado vacío y ofrece descargar el texto original como backup.
