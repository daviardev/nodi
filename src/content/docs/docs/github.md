---
title: GitHub
description: Cómo funcionará la integración con GitHub en Nodi y qué puedes hacer mientras tanto.
---

:::caution[En roadmap (F5)]
La integración completa con GitHub (listar repos, ramas y archivos, diff y commit) requiere conectar la cuenta con Supabase configurado y todavía no está activa. En modo invitado puedes editar nodos, exportar/importar los 5 formatos y probar tus APIs en local.
:::

## Flujo previsto

1. Conecta tu cuenta de GitHub (OAuth con scope `repo`).
2. Elige repositorio y rama; explora carpetas y archivos con extensiones soportadas (`.json`, `.toml`, `.xml`, `.csv`, `.ts`).
3. Abre un archivo como nodo nuevo o vincúlalo a un nodo existente (`repo`, `branch`, `path`, `lastCommitSha`).
4. Edita en Nodi, revisa el **diff** línea a línea y escribe el mensaje de commit.
5. Pulsa **Commit y push** a la rama elegida. Nunca se hace force-push.
6. Si el archivo remoto cambió desde la última lectura, Nodi muestra un conflicto y pide recargar o confirmar antes de sobrescribir.

## Seguridad

- El token de GitHub se guarda cifrado en el servidor (AES-256-GCM) y nunca se expone al cliente ni se escribe en logs.
- Las llamadas a la API de GitHub se hacen desde el servidor; la UI nunca maneja el token.
- Solo se accede a los repositorios que el usuario elige.

Puedes seguir el avance en el [roadmap](/changelog/#roadmap).
