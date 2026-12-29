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
        create: 'Crear nuevo nodo'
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
          'Empieza con una estructura lista: configuraciones, listas, productos y más. Puedes editarla después.',
        use: 'Usar plantilla',
        using: 'Creando…',
        categories: {
          config: 'Configuración',
          datos: 'Datos',
          comercio: 'Comercio',
          tipos: 'Tipos'
        },
        empty: 'No hay plantillas disponibles.'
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
        deleted: 'Nodo eliminado'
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
        deleteEnvCancel: 'Cancelar'
      },
      response: {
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
        localEndpointLabel: 'Endpoint'
      },
      shortcuts: {
        sendHint: '⌘+Enter para enviar',
        saveHint: '⌘+S para guardar'
      }
    },
    editor: {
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
        code: 'Código'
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
        cellNullHint: 'null'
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
        loading: 'Cargando editor de código…'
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
        genericError: 'No se pudo crear el nodo importado.'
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
        headersLabel: 'Headers (JSON)',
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
          logic: 'Lógica',
          http: 'HTTP',
          response: 'Respuesta'
        },
        stepTypes: {
          'data.read': 'Leer datos',
          'data.create': 'Crear registro',
          'data.update': 'Actualizar registro',
          'data.delete': 'Eliminar registro',
          'transform.set': 'Construir objeto',
          'transform.filter': 'Filtrar arreglo',
          'transform.sort': 'Ordenar arreglo',
          condition: 'Condición if/else',
          'http.request': 'Petición HTTP',
          response: 'Respuesta'
        },
        variables: 'Variables usadas',
        noVariables: 'Sin expresiones',
        pickerTitle: 'Añadir paso',
        pickerSearch: 'Buscar paso…',
        pickerEmpty: 'Sin pasos disponibles',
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
          else: 'Rama else'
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
        error: 'El flujo terminó con error'
      },
      toasts: { copied: 'Copiado ✓', copyError: 'No se pudo copiar' }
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
