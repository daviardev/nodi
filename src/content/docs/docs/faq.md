---
title: FAQ
description: "Preguntas frecuentes sobre Nodi: cuentas, datos, formatos, APIs locales y self-hosting."
---

## ¿Necesito una cuenta para usar Nodi?

No. El modo invitado permite crear, editar, exportar e importar nodos, usar plantillas, probar APIs en el Playground y diseñar y probar APIs propias en local. Todo se guarda en tu navegador.

## ¿Dónde se guardan mis datos en modo invitado?

En `localStorage` de este navegador bajo la clave `nodi:v1`, con un límite de 5 MB. Si borras los datos del navegador o cambias de dispositivo no estarán disponibles; exporta un backup JSON desde el aviso de cuota o exportando tus nodos.

## ¿Por qué una URL `/api/d/...` funciona en local?

En modo invitado el Playground detecta las URLs del mismo origen que empiezan por `/api/d/<slug>/...`, busca la API local con ese slug en `nodi:v1` y ejecuta el endpoint en un sandbox en memoria, sin hacer ninguna petición de red. La respuesta incluye una pestaña **Traza** con el detalle de cada paso.

## ¿Las pruebas modifican mis nodos?

No. Tanto «Probar» en el constructor como las llamadas locales del Playground se ejecutan sobre una copia de los datos; los cambios se descartan al terminar.

## ¿Puedo publicar una API con URL pública?

La publicación con URL pública, API keys, CORS, rate limit y logs está planificada para la fase F8 y requiere conectar GitHub + Supabase. En invitado verás el diálogo honesto al pulsar **Publicar**.

## ¿Qué pasa si cambio de formato y el formato no admite mis datos?

Se muestra un diálogo de pérdida o error y el árbol canónico nunca se modifica. Puedes mantener el formato actual o cambiar solo la representación.

## ¿Cómo se importan archivos?

Usa **Importar archivo** en el dashboard o en el editor. Se detecta el formato por extensión (`.json`, `.toml`, `.xml`, `.csv`, `.ts`), se crea un nodo nuevo con el nombre del archivo y se muestran los avisos de pérdida si los hay.

## ¿Puedo desplegar mi propia instancia?

Sí, es open source MIT. Sigue la guía de [Self-hosting](/docs/self-hosting/). Sin variables de entorno funciona en modo invitado; para la nube y GitHub necesitas Supabase y una OAuth App de GitHub.

## ¿Nodi usa `eval`?

No. Las expresiones `{{...}}` y los flujos usan resolución segura de rutas; el parser de TS admite solo literales y los codecs no ejecutan código.

## ¿Dónde reporto un bug o una vulnerabilidad?

Bugs y mejoras en [GitHub Issues](https://github.com/daviardev/nodi/issues). Vulnerabilidades de forma privada según [`SECURITY.md`](https://github.com/daviardev/nodi/blob/main/SECURITY.md).
