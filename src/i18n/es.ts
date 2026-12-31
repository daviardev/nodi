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
    island: {
      tones: {
        info: 'Información',
        success: 'Listo',
        warning: 'Aviso',
        error: 'Error'
      },
      notes: {
        info: 'Nodi te avisa de un estado del workspace.',
        success: 'La acción se completó correctamente.',
        warning: 'Revisa este aviso antes de continuar.',
        error: 'Algo no salió como esperaba.'
      }
    },
    pwa: {
      offline: 'Sin conexión · tus datos locales siguen disponibles',
      updateAvailable: 'Nueva versión de Nodi disponible',
      update: 'Actualizar',
      install: 'Instalar app',
      installHint: 'Instala Nodi como app'
    },
    errors: {
      title: 'Algo se rompió en esta pantalla',
      text: 'Puedes recargar el workspace o volver al inicio. Tus datos locales siguen guardados en este navegador.',
      reload: 'Recargar workspace',
      home: 'Volver al inicio'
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
      skipToContent: 'Saltar al contenido',
      themeToDark: 'Activar tema oscuro',
      themeToLight: 'Activar tema claro'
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
      api: 'Editor de API',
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
        create: 'Crear nuevo nodo',
        newRequest: 'Nueva petición en Playground',
        newApi: 'Nueva API',
        generateCrud: 'Generar CRUD desde nodo',
        saveNode: 'Guardar nodo actual',
        exportNode: 'Exportar nodo actual',
        shortcuts: 'Ver atajos de teclado'
      },
      groups: {
        actions: 'Acciones',
        nodes: 'Nodos',
        templates: 'Plantillas',
        requests: 'Peticiones',
        apis: 'APIs'
      }
    },
    notFound: {
      badge: '404',
      title: 'Esta ruta no existe',
      text: 'Revisa la dirección o vuelve al inicio del workspace.',
      back: 'Volver al inicio'
    },
    workspace: {
      home: {
        title: 'Tus nodos',
        subtitle:
          'Crea, edita y exporta estructuras sin escribir código. Todo se guarda en este navegador.',
        recentTitle: 'Recientes',
        recentEmptyTitle: 'Aún no hay nodos',
        recentEmptyText:
          'Empieza en blanco o elige una plantilla: configuraciones, listas, productos y más.',
        seeAll: 'Ver todos',
        templatesTitle: 'Plantillas destacadas',
        templatesAll: 'Ver todas',
        storageTitle: 'Almacenamiento local',
        storageHint: 'Límite del modo invitado',
        storageUsed: 'usados de',
        quickTitle: 'Accesos rápidos',
        createFirst: 'Crear mi primer nodo',
        startFromTemplate: 'Empezar con una plantilla',
        guestTitle: 'Modo invitado',
        guestText:
          'Tu trabajo vive solo en este navegador. Conecta GitHub para guardarlo en la nube y sincronizar repositorios.',
        connectGithub: 'Conectar GitHub',
        backupReminderTitle: 'Toca exportar un backup',
        backupReminderText:
          'Llevas {count} cambios sin respaldar. Exporta una copia para no perderlos si limpias este navegador.',
        backupReminderExport: 'Exportar backup',
        backupReminderLater: 'Más tarde',
        loading: 'Cargando tus nodos…',
        loadError: 'No se pudo leer el almacenamiento local.',
        retry: 'Reintentar',
        quick: {
          playground: 'Playground',
          apis: 'APIs',
          github: 'GitHub',
          settings: 'Ajustes'
        }
      },
      nodes: {
        title: 'Todos tus nodos',
        subtitle: 'Ábrelos, renómbralos, duplícalos o elimínalos. Todo vive en este navegador.',
        searchLabel: 'Buscar nodos',
        searchPlaceholder: 'Buscar por nombre o formato…',
        results: 'resultados',
        sortLabel: 'Ordenar nodos',
        sortRecent: 'Más recientes',
        sortName: 'Nombre (A–Z)',
        sortFormat: 'Formato',
        filterLabel: 'Filtrar por formato',
        filterAll: 'Todos los formatos',
        selectNode: 'Seleccionar',
        selectAll: 'Seleccionar todos',
        clearSelection: 'Quitar selección',
        selectedCount: 'seleccionados',
        bulkDelete: 'Eliminar seleccionados',
        bulkExport: 'Exportar seleccionados',
        bulkExported: 'Nodos exportados',
        bulkDeleted: 'Nodos eliminados',
        confirmBulkTitle: '¿Eliminar los nodos seleccionados?',
        confirmBulkText:
          'Se eliminarán los nodos seleccionados y su historial. No se puede deshacer.',
        confirmBulkConfirm: 'Eliminar seleccionados',
        replaceButton: 'Buscar y reemplazar',
        replaceTitle: 'Buscar y reemplazar en todos los nodos',
        replaceDescription:
          'Reemplaza texto en valores de todos los nodos locales. No cambia claves ni tipos.',
        replaceFind: 'Buscar',
        replaceWith: 'Reemplazar por',
        replaceSubmit: 'Reemplazar en todos',
        replaceDone: 'Reemplazo completado',
        replaceSummary: '{replacements} reemplazos en {nodes} nodos',
        replaceNone: 'Sin coincidencias en los nodos',
        emptyTitle: 'Todavía no hay nodos',
        emptyText: 'Crea un nodo en blanco o empieza por una plantilla.',
        noResultsTitle: 'Sin resultados',
        noResultsText: 'Prueba con otro nombre o formato.',
        loading: 'Cargando nodos…'
      },
      node: {
        updated: 'Actualizado',
        created: 'Creado',
        size: 'Tamaño',
        format: 'Formato',
        open: 'Abrir',
        rename: 'Renombrar',
        duplicate: 'Duplicar',
        delete: 'Eliminar',
        actionsLabel: 'Acciones de',
        back: 'Volver a nodos',
        notFoundTitle: 'No encontramos ese nodo',
        notFoundText: 'Puede que lo hayas eliminado o que el enlace no sea correcto.',
        loading: 'Cargando nodo…',
        previewTitle: 'Vista previa',
        previewHint:
          'Así se exporta tu nodo ahora mismo. El editor completo de árbol, tabla y código llegará en la siguiente fase.',
        emptyPreview: '(vacío)',
        comingSoon: 'Editor completo en F3'
      },
      templates: {
        title: 'Plantillas',
        subtitle:
          'Empieza con una estructura lista o reutiliza tus propios nodos guardados como plantillas. Puedes editarla después.',
        use: 'Usar plantilla',
        using: 'Creando…',
        categories: {
          config: 'Configuración',
          datos: 'Datos',
          comercio: 'Comercio',
          tipos: 'Tipos',
          personal: 'Personal'
        },
        empty: 'No hay plantillas disponibles.',
        builtInTitle: 'Plantillas integradas',
        customTitle: 'Mis plantillas',
        customSubtitle: 'Plantillas guardadas desde tus nodos en este navegador.',
        customEmpty:
          'Aún no tienes plantillas propias. Abre un nodo y pulsa «Guardar plantilla» para reutilizarlo.',
        customCount: 'plantillas guardadas',
        customCountOne: 'plantilla guardada',
        deleteAria: 'Eliminar plantilla',
        editAria: 'Editar plantilla',
        duplicateAria: 'Duplicar plantilla',
        duplicated: 'Plantilla duplicada',
        editTitle: 'Editar plantilla',
        editDescription: 'Cambia el nombre o la descripción de esta plantilla.',
        editSubmit: 'Guardar cambios',
        updated: 'Plantilla actualizada',
        updateError: 'No se pudo actualizar la plantilla.',
        deleteTitle: '¿Eliminar esta plantilla?',
        deleteText:
          'Se borrará de este navegador. Los nodos creados a partir de ella no se modifican.',
        deleteConfirm: 'Eliminar',
        deleteCancel: 'Cancelar',
        deleteError: 'No se pudo eliminar la plantilla.',
        deleted: 'Plantilla eliminada',
        saveAction: 'Guardar plantilla',
        saveTitle: 'Guardar como plantilla',
        saveDescription:
          'Reutiliza este nodo como punto de partida para nuevos nodos. Se guarda en este navegador.',
        saveNameLabel: 'Nombre de la plantilla',
        saveNamePlaceholder: 'mi_plantilla',
        saveDescriptionLabel: 'Descripción',
        saveDescriptionPlaceholder: '¿Para qué sirve esta plantilla?',
        saveDescriptionHint: 'Cuenta brevemente qué contiene. Máximo 200 caracteres.',
        saveSubmit: 'Guardar plantilla',
        saveSaving: 'Guardando…',
        saveNameRequired: 'Escribe un nombre para la plantilla.',
        saveNameTooLong: 'El nombre admite como máximo 80 caracteres.',
        saveDescriptionTooLong: 'La descripción admite como máximo 200 caracteres.',
        saveDescriptionRequired: 'Escribe una descripción breve para la plantilla.',
        saved: 'Plantilla guardada',
        saveError: 'No se pudo guardar la plantilla.',
        saveQuota: 'No queda espacio en este navegador. Exporta un backup o elimina algún nodo.',
        exportTemplate: 'Exportar plantilla',
        exportedTemplate: 'Plantilla exportada',
        exportTemplateError: 'No se pudo exportar la plantilla.',
        importTemplate: 'Importar plantilla',
        importTemplateAria: 'Importar plantilla (JSON)',
        importedTemplate: 'Plantilla importada',
        importTemplateError: 'No se pudo importar la plantilla:'
      },
      create: {
        title: 'Crear nuevo nodo',
        description: 'Ponle un nombre y elige cómo empezar.',
        modeLabel: 'Cómo empezar',
        modeBlank: 'En blanco',
        modeTemplate: 'Desde plantilla',
        nameLabel: 'Nombre del nodo',
        namePlaceholder: 'mi_nodo',
        nameRequired: 'Escribe un nombre para el nodo.',
        nameTooLong: 'El nombre admite como máximo 120 caracteres.',
        formatLabel: 'Formato',
        templateLabel: 'Plantilla',
        templateHint: 'La plantilla fija el formato y los datos iniciales.',
        submit: 'Crear nodo',
        creating: 'Creando…',
        cancel: 'Cancelar',
        quotaError: 'No queda espacio en este navegador. Exporta un backup o elimina algún nodo.',
        genericError: 'No se pudo crear el nodo. Inténtalo de nuevo.'
      },
      rename: {
        title: 'Renombrar nodo',
        description: 'Cambia el nombre visible del nodo.',
        label: 'Nombre',
        submit: 'Guardar',
        saving: 'Guardando…',
        error: 'No se pudo renombrar el nodo.'
      },
      delete: {
        title: '¿Eliminar este nodo?',
        text: 'Se borrará de este navegador y no se puede deshacer.',
        confirm: 'Eliminar',
        cancel: 'Cancelar',
        error: 'No se pudo eliminar el nodo.'
      },
      quota: {
        title: 'Almacenamiento lleno',
        text: 'Has alcanzado el límite de 5 MB del modo invitado. Lo que ya tienes guardado está a salvo, pero no se pueden añadir más datos.',
        usage: 'Uso actual',
        export: 'Exportar backup',
        exported: 'Backup descargado',
        exportError: 'No se pudo generar el backup.',
        connect: 'Conectar GitHub',
        close: 'Entendido'
      },
      recovery: {
        title: 'Recuperamos tu workspace',
        text: 'El estado guardado en este navegador no se pudo leer. Hemos arrancado con un workspace vacío y conservamos una copia del contenido original para que puedas descargarla.',
        download: 'Descargar backup',
        downloaded: 'Backup descargado',
        dismiss: 'Descartar copia',
        dismissed: 'Copia descartada'
      },
      toasts: {
        created: 'Nodo creado',
        duplicated: 'Nodo duplicado',
        renamed: 'Nodo renombrado',
        deleted: 'Nodo eliminado',
        undo: 'Deshacer',
        restored: 'Nodo restaurado'
      }
    },
    playground: {
      title: 'Playground',
      subtitle:
        'Prueba APIs externas desde el navegador, guarda tus peticiones y conviértelas en nodos.',
      sidebarLabel: 'Peticiones guardadas, historial y APIs locales',
      tabsSaved: 'Guardadas',
      tabsHistory: 'Historial',
      localApis: {
        tab: 'APIs',
        title: 'APIs locales',
        hint: 'Elige un endpoint para cargar método, URL, headers y body de ejemplo. Se ejecuta en local (sandbox) al enviar.',
        emptyTitle: 'Sin APIs locales',
        emptyText: 'Crea una API en el constructor y pruébala aquí con todas sus operaciones.',
        goTo: 'Ir a APIs',
        noEndpoints: 'Sin endpoints',
        sandboxBadge: 'Local'
      },
      searchLabel: 'Buscar peticiones guardadas',
      searchPlaceholder: 'Buscar por nombre, URL o método…',
      savedEmptyTitle: 'Sin peticiones guardadas',
      savedEmptyText: 'Escribe una URL y pulsa Guardar para tenerla a mano.',
      noResultsTitle: 'Sin resultados',
      noResultsText: 'Prueba con otro nombre o método.',
      historyEmpty: 'Aún no has enviado ninguna petición.',
      historyClear: 'Limpiar historial',
      historyFavorite: 'Marcar como favorita',
      historyUnfavorite: 'Quitar de favoritas',
      historyReplay: 'Repetir petición',
      newRequest: 'Nueva petición',
      duplicate: 'Duplicar',
      delete: 'Eliminar',
      save: 'Guardar',
      saving: 'Guardando…',
      nameLabel: 'Nombre de la petición',
      namePlaceholder: 'Nombre de la petición',
      nameRequired: 'Escribe un nombre para guardar la petición.',
      unsaved: 'Sin guardar',
      savedStatus: 'Guardada',
      envLabel: 'Entorno',
      envNone: 'Sin entorno',
      variablesButton: 'Variables y entornos',
      snippetsButton: 'Código',
      snippetsTitle: 'Código de la petición',
      snippetsDescription:
        'Genera la petición actual con las variables ya resueltas para copiarla en tu terminal o proyecto.',
      snippetsCopy: 'Copiar código',
      snippetsCopied: 'Código copiado',
      snippetsError: 'Completa una URL válida para generar el código.',
      snippets: {
        curl: 'cURL',
        fetch: 'fetch',
        js: 'JavaScript'
      },
      importCurl: 'Importar cURL',
      folderLabel: 'Carpeta',
      folderPlaceholder: 'Sin carpeta',
      noFolder: 'Sin carpeta',
      importCollection: 'Importar colección',
      importCollectionAria: 'Importar colección Postman u OpenAPI (JSON)',
      importedCollection: 'Peticiones importadas',
      importCollectionError: 'No se pudo importar la colección:',
      exportCollection: 'Exportar colección',
      exportedCollection: 'Colección Postman exportada',
      exportCollectionError: 'No se pudo exportar la colección.',
      mockToggle: 'Usar mock',
      mockToggleTitle: 'Responder con la respuesta de ejemplo guardada, sin red',
      saveMock: 'Guardar como mock',
      mockSaved: 'Respuesta guardada como mock',
      mockNoResponse: 'No hay respuesta para guardar',
      mockBadge: 'Mock',
      importCurlTitle: 'Importar desde cURL',
      importCurlDescription:
        'Pega un comando curl con -X, -H, -d, --url o -u y se cargará en la petición actual.',
      importCurlPlaceholder:
        'curl -X POST https://api.ejemplo.dev/items -H \'Content-Type: application/json\' -d \'{"nombre":"Ana"}\'',
      importCurlSubmit: 'Importar petición',
      importCurlError: 'No se pudo interpretar el comando cURL.',
      importCurlDone: 'Petición importada desde cURL',
      methodLabel: 'Método HTTP',
      urlLabel: 'URL de la petición',
      urlPlaceholder: 'https://api.ejemplo.dev/recurso',
      send: 'Enviar',
      cancel: 'Cancelar',
      savingToast: 'Petición guardada',
      duplicatedToast: 'Petición duplicada',
      deletedToast: 'Petición eliminada',
      saveError: 'No se pudo guardar la petición.',
      duplicateError: 'No se pudo duplicar la petición.',
      deleteError: 'No se pudo eliminar la petición.',
      deleteTitle: '¿Eliminar esta petición?',
      deleteText: 'Se borrará de este navegador y no se puede deshacer.',
      deleteConfirm: 'Eliminar',
      deleteCancel: 'Cancelar',
      tabsLabel: 'Configuración de la petición',
      requestTabs: {
        params: 'Params',
        headers: 'Headers',
        body: 'Body',
        auth: 'Auth'
      },
      paramsHint: 'Pares clave → valor que se añaden a la URL. Admite {{variables}}.',
      headersHint: 'Cabeceras que se envían con la petición. Admite {{variables}}.',
      addRow: 'Añadir fila',
      addEnvRow: 'Añadir variable de entorno',
      addSessionRow: 'Añadir variable de sesión',
      kv: {
        keyAria: 'Clave',
        valueAria: 'Valor',
        enableAria: 'Activar fila',
        removeAria: 'Quitar fila',
        keyPlaceholder: 'clave',
        valuePlaceholder: 'valor'
      },
      body: {
        typeLabel: 'Tipo de cuerpo',
        none: 'Sin cuerpo',
        json: 'JSON',
        text: 'Texto',
        form: 'Formulario',
        placeholder: 'Contenido del cuerpo. Admite {{variables}}.',
        formHint: 'Escribe los pares como clave=valor&otra=valor.'
      },
      auth: {
        typeLabel: 'Tipo de autenticación',
        none: 'Sin auth',
        bearer: 'Bearer token',
        basic: 'Basic',
        apiKey: 'API key',
        token: 'Token',
        username: 'Usuario',
        password: 'Contraseña',
        key: 'Clave',
        value: 'Valor',
        inLabel: 'Enviar en',
        inHeader: 'Cabecera',
        inQuery: 'Query'
      },
      variables: {
        title: 'Variables y entornos',
        description: 'Sustituyen {{nombre}} en URL, params, headers, body y auth.',
        envLabel: 'Entorno',
        newEnvLabel: 'Nuevo entorno',
        newEnvPlaceholder: 'Nombre del entorno',
        createEnv: 'Crear entorno',
        deleteEnv: 'Eliminar entorno',
        envVariables: 'Variables del entorno',
        envVariablesHint: 'Se guardan en este navegador. No guardes secretos aquí.',
        sessionVariables: 'Variables de sesión',
        sessionVariablesHint: 'Solo viven en esta pestaña y no se guardan.',
        noEnv: 'Selecciona o crea un entorno para guardar variables.',
        apply: 'Aplicar',
        cancel: 'Cancelar',
        envNameRequired: 'Escribe un nombre para el entorno.',
        saveError: 'No se pudo guardar el entorno.',
        envCreated: 'Entorno creado',
        envDeleted: 'Entorno eliminado',
        variablesSaved: 'Variables aplicadas',
        deleteEnvTitle: '¿Eliminar este entorno?',
        deleteEnvText: 'Se borrarán sus variables guardadas en este navegador.',
        deleteEnvConfirm: 'Eliminar entorno',
        deleteEnvCancel: 'Cancelar',
        importEnv: 'Importar entorno',
        importEnvAria: 'Importar entorno Postman (JSON)',
        envImported: 'Entorno importado',
        envImportError: 'No se pudo importar el entorno:'
      },
      response: {
        mockBadge: 'Mock',
        saveMock: 'Guardar como mock',
        mockSaved: 'Respuesta guardada como mock',
        mockNoResponse: 'No hay respuesta para guardar',
        title: 'Respuesta',
        idleTitle: 'Lista para probar',
        idleText: 'Configura tu petición y pulsa Enviar. Los resultados no se guardan.',
        sending: 'Esperando respuesta…',
        cancelHint: 'Puedes cancelar mientras esperas.',
        status: 'Estado',
        time: 'Tiempo',
        size: 'Tamaño',
        body: 'Body',
        headers: 'Headers',
        tree: 'Árbol',
        text: 'Texto',
        emptyBody: 'La respuesta no tiene cuerpo.',
        noHeaders: 'Sin cabeceras',
        truncated:
          'Respuesta truncada para mostrar: el cuerpo real ocupa más de lo que se muestra.',
        convert: 'Convertir en nodo',
        converting: 'Creando nodo…',
        formatLabel: 'Formato de la respuesta',
        convertError: 'No se pudo convertir la respuesta en nodo.',
        convertCreated: 'Nodo creado desde la respuesta',
        convertCreatedWarnings: 'Nodo creado con avisos de conversión',
        parseError: 'No se pudo interpretar la respuesta como árbol.',
        networkTitle: 'No se pudo completar la petición',
        networkText:
          'Revisa la URL o puede ser un problema de red/CORS. El navegador bloquea peticiones directas a APIs que no permiten CORS.',
        retry: 'Reintentar',
        proxyGuestHint:
          'El proxy para saltar CORS se activa al conectar GitHub. En modo invitado, usa APIs que permitan CORS.',
        connectGithub: 'Conectar GitHub',
        abortedTitle: 'Petición cancelada',
        abortedText: 'No se recibió respuesta.',
        missing: 'Variables sin definir:',
        invalidTitle: 'Revisa la petición',
        localBanner: 'Ejecución local (sandbox): los cambios no se guardan en tus nodos.',
        trace: 'Traza',
        traceEmpty: 'Sin pasos ejecutados.',
        logs: 'Logs',
        localApiLabel: 'API',
        localEndpointLabel: 'Endpoint',
        completed: 'Respuesta recibida',
        extractName: 'Variable',
        extractNamePlaceholder: 'token',
        extractPath: 'Ruta JSON',
        extractPathPlaceholder: 'data.id o items[0].name',
        extractSave: 'Guardar variable',
        extractSaved: 'Variable guardada: {{name}}',
        extractMissing: 'No se encontró esa ruta en la respuesta.',
        extractNameRequired: 'Escribe un nombre para la variable.',
        copyBody: 'Copiar respuesta',
        copiedBody: 'Respuesta copiada',
        copyError: 'No se pudo copiar al portapapeles.',
        downloadBody: 'Descargar respuesta',
        downloadedBody: 'Respuesta descargada',
        downloadError: 'No se pudo descargar la respuesta.'
      },
      shortcuts: {
        sendHint: '⌘+Enter para enviar',
        saveHint: '⌘+S para guardar'
      }
    },
    editor: {
      schema: {
        title: 'Validar con JSON Schema',
        description:
          'Pega un JSON Schema (type, properties, required, items, enum, minimum/maximum, minLength/maxLength, pattern) y comprueba el árbol actual.',
        placeholder:
          '{"type":"object","required":["nombre"],"properties":{"nombre":{"type":"string"}}}',
        validate: 'Validar',
        valid: 'El nodo cumple el esquema.',
        invalid: 'El nodo no cumple el esquema:',
        invalidJson: 'El esquema no es un JSON válido:',
        root: 'raíz'
      },
      search: {
        label: 'Buscar en el nodo',
        placeholder: 'Buscar clave o valor…',
        replacePlaceholder: 'Reemplazar por…',
        replaceAll: 'Reemplazar todo',
        matches: 'coincidencias',
        noMatches: 'Sin coincidencias',
        replaced: 'Texto reemplazado',
        previous: 'Coincidencia anterior',
        next: 'Coincidencia siguiente'
      },
      loading: 'Cargando nodo…',
      loadError: 'No se pudo cargar el nodo.',
      notFoundTitle: 'No encontramos ese nodo',
      notFoundText: 'Puede que lo hayas eliminado o que el enlace no sea correcto.',
      back: 'Volver a nodos',
      nameLabel: 'Nombre del nodo',
      namePlaceholder: 'Nombre del nodo',
      nameRequired: 'El nombre no puede estar vacío.',
      nameTooLong: 'El nombre admite como máximo 120 caracteres.',
      formatLabel: 'Formato',
      viewLabel: 'Vista',
      views: {
        tree: 'Árbol',
        table: 'Tabla',
        code: 'Código',
        graph: 'Grafo'
      },
      actions: {
        undo: 'Deshacer',
        undoShortcut: 'Deshacer (⌘Z)',
        redo: 'Rehacer',
        redoShortcut: 'Rehacer (⇧⌘Z)',
        export: 'Exportar',
        exportShortcut: 'Exportar (⌘E)',
        import: 'Importar',
        template: 'Desde plantilla',
        saveTemplate: 'Guardar plantilla',
        saveTemplateTitle: 'Guardar este nodo como plantilla personalizada',
        history: 'Historial',
        historyTitle: 'Historial de versiones del nodo',
        paste: 'Pegar',
        validateSchema: 'Validar JSON Schema',
        pasteTitle: 'Pegar contenido',
        pasteDescription:
          'Pega el texto en el formato actual del nodo (JSON, TOML, XML, CSV o TS) y reemplaza su árbol.',
        pastePlaceholder: 'Pega aquí el contenido…',
        pasteSubmit: 'Reemplazar árbol',
        pasteInvalid: 'No se pudo interpretar el contenido pegado.',
        pasted: 'Contenido pegado en el nodo',
        collapseAll: 'Contraer todo',
        expandAll: 'Expandir todo',
        retrySave: 'Reintentar guardado',
        sidePanel: 'Vista previa y problemas',
        addField: 'Añadir campo',
        addItem: 'Añadir elemento',
        addFirstField: 'Añadir primer campo',
        addFirstRow: 'Añadir primera fila',
        addRow: 'Añadir fila',
        switchToTree: 'Ir a la vista Árbol',
        applyCode: 'Aplicar cambios',
        cancelCode: 'Cancelar',
        editAsCode: 'Editar como código'
      },
      save: {
        idle: 'Sin cambios',
        saving: 'Guardando…',
        saved: 'Guardado',
        error: 'Error al guardar',
        quota: 'Sin espacio: exporta un backup o elimina nodos.',
        conflict: 'El nodo cambió desde fuera. Recarga antes de guardar.',
        unknown: 'No se pudo guardar el nodo.'
      },
      status: {
        fields: 'campos',
        bytes: 'bytes',
        warnings: 'avisos',
        errors: 'errores',
        noProblems: 'Sin problemas',
        format: 'Formato',
        autoSave: 'Autosave'
      },
      side: {
        title: 'Vista previa y problemas',
        previewTitle: 'Vista previa',
        problemsTitle: 'Problemas',
        noProblems: 'Todo listo: este nodo se puede exportar sin avisos.',
        warningsHint: 'Avisos de pérdida al exportar en este formato.',
        errorTitle: 'Formato no representable',
        readOnly: 'Solo lectura · vista previa'
      },
      tree: {
        rootLabel: '$',
        ariaLabel: 'Árbol del nodo',
        keyLabel: 'Clave',
        valueLabel: 'Valor',
        typeLabel: 'Tipo',
        actionsLabel: 'Acciones',
        menuLabel: 'Acciones de',
        rowLabel: 'Fila',
        emptyObject: 'Este objeto está vacío. Añade un campo para empezar.',
        emptyArray: 'Este arreglo está vacío. Añade un elemento para empezar.',
        dragHint: 'Arrastra para reordenar',
        expand: 'Expandir',
        collapse: 'Colapsar',
        dragHandle: 'Reordenar',
        menu: {
          addChildField: 'Añadir campo dentro',
          addChildItem: 'Añadir elemento dentro',
          addSibling: 'Añadir campo debajo',
          addSiblingItem: 'Añadir elemento debajo',
          duplicate: 'Duplicar',
          wrapObject: 'Envolver en objeto',
          wrapArray: 'Envolver en arreglo',
          remove: 'Eliminar'
        },
        types: {
          string: 'Texto',
          number: 'Número',
          boolean: 'Booleano',
          null: 'Null',
          object: 'Objeto',
          array: 'Arreglo'
        },
        keyRequired: 'La clave no puede estar vacía.',
        keyDuplicate: 'Ya existe una clave con ese nombre.',
        keyForbidden: 'Esa clave está reservada.',
        numberInvalid: 'Escribe un número finito válido.',
        newKeyBase: 'campo',
        showMore: 'Mostrar más',
        boolTrue: 'true',
        boolFalse: 'false',
        itemLabel: 'Elemento',
        objectSummary: 'objeto',
        arraySummary: 'arreglo'
      },
      table: {
        ariaLabel: 'Tabla de registros',
        emptyNotTabularTitle: 'Esta vista necesita un arreglo de objetos',
        emptyNotTabularText:
          'La raíz del nodo debe ser una lista de objetos con claves. Cambia a la vista Árbol para editar esta estructura.',
        emptyArrayTitle: 'Arreglo vacío',
        emptyArrayText: 'Añade la primera fila para empezar a editar como tabla.',
        rowLabel: 'Fila',
        columnLabel: 'Columna',
        deleteRow: 'Eliminar fila',
        cellComplex: 'Objeto',
        cellArray: 'Arreglo',
        cellNull: 'null',
        editInTree: 'Editar en árbol',
        columns: 'Columnas',
        rows: 'filas',
        cellAria: 'Celda',
        numberInvalid: 'Número no válido',
        cellNullHint: 'null',
        showMore: 'Mostrar más filas',
        sortBy: 'Ordenar por',
        sortAsc: 'ascendente',
        sortDesc: 'descendente',
        duplicateRow: 'Duplicar fila'
      },
      code: {
        ariaLabel: 'Editor de código',
        readOnlyHint:
          'Vista previa de solo lectura. Pulsa «Editar como código» para modificar el texto.',
        editingHint: 'Edición como código: al aplicar se valida y se actualiza el árbol.',
        apply: 'Aplicar cambios',
        cancel: 'Cancelar',
        edit: 'Editar como código',
        copy: 'Copiar',
        copied: 'Copiado ✓',
        copyError: 'No se pudo copiar',
        invalid: 'No se pudo aplicar el código',
        valid: 'Código válido',
        notRepresentable:
          'Este formato no puede representar los datos actuales. Cambia de formato o vuelve al árbol.',
        loading: 'Cargando editor de código…',
        loadError: 'No se pudo cargar el editor de código. Recarga la página e inténtalo de nuevo.'
      },
      history: {
        title: 'Historial de versiones',
        description:
          'Guarda copias del nodo en este navegador y restaura una versión anterior cuando quieras. Se conservan las últimas 20 versiones.',
        save: 'Guardar versión actual',
        saving: 'Guardando…',
        saved: 'Versión guardada',
        saveError: 'No se pudo guardar la versión.',
        quotaError: 'No queda espacio en este navegador. Exporta un backup o elimina algún nodo.',
        emptyTitle: 'Sin versiones guardadas',
        emptyText: 'Pulsa «Guardar versión actual» para crear tu primera copia de seguridad.',
        restore: 'Restaurar',
        restoring: 'Restaurando…',
        restored: 'Versión restaurada',
        restoreError: 'No se pudo restaurar la versión.',
        delete: 'Eliminar versión',
        deleted: 'Versión eliminada',
        deleteError: 'No se pudo eliminar la versión.',
        compare: 'Comparar con el actual',
        hideCompare: 'Ocultar cambios',
        diffTitle: 'Cambios frente al nodo actual',
        diffEmpty: 'Sin cambios frente al nodo actual',
        diffAdded: 'Añadido',
        diffRemoved: 'Eliminado',
        diffChanged: 'Cambiado',
        diffMore: '…y más cambios',
        deleteTitle: '¿Eliminar esta versión?',
        deleteText: 'Se borrará esta copia del historial. El nodo actual no cambia.',
        deleteConfirm: 'Eliminar versión',
        deleteCancel: 'Cancelar',
        versionLabel: 'Versión',
        labelField: 'Etiqueta (opcional)',
        labelPlaceholder: 'antes de limpiar',
        autoLabel: 'Automática · al salir',
        comparePairTitle: 'Comparar dos estados',
        compareFrom: 'Desde',
        compareTo: 'Hasta',
        compareCurrent: 'Nodo actual',
        compareAction: 'Comparar',
        compareHide: 'Ocultar comparación',
        comparePairDiff: 'Diferencias entre los estados seleccionados'
      },
      graph: {
        ariaLabel: 'Grafo del nodo',
        hint: 'Cada nodo es un dato. Haz clic en un nodo con hijos para plegarlo o desplegarlo; arrastra el lienzo para moverte.',
        controlsLabel: 'Controles del grafo',
        nodes: 'nodos',
        edges: 'conexiones',
        hidden: 'ocultos',
        zoomIn: 'Acercar',
        zoomOut: 'Alejar',
        goRoot: 'Volver a la raíz',
        fit: 'Ajustar vista',
        collapse: 'Plegar hijos',
        expand: 'Desplegar hijos',
        truncated: 'La vista se limita a {count} nodos para mantener el rendimiento.',
        selected: 'Seleccionado',
        selectHint: 'Selecciona un nodo para ver su ruta y su valor.',
        exportSvg: 'Exportar SVG',
        exportPng: 'Exportar PNG',
        exported: 'Grafo exportado',
        exportError: 'No se pudo exportar el grafo.'
      },
      formatDialog: {
        warningTitle: 'Cambiar de formato con avisos',
        warningText:
          'El formato elegido no puede representar todos los datos sin pérdidas. El árbol no se modificará; solo cambiará cómo se exporta.',
        errorTitle: 'Ese formato no representa estos datos',
        errorText:
          'El árbol se conservará intacto, pero este formato no podrá exportarlo mientras tenga esta forma. Puedes cambiar de todos modos o mantener el formato actual.',
        warningsLabel: 'Avisos',
        cancel: 'Mantener formato actual',
        confirm: 'Cambiar de todos modos'
      },
      export: {
        title: 'Exportar nodo',
        done: 'Archivo exportado',
        withWarnings: 'Archivo exportado con avisos de pérdida',
        error: 'No se pudo exportar en este formato'
      },
      import: {
        button: 'Importar archivo',
        importing: 'Importando…',
        errorTitle: 'No se pudo importar',
        warningsTitle: 'Nodo importado con avisos',
        warningsText:
          'El nodo se creó correctamente, pero la conversión perdió información. Revisa los avisos:',
        viewNode: 'Ver nodo',
        close: 'Cerrar',
        created: 'Archivo importado',
        readError: 'No se pudo leer el archivo.',
        tooBig: 'El archivo supera el tamaño máximo permitido (5 MB).',
        quota:
          'No hay espacio suficiente para importar el archivo. Exporta un backup o elimina algún nodo.',
        genericError: 'No se pudo crear el nodo importado.',
        dropTitle: 'Suelta el archivo para importarlo',
        dropHint: 'JSON, TOML, XML, CSV o TS (máx. 5 MB)'
      },
      templates: {
        button: 'Desde plantilla',
        title: 'Crear nodo desde plantilla',
        description: 'Elige una plantilla para crear un nodo nuevo y editarlo.'
      },
      toasts: {
        saved: 'Cambios guardados'
      }
    },
    apis: {
      whisper: 'APIs',
      title: 'APIs',
      subtitle:
        'Diseña endpoints con flujos visuales y pruébalos en local. Publicar una URL requiere conectar GitHub.',
      newApi: 'Nueva API',
      generateCrud: 'Generar CRUD desde nodo',
      importApi: 'Importar API',
      imported: 'API importada',
      importError: 'No se pudo importar el archivo.',
      exportApi: 'Exportar API',
      exported: 'API exportada como JSON',
      exportOpenApi: 'Exportar OpenAPI',
      exportedOpenApi: 'OpenAPI exportado',
      exportPostman: 'Postman',
      exportedPostman: 'Colección Postman exportada',
      exportServer: 'Servidor Node',
      exportedServer: 'Servidor standalone exportado',
      exportError: 'No se pudo exportar la API.',
      loading: 'Cargando APIs…',
      loadError: 'No se pudieron cargar las APIs.',
      retry: 'Reintentar',
      emptyTitle: 'Todavía no hay APIs',
      emptyText:
        'Crea una API en blanco o genera un CRUD de 5 endpoints desde un nodo con un arreglo de registros.',
      draft: 'Borrador',
      published: 'Publicada',
      lastRun: 'Última ejecución',
      neverRun: 'Sin ejecuciones',
      viewEndpoint: 'Abrir endpoint',
      open: 'Abrir',
      duplicate: 'Duplicar',
      delete: 'Eliminar',
      back: 'Volver a APIs',
      notFoundTitle: 'No encontramos esa API',
      notFoundText: 'Puede que la hayas eliminado o que el enlace no sea correcto.',
      deleteApiTitle: 'Eliminar API',
      deleteApiText:
        'Se eliminará la API con todos sus endpoints. Esta acción no se puede deshacer.',
      apiDeleted: 'API eliminada',
      apiDuplicated: 'API duplicada',
      editor: {
        publish: 'Publicar',
        testInPlayground: 'Probar en Playground',
        publishGuestTitle: 'Publicar requiere conectar GitHub',
        publishGuestText:
          'En modo invitado puedes diseñar y probar tus endpoints en local. Para publicar una URL pública y guardar en la nube, conecta GitHub y Supabase.',
        publishGuestCta: 'Conectar GitHub',
        publishGuestLater: 'Seguir en local',
        saved: 'Cambios guardados',
        unsaved: 'Cambios sin guardar',
        save: 'Guardar endpoint',
        saving: 'Guardando…',
        saveError: 'No se pudo guardar el endpoint.',
        nameLabel: 'Nombre de la API',
        slugLabel: 'Slug',
        urlPreview: 'URL pública (requiere conectar GitHub)',
        endpointsLabel: 'Endpoints de la API',
        addEndpoint: 'Añadir endpoint',
        emptyEndpointsTitle: 'Sin endpoints',
        emptyEndpointsText: 'Añade el primer endpoint para empezar a construir tu API.',
        loading: 'Cargando API…',
        endpointNotFound: 'Selecciona o crea un endpoint.',
        tabs: { input: 'Entrada', flow: 'Flujo', response: 'Respuesta', test: 'Probar' },
        deleteEndpointTitle: 'Eliminar endpoint',
        deleteEndpointText:
          'Se eliminará el endpoint y su flujo. Esta acción no se puede deshacer.',
        endpointDeleted: 'Endpoint eliminado',
        endpointDuplicated: 'Endpoint duplicado',
        endpointCreated: 'Endpoint creado',
        flowValid: 'Flujo válido',
        flowInvalid: 'Revisa el flujo',
        errors: {
          slug_taken: 'Ese slug ya está en uso.',
          endpoint_exists: 'Ya existe un endpoint con ese método y ruta.',
          invalid_input: 'Revisa los datos: hay campos no válidos.',
          quota_exceeded: 'Sin espacio local: exporta un backup o elimina datos.',
          unknown: 'Ocurrió un error inesperado.'
        }
      },
      newApiSheet: {
        title: 'Nueva API',
        description: 'Define el nombre y el slug; podrás añadir endpoints después.',
        nameLabel: 'Nombre',
        namePlaceholder: 'Pedidos API',
        slugLabel: 'Slug',
        slugHint: '3–40 caracteres: a-z, 0-9 y guiones.',
        descriptionLabel: 'Descripción',
        descriptionPlaceholder: 'Opcional',
        urlLabel: 'URL prevista',
        urlHint: 'Se publicará en /api/d/<slug> cuando conectes GitHub.',
        submit: 'Crear API',
        creating: 'Creando…',
        nameRequired: 'Escribe un nombre.',
        slugInvalid: 'El slug debe tener 3–40 caracteres (a-z, 0-9, -).'
      },
      crudSheet: {
        title: 'Generar CRUD desde nodo',
        description:
          'Elige un nodo con un arreglo de objetos (idealmente con id) para crear GET, GET /:id, POST, PUT /:id y DELETE /:id.',
        selectLabel: 'Nodo',
        empty: 'No hay nodos disponibles. Crea uno con la plantilla «Pedidos».',
        nameLabel: 'Nombre de la API',
        slugLabel: 'Slug',
        submit: 'Generar 5 endpoints',
        creating: 'Generando…',
        noSelection: 'Elige un nodo para continuar.'
      },
      endpointSheet: {
        title: 'Añadir endpoint',
        description: 'Define método y ruta; el flujo incluirá un paso response editable.',
        nameLabel: 'Nombre',
        namePlaceholder: 'Listar pedidos',
        methodLabel: 'Método',
        pathLabel: 'Ruta',
        pathHint: 'Ejemplos: /pedidos o /pedidos/:id',
        submit: 'Crear endpoint',
        creating: 'Creando…',
        nameRequired: 'Escribe un nombre.',
        pathInvalid: 'La ruta debe empezar por / y no tener espacios.'
      },
      inputSection: {
        title: 'Campos de entrada',
        hint: 'Define qué datos acepta el endpoint. Se validan antes de ejecutar el flujo y generan la petición de ejemplo en Probar.',
        addField: 'Añadir campo',
        empty: 'Sin campos declarados. El endpoint acepta cualquier petición.',
        name: 'Nombre',
        location: 'Ubicación',
        type: 'Tipo',
        required: 'Obligatorio',
        defaultLabel: 'Valor por defecto',
        defaultValueHint: 'Opcional',
        remove: 'Eliminar campo',
        locations: { path: 'Path', query: 'Query', header: 'Header', body: 'Body' },
        types: {
          string: 'Texto',
          number: 'Número',
          boolean: 'Booleano',
          object: 'Objeto',
          array: 'Arreglo'
        },
        invalidName: 'Usa un identificador simple (letras, números, _ o -).',
        nameRequired: 'Cada campo necesita un nombre.'
      },
      responseSection: {
        title: 'Respuesta fallback',
        hint: 'Se usa si el flujo termina sin un paso response.',
        statusLabel: 'Estado HTTP',
        formatLabel: 'Formato',
        headersLabel: 'Cabeceras',
        addHeader: 'Añadir cabecera',
        bodyLabel: 'Cuerpo (JSON o texto)',
        invalidJson: 'JSON no válido en',
        bodyTextHint: 'Para texto plano escribe el contenido tal cual.'
      },
      flow: {
        addStep: 'Añadir paso',
        emptyTitle: 'Flujo vacío',
        emptyText: 'Añade pasos como data.read, transform.set, condition y response.',
        stepName: 'Nombre del paso',
        stepId: 'Id',
        moveUp: 'Subir paso',
        moveDown: 'Bajar paso',
        dragHandle: 'Arrastrar para reordenar',
        remove: 'Eliminar paso',
        duplicate: 'Duplicar paso',
        toggle: 'Mostrar u ocultar configuración',
        groups: {
          data: 'Datos',
          transform: 'Transformar',
          text: 'Texto',
          logic: 'Lógica',
          http: 'HTTP',
          response: 'Respuesta'
        },
        stepTypes: {
          'data.read': 'Leer datos',
          'data.create': 'Crear registro',
          'data.update': 'Actualizar registro',
          'data.delete': 'Eliminar registro',
          'data.count': 'Contar registros',
          'data.aggregate': 'Agregar valores (suma/media/min/max)',
          'transform.set': 'Construir objeto',
          'transform.filter': 'Filtrar arreglo',
          'transform.sort': 'Ordenar arreglo',
          'transform.find': 'Buscar primer elemento',
          'transform.map': 'Transformar cada elemento',
          'transform.pick': 'Elegir claves de un objeto',
          'transform.omit': 'Omitir claves de un objeto',
          'transform.merge': 'Fusionar objetos',
          'transform.jsonParse': 'Interpretar texto JSON',
          'text.case': 'Cambiar mayúsculas o recortar',
          'text.replace': 'Reemplazar texto',
          'text.split': 'Dividir texto en arreglo',
          'text.join': 'Unir arreglo en texto',
          loop: 'Bucle por elemento',
          condition: 'Condición if/else',
          'http.request': 'Petición HTTP',
          response: 'Respuesta'
        },
        variables: 'Variables usadas',
        noVariables: 'Sin expresiones',
        pickerTitle: 'Añadir paso',
        pickerSearch: 'Buscar paso…',
        templatesTitle: 'Plantillas de flujo',
        templates: {
          readFilter: {
            label: 'Leer y filtrar',
            description: 'data.read + transform.filter'
          },
          proxySet: {
            label: 'Llamar API y transformar',
            description: 'http.request + transform.set'
          },
          loopSet: {
            label: 'Recorrer y transformar',
            description: 'data.read + loop con transform.set'
          },
          conditionBranches: {
            label: 'Condición con dos ramas',
            description: 'condition con transform.set en then y else'
          },
          aggregateSet: {
            label: 'Leer y sumar campo',
            description: 'data.read + data.aggregate + transform.set'
          }
        },
        pickerEmpty: 'Sin pasos disponibles',
        mapHint: 'Cada valor puede usar {{loop.item}} y {{loop.index}}.',
        viewStack: 'Pila',
        viewMap: 'Mapa',
        viewCanvas: 'Canvas',
        canvasTitle: 'Canvas del flujo',
        canvasHint:
          'Arrastra las tarjetas desde el asa para colocarlas libremente. Haz clic en una tarjeta para editarla abajo; las posiciones se guardan con el endpoint.',
        canvasEditTitle: 'Editar paso seleccionado',
        canvasBranchesHint:
          'Las ramas de condición y los cuerpos de bucle se editan en la vista Pila.',
        mapTitle: 'Mapa del flujo',
        mapNotice: 'Vista de solo lectura: cambia a Pila para editar los pasos.',
        loop: {
          body: 'Pasos por cada elemento',
          itemsHint: 'Usa una expresión que devuelva un arreglo, por ejemplo {{steps.leer.output}}.'
        },
        condition: {
          left: 'Izquierda (expresión)',
          op: 'Operador',
          right: 'Derecha (valor o expresión)',
          then: 'Si se cumple (then)',
          else: 'Si no (else)',
          addThen: 'Añadir paso al then',
          addElse: 'Añadir paso al else'
        },
        fields: {
          nodeId: 'Nodo',
          path: 'Ruta en el nodo (ej. items)',
          filterField: 'Campo de filtro',
          filterOp: 'Operador',
          filterValue: 'Valor de filtro',
          sortField: 'Campo de orden',
          sortDir: 'Dirección',
          limit: 'Límite',
          offset: 'Desplazamiento',
          record: 'Registro (JSON)',
          id: 'Id (expresión)',
          patch: 'Cambios (JSON)',
          idField: 'Campo id',
          map: 'Mapa (JSON)',
          array: 'Arreglo (expresión)',
          field: 'Campo',
          op: 'Operador',
          value: 'Valor',
          dir: 'Dirección',
          left: 'Izquierda',
          right: 'Derecha',
          method: 'Método',
          url: 'URL',
          headers: 'Headers (JSON)',
          query: 'Query (JSON)',
          body: 'Body (JSON o texto)',
          timeoutMs: 'Timeout (ms)',
          failOnHttpError: 'Fallar si HTTP responde 4xx/5xx',
          status: 'Estado HTTP',
          format: 'Formato',
          then: 'Rama then',
          else: 'Rama else',
          loopItems: 'Elementos (expresión a arreglo)',
          loopItemName: 'Nombre del elemento (loop.<nombre>)',
          loopIndexName: 'Nombre del índice (loop.<nombre>)',
          loopMaxIterations: 'Máximo de iteraciones',
          aggregateOp: 'Operación',
          aggregateField: 'Campo numérico (opcional)',
          source: 'Objeto (expresión)',
          keys: 'Claves (separadas por comas)',
          mergeItems: 'Arreglo de objetos (expresión)',
          jsonValue: 'Texto JSON (expresión)',
          textValue: 'Texto (expresión o valor)',
          textMode: 'Modo',
          search: 'Buscar',
          replacement: 'Reemplazar por',
          separator: 'Separador'
        },
        aggregateOps: {
          sum: 'Suma',
          avg: 'Media',
          min: 'Mínimo',
          max: 'Máximo',
          count: 'Conteo'
        },
        textModes: {
          upper: 'MAYÚSCULAS',
          lower: 'minúsculas',
          trim: 'Recortar espacios'
        },
        ops: {
          eq: 'igual a',
          neq: 'distinto de',
          gt: 'mayor que',
          gte: 'mayor o igual',
          lt: 'menor que',
          lte: 'menor o igual',
          contains: 'contiene',
          exists: 'existe',
          empty: 'vacío'
        },
        sortDirs: { asc: 'Ascendente', desc: 'Descendente' },
        nodePlaceholder: 'Id del nodo',
        noNodes: 'Sin nodos locales',
        requiredNode: 'Indica el nodo.',
        invalidJson: 'JSON no válido',
        jsonObjectRequired: 'Debe ser un objeto JSON.',
        continueOnError: 'Seguir si el paso falla',
        addBranchStep: 'Añadir paso',
        stepAdded: 'Paso añadido'
      },
      test: {
        title: 'Probar en local',
        hint: 'Se ejecuta sobre una copia en memoria: los nodos locales no se modifican.',
        runtimeLabel: 'Runtime',
        runtimeLocal: 'Local (navegador)',
        runtimeServer: 'Servidor',
        serverGuestHint: 'Probar en servidor requiere conectar GitHub.',
        methodLabel: 'Método',
        pathLabel: 'Ruta concreta',
        paramsLabel: 'Params (JSON)',
        queryLabel: 'Query (JSON)',
        headersLabel: 'Headers (JSON)',
        bodyLabel: 'Body (JSON)',
        run: 'Ejecutar',
        running: 'Ejecutando…',
        resetSample: 'Restaurar ejemplo',
        emptyText: 'Ajusta la petición de ejemplo y pulsa Ejecutar para ver la traza paso a paso.',
        resultTitle: 'Respuesta',
        status: 'Estado',
        duration: 'Duración',
        size: 'Tamaño',
        body: 'Cuerpo',
        headers: 'Headers',
        trace: 'Traza',
        logs: 'Logs',
        traceEmpty: 'Sin pasos ejecutados.',
        traceOk: 'ok',
        traceError: 'error',
        invalidJson: 'JSON no válido en',
        success: 'Flujo ejecutado',
        error: 'El flujo terminó con error',
        historyTitle: 'Últimas pruebas',
        historyShow: 'Ver resultado',
        expectTitle: 'Comprobaciones de la respuesta',
        expectStatus: 'Estado esperado',
        expectStatusPlaceholder: '200',
        expectContains: 'Contiene en la respuesta',
        expectContainsPlaceholder: 'texto o campo',
        expectPass: 'Cumple',
        expectFail: 'No cumple',
        expectStatusOk: 'Estado correcto',
        expectStatusFail: 'Estado inesperado',
        expectContainsOk: 'Contiene el texto',
        expectContainsFail: 'No contiene el texto',
        historyAt: 'Hora',
        historyEmpty: 'Sin pruebas todavía',
        tracePlay: 'Reproducir',
        tracePause: 'Pausar',
        tracePrev: 'Paso anterior',
        traceNext: 'Paso siguiente',
        traceStep: 'Paso {current} de {total}'
      },
      toasts: { copied: 'Copiado ✓', copyError: 'No se pudo copiar' }
    },
    settings: {
      whisper: 'Ajustes',
      title: 'Ajustes del workspace',
      subtitle:
        'Preferencias, almacenamiento local, copias de seguridad, cuenta y APIs. En modo invitado todo vive en este navegador.',
      loading: 'Cargando ajustes…',
      saved: 'Preferencia guardada',
      saveError: 'No se pudo guardar la preferencia.',
      preferences: {
        title: 'Preferencias del workspace',
        text: 'Se aplican al crear nodos y abrir el editor en este navegador.',
        defaultFormatLabel: 'Formato para nodos nuevos',
        defaultFormatHint: 'Se usa al crear un nodo en blanco.',
        defaultViewLabel: 'Vista inicial del editor',
        defaultViewHint: 'Puedes cambiar de vista en cualquier momento dentro del editor.',
        views: { tree: 'Árbol', table: 'Tabla', code: 'Código', graph: 'Grafo' },
        themeLabel: 'Tema del workspace',
        themeHint:
          'Claro, oscuro o según la preferencia del sistema. La landing pública no cambia.',
        themes: { light: 'Claro', dark: 'Oscuro', system: 'Sistema' },
        languageLabel: 'Idioma del workspace',
        languageHint:
          'Cambia el idioma de la interfaz del workspace. La landing y la documentación siguen en español.',
        languages: { es: 'Español', en: 'English' },
        autoVersionsLabel: 'Versiones automáticas',
        autoVersionsHint:
          'Guarda una copia en el historial del nodo al salir del editor si hubo cambios.',
        reduceMotionLabel: 'Reducir animaciones',
        reduceMotionHint:
          'Desactiva animaciones y transiciones del workspace. También se respeta la preferencia del sistema.',
        shortcutsTitle: 'Atajos de teclado',
        shortcutsText: 'Referencia rápida de los atajos activos.',
        shortcuts: [
          { keys: '⌘K / Ctrl+K', label: 'Abrir command palette' },
          { keys: '⌘N / Ctrl+N', label: 'Crear nodo nuevo' },
          { keys: '⌘E / Ctrl+E', label: 'Exportar nodo abierto' },
          { keys: '⌘S / Ctrl+S', label: 'Guardar nodo, petición o endpoint' },
          { keys: '⌘Z / Ctrl+Z', label: 'Deshacer en el editor' },
          { keys: '⇧⌘Z / Ctrl+Y', label: 'Rehacer en el editor' },
          { keys: '⌘Enter / Ctrl+Enter', label: 'Enviar petición en el Playground' }
        ],
        reset: 'Restablecer preferencias',
        resetTitle: '¿Restablecer las preferencias?',
        resetText:
          'Se volverán a los valores por defecto (JSON, vista Árbol, tema claro y animaciones normales). Tus nodos, peticiones y APIs no se tocan.',
        resetConfirm: 'Restablecer',
        resetDone: 'Preferencias restablecidas'
      },
      local: {
        title: 'Almacenamiento local',
        text: 'Todo el modo invitado se guarda en localStorage (clave nodi:v1) con un límite de 5 MB.',
        usageTitle: 'Espacio usado',
        summaryTitle: 'Contenido guardado',
        nodes: 'Nodos',
        templates: 'Plantillas propias',
        versions: 'Versiones',
        requests: 'Peticiones',
        environments: 'Entornos',
        apis: 'APIs',
        endpoints: 'Endpoints',
        guestTitle: 'Modo invitado',
        guestText:
          'Tu trabajo vive solo en este navegador. No se envía nada a un servidor; conecta GitHub para guardar en la nube (cuando esté disponible).',
        connect: 'Conectar GitHub',
        backupStatusTitle: 'Estado del backup',
        backupLast: 'Último backup',
        backupNever: 'Todavía no has exportado ninguno',
        backupChanges: 'Cambios desde el backup',
        backupReminderHint: 'Se recomienda exportar un backup cada 10 cambios.',
        backupTitle: 'Backup y restauración',
        backupText:
          'Descarga un archivo JSON con nodos, plantillas propias, peticiones, entornos, APIs y preferencias, o restaura una copia anterior.',
        export: 'Exportar backup',
        exportDone: 'Backup exportado',
        exportError: 'No se pudo exportar el backup.',
        restore: 'Restaurar backup',
        restoreHint: 'Archivo .json generado por Nodi. Se valida antes de reemplazar nada.',
        restoreInvalid: 'El archivo no es un backup válido de Nodi.',
        restoreTooBig: 'El archivo supera el tamaño máximo permitido (5 MB).',
        restoreReadError: 'No se pudo leer el archivo.',
        restoreEmpty: 'El backup no contiene ningún dato.',
        restoreTitle: '¿Restaurar este backup?',
        restoreText:
          'Se reemplazarán todos tus datos locales actuales (nodos, plantillas propias, peticiones, entornos, APIs y preferencias) por los del backup. Exporta antes una copia si la necesitas.',
        restoreSummary:
          '{nodes} nodos · {templates} plantillas propias · {requests} peticiones · {environments} entornos · {apis} APIs · {endpoints} endpoints',
        restoreConfirm: 'Restaurar backup',
        restoreDone: 'Backup restaurado',
        restoreError: 'No se pudo restaurar el backup.',
        corruptTitle: 'Copia de recuperación',
        corruptText:
          'Nodi encontró datos corruptos o de una versión desconocida en nodi:v1 y arrancó con un estado vacío. Puedes descargar el texto original:',
        corruptDownload: 'Descargar copia original',
        corruptDismiss: 'Descartar copia',
        corruptDownloaded: 'Copia original descargada',
        corruptDownloadError: 'No se pudo descargar la copia.',
        corruptDismissed: 'Copia descartada',
        dataTitle: 'Gestión de datos',
        dataText:
          'Elimina conjuntos de datos locales por separado. Estas acciones no se pueden deshacer; exporta un backup antes si quieres conservarlos.',
        nodesText: 'Todos tus nodos y su contenido.',
        playgroundTitle: 'Playground',
        playgroundText:
          'Peticiones guardadas y entornos locales (las variables de sesión no se guardan).',
        apisTitle: 'APIs locales',
        apisText: 'APIs y endpoints diseñados en el constructor local.',
        preferencesTitle: 'Preferencias',
        preferencesText: 'Formato por defecto, vista inicial del editor y reducción de movimiento.',
        delete: 'Borrar',
        resetShort: 'Restablecer',
        confirmNodesTitle: '¿Borrar todos los nodos?',
        confirmNodesText: 'Se eliminarán todos tus nodos locales y no se puede deshacer.',
        confirmNodesConfirm: 'Borrar nodos',
        confirmPlaygroundTitle: '¿Borrar los datos del Playground?',
        confirmPlaygroundText:
          'Se eliminarán las peticiones guardadas y los entornos locales. Los nodos y APIs no se tocan.',
        confirmPlaygroundConfirm: 'Borrar Playground',
        confirmApisTitle: '¿Borrar todas las APIs locales?',
        confirmApisText: 'Se eliminarán todas las APIs y sus endpoints. Los nodos no se borran.',
        confirmApisConfirm: 'Borrar APIs',
        usageWarn:
          'Has usado más del 80 % del almacenamiento local. Exporta un backup o limpia datos para seguir guardando.',
        breakdownTitle: 'Desglose por tipo',
        breakdown: {
          nodes: 'Nodos',
          templates: 'Plantillas',
          versions: 'Versiones',
          requests: 'Peticiones',
          environments: 'Entornos',
          apis: 'APIs',
          settings: 'Ajustes'
        },
        versionsTitle: 'Historial de versiones',
        versionsText: 'Copias guardadas de tus nodos para restaurar cuando quieras.',
        confirmVersionsTitle: '¿Borrar todo el historial de versiones?',
        confirmVersionsText:
          'Se eliminarán todas las versiones guardadas de todos los nodos. Los nodos actuales no cambian.',
        confirmVersionsConfirm: 'Borrar versiones',
        deletedVersions: 'Historial de versiones borrado',
        deletedNodes: 'Nodos borrados',
        deletedPlayground: 'Datos del Playground borrados',
        deletedApis: 'APIs locales borradas',
        deleteError: 'No se pudieron borrar los datos.',
        clearAllTitle: 'Borrar todos los datos locales',
        clearAllText:
          'Elimina nodos, peticiones, entornos, APIs y preferencias de este navegador, como si abrieras Nodi por primera vez.',
        clearAllButton: 'Borrar todo',
        confirmAllTitle: '¿Borrar todos los datos locales?',
        confirmAllText:
          'Se eliminarán TODOS tus datos locales (nodos, peticiones, entornos, APIs y preferencias) y se restablecerá el workspace. Esta acción no se puede deshacer.',
        confirmAllConfirm: 'Borrar todos los datos',
        clearedAll: 'Todos los datos locales fueron borrados',
        counts: {
          nodes: 'nodos',
          templates: 'plantillas propias',
          versions: 'versiones',
          requests: 'peticiones',
          environments: 'entornos',
          apis: 'APIs',
          endpoints: 'endpoints'
        },
        countsOne: {
          nodes: 'nodo',
          templates: 'plantilla propia',
          versions: 'versión',
          requests: 'petición',
          environments: 'entorno',
          apis: 'API',
          endpoints: 'endpoint'
        }
      },
      account: {
        title: 'Cuenta y sincronización',
        text: 'Estado de la sesión y de la nube en esta instancia.',
        statusLabel: 'Estado actual',
        guestBadge: 'Modo invitado',
        guestText:
          'No hay ninguna cuenta conectada. Tu trabajo vive solo en este navegador y no se sincroniza en la nube.',
        connect: 'Conectar GitHub',
        loginTitle: 'Iniciar sesión',
        loginDisabled: 'Disponible al configurar Supabase (F4)',
        logoutTitle: 'Cerrar sesión',
        logoutDisabled: 'No hay sesión activa',
        syncTitle: 'Sincronización en la nube',
        syncOff: 'Desactivada en modo invitado',
        syncText:
          'Al conectar GitHub + Supabase, tus nodos y APIs se guardarán en tu cuenta con RLS y podrás migrar los datos locales sin borrar el backup hasta confirmar.',
        cloudNote:
          'La cuenta GitHub, la nube y la sincronización están planificadas en F4/F5 (aparcadas por D-21).'
      },
      apis: {
        title: 'APIs locales y credenciales',
        text: 'Resumen de tus APIs locales. Las API keys y los secretos por API se gestionan al conectar GitHub y publicar (F8).',
        emptyTitle: 'Sin APIs locales',
        emptyText: 'Crea una API en el constructor para verla aquí.',
        openApis: 'Abrir constructor de APIs',
        openApi: 'Abrir API',
        endpointCount: 'endpoints',
        lastRun: 'Última ejecución',
        neverRun: 'Sin ejecuciones',
        keysTitle: 'API keys',
        keysValue: 'Requieren conectar GitHub y publicar (F8)',
        secretsTitle: 'Secretos por API',
        secretsValue: 'Cifrado AES-256-GCM en el servidor; no disponibles en invitado',
        keysNote:
          'En modo invitado puedes diseñar y probar tus APIs en local desde el Playground con todas sus operaciones y traza.'
      }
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
      title: 'Inicio',
      description:
        'Edita estructuras sin código - Conecta nodos, organiza datos y exporta a JSON, TOML, XML, CSV o TS — o conviértelos en una API. Visual, o en código cuando quieras.'
    },
    ogImageAlt: 'Nodi · Edita estructuras sin escribir código'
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
        'Plantillas de Nodi listas para editar: configuración API, lista de usuarios CSV, producto XML, settings TOML, tipos TS y pedidos.',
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
