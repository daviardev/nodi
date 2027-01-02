# Seguridad

Nos tomamos en serio la seguridad de Nodi y de quienes lo usan o despliegan. Si encuentras una vulnerabilidad, **no la publiques en un issue abierto**.

## Reportar una vulnerabilidad

Usa los [GitHub Security Advisories](https://github.com/daviardev/nodi/security/advisories/new) del repositorio para enviar un reporte privado. Incluye, si puedes:

- Descripción del problema y su impacto.
- Pasos para reproducirlo o una prueba de concepto.
- Versión, navegador o entorno afectado.
- Cualquier mitigación que hayas detectado.

Acusaremos recibo lo antes posible y te mantendremos al tanto del proceso. Te pedimos que nos des un margen razonable para publicar un parche antes de hacer público el hallazgo.

## Alcance

Nos interesan especialmente:

- **XSS y escape:** cualquier forma de inyectar HTML/JS con datos del usuario (el proyecto prohíbe `dangerouslySetInnerHTML` con contenido de usuario, `eval` y `new Function`).
- **Secretos:** exposición de tokens de GitHub, `SUPABASE_SERVICE_ROLE_KEY`, claves de cifrado o secretos de API en cliente, logs, respuestas o el repositorio.
- **Autorización y RLS:** acceso a nodos, APIs o secretos de otro usuario, o falta de comprobación de propiedad en rutas de servidor.
- **SSRF:** peticiones salientes del servidor hacia `localhost`, redes privadas, enlaces locales, metadata cloud o redirecciones hacia esos rangos.
- **APIs públicas:** endpoints no publicados accesibles, API keys filtradas o comparadas de forma insegura, rate limit ausente y validación de entrada insuficiente.
- **Cifrado:** tokens de GitHub y secretos de API deben guardarse cifrados con AES-256-GCM y nonce aleatorio.
- **Dependencias:** vulnerabilidades conocidas y explotables en nuestras dependencias directas.

## Fuera de alcance

- Reportes automáticos sin impacto demostrable (por ejemplo, cabeceras ausentes sin escenario de explotación).
- Ataques que requieran acceso físico al dispositivo o una cuenta de navegador comprometida.
- Ingeniería social contra las personas mantenedoras.
- La instancia de desarrollo local sin datos reales.

## Cómo protegemos el proyecto

El modelo de seguridad completo, con el detalle técnico, está en [`AGENTS.md` §14](./AGENTS.md#14-seguridad-no-negociable). En resumen:

- RLS obligatorio en todas las tablas de Supabase; `service_role` solo en rutas de servidor que validan sesión y propiedad.
- Tokens de GitHub cifrados con AES-256-GCM; API keys hasheadas con SHA-256 y comparación en tiempo constante.
- `safeFetch` con resolución DNS y bloqueo de rangos privados, loopback, link-local y metadata, revalidando redirecciones.
- Límites de tamaño y tiempo en peticiones y cuerpos; logs de API sin cuerpos ni cabeceras sensibles y con retención de 14 días.
- Sin `eval` ni ejecución dinámica; validación con Zod en todos los límites.

## Versiones soportadas

La versión estable actual es **1.0.x** (`v1.0.0`, modo invitado/local). Las correcciones de seguridad se aplican sobre la rama `main` y se publicarán como parches de la serie 1.0.x. Las fases con backend (F4/F5/F8) siguen pendientes y se revisarán antes de exponer rutas de servidor.

Gracias por ayudar a mantener Nodi seguro.
