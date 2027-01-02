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
