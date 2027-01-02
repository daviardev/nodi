import { HERO_DEMO_MESSAGES } from '../lib/hero-demo-messages'
import { es as appEs } from './app-es'

/**
 * Nodi · Diccionario de UI en español (D-07).
 * Fuente única del copy visible: los componentes no deben hardcodear textos.
 * La app cliente importa `app-es.ts`; este diccionario completo es para páginas
 * públicas, docs y tests.
 */
export const es = {
  ...appEs,
  site: {
    repoUrl: 'https://github.com/daviardev/nodi',
    issuesUrl: 'https://github.com/daviardev/nodi/issues',
    discussionsUrl: 'https://github.com/daviardev/nodi/discussions',
    contributeUrl: 'https://github.com/daviardev/nodi/blob/main/README.md#contribuir',
    license: 'MIT'
  },
  docsUi: {
    pageEyebrow: 'Documentación',
    topNavLabel: 'Enlaces rápidos de Nodi',
    topNav: {
      home: 'Web',
      app: 'Workspace',
      apis: 'APIs',
      playground: 'Playground'
    },
    sidebar: {
      openApp: 'Abrir workspace',
      home: 'Inicio',
      changelog: 'Changelog',
      openSource: 'Open source'
    }
  },
  meta: {
    home: {
      title: 'Editor visual de datos, formatos y APIs sin código',
      description:
        'Edita estructuras sin código: JSON, TOML, XML, CSV y TS, Playground, APIs locales y plantillas. Open source, sin cuenta y con backup en tu navegador.'
    },
    ogImageAlt: 'Nodi · Edita estructuras sin escribir código'
  },
  home: {
    header: {
      homeLabel: 'Nodi · Inicio',
      navLabel: 'Navegación principal',
      mobileNavLabel: 'Navegación móvil',
      nav: {
        product: 'Producto',
        templates: 'Plantillas',
        apis: 'APIs',
        docs: 'Docs',
        github: 'GitHub'
      },
      navDescriptions: {
        product: 'Editor visual, 5 formatos, plantillas y todo lo que puedes construir.',
        templates: 'Estructuras listas para empezar: APIs, usuarios, productos y más.',
        apis: 'Diseña, prueba y publica APIs con flujos visuales sobre tus nodos.',
        docs: 'Guías de uso, formatos, APIs y self-hosting paso a paso.',
        github: 'Código fuente, issues y contribuciones del proyecto open source (MIT).'
      },
      explore: 'Explorar',
      expandHint: 'Pasa el cursor para ver las secciones',
      login: 'Iniciar sesión',
      createNode: 'Crear nodo',
      openMenu: 'Abrir menú',
      closeMenu: 'Cerrar menú'
    },
    hero: {
      lockupLabel: 'Nodi',
      ossPill: 'Open source · MIT',
      ossPillLabel: 'Open source · MIT — Ver Nodi en GitHub',
      headline: {
        line1: 'Edita estructuras',
        accent: 'sin escribir',
        line2: 'código'
      },
      subtitle:
        'Conecta nodos, organiza datos y exporta a JSON, TOML, XML, CSV o TS — o conviértelos en una API. Visual, o en código cuando quieras.',
      ctaPrimary: 'Crear nuevo nodo',
      ctaSecondary: 'Continúa con GitHub',
      ctaPrimaryNote: 'Sin cuenta · se guarda en este navegador',
      ctaSecondaryNote: 'Nube + GitHub',
      repoLink: 'Ver código en GitHub',
      demo: {
        jsonOutputTitle: 'Salida JSON',
        validatedChip: 'Validado ✓',
        fieldsChip: '3 campos · 0 errores',
        caption: 'Demo interactiva: toca un nodo para probarlo',
        openLabel: 'Abrir demo interactiva de',
        mobileTitle: 'Preludio interactivo',
        mobileText: 'Edita api_config y míralo como JSON, TOML, XML, CSV, TS o respuesta de API.',
        mobileHint: 'Sin cuenta · no se guarda nada',
        closeLabel: 'Cerrar demo',
        viewLabel: 'Vista',
        fieldsTitle: 'Campos',
        fieldsHint: 'Edita y mira el resultado',
        modes: {
          file: 'Archivo',
          api: 'API'
        },
        formatLabel: 'Formato',
        copy: 'Copiar',
        copied: 'Copiado ✓',
        copyError: 'No se pudo copiar',
        send: 'Enviar',
        sending: 'Enviando…',
        resend: 'Enviar de nuevo',
        apiHint: 'Pulsa Enviar para simular la petición',
        statusOk: '200 OK',
        tryWith: 'Probar con',
        messages: HERO_DEMO_MESSAGES
      }
    },
    authNotice: appEs.app.authNotice,
    landing: {
      demo: {
        eyebrow: 'Demo en vivo',
        showcaseEyebrow: 'La app en movimiento',
        showcaseTitle: 'Así se ve Nodi por dentro',
        showcaseText: 'GIF reales del workspace local: editor, formatos, Playground y APIs.',
        showcaseEditorAlt: 'GIF del editor de Nodi: árbol, grafo, código y modo oscuro',
        showcaseEditorCaption: 'Editor: Árbol · Grafo · Código · tema oscuro',
        showcasePlaygroundAlt: 'GIF del Playground de Nodi enviando una petición y viendo el árbol',
        showcasePlaygroundCaption: 'Playground: petición, respuesta en árbol y código',
        title: 'Tu estructura, en cinco formatos.',
        accent: 'sin escribir código.',
        text: 'Elige una muestra y cambia de formato: Nodi usa los mismos codecs reales del editor y te avisa cuando un formato pierde datos.',
        sampleLabel: 'Muestra',
        formatLabel: 'Formato',
        outputLabel: 'Salida',
        warningsLabel: 'Avisos',
        errorLabel: 'No se pudo exportar',
        openEditor: 'Abrir el editor',
        copy: 'Copiar',
        copied: 'Copiado ✓',
        copyError: 'No se pudo copiar',
        samples: {
          api_config: 'Configuración de API',
          usuarios: 'Lista de usuarios',
          producto: 'Producto XML',
          settings: 'Settings TOML'
        }
      },
      tour: {
        eyebrow: 'Recorrido por /app',
        title: 'Cada apartado del workspace,',
        accent: 'explicado y jugable.',
        text: 'Ocho paradas para entender Nodi de principio a fin. En cada una encontrarás qué es y para qué sirve, qué hace exactamente, casos de uso reales, cómo se usa paso a paso con el resultado que obtienes, preguntas frecuentes, atajos, conexiones con otros apartados y una demo interactiva para probarlo sin tocar tus datos.',
        metaHighlights: [
          '8 apartados explicados en profundidad',
          'Demostraciones interactivas en cada uno',
          'Progreso guardado mientras exploras',
          'Sin cuenta y sin modificar tu workspace'
        ],
        tabsLabel: 'Apartados del workspace',
        demoBadge: 'Demo interactiva',
        feasibilityNote:
          'Simulación interactiva en tu navegador: no guarda datos, no hace peticiones reales y no modifica tu workspace. Cuando quieras probar de verdad, abre el apartado con el botón principal.',
        glossaryTitle: 'Conceptos clave para entender Nodi',
        glossary: [
          {
            term: 'Nodo',
            definition:
              'Documento de datos con nombre, formato de salida y un árbol de valores. Es la unidad central de Nodi: todo (nodos, plantillas, respuestas y registros de una API) se apoya en ellos.'
          },
          {
            term: 'Árbol canónico',
            definition:
              'La fuente de verdad de un nodo: el mismo dato se ve como Árbol, Tabla, Código o Grafo y como JSON, TOML, XML, CSV o TS. Cambiar de formato o de vista no modifica los datos.'
          },
          {
            term: 'Plantilla',
            definition:
              'Estructura de partida reutilizable. Las integradas vienen con Nodi; las propias se guardan desde el editor o se importan como archivo .nodi-template.'
          },
          {
            term: 'API local',
            definition:
              'Proyecto de API con endpoints y flujos que vive en tu navegador. Se diseña, se prueba en sandbox y se ejecuta desde el Playground en rutas /api/d/<slug>/... sin publicar nada en internet.'
          },
          {
            term: 'Sandbox',
            definition:
              'Copia temporal de los datos para probar endpoints. Los cambios de un flujo de prueba se descartan al terminar, así que puedes experimentar sin miedo.'
          },
          {
            term: 'Invitado y conectado',
            definition:
              'En invitado todo vive en este navegador (nodi:v1, límite de 5 MB). Al conectar GitHub y Supabase se añaden nube, GitHub y publicación; la integración real está pendiente por D-21.'
          }
        ],
        labels: {
          whatFor: 'Para qué sirve',
          highlights: 'Qué hace exactamente',
          useCases: 'Casos de uso reales',
          howItWorks: 'Cómo se usa paso a paso',
          faq: 'Preguntas frecuentes',
          connects: 'Se conecta con',
          tips: 'En resumen',
          glossaryToggle: 'Ver glosario de conceptos'
        },
        progress: {
          title: 'Tu recorrido',
          visited: '{visited} de {total} apartados explorados',
          current: 'Apartado {n} de {total}: {label}',
          prev: '← Anterior',
          next: 'Siguiente →',
          nextNamed: 'Siguiente: {label}',
          done: '¡Recorrido completo! Ya conoces los 8 apartados de Nodi.'
        },
        shortcutsTitle: 'Atajos que funcionan en todo /app',
        shortcuts: [
          { keys: '⌘K', label: 'Paleta de comandos: salta a cualquier pantalla o acción' },
          { keys: '?', label: 'Chuleta de atajos de teclado' },
          { keys: '⌘S', label: 'Guardar nodo, petición o endpoint' },
          { keys: '⌘N', label: 'Crear un nodo nuevo desde el workspace' },
          { keys: '⌘E', label: 'Exportar el nodo abierto en su formato activo' },
          { keys: 'PWA', label: 'Instalar y seguir trabajando sin conexión' }
        ],
        tabs: {
          home: {
            label: 'Inicio',
            route: '/app',
            title: 'Inicio: tu panel de trabajo',
            tagline: 'Lo reciente, crear en un clic y el estado de tu almacenamiento.',
            whatFor:
              'Es la primera pantalla al abrir /app y el punto de partida de todo lo demás. Reúne los nodos recientes para retomar donde lo dejaste, la hoja Crear nuevo nodo (en blanco o desde plantilla), las plantillas destacadas, los accesos rápidos a Playground y APIs, el medidor de los 5 MB del modo invitado y los avisos de backup y de cuenta. Sirve para empezar rápido sin recordar rutas ni IDs.',
            highlights: [
              'Recientes con nombre, formato, tamaño y última edición.',
              'Crear un nodo en blanco o desde una plantilla integrada o propia.',
              'Medidor de almacenamiento local con límite de 5 MB en invitado.',
              'Recordatorio de backup cada 10 cambios y acceso directo para exportarlo.',
              'Plantillas destacadas y accesos rápidos a Playground, APIs, Plantillas y Ajustes.',
              'Aviso claro de modo invitado o conectado y estado de la nube.'
            ],
            useCases: [
              'Retomar un nodo que dejaste a medias sin buscarlo en la lista Nodos.',
              'Crear un pedido, inventario o configuración desde una plantilla en dos clics.',
              'Ver cuánto espacio te queda en el navegador y exportar un backup antes de llenarlo.',
              'Saber si estás en modo invitado o conectado y qué implica cada uno.',
              'Descubrir las plantillas y accesos rápidos cuando todavía no conoces el workspace.',
              'Volver al último nodo editado después de recargar la página.'
            ],
            steps: [
              {
                title: 'Elige cómo empezar',
                text: 'Pulsa Crear nuevo nodo y decide entre un nodo en blanco o una plantilla. Ponle nombre y formato de salida.',
                result: 'Se crea el nodo en nodi:v1 y se abre el editor listo para añadir campos.'
              },
              {
                title: 'Retoma lo reciente',
                text: 'Cada tarjeta de recientes recuerda nombre, formato, tamaño y cuándo lo editaste por última vez.',
                result: 'Un clic abre el editor con el último estado guardado del nodo.'
              },
              {
                title: 'Vigila el almacenamiento',
                text: 'El medidor muestra cuánto ocupas y qué parte corresponde a nodos, peticiones, APIs y plantillas.',
                result:
                  'Si llegas a 5 MB se bloquea la escritura y se ofrece exportar un backup sin perder lo guardado.'
              },
              {
                title: 'Exporta a tiempo',
                text: 'Cada 10 cambios aparece un recordatorio: exporta un backup JSON o cifrado y guárdalo fuera del navegador.',
                result: 'Descargas un archivo restaurable desde Ajustes o desde el aviso.'
              }
            ],
            faq: [
              {
                q: '¿Dónde viven mis nodos si no he conectado una cuenta?',
                a: 'En el almacenamiento local del navegador (clave nodi:v1) con un máximo de 5 MB. Si borras los datos del navegador o cambias de dispositivo no estarán ahí salvo que hayas exportado un backup.'
              },
              {
                q: '¿Qué ocurre al superar los 5 MB?',
                a: 'La aplicación bloquea nuevas escrituras, conserva lo que ya estaba guardado y muestra un diálogo con Exportar backup y la opción de conectar GitHub. No borra tus datos para hacer sitio.'
              },
              {
                q: '¿Necesito cuenta para probar Nodi?',
                a: 'No. En invitado puedes crear y editar nodos, usar plantillas, exportar e importar archivos, probar tu Playground y diseñar APIs locales en sandbox. Conectar GitHub aporta nube, GitHub y publicación.'
              }
            ],
            connectsTo: [
              { tab: 'nodes', reason: 'Ver y filtrar todos tus nodos guardados' },
              { tab: 'templates', reason: 'Crear desde una estructura ya hecha' },
              { tab: 'settings', reason: 'Backups, tema, idioma y limpieza de datos' }
            ],
            tips: [
              'Paleta global con ⌘K',
              'Recordatorio de backup',
              'Límite invitado de 5 MB',
              'Crear en blanco o desde plantilla'
            ],
            ctaLabel: 'Abrir Inicio',
            ctaHref: '/app',
            docsLabel: 'Guía de inicio rápido',
            docsHref: '/docs/inicio-rapido/'
          },
          nodes: {
            label: 'Nodos',
            route: '/app/nodos',
            title: 'Nodos: tu biblioteca de datos',
            tagline: 'Buscar, filtrar, importar, exportar y borrar con red de seguridad.',
            whatFor:
              'Lista todos los nodos guardados en nodi:v1 y es el gestor central de tu biblioteca. Desde aquí buscas por nombre, filtras por formato, ordenas por fecha o nombre, abres el editor, renombras, duplicas, importas archivos de los cinco formatos, exportas en bloque, borras con confirmación y ves qué APIs dependen de un nodo antes de eliminarlo.',
            highlights: [
              'Búsqueda instantánea por nombre sin distinguir mayúsculas ni acentos.',
              'Filtro por formato (JSON, CSV, XML, TOML, TS) y orden por fecha o nombre.',
              'Selección múltiple para exportar, borrar o deshacer el borrado desde la isla.',
              'Importar archivos arrastrándolos a la pantalla o desde el botón Importar.',
              'Aviso de integridad: si un nodo alimenta una API local, se listan los endpoints afectados antes de borrar.',
              'Exportación en lote y recuperación inmediata con Deshacer tras un borrado.'
            ],
            useCases: [
              'Encontrar un nodo por nombre o dejar a la vista solo los CSV de inventario.',
              'Importar un JSON, XML, CSV, TOML o TS que te pasó un cliente y editarlo al momento.',
              'Seleccionar varios nodos para exportarlos como backup o como bundle de proyecto.',
              'Borrar un nodo que alimenta una API local y ver antes qué endpoints se ven afectados.',
              'Duplicar un nodo para hacer una variante sin tocar el original.',
              'Revisar de un vistazo qué nodos ocupan más espacio o se editaron recientemente.'
            ],
            steps: [
              {
                title: 'Busca y filtra',
                text: 'Escribe en Buscar y combina con el filtro de formato o el orden por fecha o nombre.',
                result: 'La lista muestra solo los nodos que coinciden y te dice cuántos hay.'
              },
              {
                title: 'Abre o importa',
                text: 'Pulsa un nodo para editarlo o arrastra archivos de los formatos soportados para crear nodos nuevos.',
                result:
                  'El editor se abre con el árbol listo o aparece el nodo importado en la lista.'
              },
              {
                title: 'Trabaja en bloque',
                text: 'Marca los nodos que quieras con las casillas o selecciona todos los visibles.',
                result: 'Puedes exportar la selección o borrarla en una sola acción.'
              },
              {
                title: 'Borra con red de seguridad',
                text: 'Al borrar se pide confirmación y, si el nodo lo usa alguna API, se avisa de los endpoints afectados.',
                result:
                  'El borrado se puede deshacer desde la isla de avisos durante unos segundos.'
              }
            ],
            faq: [
              {
                q: '¿Cómo importo un archivo a Nodi?',
                a: 'Arrástralo sobre la pantalla de Nodos o pulsa Importar y elige el archivo. La extensión decide el formato (.json, .toml, .xml, .csv, .ts) y el nombre del archivo pasa a ser el nombre del nodo.'
              },
              {
                q: '¿Qué pasa si borro un nodo que usa una API?',
                a: 'Antes de confirmar se listan los endpoints que lo referencian en pasos data.*. Puedes cancelar o continuar con conocimiento del impacto; la app no modifica la API por su cuenta.'
              },
              {
                q: '¿Puedo recuperar un nodo borrado?',
                a: 'Sí, inmediatamente después del borrado aparece un aviso con la acción Deshacer. Si ya pasó el aviso, tendrías que restaurarlo desde un backup o desde el historial de versiones del propio nodo si aún lo conservas.'
              }
            ],
            connectsTo: [
              { tab: 'editor', reason: 'Abrir un nodo y editar sus campos' },
              { tab: 'apis', reason: 'Avisar qué endpoints usan un nodo antes de borrarlo' },
              { tab: 'settings', reason: 'Exportar bundles y backups de toda la biblioteca' }
            ],
            tips: [
              'Arrastra archivos para importar',
              'Aviso de integridad con APIs',
              'Deshacer tras borrar',
              'Selección múltiple y exportación en lote'
            ],
            ctaLabel: 'Abrir Nodos',
            ctaHref: '/app/nodos',
            docsLabel: 'Guía del editor',
            docsHref: '/docs/editor/'
          },
          editor: {
            label: 'Editor',
            route: '/app/nodos/:id',
            title: 'Editor de nodo: el corazón de Nodi',
            tagline: 'Árbol, Tabla, Código y Grafo sobre el mismo árbol canónico.',
            whatFor:
              'Edita un nodo por clave y valor, como tabla, como texto o como grafo y observa que las cuatro vistas siempre muestran el mismo dato. Incluye deshacer y rehacer, autosave con 600 ms de espera, búsqueda y reemplazo, pegar contenido de cualquier formato, selector de formato de salida con avisos de pérdida, historial de versiones local, validación con JSON Schema y exportación e importación.',
            highlights: [
              'Vista Árbol: filas clave → valor con tipos coloreados, anidación, drag & drop, menú contextual y atajos de teclado.',
              'Vista Tabla tipo hoja de cálculo para arreglos de objetos: pegar TSV/CSV, editar celdas, añadir o eliminar filas, renombrar columnas y rellenar hacia abajo.',
              'Vista Código con Monaco y temas claro/oscuro de marca: edición validada y errores con ruta.',
              'Vista Grafo SVG: plegar nodos, arrastrar el lienzo, zoom, pinza táctil y exportar como SVG o PNG.',
              'Autosave, deshacer y rehacer (hasta 50 pasos), búsqueda y reemplazo, plegar y desplegar todo.',
              'Cambio de formato JSON, TOML, XML, CSV o TS con diálogo de pérdida y descarga; validación contra JSON Schema y botón para inferirlo desde el nodo.',
              'Historial de versiones local: guardar, etiquetar, comparar dos versiones, restaurar con copia previa y eliminar.'
            ],
            useCases: [
              'Corregir un puerto o una URL en un JSON grande sin contar llaves.',
              'Pegar filas desde Excel o Google Sheets en la vista Tabla y copiarlas de vuelta en TSV.',
              'Cambiar de JSON a TOML, XML, CSV o TS con un aviso claro si se pierden datos.',
              'Comparar dos versiones del historial, restaurar una anterior o validar contra un JSON Schema.',
              'Pegar un XML o CSV que te pasaron y revisar la estructura en el Grafo antes de guardar.',
              'Diccionario y configuración de API con vista de tabla para revisar todos los endpoints de un vistazo.'
            ],
            steps: [
              {
                title: 'Elige la vista',
                text: 'Árbol para detalle, Tabla para arreglos de objetos, Código para texto y Grafo para el panorama general.',
                result: 'La vista cambia sin perder el foco ni la posición del árbol canónico.'
              },
              {
                title: 'Edita sin miedo',
                text: 'Cada cambio entra en el historial de deshacer y se guarda automáticamente a los 600 ms o al salir.',
                result:
                  'La barra de estado muestra Guardando… y luego Guardado ✓; si falla la cuota se ofrece exportar el backup.'
              },
              {
                title: 'Cambia el formato o valida',
                text: 'Abre el selector de formato para exportar otro formato o valida el nodo contra un JSON Schema.',
                result:
                  'Si el formato no es representable (por ejemplo CSV con raíz no tabular) se avisa y no se borran datos; si la validación falla se indica la ruta.'
              },
              {
                title: 'Historial, plantillas y exportación',
                text: 'Guarda el nodo como plantilla, abre el historial de versiones o descarga el archivo con ⌘E.',
                result:
                  'La plantilla queda en Mis plantillas, la versión en nodi:v1.versions y el archivo se descarga en el formato activo.'
              }
            ],
            faq: [
              {
                q: '¿Por qué cambiar de formato no rompe mis datos?',
                a: 'Porque el árbol canónico es la fuente de verdad y los formatos son solo serializaciones. Si un formato no puede representar la estructura, se avisa con un diálogo de pérdida o un error y se conserva el árbol intacto.'
              },
              {
                q: '¿Dónde se guarda el historial de versiones?',
                a: 'En tu navegador, dentro de nodi:v1.versions, con un máximo de 20 versiones por nodo. Puedes etiquetarlas, comparar dos versiones y restaurar una copia previa; se guarda una copia automática antes de restaurar.'
              },
              {
                q: '¿Se guarda solo cuando pulso ⌘S?',
                a: 'No. El autosave se dispara a los 600 ms del último cambio y también al salir del editor; ⌘S fuerza el guardado inmediato y el estado aparece en la barra inferior.'
              }
            ],
            connectsTo: [
              { tab: 'templates', reason: 'Guardar este nodo como plantilla reutilizable' },
              { tab: 'playground', reason: 'Convertir una respuesta en un nodo editable' },
              { tab: 'apis', reason: 'Usar el nodo como tabla de datos de una API' }
            ],
            tips: [
              'Undo/redo hasta 50 pasos',
              'Monaco y SVG propios',
              'Atajos ⌘Z, ⇧⌘Z, ⌘E, ⌘S',
              'Historial local de 20 versiones'
            ],
            ctaLabel: 'Crear un nodo',
            ctaHref: '/app?nuevo=1',
            docsLabel: 'Guía del editor',
            docsHref: '/docs/editor/'
          },
          templates: {
            label: 'Plantillas',
            route: '/app/plantillas',
            title: 'Plantillas: empieza con algo útil',
            tagline: 'Diez estructuras integradas y tus propias plantillas reutilizables.',
            whatFor:
              'Galería de plantillas integradas (pedidos, inventario, clientes, presupuesto, tareas y configuraciones en cinco formatos) y de tus plantillas propias. Crear desde plantilla abre un nodo nuevo en tu navegador; guardar un nodo como plantilla lo deja disponible para la próxima vez. Puedes editar nombre y descripción, duplicar, eliminar con confirmación y exportar o importar archivos .nodi-template para llevarlas a otro navegador.',
            highlights: [
              'Diez plantillas integradas: pedidos, usuarios, inventario, clientes, presupuesto, tareas, api_config, settings, producto y tipos_pedido.',
              'Mis plantillas: guarda cualquier nodo desde el editor con nombre y descripción.',
              'Editar nombre y descripción, duplicar, usar y eliminar plantillas propias.',
              'Exportar e importar plantillas como archivo .nodi-template.',
              'Vista previa del contenido real en su formato antes de usarla.',
              'Crear desde plantilla siempre genera un nodo nuevo: nunca modifica el original.'
            ],
            useCases: [
              'Abrir un inventario o una lista de clientes lista para editar sin partir de cero.',
              'Guardar como plantilla un presupuesto mensual que repites con pequeños cambios.',
              'Editar, duplicar o eliminar tus plantillas propias sin tocar los nodos originales.',
              'Exportar una plantilla como archivo .nodi-template e importarla en otro navegador.',
              'Empezar con la estructura correcta de XML o TOML sin recordar la sintaxis.',
              'Tener a mano plantillas de configuración para nuevos proyectos o APIs.'
            ],
            steps: [
              {
                title: 'Explora la galería',
                text: 'Las integradas están agrupadas por uso y formato; las propias viven en la pestaña Mis plantillas.',
                result:
                  'Al seleccionar una tarjeta ves su contenido real en el panel de vista previa.'
              },
              {
                title: 'Crea un nodo',
                text: 'Pulsa Usar plantilla y elige un nombre y formato si lo necesitas.',
                result:
                  'Se crea un nodo nuevo independiente con una copia de la estructura y se abre el editor.'
              },
              {
                title: 'Guarda las tuyas',
                text: 'Desde el editor pulsa Guardar plantilla, escribe un nombre y una descripción.',
                result: 'La plantilla aparece en Mis plantillas y en la hoja Crear nuevo nodo.'
              },
              {
                title: 'Organiza y comparte',
                text: 'Edita nombre o descripción, duplica una plantilla o expórtala como .nodi-template.',
                result:
                  'Los cambios solo afectan a la plantilla; tus nodos existentes siguen intactos.'
              }
            ],
            faq: [
              {
                q: '¿En qué se diferencian las plantillas integradas de las mías?',
                a: 'Las integradas vienen con Nodi y se pueden usar como punto de partida; las propias se guardan desde el editor en tu navegador, se pueden editar, duplicar y eliminar, y se incluyen en los backups y en la exportación de proyecto.'
              },
              {
                q: '¿Guardar un nodo como plantilla lo modifica?',
                a: 'No. Se guarda una copia de su árbol y formato. Si después editas la plantilla o el nodo, el otro no cambia.'
              },
              {
                q: '¿Puedo compartir una plantilla con otra persona?',
                a: 'Sí. Exporta la plantilla como archivo .nodi-template y la otra persona puede importarla desde la galería de plantillas. El formato de salida se conserva.'
              }
            ],
            connectsTo: [
              { tab: 'home', reason: 'Crear un nodo desde plantilla desde la hoja de inicio' },
              { tab: 'editor', reason: 'Editar los datos creados o guardar el nodo como plantilla' }
            ],
            tips: [
              '10 integradas en 5 formatos',
              'Plantillas propias locales',
              'Import/export .nodi-template',
              'Vista previa real antes de usar'
            ],
            ctaLabel: 'Ver plantillas',
            ctaHref: '/app/plantillas',
            docsLabel: 'Guía de plantillas',
            docsHref: '/docs/plantillas/'
          },
          playground: {
            label: 'Playground',
            route: '/app/playground',
            title: 'Playground: prueba APIs sin salir de Nodi',
            tagline: 'Peticiones REST, variables, respuesta en árbol y conversión a nodo.',
            whatFor:
              'Un cliente REST local para probar APIs externas y tus propias APIs locales. Configura método, URL, params, headers, body y auth, interpola variables de entorno como {{baseUrl}} o {{token}}, envía con cancelación, revisa la respuesta como texto o árbol, guarda peticiones, consulta el historial y convierte la respuesta en un nodo editable. También importa cURL, OpenAPI, colecciones Postman o HAR y ejecuta carpetas con pruebas, mocks y variables encadenadas.',
            highlights: [
              'Método, URL, params, headers, body y auth con interpolación de {{variables}}.',
              'Variables de entorno por proyecto y variables de sesión para secretos que no se guardan.',
              'Enviar y cancelar con AbortController; estado, tiempo, tamaño, headers y body en texto o árbol.',
              'Guardar peticiones, crear carpetas, duplicar, importar/exportar colecciones Postman y OpenAPI, importar cURL y HAR.',
              'Mocks guardados para trabajar sin red, extracción de variables por ruta JSON y snippets cURL/fetch/JS.',
              'Ejecutar URLs /api/d/<slug>/... del mismo origen contra tus APIs locales en sandbox y ver la traza.',
              'Runner de colección con aserciones (estado, contiene, JSON Path, cabecera), extracciones encadenadas e informe.'
            ],
            useCases: [
              'Probar una API pública o privada con Bearer o API key antes de usarla en un flujo.',
              'Llamar a tu API local /api/d/pedidos-api/pedidos y revisar la traza del endpoint en sandbox.',
              'Convertir una respuesta JSON, XML o CSV en un nodo y seguir editándola.',
              'Importar cURL, OpenAPI, colecciones Postman o un HAR y ejecutar una carpeta con pruebas y variables encadenadas.',
              'Guardar una petición con variables reutilizables para repetirla cada semana.',
              'Comparar la misma petición contra un mock local cuando no hay conexión.'
            ],
            steps: [
              {
                title: 'Prepara la petición',
                text: 'Elige método, escribe la URL o pega un cURL; añade headers, body, auth y variables de entorno.',
                result:
                  'Las variables se interpolan al enviar y la URL final se muestra en la petición.'
              },
              {
                title: 'Envía y observa',
                text: 'Pulsa Enviar (⌘/Ctrl + Enter) y revisa estado, tiempo, tamaño, headers y body.',
                result:
                  'Puedes cambiar entre Body y Headers o ver la respuesta como árbol JSON; cancelar detiene la petición.'
              },
              {
                title: 'Reutiliza',
                text: 'Guarda la petición con ⌘S, genera snippets cURL/fetch/JS, extrae variables o ejecuta pruebas.',
                result:
                  'La petición queda en tu lista, las variables extraídas alimentan la siguiente petición y el informe indica pass/fail.'
              },
              {
                title: 'Convierte o encadena',
                text: 'Pulsa Convertir en nodo o llama a una API local desde la pestaña APIs del lateral.',
                result:
                  'Se crea un nodo nuevo editable con la respuesta o se ejecuta el endpoint local en sandbox.'
              }
            ],
            faq: [
              {
                q: '¿Por qué una petición externa falla por red o CORS?',
                a: 'En invitado las peticiones salen directamente desde el navegador y el servidor remoto puede bloquear CORS. La app lo detecta y ofrece el proxy de Nodi o conectar GitHub; el proxy requiere sesión y está pendiente por D-21. Las APIs locales /api/d/... no tienen ese problema.'
              },
              {
                q: '¿Dónde se guardan las variables secretas?',
                a: 'Solo en memoria de la sesión. El entorno persistido guarda únicamente valores no sensibles; al recargar se pierden los secretos y hay que volver a introducirlos.'
              },
              {
                q: '¿Qué significa que una API local se ejecute en sandbox?',
                a: 'Que el endpoint lee y modifica una copia temporal de tus nodos. La respuesta y la traza son reales, pero los cambios no se guardan en nodi:v1 al terminar la prueba.'
              }
            ],
            connectsTo: [
              { tab: 'apis', reason: 'Llamar endpoints locales y revisar su traza' },
              { tab: 'editor', reason: 'Editar el nodo creado al convertir una respuesta' },
              { tab: 'settings', reason: 'Gestionar entornos, backups y datos guardados' }
            ],
            tips: [
              '⌘/Ctrl + Enter envía',
              'Secretos solo en sesión',
              'Sin red: mocks locales',
              'Runner con pruebas y variables'
            ],
            ctaLabel: 'Abrir Playground',
            ctaHref: '/app/playground',
            docsLabel: 'Guía del Playground',
            docsHref: '/docs/playground/',
            note: 'En invitado el envío directo funciona para APIs que permitan CORS y para tus APIs locales en sandbox. El proxy para APIs externas bloqueadas y la sincronización en nube requieren conectar GitHub, pendiente por D-21.'
          },
          apis: {
            label: 'APIs',
            route: '/app/apis',
            title: 'APIs: construye endpoints con flujos visuales',
            tagline: 'CRUD sobre nodos, condiciones, bucles, traza y exportación.',
            whatFor:
              'El constructor de APIs propio. Crea una API con su slug, añade endpoints por método y ruta, define la entrada esperada, arma flujos visuales en pila o en mapa con pasos encadenados y pruébalos en sandbox con traza paso a paso. Los datos viven en tus nodos locales; puedes guardar aserciones por endpoint, ejecutar una API completa y exportarla a JSON, OpenAPI 3.0.3, Postman o un servidor Node standalone sin dependencias.',
            highlights: [
              'Proyectos de API con slug único y endpoints GET, POST, PUT, PATCH y DELETE con rutas /:param.',
              'Generador CRUD desde un nodo: crea los cinco endpoints con flujos data.* y respuestas 200/201/204/404.',
              'Flujos visuales con pila vertical o canvas libre, pasos data.*, http.request, transform.*, text.*, condition, loop y response.',
              'Bucles anidados con límite global de 100 iteraciones, plantillas de flujo y variables {{request.*}}, {{steps.*}}, {{loop.*}} y {{secrets.*}}.',
              'Probar en sandbox con ejemplo de petición, validación de entrada, aserciones guardadas, traza, tiempo y salida por paso.',
              'Integridad nodos ↔ APIs: aviso con endpoints afectados antes de borrar un nodo que alimenta una API.',
              'Exportar/importar API JSON, OpenAPI 3.0.3, Postman y servidor Node standalone; historial de últimas pruebas.'
            ],
            useCases: [
              'Generar en un clic un CRUD de 5 endpoints (GET, GET/:id, POST, PUT, DELETE) desde un nodo de pedidos.',
              'Crear un endpoint que llame a una API externa, filtre la respuesta con transform y devuelva solo lo necesario.',
              'Encadenar endpoints entre sí o llamarlos desde el Playground como si estuvieran publicados.',
              'Exportar la API a OpenAPI 3.0.3, Postman, JSON de backup o un servidor Node standalone.',
              'Recorrer un arreglo con loop y construir una respuesta agregada con data.aggregate.',
              'Probar el CRUD completo con aserciones e informe antes de compartir la API.'
            ],
            steps: [
              {
                title: 'Crea o genera',
                text: 'Nueva API a mano o Generar CRUD desde un nodo con un arreglo de registros.',
                result: 'La API aparece en la lista con sus endpoints y su último estado de prueba.'
              },
              {
                title: 'Diseña el flujo',
                text: 'Añade pasos desde el selector agrupado, conéctalos por orden o arrástralos en la vista Mapa.',
                result:
                  'Cada paso muestra su resumen y las variables disponibles en chips insertables.'
              },
              {
                title: 'Prueba y valida',
                text: 'Abre la pestaña Probar, edita la petición de ejemplo, ejecuta y revisa la traza y las aserciones.',
                result:
                  'La traza indica ok/error y duración por paso; los cambios quedan en sandbox sin tocar tus nodos.'
              },
              {
                title: 'Exporta o conecta',
                text: 'Descarga OpenAPI, Postman, JSON o el servidor Node; llama al endpoint desde el Playground.',
                result:
                  'Obtienes los archivos listos para integrar o una URL local /api/d/<slug>/... para probar la API.'
              }
            ],
            faq: [
              {
                q: '¿Qué es el sandbox de pruebas?',
                a: 'Una copia en memoria de los nodos que usa la API. Al ejecutar un flujo, las lecturas y escrituras de data.* se hacen sobre esa copia y se descartan al terminar, de modo que el nodo original nunca cambia durante una prueba.'
              },
              {
                q: '¿Puedo publicar una URL pública desde aquí?',
                a: 'En invitado no: el botón Publicar explica que hace falta conectar GitHub/Supabase y esa parte está pendiente por D-21. En invitado diseñas, pruebas en sandbox y exportas la API; en conectado se guardará en Supabase y se publicará con URL, API keys, CORS, rate limit y logs.'
              },
              {
                q: '¿Qué datos usan los endpoints?',
                a: 'Los nodos locales del navegador a los que apunta cada paso data.*. Para crear un CRUD rápido se recomienda un nodo con un arreglo de objetos que tenga id; el generador elige ese arreglo automáticamente.'
              }
            ],
            connectsTo: [
              { tab: 'editor', reason: 'Editar los nodos que leen o escriben los flujos' },
              { tab: 'playground', reason: 'Llamar la API local y ver la respuesta completa' },
              { tab: 'settings', reason: 'Exportar proyecto, backups y credenciales locales' }
            ],
            tips: [
              'Generador CRUD desde nodo',
              'Bucles y canvas libre',
              'Publicar URL requiere conectar',
              'Aserciones y runner de API completa'
            ],
            ctaLabel: 'Abrir constructor de APIs',
            ctaHref: '/app/apis',
            docsLabel: 'Guía de APIs',
            docsHref: '/docs/apis/',
            note: 'En invitado las APIs se guardan en nodi:v1 y se prueban en sandbox. La publicación real con URL, API keys, CORS, rate limit, logs y secretos cifrados corresponde a F8, pendiente por D-21.'
          },
          settings: {
            label: 'Ajustes',
            route: '/app/ajustes',
            title: 'Ajustes: preferencias y tus datos bajo control',
            tagline: 'Tema, idioma, backups cifrados, diagnóstico y limpieza por ámbitos.',
            whatFor:
              'Configura cómo se comporta el workspace (formato y vista por defecto, tema claro/oscuro/sistema, reducir animaciones e idioma español/inglés) y gestiona tus datos locales: uso por tipo, backups normales o cifrados con contraseña, restauración, diagnóstico exportable, importar proyecto selectivo, exportar selección de proyecto y borrar ámbitos concretos o historial de versiones.',
            highlights: [
              'Preferencias: formato por defecto, vista inicial del editor, tema claro/oscuro/sistema, reducir animaciones e idioma español/inglés en caliente.',
              'Almacenamiento local: medidor, desglose por nodos, peticiones, APIs, plantillas e historial, y aviso al superar el 80 %.',
              'Backup JSON normal, backup cifrado con contraseña (PBKDF2-SHA256 + AES-GCM) y restauración de ambos.',
              'Diagnóstico exportable sin secretos con versión, idioma, tema y contadores.',
              'Exportar e importar selección de proyecto (nodi-project-bundle) con nodos referenciados por APIs y remapeo de IDs.',
              'Borrar datos por ámbitos (nodos, peticiones, APIs, plantillas, historial o todo) con confirmación, y cuenta/sincronización honesta.'
            ],
            useCases: [
              'Cambiar a modo oscuro o pasar toda la interfaz a inglés sin recargar.',
              'Exportar un backup cifrado con contraseña (PBKDF2 + AES-GCM) antes de cambiar de ordenador.',
              'Descargar un diagnóstico sin secretos para reportar un problema o revisar tu configuración.',
              'Exportar un proyecto selectivo con los nodos que usan tus APIs y sus plantillas, o liberar espacio sin tocar los nodos.',
              'Borrar solo el historial de versiones cuando ocupa demasiado.',
              'Restaurar un backup anterior conservando lo que ya tenías si la restauración falla por cuota.'
            ],
            steps: [
              {
                title: 'Ajusta la experiencia',
                text: 'Elige tema, idioma, formato por defecto, vista inicial del editor y si quieres reducir animaciones.',
                result:
                  'Los cambios se aplican al instante y se guardan en nodi:v1.settings; el tema se resuelve también para Sistema.'
              },
              {
                title: 'Protege tu copia',
                text: 'Descarga un backup JSON o cifrado; la app te recuerda hacerlo cada 10 cambios.',
                result:
                  'Obtienes un archivo restaurable; si olvidas la contraseña de un backup cifrado no se puede recuperar.'
              },
              {
                title: 'Diagnostica y comparte',
                text: 'Exporta el diagnóstico o un bundle de proyecto con nodos referenciados por APIs.',
                result:
                  'El diagnóstico no incluye datos ni secretos; el bundle conserva referencias y resuelve colisiones de IDs al importar.'
              },
              {
                title: 'Gestiona y limpia',
                text: 'Mira el desglose por tipo y borra historial, peticiones, APIs, plantillas o todo con confirmación.',
                result:
                  'El espacio se libera y los stores abiertos se reinician para no dejar estado obsoleto.'
              }
            ],
            faq: [
              {
                q: '¿Se puede descifrar un backup sin la contraseña?',
                a: 'No. Se cifra con PBKDF2-SHA256 (150 000 iteraciones) y AES-GCM mediante WebCrypto, con sal y vector aleatorios. La contraseña nunca se guarda; si la pierdes, el backup no se puede recuperar.'
              },
              {
                q: '¿Qué incluye el diagnóstico?',
                a: 'Un JSON con versión de la app, idioma, tema resuelto, preferencias y contadores de nodos, peticiones, APIs, plantillas y versiones. No incluye contenido de nodos ni secretos.'
              },
              {
                q: '¿Qué es exportar un proyecto selectivo?',
                a: 'Un bundle nodi-project-bundle que incluye los nodos seleccionados, los nodos que referencian tus APIs y las plantillas. Al importarlo se remapean los nodeId de los flujos y se evitan colisiones de ids, slugs y endpoints.'
              }
            ],
            connectsTo: [
              { tab: 'home', reason: 'Recordatorio de backup y estado del almacenamiento' },
              { tab: 'nodes', reason: 'Qué nodos entran en backups y bundles de proyecto' },
              { tab: 'apis', reason: 'Credenciales locales y APIs referenciadas al exportar' }
            ],
            tips: [
              'Backup cifrado AES-GCM',
              'Diagnóstico sin secretos',
              'Tema, idioma y animaciones en caliente',
              'Borrado por ámbitos'
            ],
            ctaLabel: 'Abrir Ajustes',
            ctaHref: '/app/ajustes',
            docsLabel: 'Guía de ajustes',
            docsHref: '/docs/ajustes/'
          },
          github: {
            label: 'GitHub',
            route: '/app/github',
            title: 'GitHub: archivos del repo como nodos',
            tagline: 'Elegir repo y rama, revisar diff y hacer commit con seguridad.',
            whatFor:
              'La pantalla para conectar tu cuenta de GitHub y trabajar con archivos de tus repositorios como nodos: listar repos con búsqueda y paginación, elegir rama, navegar carpetas, abrir archivos soportados como nodo nuevo o vincularlos a un nodo existente, editar con las vistas de Nodi, revisar el diff línea a línea, escribir el mensaje de commit y hacer commit y push a la rama elegida con protección de conflictos.',
            highlights: [
              'Repositorios con búsqueda y paginación; ramas y carpeta actual.',
              'Abrir archivos JSON, TOML, XML, CSV o TS como nodo nuevo o vincularlos a uno existente.',
              'Indicador permanente del archivo vinculado (repo, rama, ruta) en el editor.',
              'Diff línea a línea en verde y rojo antes de confirmar.',
              'Commit y push con mensaje editable, autogenerado como Update <path> from Nodi, y toast con el hash resultante.',
              'Protección de conflictos: si el sha remoto cambió, se pide recargar o confirmar antes de sobrescribir; nunca force-push.',
              'Historial de commits del archivo y reconexión guiada si el token vence.'
            ],
            useCases: [
              'Editar el config.json o el settings.toml de un repo sin clonarlo en tu ordenador.',
              'Abrir un archivo de GitHub como nodo nuevo o vincularlo a un nodo que ya tienes.',
              'Revisar el diff antes de commitear y escribir el mensaje de commit desde Nodi.',
              'Proteger cambios si alguien modificó el archivo en remoto: conflicto antes de sobrescribir.',
              'Mantener documentación o datos de configuración sincronizados entre Nodi y GitHub.',
              'Revisar el historial de commits de un archivo para entender quién cambió qué.'
            ],
            steps: [
              {
                title: 'Conecta tu cuenta',
                text: 'Inicia sesión con GitHub (solo proveedor disponible) y autoriza el acceso a los repositorios que elijas.',
                result:
                  'El token se guarda cifrado en el servidor; nunca llega al navegador ni a los logs.'
              },
              {
                title: 'Elige archivo',
                text: 'Busca el repo, elige la rama y navega por carpetas; abre un archivo soportado como nodo.',
                result:
                  'El archivo aparece en el editor y queda vinculado con su repo, rama, ruta y sha.'
              },
              {
                title: 'Diff y commit',
                text: 'Revisa los cambios línea a línea, ajusta el mensaje y confirma.',
                result:
                  'Se crea un commit en la rama elegida y se muestra el hash; si el archivo cambió en remoto se detiene con conflicto.'
              },
              {
                title: 'Historial y reconexión',
                text: 'Consulta los últimos commits del archivo o reconecta si GitHub responde 401.',
                result:
                  'Ves el historial del archivo y recuperas la conexión sin perder tu trabajo local.'
              }
            ],
            faq: [
              {
                q: '¿Necesito clonar el repositorio en mi ordenador?',
                a: 'No. Nodi trabaja con la API de GitHub: lee el archivo, lo muestra como nodo, calcula el diff y hace commit directamente en la rama seleccionada.'
              },
              {
                q: '¿Qué pasa si alguien cambió el archivo en GitHub mientras lo editaba?',
                a: 'Al intentar guardar, el sha remoto no coincide con el que se leyó. Nodi muestra un conflicto y pide recargar o confirmar antes de sobrescribir; nunca hace force-push ni pisa cambios a ciegas.'
              },
              {
                q: '¿Está disponible ahora mismo?',
                a: 'No en invitado: /app/github es un placeholder honesto y la demo de esta sección es visual. La integración real con GitHub y Supabase corresponde a las fases F4 y F5, pendientes por D-21; mientras tanto puedes usar editor, Playground y APIs en local.'
              }
            ],
            connectsTo: [
              { tab: 'editor', reason: 'Abrir archivos como nodos y ver el diff en el editor' },
              { tab: 'home', reason: 'Volver al panel y elegir otro nodo para vincular' }
            ],
            tips: [
              'Token cifrado en servidor',
              'Sin force-push',
              'Conflicto si cambia el sha remoto',
              'Diff antes de cada commit'
            ],
            ctaLabel: 'Conectar GitHub',
            ctaHref: '/auth/github?next=/app',
            ctaAuth: true,
            docsLabel: 'Guía de GitHub',
            docsHref: '/docs/github/',
            badge: 'Al conectar',
            note: 'Hoy /app/github es un placeholder honesto en modo invitado. La integración real llega con las fases de cuenta y GitHub (pendientes por D-21); mientras tanto puedes usar editor, Playground y APIs en local.'
          }
        },
        shortcutScope: {
          title: 'En el resto del workspace',
          items: [
            {
              title: 'Paleta de comandos (⌘K / Ctrl K)',
              text: 'Busca nodos, plantillas, peticiones y APIs o ejecuta acciones sin soltar el teclado: crear nodo, nueva petición, nueva API, generar CRUD o exportar el nodo abierto.'
            },
            {
              title: 'Isla dinámica de avisos',
              text: 'Guardado, errores y fin de procesos aparecen como avisos flotantes con detalle al pasar el cursor y acciones como Deshacer; se pausa mientras la lees.'
            },
            {
              title: 'PWA y modo sin conexión',
              text: 'Instala Nodi como aplicación, recibe avisos de actualización y sigue trabajando sin red; tus datos y Monaco se cachean para abrir el workspace aunque falle la conexión.'
            },
            {
              title: 'Atajos de edición',
              text: 'En el editor: ⌘Z y ⇧⌘Z para deshacer y rehacer, ⌘E para exportar y ⌘S para guardar ya. En Playground: ⌘/Ctrl + Enter envía. La chuleta completa se abre con ?.'
            }
          ]
        },
        demos: {
          home: {
            label: 'Panel de Inicio',
            hint: 'Elige una plantilla, pulsa «Crear nodo de ejemplo» y observa cómo crecen los recientes, el medidor de 5 MB y el contador del recordatorio de backup.',
            storageLabel: 'Almacenamiento local',
            usedPrefix: 'Usado',
            usedSuffix: 'de 5 MB',
            recentTitle: 'Recientes',
            templateLabel: 'Plantilla para crear',
            templateVaried: 'Variado (demo)',
            empty: 'Aún no hay nodos de ejemplo.',
            create: 'Crear nodo de ejemplo',
            backup: 'Exportar backup',
            reset: 'Reiniciar demo',
            changes: 'Próximo recordatorio de backup en {count} cambios',
            changesDue: 'Backup recomendado: llevas 10 cambios sin exportar',
            changesNone: 'Backup al día: recordatorio reiniciado',
            created: 'Nodo «{name}» creado en tu navegador.',
            limit:
              '5 MB completos: en la app real se bloquea la escritura y se ofrece exportar el backup.',
            backupDone:
              'Backup exportado (demo). En la app se descarga un archivo JSON restaurable y el recordatorio vuelve a 10 cambios.',
            resetDone: 'Demo reiniciada.',
            samples: [
              { name: 'pedidos', format: 'JSON', size: 0.6 },
              { name: 'inventario', format: 'CSV', size: 0.5 },
              { name: 'api_config', format: 'JSON', size: 0.3 },
              { name: 'usuarios', format: 'CSV', size: 0.4 }
            ]
          },
          nodes: {
            label: 'Lista de nodos',
            hint: 'Prueba a buscar, filtrar por formato, seleccionar filas, importar un archivo de ejemplo y borrar con Deshacer.',
            searchLabel: 'Buscar nodos',
            searchPlaceholder: 'Buscar por nombre…',
            filterLabel: 'Filtrar por formato',
            all: 'Todos',
            selected: '{count} seleccionados',
            export: 'Exportar selección',
            empty: 'Ningún nodo coincide con el filtro.',
            exported: '{count} nodos exportados (demo).',
            selectOne: 'Selecciona al menos un nodo para exportar.',
            selectAll: 'Seleccionar visibles',
            importLabel: 'Simular importar archivo',
            imported: 'Nodo «importado_demo.json» importado (demo).',
            deleteLabel: 'Borrar selección',
            deleted: '{count} nodos borrados (demo). Puedes deshacerlo.',
            deleteNone: 'Selecciona al menos un nodo para borrar.',
            undoLabel: 'Deshacer borrado',
            undone: 'Borrado deshecho (demo).',
            rows: [
              { name: 'api_config', format: 'json', meta: 'Hace 2 min · 3 campos' },
              { name: 'usuarios', format: 'csv', meta: 'Ayer · 4 filas' },
              { name: 'inventario', format: 'csv', meta: 'Hace 2 semanas · 8 filas' },
              { name: 'producto', format: 'xml', meta: 'Ayer · 1 producto' },
              { name: 'settings', format: 'toml', meta: 'Hace 3 días · 2 tablas' },
              { name: 'tipos_pedido', format: 'ts', meta: 'Semana pasada' },
              { name: 'pedidos', format: 'json', meta: 'Semana pasada · 3 registros' }
            ]
          },
          editor: {
            label: 'Editor sincronizado',
            hint: 'Cambia de vista, edita nombre, host, port o ssl, prueba los formatos y añade o elimina filas: todo se actualiza a la vez.',
            viewsLabel: 'Vista del editor',
            views: { tree: 'Árbol', table: 'Tabla', code: 'Código', graph: 'Grafo' },
            fieldsLabel: 'Campos editables',
            nameLabel: 'name',
            formatLabel: 'Formato de salida',
            hostLabel: 'host',
            portLabel: 'port',
            sslLabel: 'ssl',
            treeHint: 'Los cambios se reflejan al instante en Tabla, Código y Grafo.',
            tableTitle: 'endpoints',
            routeLabel: 'ruta',
            methodLabel: 'método',
            addRow: 'Añadir fila',
            removeRow: 'Eliminar',
            removeRowLabel: 'Eliminar {route}',
            rowAdded: 'Fila añadida a endpoints.',
            rowRemoved: 'Fila eliminada de endpoints.',
            codeHint:
              'Así se ve el mismo árbol serializado en el formato elegido. Prueba TOML, XML, TS o CSV.',
            formatWarning:
              'CSV necesita un arreglo de objetos en la raíz: con este objeto api_config no es representable y Nodi avisaría de la pérdida sin borrar datos.',
            graphHint:
              'En la app puedes plegar nodos, arrastrar el lienzo, hacer zoom y volver a la raíz.',
            graphRoot: 'api_config',
            graphEndpoints: 'endpoints',
            saved: 'Guardado automáticamente ✓'
          },
          templates: {
            label: 'Galería de plantillas',
            hint: 'Busca una plantilla, cambia entre integradas y propias, duplica o elimina una propia y abre la elegida en el workspace.',
            builtinTab: 'Integradas',
            customTab: 'Mis plantillas',
            previewLabel: 'Vista previa',
            useNamed: 'Usar {name}',
            searchLabel: 'Buscar plantillas',
            searchPlaceholder: 'Buscar por nombre o descripción…',
            noResults: 'Ninguna plantilla coincide con la búsqueda.',
            customTitle: 'Mi presupuesto',
            customItems: [
              {
                id: 'presupuesto',
                name: 'Mi presupuesto',
                description: 'Presupuesto mensual con horas y precio por concepto.'
              },
              {
                id: 'gastos',
                name: 'Control de gastos',
                description: 'Gastos fijos y variables con categoría, importe y mes.'
              }
            ],
            customHelp:
              'Guarda cualquier nodo como plantilla desde el editor con «Guardar plantilla»; aparecerá aquí para reutilizarlo, duplicarlo o eliminarlo. También puedes exportarla como archivo .nodi-template.',
            customCta: 'Ver mis plantillas',
            duplicateLabel: 'Duplicar',
            deleteLabel: 'Eliminar',
            duplicated: 'Plantilla duplicada como «{name}».',
            deleted: 'Plantilla eliminada de la demo.',
            customEmpty: 'Sin plantillas propias en la demo.',
            emptyPreview: 'Elige una plantilla para ver su contenido.'
          },
          playground: {
            label: 'Cliente REST',
            hint: 'Elige un ejemplo o edita URL y variables, pulsa Enviar y revisa la respuesta. Guarda la petición o conviértela en nodo.',
            samplesLabel: 'Peticiones de ejemplo',
            samples: {
              pokemons: 'Listar pokemons',
              create: 'Crear pedido',
              local: 'Mi API local',
              missing: 'Pedido inexistente'
            },
            methodLabel: 'Método',
            urlLabel: 'URL de la petición',
            send: 'Enviar',
            sending: 'Enviando…',
            responseLabel: 'Respuesta',
            empty: 'Envía una petición para ver la respuesta.',
            statusLabel: 'Estado',
            timeLabel: 'Tiempo',
            sizeLabel: 'Tamaño',
            convert: 'Convertir en nodo',
            converted: 'Nodo «respuesta_demo_1» creado (demo).',
            localBadge: 'Sandbox local',
            save: 'Guardar petición',
            saved: 'Petición «{name}» guardada (demo).',
            envTitle: 'Variables de entorno',
            envHelp: 'Escribe {{baseUrl}} o {{token}} en la URL y se sustituyen al enviar.',
            baseUrlLabel: 'baseUrl',
            tokenLabel: 'token (sesión)',
            historyTitle: 'Historial de la sesión',
            historyEmpty: 'Aún no has enviado peticiones en la demo.',
            historyMeta: '{method} {url} → {status}'
          },
          apis: {
            label: 'Constructor de APIs',
            hint: 'Elige un endpoint y pruébalo en sandbox: verás el flujo, la traza paso a paso y la respuesta. Prueba a reproducir la traza o copiar la URL local.',
            endpointsLabel: 'Endpoints de ejemplo',
            flowLabel: 'Flujo del endpoint',
            traceLabel: 'Traza paso a paso',
            responseLabel: 'Respuesta',
            traceOk: 'ok',
            traceError: 'error',
            ms: 'ms',
            sandbox: 'Sandbox: los cambios no modifican tus nodos',
            playTrace: 'Reproducir traza',
            playingTrace: 'Reproduciendo…',
            copyUrl: 'Copiar URL local',
            copied: 'URL local: {method} /api/d/pedidos-api{path}',
            scenarioCopy: {
              list: { read: 'leer todos los pedidos', response: '200 lista de pedidos' },
              one: {
                read: 'leer Pedidos',
                condition: '¿existe el id?',
                response: '200 pedido'
              },
              missing: {
                read: 'leer Pedidos',
                condition: '¿existe el id?',
                response: '404 no encontrado'
              },
              create: { create: 'crear pedido', response: '201 pedido creado' }
            }
          },
          settings: {
            label: 'Ajustes del workspace',
            hint: 'Cambia tema, idioma y preferencias por defecto; pulsa una acción de datos para ver qué archivo genera o qué limpia.',
            themeLabel: 'Tema',
            themeLight: 'Claro',
            themeDark: 'Oscuro',
            themeSystem: 'Sistema',
            languageLabel: 'Idioma',
            languageEs: 'Español',
            languageEn: 'English',
            defaultFormatLabel: 'Formato por defecto',
            initialViewLabel: 'Vista inicial del editor',
            reduceMotionLabel: 'Reducir animaciones',
            actionsLabel: 'Acciones de datos',
            backup: 'Exportar backup cifrado',
            diagnostics: 'Exportar diagnóstico',
            project: 'Exportar proyecto',
            history: 'Borrar historial de versiones',
            clear: 'Borrar datos locales',
            backupDone: 'nodi-backup-2027-01-02.nodi.json · cifrado AES-GCM (demo)',
            diagnosticsDone: 'nodi-diagnostico-2027-01-02.json · sin secretos (demo)',
            projectDone:
              'nodi-proyecto-2027-01-02.nodi-bundle.json · nodos + APIs referenciadas (demo)',
            historyDone: 'Historial de versiones borrado (demo). Los nodos no se tocan.',
            clearDone: 'Datos locales borrados (demo). En la app se pide confirmación.',
            summaryTemplate:
              'Formato {format} · vista {view} · animaciones {motion} · tema {theme} · idioma {language}',
            motionReduced: 'reducidas',
            motionFull: 'completas',
            storageTitle: 'Uso por tipo',
            storageRows: [
              { label: 'Nodos', value: 62 },
              { label: 'Peticiones', value: 18 },
              { label: 'APIs', value: 14 },
              { label: 'Plantillas', value: 6 }
            ],
            previewLabels: {
              preferences: { es: 'Preferencias', en: 'Preferences' },
              storage: { es: 'Almacenamiento local', en: 'Local storage' },
              backup: { es: 'Backup cifrado', en: 'Encrypted backup' },
              theme: { es: 'Tema', en: 'Theme' },
              language: { es: 'Idioma', en: 'Language' },
              defaultFormat: { es: 'Formato por defecto', en: 'Default format' },
              initialView: { es: 'Vista inicial', en: 'Initial view' },
              reduceMotion: { es: 'Reducir animaciones', en: 'Reduce motion' }
            },
            optionLabels: {
              light: { es: 'Claro', en: 'Light' },
              dark: { es: 'Oscuro', en: 'Dark' },
              system: { es: 'Sistema', en: 'System' },
              tree: { es: 'Árbol', en: 'Tree' },
              table: { es: 'Tabla', en: 'Table' },
              code: { es: 'Código', en: 'Code' },
              graph: { es: 'Grafo', en: 'Graph' },
              es: { es: 'Español', en: 'Español' },
              en: { es: 'English', en: 'English' }
            },
            summary: {
              es: 'Formato {format} · vista {view} · animaciones {motion} · tema {theme}',
              en: 'Format {format} · view {view} · motion {motion} · theme {theme}'
            },
            motion: {
              reduced: { es: 'reducidas', en: 'reduced' },
              full: { es: 'completas', en: 'full' }
            }
          },
          github: {
            label: 'Vista previa de GitHub',
            hint: 'Elige archivo y rama, revisa el diff, escribe el mensaje de commit y simula el push. También puedes probar el aviso de conflicto.',
            filesLabel: 'Archivos de ejemplo',
            branchLabel: 'Rama de destino',
            commitMessageLabel: 'Mensaje de commit',
            commitMessage: 'Update {path} from Nodi',
            openNode: 'Abrir como nodo',
            opened: 'Nodo «{name}» listo para editar (demo visual).',
            commit: 'Simular commit y push',
            committed: 'Commit 9f3a1c2 en {branch} · {message}',
            conflict: 'Simular conflicto remoto',
            conflictMessage:
              'Conflicto: el archivo cambió en GitHub (sha distinto). Recarga antes de sobrescribir; no se hará force-push.',
            note: 'La integración real con GitHub y Supabase se activa al conectar la cuenta; en invitado el editor, Playground y APIs funcionan en local.'
          }
        }
      },
      features: {
        eyebrow: 'Producto',
        title: 'Todo lo que necesitas para ordenar datos y APIs',
        accent: 'en un solo sitio.',
        text: 'Del inventario de tu negocio a una API local: ordena datos, conviértelos entre formatos y pruébalos sin cuenta.',
        cards: {
          editor: {
            tag: 'Editor',
            title: 'Árbol, tabla y código sincronizados',
            text: 'Edita por clave y valor, cambia de vista sin perder nada y usa undo/redo con autosave.',
            link: 'Abrir editor'
          },
          formats: {
            tag: '5 formatos',
            title: 'JSON, TOML, XML, CSV y TS',
            text: 'Exporta e importa con avisos de pérdida claros. El árbol canónico nunca se rompe.',
            link: 'Probar formatos'
          },
          playground: {
            tag: 'Playground',
            title: 'Prueba APIs externas y locales',
            text: 'Peticiones con variables, headers, auth y body; convierte la respuesta en un nodo o llama a tu API local.',
            link: 'Abrir Playground'
          },
          apis: {
            tag: 'APIs',
            title: 'Construye endpoints con flujos visuales',
            text: 'CRUD sobre tus nodos, condiciones if/else, HTTP y respuestas. Prueba con traza paso a paso.',
            link: 'Abrir APIs'
          },
          github: {
            tag: 'GitHub',
            title: 'Archivos del repo como nodos',
            text: 'Abre un archivo, edita en Nodi, revisa el diff y haz commit a tu rama.',
            link: 'Ver en GitHub'
          },
          local: {
            tag: 'Invitado primero',
            title: 'Todo funciona sin cuenta',
            text: 'Tus nodos y APIs se guardan en este navegador (límite 5 MB). Conecta cuando quieras sincronizar.',
            link: 'Crear un nodo'
          }
        }
      },
      audiences: {
        eyebrow: 'Para quién y para qué',
        title: 'Un espacio de trabajo útil',
        accent: 'según lo que haces.',
        text: 'Nodi no es solo un editor: resuelve tareas concretas de negocios, profesionales, docentes, desarrolladores y uso personal sin obligarte a montar un backend.',
        highlights: [
          'Organizar datos sin código',
          'Convertir entre 5 formatos',
          'Probar APIs reales',
          'Crear tu API local con CRUD',
          'Exportar a OpenAPI, Postman o Node',
          'Trabajar sin cuenta y sin conexión'
        ],
        cards: [
          {
            tag: 'Ventas y stock',
            title: 'Comercios y pequeños negocios',
            text: 'Lleva inventario, pedidos y clientes en tablas claras y convierte tu catálogo en una API local para consultarlo desde otras herramientas.',
            bullets: [
              'Inventario y stock en CSV',
              'Pedidos y clientes con CRUD local',
              'Exporta a CSV o JSON para tu hoja de cálculo'
            ],
            href: '/app?plantilla=inventario',
            cta: 'Probar con inventario'
          },
          {
            tag: 'Proyectos y clientes',
            title: 'Freelancers y profesionales',
            text: 'Prepara presupuestos, organiza tareas y guarda fichas de clientes; exporta en el formato que pida cada cliente o herramienta.',
            bullets: [
              'Presupuestos por partidas',
              'Tareas y seguimiento',
              'Plantillas propias y backup reutilizable'
            ],
            href: '/app?plantilla=presupuesto',
            cta: 'Probar con presupuesto'
          },
          {
            tag: 'Aprender y enseñar',
            title: 'Estudiantes, docentes e investigadores',
            text: 'Practica y enseña JSON, CSV, XML, TOML y TS con datos reales, sin instalar nada y sin crear cuenta.',
            bullets: [
              'Ejercicios, rúbricas y datasets',
              'Los 5 formatos en el navegador',
              'Validación con JSON Schema'
            ],
            href: '/app?plantilla=usuarios',
            cta: 'Probar con usuarios'
          },
          {
            tag: 'APIs y prototipos',
            title: 'Desarrolladores y makers',
            text: 'Prototipa APIs con flujos visuales, pruébalas en el Playground y expórtalas a OpenAPI, Postman o un servidor Node listo para ejecutar.',
            bullets: [
              'CRUD local en segundos',
              'Flujos, canvas, traza y mock de respuestas',
              'OpenAPI · Postman · servidor Node standalone'
            ],
            href: '/app/apis',
            cta: 'Abrir constructor de APIs'
          },
          {
            tag: 'Datos y catálogos',
            title: 'Equipos de operaciones y contenido',
            text: 'Normaliza catálogos, convierte configuraciones y comparte plantillas o backups JSON con tu equipo sin depender de la nube.',
            bullets: [
              'Catálogos y configuraciones',
              'Conversión entre formatos con avisos de pérdida',
              'Plantillas y backups portables'
            ],
            href: '/app/plantillas',
            cta: 'Explorar plantillas'
          },
          {
            tag: 'Organizar el día a día',
            title: 'Uso personal y doméstico',
            text: 'Guarda listas, inventario del hogar, suscripciones o recetas en un sitio privado que vive en tu navegador.',
            bullets: [
              'Listas, tareas y presupuestos',
              'Funciona sin conexión (PWA)',
              'Recordatorio de backup local'
            ],
            href: '/app?nuevo=1',
            cta: 'Crear algo en blanco'
          }
        ]
      },
      how: {
        eyebrow: 'Cómo funciona',
        title: 'Crea. Conecta.',
        accent: 'Publica o sincroniza.',
        steps: [
          {
            number: '01',
            title: 'Crea',
            text: 'Empieza en blanco o con una plantilla y edita tu nodo por clave y valor, o en código.',
            cta: 'Crear un nodo',
            href: '/app?nuevo=1'
          },
          {
            number: '02',
            title: 'Conecta',
            text: 'Prueba APIs en el Playground, genera un CRUD y ejecútalo en local con traza paso a paso.',
            cta: 'Probar el Playground',
            href: '/app/playground'
          },
          {
            number: '03',
            title: 'Publica o sincroniza',
            text: 'Conecta GitHub y Supabase para guardar en la nube, commitear archivos y publicar URLs.',
            cta: 'Leer la guía de deploy',
            href: '/docs/self-hosting/'
          }
        ]
      },
      templates: {
        gifAlt: 'GIF de las plantillas de Nodi creando un nodo y abriéndolo en tabla',
        gifCaption: 'Elige una plantilla, crea el nodo y edítalo en Árbol o Tabla',
        eyebrow: 'Plantillas',
        title: 'Empieza con una estructura lista',
        accent: 'y edítala después.',
        text: 'Diez plantillas integradas para configuraciones, listas, comercio, presupuestos y tareas.',
        all: 'Ver todas las plantillas',
        use: 'Usar plantilla',
        formatLabel: 'Formato'
      },
      apis: {
        gifAlt:
          'GIF del constructor de APIs de Nodi: generar CRUD, probar y ver la traza y el mapa del flujo',
        gifCaption:
          'Genera CRUD desde un nodo, pruébalo en local y revisa la traza y el mapa del flujo',
        eyebrow: 'APIs',
        title: 'De un nodo a una API con flujos visuales.',
        accent: 'Probable en local.',
        text: 'Genera un CRUD de 5 endpoints, encadena pasos, condiciones y respuestas, y ejecútalo en sandbox. En el Playground puedes llamar a tu API local con todas sus operaciones.',
        endpointsTitle: 'Endpoints CRUD',
        flowTitle: 'Flujo de un endpoint',
        urlLabel: 'URL prevista',
        urlNote: 'Se publica al conectar GitHub y Supabase; en invitado puedes probarla en local.',
        flowSteps: {
          read: 'leer Pedidos',
          check: '¿existe?',
          ok: '200 pedido',
          no: '404 no encontrado'
        },
        tryTitle: 'Prueba y convierte',
        tryText:
          'Ejecuta en sandbox, revisa la traza paso a paso y convierte la respuesta en un nodo editable.',
        ctaEditor: 'Abrir constructor de APIs',
        ctaPlayground: 'Probar en Playground',
        ctaLearn: 'Leer sobre APIs'
      },
      github: {
        eyebrow: 'GitHub',
        title: 'Tus archivos y tus nodos, en el mismo flujo.',
        accent: 'cuando conectas GitHub.',
        text: 'Abre archivos de tu repo como nodos, edita, revisa el diff y haz commit sin salir de Nodi.',
        fileLabel: 'Archivo en GitHub',
        nodeLabel: 'Nodo en Nodi',
        diffLabel: 'Vista de cambios',
        commitLabel: 'Mensaje de commit',
        commitText: 'Update config/api.json from Nodi',
        note: 'La integración con GitHub necesita una cuenta conectada. En modo invitado puedes probar el editor, el Playground y las APIs en local.',
        cta: 'Conectar GitHub',
        ctaRoadmap: 'Ver hoja de ruta'
      },
      openSource: {
        eyebrow: 'Open source',
        title: 'Hecho para ser tuyo.',
        accent: 'Sin planes que recorten funciones.',
        text: 'Código abierto bajo licencia MIT, datos en tu Supabase y deploy en tu Vercel.',
        items: {
          license: {
            title: '100% open source',
            text: 'Licencia MIT, código en GitHub y roadmap público. Puedes contribuir o hacer fork.'
          },
          data: {
            title: 'Tus datos, en tu sitio',
            text: 'En invitado viven en tu navegador; en conectado, en tu Supabase y tu GitHub.'
          },
          deploy: {
            title: 'Deploy en tu Vercel',
            text: 'Self-hosting documentado con Vercel + Supabase. El modo invitado funciona sin configurar nada.'
          }
        },
        ctaGithub: 'Ver en GitHub',
        ctaDocs: 'Leer docs',
        ctaDeploy: 'Guía de deploy',
        ctaLicense: 'Ver licencia'
      },
      modes: {
        eyebrow: 'Invitado vs Conectado',
        title: 'Empieza sin cuenta.',
        accent: 'Conecta cuando lo necesites.',
        guest: {
          badge: 'Sin cuenta',
          title: 'Invitado',
          text: 'Todo lo necesario para editar y probar en tu navegador.',
          features: [
            'Nodos dentro de 5 MB en localStorage',
            'Editor visual, 5 formatos y plantillas',
            'Playground local y APIs propias con CRUD',
            'Probar endpoints en sandbox con traza'
          ],
          cta: 'Crear nodo sin cuenta',
          note: 'No requiere Supabase ni claves'
        },
        connected: {
          badge: 'Con GitHub + Supabase',
          title: 'Conectado',
          text: 'La nube, GitHub y la publicación de APIs se suman a lo anterior.',
          features: [
            'Nodos sincronizados en Supabase con RLS',
            'Repos de GitHub: abrir, diff, commit y push',
            'Proxy CORS para el Playground',
            'Publicar APIs con URL, API keys y logs'
          ],
          cta: 'Conectar GitHub',
          note: 'El hosted se activa al configurar Supabase'
        }
      },
      final: {
        eyebrow: 'Empieza hoy',
        title: 'Un nodo. Una API.',
        accent: 'Cuando quieras.',
        text: 'Abre el editor en modo invitado y comprueba lo rápido que se ordena una estructura.',
        ctaPrimary: 'Crear nuevo nodo',
        ctaSecondary: 'Ver plantillas',
        note: 'Sin cuenta · sin tarjeta · open source'
      }
    },
    footer: {
      tagline: 'Edita estructuras sin escribir código. Y cuando quieras, escribe el código.',
      columns: {
        product: {
          title: 'Producto',
          editor: 'Editor',
          templates: 'Plantillas',
          apis: 'APIs',
          playground: 'Playground'
        },
        resources: {
          title: 'Recursos',
          docs: 'Docs',
          changelog: 'Changelog',
          openSource: 'Open source',
          license: 'Licencia'
        },
        community: {
          title: 'Comunidad',
          github: 'GitHub',
          issues: 'Issues',
          contribute: 'Contribuir',
          discussions: 'Discussions'
        },
        legal: {
          title: 'Legal',
          privacy: 'Privacidad',
          terms: 'Términos',
          security: 'Seguridad'
        }
      },
      madeWithBeforeYear: 'Hecho con ♥ en código abierto · MIT · ©',
      madeWithAfterYear: 'Nodi'
    }
  },
  placeholder: {
    badge: 'En construcción',
    backHome: 'Volver al inicio',
    createNode: 'Crear nodo'
  },
  pages: {
    notFound: {
      title: 'Página no encontrada',
      description: 'La página que buscas no existe en Nodi.',
      badge: '404',
      heading: 'Esta página no existe',
      text: 'Puede que el enlace haya cambiado o que la página todavía no esté disponible. Vuelve al inicio o explora las plantillas.',
      home: 'Ir al inicio',
      templates: 'Ver plantillas',
      docs: 'Leer docs'
    },
    templates: {
      title: 'Plantillas',
      description:
        'Diez plantillas de Nodi listas para editar: inventario CSV, clientes, pedidos, presupuesto, tareas, producto XML, settings TOML y tipos TS.',
      eyebrow: 'Plantillas',
      heading: 'Empieza con una estructura lista',
      accent: 'y edítala después.',
      lead: 'Diez plantillas integradas para configuraciones, listas, comercio, presupuestos y tareas. Se abren en modo invitado en tu navegador, sin cuenta.',
      use: 'Usar plantilla',
      blank: 'Crear nodo en blanco',
      note: 'Al usar una plantilla se crea un nodo en tu navegador. Puedes editarlo, exportarlo en 5 formatos o convertirlo en API.'
    },
    openSource: {
      title: 'Open source',
      description:
        'Nodi es open source bajo licencia MIT: arquitectura, cómo contribuir y guía de self-hosting con Vercel + Supabase.',
      eyebrow: 'Open source · MIT',
      heading: 'Hecho para ser tuyo.',
      accent: 'Sin planes que recorten funciones.',
      lead: 'Nodi es código abierto bajo licencia MIT. Puedes clonarlo, contribuir, desplegar tu propia instancia o usar el hosted oficial cuando quieras.',
      licenseTitle: 'Licencia MIT',
      licenseText:
        'Puedes usar, copiar, modificar, fusionar, publicar, distribuir, sublicenciar y vender copias del software, siempre conservando el aviso de copyright y la licencia. El software se entrega «tal cual», sin garantías.',
      licenseCta: 'Ver LICENSE en GitHub',
      archTitle: 'Arquitectura en tres bloques',
      architecture: [
        {
          title: 'Dominio puro',
          text: 'Nodos, operaciones de árbol, 5 formatos, plantillas y motor de flujos sin React, Astro ni Supabase. Todo se prueba con Vitest.'
        },
        {
          title: 'Adaptadores en los bordes',
          text: 'Persistencia, GitHub, HTTP y Supabase se inyectan. El invitado usa localStorage; el conectado usará Supabase con RLS.'
        },
        {
          title: 'Motor isomorfo',
          text: 'Los flujos corren igual en el navegador (sandbox local) y en servidor, con fetch, reloj e IDs inyectados.'
        }
      ],
      contributeTitle: 'Cómo contribuir',
      contributeText:
        'Los PRs pequeños con tests son bienvenidos: abre un issue, explica el caso y envía un cambio enfocado. Sigue la guía de contribución y el código de conducta del repositorio.',
      contributeCta: 'Leer CONTRIBUTING',
      issuesCta: 'Abrir un issue',
      discussionsCta: 'Participar en Discussions',
      selfHostingTitle: 'Self-hosting en Vercel + Supabase',
      selfHostingText:
        'El modo invitado funciona recién clonado sin configurar nada. Para activar la nube y GitHub, crea un proyecto Supabase, aplica las migraciones, configura el OAuth de GitHub y despliega en Vercel.',
      selfHostingSteps: [
        'Clona el repositorio e instala con pnpm.',
        'Crea un proyecto en Supabase y aplica las migraciones SQL.',
        'Configura el OAuth de GitHub con callback https://<tu-dominio>/auth/callback.',
        'Copia .env.example a .env y rellena las variables.',
        'Despliega en Vercel con el adaptador incluido.'
      ],
      selfHostingCta: 'Leer guía de self-hosting',
      repoCta: 'Ver repositorio en GitHub',
      deployCta: 'Deploy en Vercel'
    },
    changelog: {
      title: 'Changelog',
      description:
        'Cambios y avances de Nodi, fase a fase, con enlaces a GitHub Releases y roadmap.',
      eyebrow: 'Changelog',
      heading: 'Lo que ya funciona.',
      accent: 'Y lo que viene después.',
      lead: 'Nodi se construye por fases verificables. Aquí tienes un resumen de los hitos publicados y del roadmap abierto.',
      releases: [
        {
          version: 'F7 local',
          date: '29 dic 2026',
          title: 'Constructor de APIs y Playground contra APIs locales',
          items: [
            'Motor de flujos isomorfo sin eval: data.*, transform.*, http.request, condition y response, con límites, traza y errores tipados.',
            'Constructor de APIs en /app/apis: lista, editor de endpoints con pestañas Entrada · Flujo · Respuesta · Probar, pasos visuales con drag & drop, condición if/else y chips de variables.',
            'Generador CRUD de 5 endpoints desde un nodo con arreglo de registros y persistencia local en nodi:v1.',
            'Playground capaz de ejecutar las APIs locales desde /api/d/<slug>/... con todas sus operaciones, validación de entrada, errores 400/404/405 y pestaña Traza en sandbox.'
          ]
        },
        {
          version: 'F6 local',
          date: '29 dic 2026',
          title: 'Playground de APIs en modo invitado',
          items: [
            'Peticiones REST con método, URL, params, headers, body y auth; variables {{var}} con entornos locales y variables de sesión en memoria.',
            'Envío directo con cancelación, respuesta con estado, tiempo, tamaño, cabeceras, resaltado JSON y vista Árbol/Texto.',
            'Convertir respuesta en nodo, peticiones guardadas con búsqueda/duplicar/eliminar, historial de 20 y atajos ⌘/Ctrl+Enter y ⌘/Ctrl+S.',
            'Aviso honesto de red/CORS con CTA de conectar GitHub (proxy conectado pendiente).'
          ]
        },
        {
          version: 'F3–F0',
          date: '28–29 dic 2026',
          title: 'Editor, workspace invitado, dominio y landing open source',
          items: [
            'Editor de nodos con vistas Árbol · Tabla · Código sincronizadas, undo/redo, autosave y export/import en JSON, TOML, XML, CSV y TS.',
            'Workspace invitado con dashboard, plantillas, CRUD local, límite de 5 MB y recuperación de estado corrupto.',
            'Dominio puro con codecs reales, parser TS sin eval, 10 plantillas y generador CRUD.',
            'Landing open source con demo interactiva, comunidad, licencia MIT y CI.'
          ]
        }
      ],
      releasesCta: 'Ver CHANGELOG y Releases en GitHub',
      roadmapTitle: 'Roadmap',
      roadmap: [
        {
          phase: 'F0–F3',
          label: 'Fundaciones, dominio, workspace y editor de nodos',
          status: 'Completada',
          tone: 'done'
        },
        {
          phase: 'F6–F7',
          label: 'Playground y constructor de APIs en modo invitado',
          status: 'Local completo',
          tone: 'done'
        },
        {
          phase: 'F4, F5 y F8',
          label: 'Cuenta GitHub + Supabase, integración GitHub y publicar APIs',
          status: 'Aparcado (D-21)',
          tone: 'pending'
        },
        {
          phase: 'F9',
          label: 'Landing completa, páginas públicas, docs y pulido de v1',
          status: 'En curso',
          tone: 'active'
        }
      ],
      roadmapNote:
        'Por decisión del proyecto (D-21), el modo invitado/local se completó primero. La nube, GitHub y la publicación de APIs se activarán cuando se configuren Supabase y las credenciales OAuth.'
    },
    privacy: {
      title: 'Privacidad',
      description:
        'Política de privacidad de Nodi: qué datos se guardan en modo invitado y conectado, cookies, logs y derechos.',
      eyebrow: 'Privacidad',
      heading: 'Tus datos, claros.',
      accent: 'Sin telemetría por defecto.',
      lead: 'Nodi no incluye analítica ni cookies de terceros. En modo invitado todo vive en tu navegador; en conectado, en tu Supabase y tu GitHub.',
      updated: 'Última actualización: 29 de diciembre de 2026',
      sections: [
        {
          title: 'Modo invitado',
          paragraphs: [
            'Si usas Nodi sin conectar una cuenta, tus nodos, peticiones guardadas, entornos y APIs/endpoints viven solo en localStorage de este navegador (clave nodi:v1, con un límite de 5 MB). Nada se envía a un servidor de Nodi.'
          ],
          items: [
            'Las variables de sesión del Playground y el historial de ejecuciones viven solo en memoria y se pierden al recargar o cerrar.',
            'Los entornos locales no guardan variables marcadas como secretas.',
            'Puedes exportar un backup JSON o borrar los datos locales desde Ajustes o limpiando el almacenamiento del navegador.'
          ]
        },
        {
          title: 'Modo conectado (GitHub + Supabase)',
          paragraphs: [
            'Si conectas tu cuenta, la sesión se gestiona con Supabase Auth mediante GitHub. Guardamos tu login de GitHub y avatar en tu perfil, y tus nodos, peticiones, entornos y APIs en tu proyecto Supabase con Row Level Security (RLS).'
          ],
          items: [
            'El token de GitHub se guarda cifrado en el servidor (AES-256-GCM) y nunca se expone al cliente ni se muestra en logs.',
            'Solo se accede a los repositorios y archivos que tú eliges abrir o vincular.',
            'Las llamadas a la API de GitHub se hacen desde el servidor con tu token guardado.'
          ]
        },
        {
          title: 'Cookies y sesión',
          paragraphs: [
            'No usamos cookies de publicidad ni analítica de terceros. En modo conectado solo se usan las cookies necesarias para mantener la sesión de Supabase Auth.'
          ]
        },
        {
          title: 'Logs de APIs y retención',
          paragraphs: [
            'Las ejecuciones de endpoints publicados registran metadatos: método, ruta, estado, duración, error y referencia de API key (nunca el cuerpo de la petición ni cabeceras sensibles). Se conservan durante 14 días y se purgan automáticamente.'
          ]
        },
        {
          title: 'Secretos y API keys',
          paragraphs: [
            'Las API keys se muestran una sola vez y se guardan hasheadas con SHA-256. Los secretos de API se cifran con AES-256-GCM y solo se resuelven en el servidor durante la ejecución de un flujo.'
          ]
        },
        {
          title: 'Tus derechos y contacto',
          paragraphs: [
            'Puedes exportar tus datos locales en cualquier momento, eliminar nodos o APIs, desconectar GitHub y borrar tu cuenta/proyecto Supabase. Para consultas de privacidad, abre un issue en el repositorio de GitHub.'
          ]
        }
      ]
    },
    terms: {
      title: 'Términos',
      description:
        'Términos de uso de la instancia hosted de Nodi: uso aceptable, límites, garantías y licencia open source.',
      eyebrow: 'Términos de uso',
      heading: 'Reglas claras para usar Nodi.',
      accent: 'El código sigue siendo MIT.',
      lead: 'Estos términos cubren el uso de la instancia hosted de Nodi. Si despliegas tu propia instancia, eres responsable de su operación.',
      updated: 'Última actualización: 29 de diciembre de 2026',
      sections: [
        {
          title: 'Uso aceptable',
          paragraphs: [
            'Puedes usar Nodi para tus datos, pruebas y APIs propias. No está permitido usar la instancia para contenido ilegal, abusar de los límites técnicos, intentar acceder a datos de otros usuarios o atacar endpoints de terceros.'
          ]
        },
        {
          title: 'Límites del servicio',
          paragraphs: [
            'Para mantener la instancia estable y segura aplican límites técnicos: 5 MB en almacenamiento local, 1 MB por nodo en la nube, 256 KB por petición a APIs, 1 MB por respuesta o llamada HTTP, 50 pasos y 10 llamadas HTTP por flujo, y 10 segundos de ejecución total.'
          ],
          items: [
            'Las APIs públicas tienen un límite por defecto de 60 peticiones por minuto por API key o IP.',
            'Los logs de ejecución se conservan 14 días y no almacenan cuerpos ni cabeceras sensibles.',
            'El proxy del Playground y la publicación de endpoints requieren una cuenta conectada.'
          ]
        },
        {
          title: 'Contenido y responsabilidad',
          paragraphs: [
            'Tú conservas la titularidad de los datos, archivos y APIs que crees. Eres responsable de no publicar endpoints con datos sensibles sin las protecciones adecuadas (API keys, validación y CORS).'
          ]
        },
        {
          title: 'Sin garantía',
          paragraphs: [
            'Nodi es software open source bajo licencia MIT y se ofrece «tal cual», sin garantías de disponibilidad ni adecuación a un fin concreto. En la medida permitida por la ley, no nos hacemos responsables de pérdidas de datos en la instancia hosted; mantén backups y usa tu propia infraestructura si necesitas garantías.'
          ]
        },
        {
          title: 'Cambios y contacto',
          paragraphs: [
            'Estos términos pueden actualizarse al publicar nuevas versiones. Los cambios relevantes se registran en el CHANGELOG y en el repositorio de GitHub. Para dudas, abre un issue o discussion en el proyecto.'
          ]
        }
      ]
    },
    security: {
      title: 'Seguridad',
      description:
        'Modelo de seguridad de Nodi: RLS, cifrado de secretos, protección SSRF, límites y cómo reportar vulnerabilidades.',
      eyebrow: 'Seguridad',
      heading: 'Diseñado con la seguridad en serio.',
      accent: 'Sin ejecución dinámica.',
      lead: 'Estas son las garantías y límites que aplicamos en Nodi. Si encuentras una vulnerabilidad, repórtala de forma privada.',
      reportTitle: 'Reportar una vulnerabilidad',
      reportText:
        'No abras un issue público con detalles explotables. Usa las alertas privadas de seguridad de GitHub o consulta SECURITY.md para el proceso de reporte y el alcance.',
      reportCta: 'Ver SECURITY.md',
      advisoryCta: 'Reportar en GitHub (Security)',
      sections: [
        {
          title: 'Aislamiento de datos con RLS',
          paragraphs: [
            'En modo conectado, todas las tablas de Supabase tienen Row Level Security activado y políticas por propietario (auth.uid() = user_id). Un usuario no puede leer ni modificar filas de otro. Las tablas sensibles (tokens, secretos, API keys) solo se acceden desde rutas de servidor con service_role tras validar sesión y propiedad.'
          ]
        },
        {
          title: 'Cifrado y credenciales',
          paragraphs: [
            'Los tokens de GitHub y los secretos de API se cifran en el servidor con AES-256-GCM y un nonce aleatorio por valor (formato v1.iv.tag.ciphertext). Las API keys se guardan hasheadas con SHA-256 y se muestran una sola vez. Ninguna clave de servicio llega al bundle del cliente.'
          ]
        },
        {
          title: 'Protección SSRF en llamadas salientes',
          paragraphs: [
            'Todo fetch del servidor (paso http.request, proxy y pruebas) pasará por safeFetch: solo http/https, resolución DNS con bloqueo de loopback, rangos privados, link-local, multicast y metadata cloud; revalidación en cada redirección (máximo 5), timeout y tamaño máximo. No se reenvían cabeceras prohibidas como Host, Connection o cookies del usuario.'
          ]
        },
        {
          title: 'Validación de entrada y límites',
          paragraphs: [
            'Cada límite de la aplicación (storage, importaciones, APIs, flujos y respuestas) se valida con Zod y tamaños máximos. Los endpoints públicos aplican validación de entrada, state de published, rate limit (60 req/min por defecto) y respuestas de error uniformes sin filtrar detalles internos.'
          ]
        },
        {
          title: 'Sin eval ni HTML de usuario',
          paragraphs: [
            'El motor de flujos, las expresiones {{...}}, los codecs y la demo no usan eval ni new Function: las rutas se resuelven con búsqueda segura de propiedades propias. La interfaz React escapa el contenido por defecto y no se inyecta HTML del usuario.'
          ]
        },
        {
          title: 'Modo invitado',
          paragraphs: [
            'En modo invitado todo vive en localStorage y no hay backend ni credenciales. El límite de 5 MB protege la cuota del navegador y el estado corrupto se recupera con un backup descargable sin sobrescribir datos.'
          ]
        }
      ]
    }
  },
  appPlaceholder: {
    metaTitle: 'Workspace en construcción',
    metaDescription:
      'El workspace de Nodi está en construcción. Mientras tanto, prueba la demo interactiva.',
    brandBadge: 'Modo invitado',
    badge: 'Workspace en construcción',
    title: 'Tu workspace está en camino',
    text: 'El editor de nodos, las plantillas, el Playground y las APIs llegarán en las próximas fases. La landing ya incluye una demo interactiva para probar formatos y una API simulada.',
    backHome: 'Volver al inicio',
    footnote: 'Modo invitado · no requiere cuenta ni variables de Supabase'
  }
} as const

export type Dictionary = typeof es
export type Locale = 'es'

export const defaultLocale: Locale = 'es'
