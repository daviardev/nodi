---
title: Formatos
description: Reglas de JSON, TOML, XML, CSV y TS, avisos de pérdida y árbol canónico.
---

El **árbol canónico** (`null | boolean | number | string | DataValue[] | { [clave]: DataValue }`) es la fuente de verdad. Cambiar de formato solo cambia la serialización: nunca borra ni muta datos para «cuadrar» el formato.

## Reglas por formato

### JSON

Formato de referencia. `JSON.stringify(data, null, 2)` para exportar y `JSON.parse` + validación para importar. No pierde información.

### TOML

- La raíz debe ser un objeto.
- Objetos anidados → tablas; arreglos de objetos → `[[tabla]]`; arreglos primitivos → arrays.
- `null` se omite con aviso `null_omitido`.
- Fechas como strings.

### XML

- Elemento raíz = nombre del nodo saneado.
- Claves `@algo` → atributos; `#text` → texto; arreglos → elementos repetidos.
- Nombres inválidos se sanean con aviso; todo se guarda como texto (los tipos pueden perderse al reimportar).

### CSV

- La raíz debe ser un arreglo de objetos (formato tabular).
- Las columnas son la unión de claves en orden de aparición.
- Celdas con objetos o arreglos se serializan como JSON con aviso `celda_json`.
- Al importar se infieren números, booleanos y `null` (configurable).
- Si la raíz no es tabular se devuelve error `formato_no_representable` y se sugiere otro formato.

### TS

- Salida: módulo con `export const data = <literal> as const; export type Nodo = typeof data; export default data`.
- Parser propio de **literales** (objetos, arreglos, strings, números, booleanos y null), sin `eval` ni expresiones.
- Solo ida y vuelta de archivos generados por Nodi; cualquier otra sintaxis devuelve un error claro.

## Importar y exportar

- Exportar descarga `<nombre>.<extensión>` en el formato activo.
- Importar crea un nodo nuevo con el nombre del archivo y el formato detectado por extensión. Los avisos de pérdida se muestran al terminar.
- Límite de importación: 5 MB.
