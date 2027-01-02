---
title: Ajustes del workspace
description: Preferencias, almacenamiento local, backup, restauración, gestión de datos y estado de cuenta en Nodi.
---

La pantalla de **Ajustes** vive en [`/app/ajustes`](/app/ajustes) y reúne todas las opciones del modo invitado/local y del workspace. En modo invitado todo se guarda en `localStorage` (`nodi:v1`).

## Preferencias

- **Formato para nodos nuevos:** formato inicial al crear un nodo en blanco (JSON, TOML, XML, CSV o TS).
- **Vista inicial del editor:** Árbol, Tabla, Código o Grafo al abrir un nodo. Puedes cambiar de vista en cualquier momento dentro del editor.
- **Tema del workspace:** Claro (por defecto), Oscuro o Sistema. El tema afecta a todo `/app` (incluido el editor Monaco y los paneles) y se recuerda entre recargas; la landing y las páginas públicas mantienen siempre su tono claro. También puedes alternar claro/oscuro con el botón de sol/luna de la barra superior.
- **Idioma del workspace:** Español o English para toda la interfaz de `/app` (incluidos mensajes, atajos y ajustes); se guarda en `nodi:v1` y se aplica al instante. La landing pública y la documentación siguen en español.
- **Versiones automáticas:** guarda una copia en el historial del nodo al salir del editor si hubo cambios.
- **Reducir animaciones:** desactiva animaciones y transiciones del workspace; además se sigue respetando `prefers-reduced-motion` del sistema.
- **Restablecer preferencias:** vuelve a JSON, vista Árbol, tema claro y animaciones normales sin tocar nodos, plantillas, peticiones ni APIs.

Los cambios se guardan al instante en `nodi:v1.settings` y se aplican también tras recargar.

## Isla dinámica de avisos

Las notificaciones tradicionales se sustituyeron por una **isla dinámica flotante** en la parte superior del workspace. Permanece oculta por defecto y aparece con una animación suave cuando una acción publica un estado: guardado, cambio aplicado, error, advertencia o fin de un proceso (por ejemplo, una respuesta recibida en el Playground o una prueba de endpoint terminada). Al **pasar el cursor o enfocar la isla**, se expande con una animación suave tipo isla dinámica mostrando la etiqueta del tono (Listo, Aviso, Error, Información) y el motivo o detalle del aviso (por ejemplo, el código y la duración de una respuesta, o el archivo de backup exportado); mientras está expandida se pausa el cierre automático y la barra de progreso. Se puede cerrar a mano, se reemplaza por el aviso más reciente y respeta `prefers-reduced-motion` y la preferencia **Reducir animaciones**. Algunos avisos incluyen una acción rápida, como **Deshacer** tras eliminar un nodo.

## Almacenamiento local

- **Uso:** medidor de bytes usados sobre el límite de 5 MB y porcentaje, con aviso al superar el 80 %.
- **Contenido guardado:** contadores de nodos, plantillas propias, versiones, peticiones, entornos, APIs y endpoints, más un **desglose por tipo** en bytes (incluidos los ajustes).
- **Copia de recuperación:** si `nodi:v1` estaba corrupto o era de una versión futura, puedes descargar el texto original o descartar la copia.
- **Recordatorio de backup:** Nodi cuenta los cambios en datos desde el último backup y muestra un aviso en Inicio al llegar a 10 cambios sin respaldar, con acciones **Exportar backup** y **Más tarde** (lo pospone otros 10 cambios). En Ajustes se ve el estado del backup: fecha del último, cambios acumulados y recomendación.

### Backup y restauración

- **Exportar backup:** descarga `nodi-backup-<fecha>.json` con nodos, historial de versiones, peticiones, entornos, APIs, plantillas propias y preferencias.
- **Restaurar backup:** valida el archivo JSON, muestra un resumen de lo que contiene y pide confirmación antes de reemplazar **todos** los datos locales. Si el backup supera la cuota de 5 MB no se aplica nada. Acepta también **backups cifrados** pidiendo la contraseña.
- **Backup cifrado:** exporta una copia protegida con AES-GCM (clave derivada con PBKDF2-SHA256 y sal aleatoria). La contraseña no se guarda en ningún sitio; sin ella no se puede restaurar. Al importar un backup cifrado se solicita la contraseña y se descifra antes de validar.
- **Diagnóstico:** exporta un JSON con versión, idioma, tema, navegador y contadores/desglose de almacenamiento (sin el contenido de nodos, peticiones ni secretos) para adjuntar en un reporte de bug.
- **Exportar/importar selección:** exporta solo los nodos, peticiones, entornos, APIs o plantillas que marques en un bundle `nodi-project-bundle`. Al exportar una API se incluyen automáticamente los nodos que usan sus endpoints. Al importar nunca se sobrescriben los datos actuales: los ids, endpoints y slugs repetidos se renombran y las referencias de nodos de las APIs se remapean; si algo no cabe en los 5 MB no se aplica nada.
- **PWA y caché:** el service worker se genera en cada build con una versión de caché única, precachea el shell y cachea assets de `_astro`, fuentes, iconos, animaciones y Monaco para uso offline; las cabeceras de `vercel.json`/`public/_headers` aplican caché inmutable a `_astro` y `no-cache` a `sw.js`.

### Gestión de datos

Puedes borrar por ámbitos (con confirmación y sin tocar el resto):

- Todos los **nodos** y su historial de versiones (las plantillas propias se conservan).
- Solo el **historial de versiones** de todos los nodos, sin tocar los nodos actuales.
- Los datos del **Playground** (peticiones y entornos).
- Todas las **APIs locales** y sus endpoints.
- **Todos los datos locales**, incluidas plantillas propias y preferencias (deja el workspace como recién abierto).

Las variables de sesión del Playground nunca se guardan en `nodi:v1`.

## Cuenta y sincronización

En modo invitado no hay sesión: se muestra el estado **Modo invitado**, la sincronización en la nube desactivada y las opciones de login/cierre deshabilitadas hasta configurar Supabase y GitHub (F4). El botón **Conectar GitHub** abre el aviso honesto de que el modo conectado no está disponible en esta instancia.

## APIs locales y credenciales

- Lista de tus APIs locales con enlace directo al editor, slug y última ejecución.
- **API keys** y **secretos por API** requieren conectar GitHub y publicar APIs (F8). En invitado puedes diseñar y probar tus APIs en local desde el Playground con todas sus operaciones y traza.
