---
title: Editor de nodos
description: Vistas Árbol, Tabla, Código y Grafo, undo/redo, autosave, import/export y atajos del editor.
---

El editor mantiene sincronizadas cuatro vistas sobre el mismo árbol canónico:

- **Árbol:** filas clave → valor con tipos coloreados, guías de anidación, colapsar/expandir, añadir campos al final o entre filas, cambiar tipo, duplicar, eliminar, envolver en objeto/arreglo, menú contextual, navegación por teclado y **drag & drop**.
- **Tabla:** para raíces que son arreglos de objetos. Edita celdas, añade o elimina filas, **ordena por columna** (ascendente/descendente con indicador `aria-sort`) y **duplica filas**. Funciona como hoja de cálculo ligera: **pega celdas TSV/CSV** desde Excel o Google Sheets (ampliando filas y columnas), copia la tabla, **renombra y mueve columnas**, redimensiona su ancho y navega con teclado (`Enter` baja de fila, `Alt+flechas` mueve entre celdas y `⌘/Ctrl+D` rellena desde la fila anterior). Si la raíz no es tabular se muestra un estado vacío con acceso al árbol.
- **Código:** editor **Monaco** con carga diferida, tema claro u oscuro de marca (fondo claro/oscuro suave, claves moradas, textos verdes, números naranjas) que sigue el tema del workspace; vista previa de solo lectura por defecto y modo **Editar como código** validado; los errores indican mensaje y ruta.
- **Grafo:** representación visual del árbol como red de nodos conectados con los colores de tipo de Nodi. Los nodos internos se pliegan/despliegan con clic o teclado (Enter/Espacio), se navega entre nodos con las flechas del teclado, se puede arrastrar el lienzo para moverlo, hacer zoom con los botones o pinza táctil, volver a la raíz, usar **Ajustar vista** y **exportar el grafo como SVG o PNG**; al seleccionar un nodo se muestra su ruta y su valor.

## Undo / redo y guardado

- Historial de snapshots de hasta **50** movimientos (en memoria, no se persiste).
- Autosave con debounce de **600 ms** y guardado forzado al salir o cambiar de nodo.
- Estados de guardado visibles: `Guardando…`, `Guardado` o error (conflicto/cuota).
- `⌘Z` / `Ctrl+Z` deshace; `⇧⌘Z` / `Ctrl+Y` rehace.

## Buscar, reemplazar y pegar contenido

- **Búsqueda en el nodo:** el Árbol y la Tabla tienen una barra para buscar claves y valores escalares (sin distinguir mayúsculas), ver el número de coincidencias, saltar entre ellas y mantener visibles sus ancestros. En Tabla se filtran las filas que contienen la búsqueda.
- **Reemplazar todo:** sustituye todas las apariciones del texto en valores de tipo texto (no toca claves ni cambia tipos) y muestra cuántos reemplazos hizo.
- **Pegar contenido:** el botón **Pegar** del editor abre un diálogo para pegar texto en el formato actual del nodo (JSON, TOML, XML, CSV o TS); se valida, se muestran los avisos de pérdida si existen y se reemplaza el árbol.

## Formato y pérdida de datos

El tema claro/oscuro del workspace se elige en **Ajustes → Tema del workspace** (Claro, Oscuro o Sistema) o con el botón de sol/luna de la barra superior; la landing pública conserva siempre su tono claro. Al cambiar el formato del nodo se muestra un diálogo si el formato elegido no puede representar todo el árbol o si pierde tipos. Puedes mantener el formato actual o cambiarlo conservando el árbol intacto.

## Panel lateral y problemas

En pantallas grandes hay un panel lateral con la vista previa serializada y los problemas/avisos del formato activo. En pantallas menores se abre como panel deslizante.

## Importar y exportar

- **Exportar** (`⌘E` / `Ctrl+E`): descarga el nodo en el formato activo.
- **Importar archivo:** crea un nodo nuevo en el formato detectado por la extensión y muestra avisos si hubo pérdidas. También puedes **arrastrar y soltar** el archivo sobre cualquier pantalla del workspace.
- **Nodos grandes:** el Árbol y la Tabla cargan por bloques de 100 filas/elementos con el botón **Mostrar más**, manteniendo la búsqueda y la edición sobre todo el contenido.
- **Desde plantilla:** crea un nodo nuevo a partir de una plantilla sin salir del editor.
- **Guardar plantilla:** guarda el nodo actual como plantilla local reutilizable (con nombre y descripción) en **Plantillas → Mis plantillas**.
- **Historial:** guarda versiones del nodo en `nodi:v1` (se conservan las últimas 20) con **etiqueta opcional**, restaura una versión anterior (antes guarda una copia de seguridad automática del estado actual), elimina versiones con confirmación y **compara** cualquier versión con el nodo actual o **dos versiones entre sí** (añadidos, eliminados y cambios por ruta). En **Ajustes** puedes activar **Versiones automáticas** para guardar una copia al salir del editor si hubo cambios. Las versiones se incluyen en el backup y cuentan para el límite de 5 MB.
- **Validar con JSON Schema:** botón en el editor para pegar un JSON Schema (`type`, `properties`, `required`, `items`, `enum`, `minimum/maximum`, `minLength/maxLength`, `pattern`) y comprobar el árbol actual con errores por ruta. También puedes **generar un JSON Schema** a partir del árbol actual con "Generar desde el nodo" y editarlo o validarlo.

## Huella de almacenamiento

En modo invitado todo se guarda en `nodi:v1` con un límite duro de **5 MB** medido en bytes UTF-8. Si superas la cuota se bloquea la escritura sin perder lo guardado y se ofrece exportar un backup o conectar GitHub. Si el estado local está corrupto, Nodi arranca con un estado vacío y ofrece descargar el texto original como backup.
