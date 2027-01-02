---
title: Automatizaciones (v1.1)
description: "Tareas programadas por cron previstas para la versión 1.1 de Nodi: alcance, acciones y estado del roadmap."
---

:::caution[Planificado para v1.1]
Las automatizaciones todavía no están implementadas. Esta página resume el alcance previsto para que puedas planificarlas.
:::

Nodi v1.1 añadirá tareas programadas por cron con zona horaria:

- **Empujar un nodo a GitHub:** commitear un nodo a un archivo y rama de un repositorio.
- **Traer un archivo de GitHub:** importar un archivo remoto como nodo o actualizar uno existente.
- **Ejecutar una petición:** lanzar una petición guardada del Playground.
- **Ejecutar un endpoint:** invocar un endpoint de una API propia.

Cada tarea tendrá nombre, expresión cron legible, timezone, toggle activo, botón «ejecutar ahora» e historial de ejecuciones con estado, duración y error. El disparo se hará mediante `POST /api/cron/tick` protegido con `CRON_SECRET` y configurado con el cron de Vercel.

Síguen el avance en el [roadmap](/changelog/#roadmap) y en el [ROADMAP del repositorio](https://github.com/daviardev/nodi/blob/main/ROADMAP.md).
