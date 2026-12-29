/**
 * Nodi · Diccionario de UI en español (D-07).
 * Fuente única del copy visible: los componentes no deben hardcodear textos.
 */
export const es = {
  app: {
    name: 'Nodi',
    meta: {
      title: 'Workspace',
      description:
        'Workspace visual de Nodi: crea, edita y exporta nodos de datos. Modo invitado sin cuenta.'
    },
    shell: {
      navLabel: 'Navegación del workspace',
      openMenu: 'Abrir menú',
      closeMenu: 'Cerrar menú',
      collapseSidebar: 'Contraer barra lateral',
      expandSidebar: 'Expandir barra lateral',
      backHome: 'Volver al sitio',
      localBadge: 'Local',
      guestBadge: 'Modo invitado',
      guestNote: 'Se guarda solo en este navegador',
      searchButton: 'Buscar o ejecutar acciones',
      searchShortcutHint: '⌘K',
      createNode: 'Crear nodo',
      skipToContent: 'Saltar al contenido'
    },
    nav: {
      home: 'Inicio',
      nodes: 'Nodos',
      templates: 'Plantillas',
      playground: 'Playground',
      apis: 'APIs',
      github: 'GitHub',
      settings: 'Ajustes'
    },
    breadcrumb: {
      home: 'Inicio',
      nodes: 'Nodos',
      node: 'Nodo',
      templates: 'Plantillas',
      playground: 'Playground',
      apis: 'APIs',
      github: 'GitHub',
      settings: 'Ajustes',
      notFound: 'No encontrado'
    },
    palette: {
      title: 'Comando rápido',
      inputLabel: 'Buscar acciones o pantallas',
      placeholder: '¿A dónde quieres ir?',
      empty: 'Sin resultados para',
      hint: '↑↓ mover · Enter abrir · Esc cerrar',
      groupNavigate: 'Ir a',
      close: 'Cerrar',
      actions: {
        home: 'Ir al inicio',
        nodes: 'Ver todos los nodos',
        templates: 'Explorar plantillas',
        playground: 'Abrir Playground',
        apis: 'Abrir constructor de APIs',
        github: 'Abrir GitHub',
        settings: 'Abrir ajustes',
        create: 'Crear nuevo nodo'
      }
    },
    notFound: {
      badge: '404',
      title: 'Esta ruta no existe',
      text: 'Revisa la dirección o vuelve al inicio del workspace.',
      back: 'Volver al inicio'
    },
    screens: {
      home: {
        whisper: 'Workspace',
        title: 'Tu inicio',
        text: 'Aquí aparecerán tus nodos recientes, las plantillas destacadas y tu almacenamiento local.'
      },
      nodes: {
        whisper: 'Nodos',
        title: 'Todos tus nodos',
        text: 'La lista completa de nodos locales con búsqueda, duplicado y papelera.'
      },
      nodeEditor: {
        whisper: 'Nodo',
        title: 'Editor en construcción',
        text: 'El editor de árbol, tabla y código llegará en la próxima fase. Por ahora la ruta del nodo ya está lista.',
        back: 'Volver a nodos'
      },
      templates: {
        whisper: 'Plantillas',
        title: 'Galería de plantillas',
        text: 'Crea un nodo a partir de una de las plantillas integradas: config, usuarios, producto, settings, tipos y pedidos.'
      },
      playground: {
        whisper: 'Playground',
        title: 'Playground de APIs',
        text: 'Enviar peticiones, variables y respuesta → nodo llegarán en la fase 6. Mientras tanto puedes usar la demo del inicio.'
      },
      apis: {
        whisper: 'APIs',
        title: 'Constructor de APIs',
        text: 'Diseñar endpoints con flujos visuales y probarlos en local llegará en la fase 7.'
      },
      github: {
        whisper: 'GitHub',
        title: 'Conexión con GitHub',
        text: 'Explorar repositorios, abrir archivos como nodos y hacer commit llegará en las fases 4 y 5.'
      },
      settings: {
        whisper: 'Ajustes',
        title: 'Ajustes del workspace',
        text: 'Cuenta, sincronización, preferencias y datos locales vivirán aquí. Por ahora estás en modo invitado.'
      },
      comingSoon: 'Próximamente'
    }
  },
  site: {
    repoUrl: 'https://github.com/daviardev/nodi',
    issuesUrl: 'https://github.com/daviardev/nodi/issues',
    discussionsUrl: 'https://github.com/daviardev/nodi/discussions',
    contributeUrl: 'https://github.com/daviardev/nodi/blob/main/README.md#contribuir',
    license: 'MIT'
  },
  meta: {
    home: {
      title: 'Inicio',
      description:
        'Edita estructuras sin código - Conecta nodos, organiza datos y exporta a JSON, TOML, XML, CSV o TS — o conviértelos en una API. Visual, o en código cuando quieras.'
    }
  },
  common: {
    skipToContent: 'Saltar al contenido',
    close: 'Cerrar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    loading: 'Cargando…',
    formats: {
      json: 'JSON',
      toml: 'TOML',
      xml: 'XML',
      csv: 'CSV',
      ts: 'TS'
    }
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
      login: 'Iniciar sesión',
      createNode: 'Crear nodo',
      openMenu: 'Abrir menú',
      closeMenu: 'Cerrar menú'
    },
    hero: {
      lockupLabel: 'Nodi',
      ossPill: 'Open source · MIT',
      ossPillLabel: 'Ver Nodi en GitHub: open source con licencia MIT',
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
        messages: {
          tomlRoot: 'TOML necesita un objeto en la raíz para exportarse.',
          csvRoot: 'CSV necesita una lista de objetos en la raíz para exportarse.',
          xmlTypes: 'XML guarda los valores como texto: al reimportar pueden cambiar de tipo.',
          xmlSanitized: 'Algunos nombres de etiqueta no eran válidos en XML y se han saneado.',
          tomlNull: 'Las claves con valor null se omiten en TOML.',
          csvJsonCell: 'Las celdas con objetos o listas se guardan como JSON.'
        }
      }
    },
    authNotice: {
      title: 'Conectado no disponible en esta instancia',
      text: 'El acceso con GitHub y la nube se activa al configurar Supabase. Mientras tanto, puedes crear y probar nodos en modo invitado, sin cuenta.',
      createGuest: 'Crear nodo sin cuenta',
      close: 'Entendido',
      closeLabel: 'Cerrar aviso'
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
    product: {
      title: 'Producto',
      description: 'Cómo funciona Nodi: editor visual, formatos, GitHub y APIs (en construcción).',
      detail:
        'Aquí contaremos cómo funciona Nodi: editor visual, formatos, GitHub, Playground y APIs. Por ahora, la demo interactiva del inicio ya te deja editar un nodo y probar una API simulada.'
    },
    templates: {
      title: 'Plantillas',
      description: 'Galería de plantillas de Nodi (en construcción).',
      detail:
        'La galería de plantillas (config API, lista de usuarios, producto XML, settings TOML, tipos TS y pedidos) llegará en las próximas fases. Mientras tanto, puedes crear un nodo en modo invitado.'
    },
    apis: {
      title: 'APIs',
      description: 'Constructor visual de APIs de Nodi (en construcción).',
      detail:
        'El constructor de APIs con flujos visuales, generador CRUD y pruebas locales y en servidor llegará en las próximas fases. La demo del inicio ya simula una petición GET.'
    },
    docs: {
      title: 'Documentación',
      description: 'Documentación pública de Nodi (en construcción).',
      detail:
        'La documentación pública (inicio rápido, formatos, APIs, self-hosting y seguridad) se publicará con Starlight más adelante. Mientras tanto, el README del repositorio ya explica cómo empezar.'
    },
    openSource: {
      title: 'Open source',
      description: 'Información open source de Nodi (en construcción).',
      detail:
        'La página open source con arquitectura, self-hosting y licencia MIT llegará en la fase de pulido. El código ya es abierto en GitHub y puedes seguirlo desde allí.'
    },
    changelog: {
      title: 'Changelog',
      description: 'Cambios de Nodi (en construcción).',
      detail: 'El changelog con las releases de Nodi llegará en la fase de pulido.'
    },
    privacy: {
      title: 'Privacidad',
      description: 'Política de privacidad de Nodi (en construcción).',
      detail:
        'La política de privacidad de la instancia hosted llegará antes de publicar la v1. En modo invitado, tus nodos viven solo en este navegador.'
    },
    terms: {
      title: 'Términos',
      description: 'Términos de uso de Nodi (en construcción).',
      detail: 'Los términos de uso de la instancia hosted llegarán antes de publicar la v1.'
    },
    security: {
      title: 'Seguridad',
      description: 'Seguridad y reporte de vulnerabilidades de Nodi (en construcción).',
      detail:
        'El modelo de seguridad y la guía para reportar vulnerabilidades se publicarán en la fase de pulido. El código es abierto bajo licencia MIT.'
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
