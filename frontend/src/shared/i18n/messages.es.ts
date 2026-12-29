import { plural } from './plural';

/**
 * Todos los textos visibles de la interfaz, en español (idioma por defecto).
 *
 * @remarks
 * Centralizarlos aquí permite revisar la ortografía en un solo lugar
 * (requisito de las Orientaciones Metodológicas). Se completa en E3-04.
 * Su forma define el tipo {@link Messages}: la versión en inglés
 * (`messages.en.ts`) debe tener exactamente las mismas claves.
 */
export const es = {
  app: {
    name: 'Base de Batos',
    tagline: 'Gestión para la generación automática de planes de entrenamiento',
  },
  textField: {
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
  },
  alert: {
    dismiss: 'Descartar',
  },
  modal: {
    close: 'Cerrar',
  },
  clientPicker: {
    label: 'Cliente',
  },
  // Exercise types (backend `ExerciseType`), shared by Ejercicios and Generar rutina.
  exerciseTypes: {
    fuerza: 'Fuerza',
    cardio: 'Cardio',
    flexibilidad: 'Flexibilidad',
  },
  intensityLevels: {
    LOW: 'Bajo',
    MEDIUM: 'Medio',
    HIGH: 'Alto',
  },
  states: {
    loading: 'Cargando…',
    errorTitle: 'No se pudieron cargar los datos',
    errorDescription: 'Comprueba tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
  },
  common: {
    adminEyebrow: 'Administración',
    // Label above the title of training screens shared by trainers and administrators.
    trainingEyebrow: 'Entrenamiento',
    // Label above the title of the reports screen.
    analysisEyebrow: 'Análisis',
    cancel: 'Cancelar',
    edit: 'Editar',
    delete: 'Eliminar',
    saveChanges: 'Guardar cambios',
    networkError: 'No se pudo conectar con el servidor.',
    requestFailed: 'La solicitud al servidor falló.',
    emptyValue: '—',
    nameRequired: 'El nombre es obligatorio.',
    // Accessible name of a row's "⋯" menu (RowActions).
    rowActions: (name: string) => `Acciones de ${name}`,
    // Table column headers shared by several tables.
    columns: {
      name: 'Nombre',
    },
    // Delete confirmation; the item name is rendered in bold between both parts.
    deleteConfirm: {
      before: '¿Seguro que deseas eliminar ',
      after: '? Esta acción no se puede deshacer.',
    },
    // Generic confirmation for non-delete actions (e.g. deactivate); the item name is rendered in bold between both parts.
    confirm: {
      before: '¿Seguro que deseas ',
      after: '?',
    },
  },
  dataTable: {
    defaultLabel: 'Tabla de datos',
    loadingLabel: 'Cargando',
    empty: 'No hay datos disponibles',
    caption: (count: number) => `Datos (${count})`,
    actions: 'Acciones',
    editRow: (row: number) => `Editar registro ${row}`,
    deleteRow: (row: number) => `Eliminar registro ${row}`,
    sortBy: (column: string, direction: 'asc' | 'desc') =>
      `Ordenar ${column} ${direction === 'asc' ? 'ascendente' : 'descendente'}`,
  },
  pdfExport: {
    button: 'Exportar PDF',
    exporting: 'Exportando…',
    hint: 'Exporta la vista activa respetando el orden actual de las columnas.',
    failed: 'No se pudo generar el PDF. Inténtalo de nuevo.',
    captureFailed: 'No se pudo capturar el gráfico para el PDF.',
    retryCapture: 'Reintentar captura',
    exportTableOnly: 'Exportar solo la tabla',
    generatedOn: (date: string) => `Generado el ${date}`,
  },
  reports: {
    title: 'Informes',
    subtitle: 'Consulta las estadísticas del sistema y expórtalas a PDF.',
    summaryLabel: 'Resumen de informes disponibles',
    catalogCount: (count: number) =>
      `${count} ${plural(count, { one: 'informe', other: 'informes' })}`,
    availableCount: (count: number) =>
      `${count} ${plural(count, { one: 'disponible', other: 'disponibles' })}`,
    summary: (count: number) =>
      `${count} ${plural(count, { one: 'informe', other: 'informes' })} para tu perfil`,
    searchLabel: 'Buscar informes',
    searchPlaceholder: 'Buscar por nombre o descripción',
    filtersLabel: 'Filtrar informes por estado',
    tabs: {
      all: (count: number) => `Todos (${count})`,
      available: (count: number) => `Disponibles (${count})`,
      comingSoon: (count: number) => `Próximamente (${count})`,
    },
    filters: {
      programLabel: 'Programa',
      programPlaceholder: 'Selecciona un programa',
      programRequired: 'Selecciona un programa.',
      reviewerLabel: 'Revisor',
      reviewerPlaceholder: 'Selecciona un revisor',
      reviewerRequired: 'Selecciona un revisor.',
      reviewerFixedLabel: 'Revisor asignado',
      startDateLabel: 'Fecha inicial (opcional)',
      endDateLabel: 'Fecha final (opcional)',
      invalidStartDate: 'Introduce una fecha inicial válida.',
      invalidEndDate: 'Introduce una fecha final válida.',
      invalidDateRange: 'La fecha final no puede ser anterior a la fecha inicial.',
      apply: 'Aplicar filtros',
      loadingOptions: 'Cargando opciones…',
      optionsErrorTitle: 'No se pudieron cargar las opciones',
      optionsErrorDescription: 'Comprueba tu conexión e inténtalo de nuevo.',
    },
    status: {
      comingSoon: 'Próximamente',
    },
    rep01: {
      tableLabel: 'Rutinas generadas por programa',
      chartTitle: 'Cantidad de rutinas por intensidad',
      chartValueLabel: 'Cantidad de rutinas',
      columns: {
        trainerName: 'Entrenador creador',
        creationDate: 'Fecha de creación',
        status: 'Estado',
        totalExercises: 'Número de ejercicios',
        intensityLevel: 'Intensidad',
        cardioRatio: 'Proporción de cardio',
        strengthRatio: 'Proporción de fuerza',
        flexibilityRatio: 'Proporción de flexibilidad',
        coveredMuscleGroupIds: 'IDs de grupos musculares cubiertos',
      },
      pdfFileName: 'rutinas-generadas-por-programa',
      pdfProgramLabel: 'Programa',
      pdfDateFrom: (date: string) => `Del ${date}`,
      pdfDateTo: (date: string) => `al ${date}`,
      pdfColumns: {
        routine: 'Rutina',
        trainer: 'Entrenador',
        date: 'Fecha',
        status: 'Estado',
        intensity: 'Intensidad',
        exercises: 'Ejercicios',
        strength: 'Fuerza',
        cardio: 'Cardio',
        flexibility: 'Flexibilidad',
        muscleGroups: 'Grupos musculares',
      },
      summaryHeading: 'Resumen',
      tiles: {
        total: 'Total rutinas',
        trainers: 'Entrenadores',
        avgExercises: 'Promedio ejercicios',
        approved: (approved: number, total: number) => `${approved} / ${total} aprobadas`,
      },
      intensityHeading: 'Distribución por intensidad',
      intensityAriaLabel: 'Cantidad de rutinas por nivel de intensidad',
      intensitySegments: { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' },
      cardListAriaLabel: 'Rutinas generadas',
      sortOptions: {
        creationDate: 'Fecha (más reciente)',
        trainerName: 'Entrenador (A–Z)',
        status: 'Estado',
        intensityLevel: 'Intensidad (Baja → Alta)',
        totalExercises: 'Nº ejercicios',
        strengthRatio: '% Fuerza',
        cardioRatio: '% Cardio',
        flexibilityRatio: '% Flexibilidad',
      },
      card: {
        createdBy: 'Creada por',
        intensity: 'Intensidad',
        composition: 'Composición',
        muscleGroups: 'Grupos musculares',
        exercise: 'ejercicio',
        exercises: 'ejercicios',
        moreGroups: (count: number) => `+${count}`,
      },
    },
    rep02: {
      tableLabel: 'Ejercicios utilizados por programa',
      chartTitle: 'Usos de ejercicios por combinación',
      chartValueLabel: 'Número de usos',
      muscleGroupFilterLabel: 'Grupo muscular',
      columns: {
        exerciseName: 'Ejercicio',
        routineIntensity: 'Intensidad objetivo',
        muscleGroupName: 'Grupo muscular',
        usageCount: 'Número de usos',
      },
      pdfFileName: 'ejercicios-utilizados-por-programa',
      pdfProgramLabel: 'Programa',
      pdfDateFrom: (date: string) => `Desde ${date}`,
      pdfDateTo: (date: string) => `Hasta ${date}`,
      pdfRankColumn: 'Nº',
      muscleGroupFilterAriaLabel: 'Filtro de grupo muscular',
      allMuscleGroups: 'Todos',
      otherMuscleGroups: 'Otros',
      sortControlsLabel: 'Opciones de ordenación',
      sortOptions: {
        usageCount: 'Usos',
        exerciseName: 'Ejercicio',
        muscleGroupName: 'Grupo muscular',
        routineIntensity: 'Intensidad (Baja → Alta)',
      },
      rankingTitle: 'Ranking de uso',
      rankingListLabel: 'Ranking de ejercicios más utilizados',
      showAll: (count: number) => `Ver los ${count} resultados`,
      distributionLabel: 'Distribución de ejercicios',
      intensityTitle: 'Distribución por intensidad',
      intensityBarLabel: 'Usos de ejercicios por intensidad objetivo',
      intensityLevels: { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' },
      muscleGroupTitle: 'Por grupo muscular',
      usageCount: (count: number) => `${count} ${plural(count, { one: 'uso', other: 'usos' })}`,
      barLabel: (percent: number) => `${percent}% del máximo`,
    },
    rep03: {
      tableLabel: 'Validaciones por revisor',
      chartTitle: 'Cantidad de validaciones por decisión',
      chartValueLabel: 'Cantidad de validaciones',
      noObservations: 'Sin observaciones',
      decisions: {
        approved: 'Aprobada',
        rejected: 'Rechazada',
        unknown: (decision: string) => `Desconocida: ${decision}`,
      },
      columns: {
        idRoutine: 'ID de rutina',
        reviewerName: 'Revisor',
        validationDate: 'Fecha de validación',
        decision: 'Decisión',
        observations: 'Observaciones',
      },
      pdfFileName: 'rutinas-validadas-por-revisor',
      pdfReviewerLabel: 'Revisor',
      filterReviewerLabel: 'Revisor',
      chartAriaLabel: 'Distribución de decisiones de validación',
      summaryRegionLabel: 'Resumen de validaciones',
      cardListAriaLabel: 'Lista de validaciones',
      tiles: {
        totalValidations: 'Validaciones',
        approved: 'Aprobadas',
        rejected: 'Rechazadas',
        approvalRate: 'Tasa de aprobación',
      },
      datePrefix: 'Validada el',
      dateDelimiter: 'Del',
      dateUntil: 'al',
      sortLabel: 'Ordenar por',
      sortAsc: 'Orden ascendente',
      sortDesc: 'Orden descendente',
      toggleMore: 'Ver más',
      toggleLess: 'Ver menos',
      viewRoutine: 'Ver rutina',
      viewRoutineAria: (id: number | string) => `Ver rutina #${id}`,
      resultsCount: (count: number) =>
        `${count} ${plural(count, { one: 'validación', other: 'validaciones' })}`,
      resultsHeaderLabel: (count: number, reviewerName: string) =>
        `${count} ${plural(count, { one: 'validación', other: 'validaciones' })} de ${reviewerName}`,
      legendItem: (decision: string, count: number, percentage: number) =>
        `● ${decision} ${count} (${percentage}%)`,
      trainerNoValidatePermissionTitle: 'Solo los jefes de sala validan rutinas',
      trainerNoValidatePermissionDescription:
        'Este informe muestra las rutinas que has validado. Tu cuenta no tiene permiso de validación.',
    },
    detail: {
      back: 'Volver a informes',
      idleTitle: 'Elige los filtros del informe',
      idleDescription: 'Selecciona un programa y pulsa Aplicar para ver los resultados.',
      comingSoonDescription: 'Este informe estará disponible en una próxima entrega.',
      emptyTitle: 'No hay datos para los filtros seleccionados',
      emptyDescription: 'Prueba con otros filtros para ver resultados.',
      insufficientTitle: 'No hay datos suficientes para este análisis',
      insufficientDescription: 'Se necesitan más registros para obtener un resultado fiable.',
      notFoundTitle: 'Informe no encontrado',
      notFoundDescription: 'El informe solicitado no existe.',
      chartLoading: 'Cargando gráfica…',
      sortBy: 'Ordenar por',
      resultsCount: (count: number) =>
        `${count} ${plural(count, { one: 'resultado', other: 'resultados' })}`,
      sortAscending: 'Ordenar ascendente',
      sortDescending: 'Ordenar descendente',
    },
    programDistribution: {
      // Program picker: removable chips plus an "add" select (2 to 4 programs).
      pickerLegend: 'Programas a comparar',
      pickerHint: (max: number) => `Compara hasta ${max} programas.`,
      addProgram: 'Añadir programa',
      addProgramPlaceholder: 'Elige un programa',
      loadingPrograms: 'Cargando programas…',
      maxReached: (max: number) => `Ya comparas ${max} programas`,
      noMorePrograms: 'No quedan más programas',
      removeProgram: (name: string) => `Quitar ${name} de la comparación`,
      noProgramsSelectedTitle: 'Elige al menos un programa',
      noProgramsSelectedDescription: 'Añade los programas que quieras comparar.',
      cardsLabel: 'Distribución de cada programa',
      approvedRoutines: (count: number) =>
        `${count} ${plural(count, { one: 'rutina aprobada', other: 'rutinas aprobadas' })}`,
      exerciseCountValue: (count: number) =>
        `${count} ${plural(count, { one: 'ejercicio', other: 'ejercicios' })}`,
      noApprovedRoutines: 'Sin rutinas aprobadas',
      noApprovedRoutinesDescription:
        'Cuando se apruebe una rutina de este programa aparecerá aquí.',
      intensityTitle: 'Ejercicios por intensidad',
      intensityLegend: (program: string) => `Ejercicios por intensidad en ${program}`,
      intensityLevels: { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' },
      muscleGroupsTitle: 'Grupos musculares',
      muscleGroupsLegend: (program: string) => `Ejercicios por grupo muscular en ${program}`,
      moreMuscleGroups: (count: number) => `+${count} más`,
      balancePending: 'Criterio de equilibrio pendiente de definir',
      balanceMet: 'Cumple el criterio de equilibrio',
      balanceNotMet: 'No cumple el criterio de equilibrio',
      sortOptions: {
        programName: 'Programa',
        routineCount: 'Rutinas aprobadas',
        exerciseCount: 'Ejercicios',
      },
      pdfColumns: {
        program: 'Programa',
        muscleGroup: 'Grupo muscular',
        intensity: 'Intensidad',
        exercises: 'Ejercicios',
        routines: 'Rutinas',
      },
      pdfSubtitle: 'Rutinas aprobadas por grupo muscular e intensidad',
      pdfFileName: 'distribucion-programas',
      pdfProgramsSubtitle: (programNames: string) => `Programas: ${programNames}`,
    },
    programPerformance: {
      // Tabs; each one is a section with its own filters, results and PDF.
      tabsLabel: 'Secciones del informe',
      tabs: { correlation: 'Correlación', abandonment: 'Abandono', adjustments: 'Ajustes' },
      correlation: {
        tiles: {
          strongest: 'Correlación más fuerte',
          withData: 'Programas con datos',
          withoutData: 'Sin datos suficientes',
        },
        withDataValue: (calculated: number, total: number) => `${calculated} de ${total}`,
        cardsLabel: 'Correlación de cada programa',
        observationCount: (count: number) =>
          `${count} ${plural(count, { one: 'observación', other: 'observaciones' })}`,
        strength: { weak: 'Débil', moderate: 'Moderada', strong: 'Fuerte' },
        sign: { positive: 'positiva', negative: 'negativa', none: 'sin dirección' },
        reading: (strength: string, sign: string) => `${strength} ${sign}`,
        scaleLabel: (value: string) => `Coeficiente ${value} en una escala de -1 a 1`,
        showWithoutData: (count: number) => `Mostrar programas sin datos suficientes (${count})`,
        hideWithoutData: 'Ocultar programas sin datos suficientes',
        withoutDataLabel: 'Programas sin correlación calculada',
        noneCalculatedTitle: 'Ningún programa tiene correlación calculada',
        noneCalculatedDescription:
          'Hacen falta clientes con sesiones en rutinas de distintas intensidades.',
        statuses: {
          CALCULATED: 'Calculada',
          INSUFFICIENT_DATA: 'Datos insuficientes',
          NO_VARIANCE: 'Sin variación de intensidad',
        },
        unknownStatus: 'Estado no disponible',
        sortOptions: {
          strength: 'Fuerza de la correlación',
          programName: 'Programa',
          observationCount: 'Observaciones',
        },
        pdfColumns: {
          program: 'Programa',
          correlation: 'Correlación (r)',
          reading: 'Lectura',
          observations: 'Observaciones',
          status: 'Estado del cálculo',
        },
        pdfFileName: 'correlacion-intensidad-rendimiento',
        pdfSubtitle: 'Correlación de intensidad y rendimiento por programa',
      },
      abandonment: {
        pendingTitle: 'Definición pendiente',
        pendingDescription:
          'Cada sesión guarda si se completó entera, no qué ejercicios se hicieron, así que todavía no se puede calcular el abandono por ejercicio.',
        pendingNext: 'El ranking aparecerá cuando el equipo defina cómo medirlo.',
        unsupportedTitle: 'Ranking no disponible',
        unsupportedDescription: 'El servidor todavía no proporciona filas que se puedan mostrar.',
      },
      adjustments: {
        siteFilterLabel: 'Sede',
        programFilterLabel: 'Programa',
        allSites: 'Todas las sedes',
        allPrograms: 'Todos los programas',
        cardsLabel: 'Ajustes frente al promedio por sede y programa',
        cohortLabel: (count: number) => `Clientes con ajuste (${count})`,
        siteLabel: 'Promedio de la sede',
        difference: (points: number) =>
          `${points > 0 ? '+' : ''}${points} ${plural(Math.abs(points), { one: 'punto', other: 'puntos' })} frente al promedio`,
        noDifference: 'Sin datos para comparar',
        filteredEmptyTitle: 'No hay comparaciones con estos filtros',
        filteredEmptyDescription: 'Prueba con otra sede u otro programa.',
        sortOptions: {
          difference: 'Diferencia',
          siteName: 'Sede',
          programName: 'Programa',
        },
        pdfColumns: {
          site: 'Sede',
          program: 'Programa',
          clients: 'Clientes con ajuste',
          cohort: 'Finalización con ajuste',
          siteAverage: 'Promedio de la sede',
          difference: 'Diferencia',
        },
        pdfFilterSubtitle: (siteName: string, programName: string) =>
          `Sede: ${siteName} · Programa: ${programName}`,
        pdfFileName: 'comparacion-clientes-con-ajustes',
        pdfSubtitle: 'Finalización de clientes con ajustes frente al promedio de su sede',
      },
    },
    routinePerformance: {
      programLabel: 'Programa',
      routineLabel: 'Rutina',
      loadingProgramsPlaceholder: 'Cargando programas…',
      loadingRoutinesPlaceholder: 'Cargando rutinas…',
      noProgramsPlaceholder: 'No hay programas',
      noApprovedRoutinesPlaceholder: 'Este programa no tiene rutinas aprobadas',
      routineOptionLabel: (routineName: string, creationDate: string) =>
        `${routineName} · ${creationDate}`,
      noProgramsTitle: 'No hay programas disponibles',
      noProgramsDescription: 'No tienes programas para consultar este informe.',
      noApprovedRoutinesTitle: 'Este programa no tiene rutinas aprobadas',
      noApprovedRoutinesDescription:
        'Solo las rutinas aprobadas se asignan a clientes. Elige otro programa.',
      noClientsTitle: 'Nadie tiene asignada esta rutina',
      noClientsDescription: 'Cuando se asigne a algún cliente, aquí verás su progreso.',
      noActiveRoutineTitle: 'No tienes una rutina activa asignada',
      noActiveRoutineDescription:
        'Actualmente no cuentas con una rutina activa en tu perfil. Consulta con un entrenador para que te asigne una.',
      clientTitle: 'Tu desempeño en la rutina',
      clientEyebrow: (programName: string) => `${programName} · Tu rutina activa`,
      clientCompleted: (completed: number, sessions: number) =>
        `${completed} de ${sessions} ${plural(sessions, { one: 'sesión completada', other: 'sesiones completadas' })}`,
      clientNoSessions: 'Todavía no has registrado sesiones en esta rutina.',
      routineSummaryLabel: 'Rutina seleccionada',
      exerciseCount: (count: number) =>
        `${count} ${plural(count, { one: 'ejercicio', other: 'ejercicios' })}`,
      moreExercises: (count: number) => `+${count}`,
      tiles: {
        clients: 'Clientes',
        sessions: 'Sesiones',
        averageCompletion: 'Finalización media',
        withoutSessions: 'Sin sesiones',
      },
      comparisonTitle: 'Comparación de finalización',
      comparisonDescription: 'Porcentaje de sesiones completadas por cliente.',
      comparisonEmpty: 'Ningún cliente ha registrado sesiones todavía.',
      averageLabel: (percent: string) => `Media ${percent}`,
      barAccessibleName: (clientName: string, percent: string) =>
        `Finalización de ${clientName}: ${percent}`,
      clientsLabel: 'Clientes de la rutina',
      clientSessions: (sessions: number, completed: number) =>
        `${sessions} ${plural(sessions, { one: 'sesión', other: 'sesiones' })} · ${completed} ${plural(completed, { one: 'completada', other: 'completadas' })}`,
      noSessionsYet: 'Sin sesiones todavía',
      sortOptions: {
        completionRate: 'Finalización',
        clientName: 'Cliente',
        sessionCount: 'Sesiones',
        completedSessionCount: 'Completadas',
      },
      pdfColumns: {
        client: 'Cliente',
        sessions: 'Sesiones',
        completed: 'Completadas',
        completion: 'Finalización',
      },
      pdfNoSessions: 'Sin sesiones',
      pdfFileName: 'desempeno-clientes-rutina',
    },
    noResults: 'No hay informes que coincidan',
    noResultsHint: 'Prueba con otra búsqueda u otra pestaña.',
    items: {
      rep01: {
        title: 'Rutinas generadas por programa',
        description: 'Rutinas de un programa con su entrenador, fecha y parámetros.',
      },
      rep02: {
        title: 'Ejercicios más utilizados',
        description:
          'Ejercicios más usados en las rutinas finales, por intensidad y grupo muscular.',
      },
      rep03: {
        title: 'Rutinas validadas por revisor',
        description: 'Fecha, decisión y observaciones de cada validación.',
      },
      rep04: {
        title: 'Desempeño de clientes en una rutina',
        description: 'Sesiones y tasas de finalización por intensidad.',
      },
      rep05: {
        title: 'Comparación de rutinas entre programas',
        description: 'Distribución por grupo muscular e intensidad, y equilibrio.',
      },
      rep06: {
        title: 'Análisis de rendimiento y abandono',
        description: 'Tres consultas sobre rendimiento, abandono y ajustes por programa.',
        sections: {
          correlation: 'Correlación intensidad-rendimiento',
          abandonment: 'Ejercicios con mayor abandono',
          adjustments: 'Ajustes frente al promedio de la sede',
        },
      },
    },
  },
  routineName: {
    /** Shown while the backend still sends routines without a name (issue #241). */
    fallback: (routineId: string) => `Rutina #${routineId}`,
    /** Small secondary reference next to the name, so equal names can be told apart. */
    reference: (routineId: string) => `#${routineId}`,
    /** Name the backend gives the routine created by an adjustment (RF-34). */
    adjusted: (name: string) => `${name} (ajustada)`,
  },
  routineList: {
    title: 'Rutinas',
    subtitle: 'Consulta rutinas creadas por otros entrenadores en tus programas autorizados.',
    loading: 'Cargando rutinas…',
    loadingPrograms: 'Cargando programas autorizados…',
    listLabel: 'Lista de rutinas',
    programLabel: 'Programa',
    allPrograms: 'Todos los programas',
    statusLabel: 'Estado',
    statusFilter: {
      ALL: 'Todas',
      PENDING_REVIEW: 'Pendientes',
      APPROVED: 'Aprobadas',
      REJECTED: 'Rechazadas',
      DRAFT: 'Borradores',
      REPLACED: 'Sustituidas',
    },
    count: (count: number) => `${count} ${plural(count, { one: 'rutina', other: 'rutinas' })}`,
    createdOn: (date: string) => `Creada el ${date}`,
    noProgramsTitle: 'No hay programas autorizados',
    noProgramsDescription: 'No tienes programas disponibles para consultar rutinas.',
    noRoutinesTitle: 'No hay rutinas',
    noRoutinesDescription: 'Todavía no hay rutinas en tus programas autorizados.',
    noProgramRoutinesTitle: 'No hay rutinas para este programa',
    noProgramRoutinesDescription:
      'No se encontraron rutinas disponibles en el programa seleccionado.',
    noStatusRoutinesTitle: 'No hay rutinas con este estado',
    noStatusRoutinesDescription: 'Prueba con otro estado u otro programa.',
    status: {
      DRAFT: 'Borrador',
      PENDING_REVIEW: 'Pendiente de revisión',
      APPROVED: 'Aprobada',
      REJECTED: 'Rechazada',
      REPLACED: 'Sustituida',
    },
  },
  routineDetail: {
    loading: 'Cargando rutina…',
    notFoundTitle: 'Rutina no encontrada',
    notFoundDescription: 'La rutina solicitada no está disponible.',
    back: 'Volver a rutinas',
    blockTypes: {
      WARM_UP: 'Calentamiento',
      CIRCUIT: 'Circuito',
      SET: 'Serie',
      REST: 'Descanso',
      EXERCISE: 'Ejercicio',
    },
    exerciseFallback: (exerciseId: string) => `Ejercicio #${exerciseId}`,
    muscleGroupFallback: (groupId: string) => `Grupo muscular #${groupId}`,
    programReference: (programId: string) => `Programa #${programId}`,
    trainerReference: (trainerId: string) => `Entrenador #${trainerId}`,
    reviewerReference: (reviewerId: string) => `Revisor #${reviewerId}`,
    createdBy: (name: string) => `Creada por ${name}`,
    replaces: (routineId: string) => `Sustituye a la rutina #${routineId}`,
    replacedBy: (routineId: string) => `Sustituida por la rutina #${routineId}`,
    summaryLabel: 'Resumen de la rutina',
    tiles: {
      exercises: 'Ejercicios',
      intensity: 'Intensidad',
      muscleGroups: 'Grupos musculares',
    },
    panels: {
      mix: 'Tipo de entrenamiento',
      muscleGroups: 'Grupos musculares',
      plan: 'Plan de entrenamiento',
      validations: 'Historial de revisiones',
    },
    mixLabel: 'Reparto por tipo de ejercicio',
    noMuscleGroups: 'No hay grupos musculares registrados.',
    noValidations: 'Esta rutina todavía no tiene revisiones.',
    validationsLoading: 'Cargando el historial de revisiones…',
    validationsError: 'No se pudo cargar el historial de revisiones.',
    reviewedBy: (name: string) => `por ${name}`,
    minutes: (value: number) => `${value} min`,
    setsByRepetitions: (sets: number, repetitions: number) =>
      `${sets} ${plural(sets, { one: 'serie', other: 'series' })} × ${repetitions} ${plural(repetitions, { one: 'repetición', other: 'repeticiones' })}`,
    restValue: (duration: string) => `${duration} de descanso`,
    restBetweenRoundsValue: (duration: string) => `${duration} entre rondas`,
    emptyCompositionTitle: 'No hay ejercicios en la composición',
    emptyCompositionDescription: 'Esta rutina no contiene ejercicios registrados.',
    unknownBlock: 'Bloque no reconocido',
    seconds: (value: number) => `${value} s`,
    roundsValue: (value: number) => `${value} ${plural(value, { one: 'ronda', other: 'rondas' })}`,
  },
  clientAssignedRoutine: {
    title: 'Tu rutina activa',
    loading: 'Cargando rutina activa',
    emptyTitle: 'Todavía no tienes una rutina activa',
    emptyDescription: 'Cuando tu entrenador te asigne una rutina, aparecerá aquí.',
    identityErrorTitle: 'No se pudo identificar tu cuenta',
    identityErrorDescription: 'Inicia sesión con tu cuenta de cliente para consultar tu rutina.',
    assignedRoutine: 'Rutina asignada',
    activeSince: (date: string) => `Desde el ${date}`,
    activeBetween: (start: string, end: string) => `Del ${start} al ${end}`,
  },
  trainingSessions: {
    sectionTitle: 'Sesiones de entrenamiento',
    registerTitle: 'Registrar sesión',
    historyTitle: 'Historial de sesiones',
    historyLabel: 'Historial de sesiones',
    dateLabel: 'Fecha de entrenamiento',
    startLabel: 'Hora de inicio',
    endLabel: 'Hora de finalización',
    intensityLabel: 'Intensidad percibida',
    observationsLabel: 'Observaciones opcionales',
    completedLabel: 'Sesión completada',
    completed: 'Completada',
    incomplete: 'Incompleta',
    intensityValue: (value: number) => `${value}/10`,
    intensityUnknown: 'Sin intensidad',
    emptyTitle: 'Aún no hay sesiones registradas',
    emptyDescription: 'Registra la primera sesión de esta asignación.',
    loadingHistory: 'Cargando historial',
    noAssignmentTitle: 'No hay una asignación activa disponible',
    noAssignmentDescription:
      'No puedes registrar ni consultar sesiones hasta que exista una rutina activa asignada.',
    loadingAssignment: 'Cargando asignación activa',
    assignmentErrorTitle: 'No se pudo cargar la asignación activa',
    registerButton: 'Registrar sesión',
    registering: 'Registrando sesión',
    success: 'Sesión registrada correctamente.',
    historyErrorTitle: 'No se pudo cargar el historial',
    serverErrorTitle: 'No se pudo registrar la sesión',
    dateRequired: 'Selecciona la fecha del entrenamiento.',
    startRequired: 'Selecciona la hora de inicio.',
    endRequired: 'Selecciona la hora de finalización.',
    intensityRequired: 'Introduce una intensidad entre 1 y 10.',
    endAfterStart: 'La hora de finalización debe ser posterior a la de inicio.',
    dateInFuture: 'La fecha no puede ser futura.',
  },
  dashboard: {
    greeting: {
      morning: 'Buenos días',
      afternoon: 'Buenas tardes',
      evening: 'Buenas noches',
      withName: (greeting: string, name: string) => `${greeting}, ${name}`,
    },
    subtitle: {
      administrator: 'Así está el gimnasio hoy: cuentas y cobertura de los programas.',
      trainer: 'Tus rutinas y lo que te piden tus clientes, de un vistazo.',
      client: 'Tu rutina de hoy y el estado de tus ajustes.',
    },
    action: {
      users: 'Gestionar usuarios',
      generate: 'Generar rutina',
      review: 'Revisar rutinas',
      myRoutine: 'Ver mi rutina',
    },
    shortcuts: {
      label: 'Accesos rápidos',
      assign: {
        title: 'Asignar rutina',
        description: 'Da a un cliente una rutina aprobada de tus programas.',
      },
      enroll: {
        title: 'Inscribir cliente',
        description: 'Apunta a un cliente en uno de tus programas.',
      },
    },
    card: {
      loadError: 'No se pudo cargar esta información.',
    },
    pendingReviews: {
      title: 'Rutinas por revisar',
      count: (value: number) =>
        plural(value, { one: 'rutina espera tu revisión', other: 'rutinas esperan tu revisión' }),
      listLabel: 'Rutinas que más tiempo llevan esperando',
      createdOn: (date: string) => `Creada el ${date}`,
      empty: 'No hay rutinas pendientes de revisión.',
      emptyDescription: 'Todo al día: te avisaremos aquí cuando llegue una nueva.',
      link: 'Ir a Revisión de rutinas',
    },
    myRoutines: {
      title: 'Mis rutinas',
      countersLabel: 'Tus rutinas por estado',
      pending: 'En revisión',
      approved: 'Aprobadas',
      rejected: 'Rechazadas',
      listLabel: 'Tus rutinas más recientes',
      createdOn: (date: string) => `Creada el ${date}`,
      empty: 'Aún no has generado rutinas.',
      emptyDescription: 'Genera la primera para uno de tus programas.',
      link: 'Ir a Mis rutinas',
      generate: 'Generar una rutina',
    },
    assignedAdjustments: {
      title: 'Ajustes asignados',
      count: (value: number) =>
        plural(value, {
          one: 'solicitud pendiente de resolver',
          other: 'solicitudes pendientes de resolver',
        }),
      listLabel: 'Solicitudes abiertas más antiguas',
      requestedOn: (routine: string, date: string) => `${routine} · ${date}`,
      empty: 'No tienes ajustes pendientes.',
      emptyDescription: 'Cuando un cliente te pida un cambio, aparecerá aquí.',
      link: 'Ir a Ajustes asignados',
    },
    userTotals: {
      title: 'Usuarios activos',
      count: (value: number) => plural(value, { one: 'cuenta activa', other: 'cuentas activas' }),
      byRole: 'Cuentas activas por rol',
      administrators: 'Administradores',
      trainers: 'Entrenadores',
      clients: 'Clientes',
      inactive: (value: number) =>
        `${value} ${plural(value, { one: 'cuenta desactivada', other: 'cuentas desactivadas' })}`,
      link: 'Ir a Usuarios',
    },
    uncoveredPrograms: {
      title: 'Cobertura de programas',
      covered: (total: number) =>
        `de ${total} ${plural(total, { one: 'programa tiene', other: 'programas tienen' })} cobertura completa`,
      coverageLabel: 'Programas por cobertura',
      coveredLegend: 'Cubiertos',
      uncoveredLegend: 'Sin cobertura completa',
      listLabel: 'Programas sin cobertura completa',
      noGenerator: 'Sin entrenador que genere',
      noValidator: 'Sin jefe de sala que valide',
      empty: 'Todos los programas tienen entrenadores autorizados.',
      link: 'Ir a Autorizaciones',
    },
    activeRoutine: {
      title: 'Mi rutina actual',
      tilesLabel: 'Resumen de tu rutina',
      tiles: {
        exercises: 'Ejercicios',
        sets: 'Series en total',
        rest: 'Descanso medio',
      },
      seconds: (value: number) => `${value} s`,
      exercisesLabel: 'Ejercicios de la rutina',
      setsAndRepetitions: (sets: number, repetitions: number) =>
        `${sets} ${plural(sets, { one: 'serie', other: 'series' })} × ${repetitions} ${plural(repetitions, { one: 'repetición', other: 'repeticiones' })}`,
      rest: (seconds: number) => `${seconds} s de descanso`,
      since: (date: string) => `Desde el ${date}`,
      until: (date: string) => `hasta el ${date}`,
      noEnd: 'Sin fecha de fin',
      emptyTitle: 'Aún no tienes una rutina asignada.',
      emptyDescription: 'Tu entrenador te la asignará cuando esté lista.',
      link: 'Ver rutina completa',
    },
    latestAdjustment: {
      title: 'Mi última solicitud de ajuste',
      sent: (date: string) => `Enviada el ${date}`,
      handledBy: (trainer: string) => `Atendida por ${trainer}`,
      link: 'Ver mis ajustes',
      empty: 'No has solicitado ajustes.',
      emptyDescription: '¿Algo de tu rutina no encaja? Pide un cambio a tu entrenador.',
      request: 'Solicitar un ajuste',
    },
  },
  landing: {
    brand: 'FORJA',
    signIn: 'Iniciar sesión',
    // The title is split so the middle word can be highlighted.
    titleStart: 'Tu rutina, ',
    titleHighlight: 'forjada',
    titleEnd: ' con precisión.',
    subtitle:
      'Rutinas generadas automáticamente según tu programa, revisadas por nuestros jefes de sala y adaptadas a tu progreso, sesión a sesión.',
    carousel: {
      label: 'Imágenes de entrenamiento',
      pullUp: 'Atleta haciendo dominadas en la barra',
      kettlebell: 'Atleta entrenando con una pesa rusa',
      deadlift: 'Atleta levantando una barra en peso muerto',
      goTo: (position: number, total: number) => `Ver imagen ${position} de ${total}`,
    },
    distribution: {
      title: 'Distribución del programa',
      strength: 'Fuerza',
      cardio: 'Cardio',
      flexibility: 'Flex',
      percent: (value: number) => `${value}%`,
    },
    cta: {
      title: '¿Listo para tu próxima sesión?',
      description:
        'Accede a tu cuenta para consultar la rutina validada de hoy, revisar tus cargas y registrar tu avance.',
    },
    footer: '© 2026 FORJA · Proyecto Base de Datos · Universidad de La Habana',
  },
  login: {
    brand: 'FORJA',
    backToHome: 'Volver a inicio',
    title: 'Inicia sesión',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'tu.correo@gmail.com',
    passwordLabel: 'Contraseña',
    passwordPlaceholder: '••••••••••••',
    forgotPassword: '¿Has olvidado tu contraseña?',
    submit: 'Entrar',
    noAccount: '¿Aún no tienes cuenta?',
    // Only the administrator creates accounts (RF-03); there is no sign-up page.
    askAdministrator: 'Pídesela al administrador del gimnasio.',
    errors: {
      emailRequired: 'Introduce tu correo electrónico.',
      emailInvalid: 'El correo no tiene un formato válido.',
      passwordRequired: 'Introduce tu contraseña.',
      invalidCredentials: 'Correo o contraseña incorrectos. Verifica tus credenciales.',
      accountInactive: 'Tu cuenta está desactivada. Contacta con el administrador.',
    },
    demoSuccess: 'Credenciales correctas. Sesión iniciada.',
    sessionError: 'Error al iniciar sesión. Inténtalo de nuevo.',
    sessionExpired: 'Tu sesión ha expirado. Inicia sesión de nuevo.',
    logout: 'Cerrar sesión',
  },
  auth: {
    notAuthenticated: 'Debes iniciar sesión para acceder a esta página.',
    notAuthorized: 'No tienes permiso para acceder a esta página.',
    backHome: 'Volver al inicio',
  },
  nav: {
    home: 'Inicio',
    exercises: 'Ejercicios',
    routines: 'Rutinas',
    myRoutines: 'Mis Rutinas',
    myRoutine: 'Mi rutina',
    reports: 'Informes',
    users: 'Usuarios',
    sites: 'Sedes',
    programs: 'Programas',
    muscleGroups: 'Grupos musculares',
    adjustments: 'Ajustes de rutina',
    assignedAdjustments: 'Ajustes asignados',
    generateRoutine: 'Generar rutina',
    authorizations: 'Autorizaciones',
    enrollments: 'Inscripciones',
    routineAssignment: 'Asignación de rutinas',
    // Not in the menu: top bar gear (desktop) and drawer link (phones).
    settings: 'Configuración',
    logout: 'Cerrar sesión',
    // Menu group headings (shown uppercase by CSS).
    groups: {
      general: 'General',
      management: 'Gestión',
      training: 'Entrenamiento',
      analysis: 'Análisis',
    },
    // Labels of the phone bottom bar when the menu label is too long for a tab.
    short: {
      routineAssignment: 'Asignaciones',
      adjustments: 'Ajustes',
    },
  },
  // Session role names (see shared/i18n/roleLabel.ts); used by Inicio and the app shell.
  // A trainer with `can_validate` is shown as room chief ("Jefe de sala").
  roles: {
    administrator: 'Administrador',
    trainer: 'Entrenador',
    roomChief: 'Jefe de sala',
    client: 'Cliente',
  },
  // App shell: sidebar, top bar and phone navigation (frontend_models/app-shell).
  shell: {
    brand: 'FORJA',
    mainNavigation: 'Navegación principal',
    breadcrumb: 'Ubicación',
    // Phone navigation.
    menu: 'Menú',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    quickNavigation: 'Accesos rápidos',
  },
  // Configuración page (frontend_models/settings); its title is `nav.settings`.
  settings: {
    subtitle: 'Tu cuenta y tus preferencias en este navegador',
    account: {
      title: 'Mi cuenta',
      // Accessible name of the trainer's capability chips.
      capabilities: 'Permisos de rutinas',
      canGenerate: 'Puede generar rutinas',
      canValidate: 'Puede validar rutinas',
      note: 'Para cambiar tus datos, contacta con un administrador.',
      adminNote: 'Puedes cambiar tus datos en Usuarios.',
    },
    security: {
      title: 'Seguridad',
      password: 'Contraseña',
      // The one wording of the length rule: row help, field hint and field error.
      passwordRule: 'Usa al menos 8 caracteres',
      changePassword: 'Cambiar contraseña',
      passwordChanged: 'Contraseña actualizada',
    },
    changePassword: {
      title: 'Cambiar contraseña',
      currentPassword: 'Contraseña actual',
      newPassword: 'Nueva contraseña',
      repeatPassword: 'Repetir nueva contraseña',
      cancel: 'Cancelar',
      save: 'Guardar contraseña',
      errors: {
        currentRequired: 'Introduce tu contraseña actual.',
        newRequired: 'Introduce la nueva contraseña.',
        tooShort: 'Usa al menos 8 caracteres.',
        tooLong: 'Usa como máximo 256 caracteres.',
        sameAsCurrent: 'La nueva contraseña debe ser distinta de la actual.',
        repeatRequired: 'Repite la nueva contraseña.',
        mismatch: 'Las contraseñas no coinciden.',
        // Server answers (changePasswordErrorMessage).
        wrongCurrent: 'La contraseña actual no es correcta.',
        invalidNew:
          'La nueva contraseña no es válida: usa entre 8 y 256 caracteres y que sea distinta de la actual.',
        unavailable: 'El servidor todavía no permite cambiar la contraseña.',
        failed: 'No se pudo cambiar la contraseña. Inténtalo de nuevo.',
      },
    },
    // Changing the language stores it and reloads the page (see shared/i18n/locale.ts).
    language: {
      title: 'Idioma',
      label: 'Idioma de la interfaz',
      description: 'La página se recarga al cambiarlo.',
      // Each language is named in itself, whatever the current language.
      options: {
        es: 'Español',
        en: 'English',
      },
    },
    accessibility: {
      title: 'Accesibilidad',
      textSize: 'Tamaño del texto',
      textSizes: {
        normal: 'Normal',
        large: 'Grande',
      },
    },
    about: {
      title: 'Acerca de',
      version: 'Versión',
      mode: 'Modo',
      demoMode: 'Demostración',
      realMode: 'Conectado al servidor',
    },
  },
  comingSoon: {
    title: 'Próximamente',
    heading: (section: string) => `Próximamente: ${section}`,
    description: 'Esta funcionalidad se implementará en una próxima entrega.',
  },
  notFound: {
    title: 'Página no encontrada',
    description: 'La ruta solicitada no existe.',
    backHome: 'Volver a inicio',
  },
  users: {
    title: 'Usuarios',
    subtitle: 'Crea cuentas y gestiona el acceso de administradores, entrenadores y clientes.',
    cards: {
      listLabel: 'Cuentas',
      count: (count: number) => `${count} ${plural(count, { one: 'cuenta', other: 'cuentas' })}`,
      loading: 'Cargando cuentas…',
      emptyTitle: 'Todavía no hay cuentas',
      emptyDescription: 'Crea la primera con «Crear cuenta».',
    },
    createButton: 'Crear cuenta',
    deactivateButton: 'Desactivar',
    reactivateButton: 'Reactivar',
    reactivated: (name: string) => `Se reactivó la cuenta de ${name}.`,
    status: {
      active: 'Activa',
      inactive: 'Inactiva',
    },
    deactivateConfirm: '¿Estás seguro de que deseas desactivar esta cuenta?',
    deactivate: {
      title: 'Desactivar cuenta',
    },
    specialties: {
      GENERAL: 'General',
      HIPERTROFIA: 'Hipertrofia',
      CARDIO: 'Cardio',
      REHABILITACION: 'Rehabilitación',
      FUNCIONAL: 'Funcional',
      ROUTINE_EDITOR: 'Editor de rutinas',
    },
    errors: {
      loadFailed: 'No se pudieron cargar los usuarios.',
      createFailed: 'No se pudo crear la cuenta.',
      updateFailed: 'No se pudo modificar la cuenta.',
      deactivateFailed: 'No se pudo desactivar la cuenta.',
      reactivateFailed: 'No se pudo reactivar la cuenta.',
      duplicateEmail: (email: string) => `Ya existe una cuenta con el correo "${email}".`,
      notFound: 'No se encontró la cuenta. Puede que ya no exista.',
      invalidInput: 'Revisa los datos de la cuenta.',
      forbidden: 'Solo un administrador puede gestionar cuentas.',
    },
    validation: {
      nameRequired: 'Escribe el nombre completo.',
      nameTooLong: (max: number) => `El nombre puede tener como máximo ${max} caracteres.`,
      emailRequired: 'Escribe el correo de la cuenta.',
      emailInvalid: 'El correo no tiene un formato válido.',
      passwordRequired: 'Escribe una contraseña.',
      passwordTooShort: (min: number) => `Usa al menos ${min} caracteres.`,
      passwordTooLong: (max: number) => `Usa como máximo ${max} caracteres.`,
      repeatPasswordRequired: 'Repite la nueva contraseña.',
      passwordMismatch: 'Las contraseñas no coinciden.',
      roleInvalid: 'Selecciona un rol válido.',
      specialtyInvalid: 'Selecciona una especialidad de la lista.',
      ageInvalid: (min: number, max: number) => `Escribe una edad entre ${min} y ${max} años.`,
      siteRequired: 'Selecciona una sede.',
    },
    form: {
      createTitle: 'Nueva cuenta',
      editTitle: 'Editar cuenta',
      createHint: 'Completa los datos para registrar una cuenta nueva.',
      nameLabel: 'Nombre completo',
      namePlaceholder: 'Ej. Laura Pérez',
      emailLabel: 'Correo electrónico',
      emailPlaceholder: 'correo@ejemplo.com',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: '••••••••••••',
      roleLabel: 'Rol',
      roleSelect: 'Selecciona un rol',
      roleAdministrator: 'Administrador',
      roleTrainer: 'Entrenador',
      roleClient: 'Cliente',
      specialtyLabel: 'Especialidad',
      ageLabel: 'Edad',
      siteLabel: 'Sede',
      siteSelect: 'Selecciona una sede',
      sitesLoading: 'Cargando sedes…',
      sitesFailed: 'No se pudieron cargar las sedes. Cierra y vuelve a intentarlo.',
      noSites: 'Todavía no hay sedes. Primero crea una en Sedes.',
      missingSite: (id: string) => `Sede #${id}`,
      createButton: 'Crear cuenta',
    },
    resetPassword: {
      menuItem: 'Restablecer contraseña',
      title: 'Restablecer contraseña',
      newPassword: 'Nueva contraseña',
      repeatPassword: 'Repite la nueva contraseña',
      save: 'Guardar contraseña',
      failed: 'No se pudo cambiar la contraseña. Inténtalo de nuevo.',
      done: (name: string) =>
        `Contraseña de ${name} actualizada. Comunícasela por un medio seguro.`,
    },
  },
  sites: {
    title: 'Sedes',
    subtitle: 'Gestiona las sedes donde se desarrollan los entrenamientos.',
    createButton: 'Nueva sede',
    loadError: 'No se pudo cargar el catálogo de sedes.',
    deleteError: 'No se pudo eliminar la sede.',
    saveError: 'No se pudo guardar la sede. Inténtalo nuevamente.',
    cards: {
      listLabel: 'Sedes',
      count: (count: number) => `${count} ${plural(count, { one: 'sede', other: 'sedes' })}`,
      loading: 'Cargando sedes…',
      emptyTitle: 'Todavía no hay sedes',
      emptyDescription: 'Crea la primera con «Nueva sede».',
      // The date arrives already formatted.
      registered: (date: string) => `Registrada el ${date}`,
    },
    form: {
      createTitle: 'Nueva sede',
      editTitle: 'Editar sede',
      nameLabel: 'Nombre de la sede',
      namePlaceholder: 'Ej. Sede Vedado',
      addressLabel: 'Dirección',
      addressPlaceholder: 'Ej. Calle 23, Vedado, La Habana',
      addressRequired: 'La dirección es obligatoria.',
      createButton: 'Crear sede',
    },
    delete: {
      title: 'Eliminar sede',
    },
  },
  trainingPrograms: {
    title: 'Programas de entrenamiento',
    subtitle: 'Gestiona objetivos y grupos musculares cubiertos por cada programa.',
    createButton: 'Nuevo programa',
    loadError: 'No se pudo cargar el catálogo de programas.',
    deleteError: 'No se pudo eliminar el programa.',
    saveError: 'No se pudo guardar el programa. Inténtalo nuevamente.',
    cards: {
      listLabel: 'Programas de entrenamiento',
      count: (count: number) =>
        `${count} ${plural(count, { one: 'programa', other: 'programas' })}`,
      loading: 'Cargando programas…',
      emptyTitle: 'Todavía no hay programas',
      emptyDescription: 'Crea el primero con «Nuevo programa».',
      // Accessible name of the green chips of one program.
      muscleGroupsLabel: (program: string) => `Grupos musculares de ${program}`,
      // Shown instead of the chips when the group names are not available.
      muscleGroupCount: (count: number) =>
        `${count} ${plural(count, { one: 'grupo muscular', other: 'grupos musculares' })}`,
    },
    form: {
      createTitle: 'Nuevo programa',
      editTitle: 'Editar programa',
      nameLabel: 'Nombre del programa',
      namePlaceholder: 'Ej. Fuerza de tren superior',
      objectiveLabel: 'Objetivo',
      objectivePlaceholder: 'Ej. Mejorar la fuerza general',
      objectiveRequired: 'El objetivo es obligatorio.',
      muscleGroupsRequired: 'Selecciona al menos un grupo muscular.',
      muscleGroupsLoadError: 'No se pudieron cargar los grupos musculares.',
      muscleGroupsLoading: 'Cargando grupos musculares…',
      createButton: 'Crear programa',
    },
    muscleGroupPicker: {
      legend: 'Grupos musculares',
      hint: 'Selecciona los grupos que cubre este programa.',
      empty: 'No hay grupos musculares disponibles.',
      selectedLabel: 'Configurados:',
      noneSelected: 'Ninguno',
    },
    delete: {
      title: 'Eliminar programa',
    },
  },
  muscleGroups: {
    title: 'Grupos musculares',
    subtitle: 'Gestiona el catálogo utilizado por los programas de entrenamiento.',
    createButton: 'Nuevo grupo',
    loadError: 'No se pudo cargar el catálogo de grupos musculares.',
    deleteError: 'No se pudo eliminar el grupo muscular.',
    saveError: 'No se pudo guardar el grupo muscular. Inténtalo nuevamente.',
    cards: {
      listLabel: 'Grupos musculares',
      count: (count: number) =>
        `${count} ${plural(count, { one: 'grupo muscular', other: 'grupos musculares' })}`,
      loading: 'Cargando grupos musculares…',
      emptyTitle: 'Todavía no hay grupos musculares',
      emptyDescription: 'Crea el primero con «Nuevo grupo».',
      // The date arrives already formatted.
      created: (date: string) => `Creado el ${date}`,
    },
    form: {
      createTitle: 'Nuevo grupo muscular',
      editTitle: 'Editar grupo muscular',
      nameLabel: 'Nombre',
      namePlaceholder: 'Ej. Piernas',
      createButton: 'Crear grupo',
    },
    delete: {
      title: 'Eliminar grupo muscular',
    },
  },
  exercises: {
    title: 'Ejercicios',
    subtitle: 'Consulta el banco de ejercicios con su grupo muscular, tipo e intensidad.',
    loadError: 'No se pudieron cargar los ejercicios.',
    // Only trainers register exercises (RF-11); administrators only consult them.
    createButton: 'Nuevo ejercicio',
    pdfFileName: 'ejercicios',
    cards: {
      listLabel: 'Ejercicios',
      count: (count: number) =>
        `${count} ${plural(count, { one: 'ejercicio', other: 'ejercicios' })}`,
      loading: 'Cargando ejercicios…',
      emptyTitle: 'Todavía no hay ejercicios',
      emptyDescription: 'Los ejercicios registrados aparecerán aquí.',
      // Only the creating trainer may reclassify, so only their cards get the button.
      reclassify: 'Reclasificar',
      // Accessible name: tells the buttons of different cards apart.
      reclassifyLabel: (name: string) => `Reclasificar ${name}`,
      // Edits the name and description of an exercise created by the trainer.
      edit: 'Editar',
      editLabel: (name: string) => `Editar ${name}`,
      // Administrators only; the backend refuses exercises used by a routine.
      delete: 'Eliminar',
      deleteLabel: (name: string) => `Eliminar ${name}`,
      createdByYou: 'Creado por ti',
      createdBy: (name: string) => `Creado por ${name}`,
      trainerFallback: (trainerId: string) => `Entrenador #${trainerId}`,
      // The date arrives already formatted.
      registered: (date: string) => `Registrado el ${date}`,
    },
    // Column headers of the PDF export.
    table: {
      muscleGroup: 'Grupo muscular',
      type: 'Tipo',
      intensity: 'Intensidad',
      creator: 'Creador',
      registrationDate: 'Fecha de registro',
    },
    form: {
      title: 'Reclasificar ejercicio',
      close: 'Cerrar formulario',
      nameLabel: 'Nombre',
      descriptionLabel: 'Descripción',
      catalogsLoading: 'Cargando catálogos…',
      catalogsError: 'No se pudieron cargar los catálogos.',
      muscleGroupLabel: 'Grupo muscular',
      muscleGroupPlaceholder: 'Selecciona un grupo muscular',
      muscleGroupRequired: 'El grupo muscular es obligatorio.',
      typeLabel: 'Tipo de ejercicio',
      typePlaceholder: 'Selecciona un tipo',
      typeRequired: 'El tipo de ejercicio es obligatorio.',
      intensityLabel: 'Intensidad',
      intensityPlaceholder: 'Selecciona una intensidad',
      intensityRequired: 'La intensidad es obligatoria.',
      saving: 'Guardando…',
    },
    createForm: {
      title: 'Nuevo ejercicio',
      nameRequired: 'El nombre es obligatorio.',
      nameTooLong: (max: number) => `El nombre admite como máximo ${max} caracteres.`,
      descriptionHint: 'Opcional. Explica cómo se realiza.',
      submit: 'Registrar ejercicio',
    },
    deleteDialog: {
      title: 'Eliminar ejercicio',
    },
    updateForm: {
      title: 'Editar ejercicio',
      nameRequired: 'El nombre es obligatorio.',
      nameTooLong: (max: number) => `El nombre admite como máximo ${max} caracteres.`,
      submit: 'Guardar cambios',
    },
    // Chosen by error code, then by HTTP status (exerciseErrorMessage).
    errors: {
      forbidden: 'No tienes permiso para reclasificar este ejercicio.',
      updateForbidden: 'No tienes permiso para editar este ejercicio.',
      createForbidden: 'Solo los entrenadores pueden registrar ejercicios.',
      duplicate: 'Ya existe un ejercicio con ese nombre en ese grupo muscular.',
      duplicateNamed: (name: string) =>
        `Ya existe «${name}» en ese grupo muscular. Usa otro nombre u otro grupo.`,
      muscleGroupNotFound: 'El grupo muscular seleccionado ya no existe.',
      exerciseNotFound: 'El ejercicio ya no existe.',
      invalid: 'Revisa los datos del ejercicio.',
      updateFailed: 'No se pudo actualizar el ejercicio.',
      createFailed: 'No se pudo registrar el ejercicio.',
      inUse: 'No puedes eliminar este ejercicio porque está usado en rutinas.',
      deleteForbidden: 'Solo un administrador puede eliminar ejercicios.',
      deleteFailed: 'No se pudo eliminar el ejercicio.',
    },
  },
  routines: {
    title: 'Rutinas',
    subtitle: 'Consulta y revisa los planes de entrenamiento generados.',
    tableLabel: 'Tabla de rutinas',
    loadError: 'No se pudieron cargar las rutinas.',
    pdfFileName: 'rutinas',
    table: {
      program: 'Programa',
      creator: 'Entrenador creador',
      creationDate: 'Fecha de creación',
      status: 'Estado',
    },
    status: {
      pendingReview: 'Pendiente de revisión',
      approved: 'Aprobada',
      rejected: 'Rechazada',
      replaced: 'Sustituida',
    },
    errors: {
      loadFailed: 'No se pudo cargar la rutina.',
      notFound: 'La rutina solicitada no existe.',
    },
    resubmit: {
      button: 'Reenviar para revisión',
      confirm: 'Confirmar reenvío',
      cancel: 'Cancelar',
    },
    creator: {
      title: 'Mis rutinas',
      subtitle: 'Consulta el estado de las rutinas que creaste.',
      loadError: 'No se pudieron cargar tus rutinas.',
      cards: {
        listLabel: 'Rutinas creadas por ti',
        count: (count: number) => `${count} ${plural(count, { one: 'rutina', other: 'rutinas' })}`,
        loading: 'Cargando tus rutinas…',
        emptyTitle: 'Aún no has creado rutinas',
        emptyDescription: 'Tus rutinas generadas aparecerán aquí.',
      },
    },
  },
  routineReview: {
    title: 'Revisión de rutinas',
    subtitle: 'Aprueba las rutinas pendientes o recházalas con observaciones para su creador.',
    loadError: 'No se pudieron cargar las rutinas pendientes.',
    pdfFileName: 'revisiones-rutinas',
    kpi: {
      label: 'Resumen de revisiones',
      pending: 'Pendientes',
      approved: 'Aprobadas',
      rejected: 'Observadas',
      caption: 'Pendientes actuales y dictámenes que emitiste desde que abriste esta pantalla.',
    },
    saved: {
      APPROVED: 'Rutina aprobada. Ya se puede asignar a los clientes.',
      REJECTED: 'Rutina rechazada. Su creador verá tus observaciones y podrá reenviarla.',
    },
    tabs: {
      pending: 'Bandeja de Revisiones Pendientes',
      detail: 'Auditoría en Detalle',
      replacements: 'Solicitudes de Nueva Generación',
      history: 'Historial y Dictámenes',
      reports: 'Reportes y Calidad',
    },
    list: {
      title: 'Rutinas en cola de auditoría',
      subtitle: 'Orden de prioridad por tiempo en espera.',
      reviewNow: 'En auditoría ahora',
      auditRoutine: 'Auditar rutina',
      viewRoutine: 'Ver rutina',
      viewRoutineLabel: (name: string) => `Ver la rutina ${name}`,
    },
    cards: {
      listLabel: 'Rutinas pendientes de revisión',
      count: (count: number) => `${count} ${plural(count, { one: 'rutina', other: 'rutinas' })}`,
      loading: 'Cargando rutinas pendientes…',
      emptyTitle: 'No hay rutinas pendientes de revisión',
      emptyDescription: 'Las rutinas que requieran revisión aparecerán aquí.',
    },
    decision: {
      title: 'Dictamen técnico',
      role: 'Jefe de Sala',
      resolution: 'Resolución oficial',
      approve: 'Aprobar formalmente',
      reject: 'Rechazar con observaciones',
      observationsLabel: 'Observaciones técnicas obligatorias',
      observationsHint:
        'Las observaciones biomecánicas y de seguridad quedarán registradas en la auditoría del sistema.',
      submit: 'Emitir dictamen y notificar al entrenador',
      draft: 'Guardar borrador de auditoría',
      validationError: 'Las observaciones son obligatorias para rechazar una rutina.',
    },
    history: {
      title: 'Registro Histórico de Auditorías',
      subtitle: 'Últimas decisiones de validación registradas formalmente.',
      exportPdf: 'Exportar Acta de Revisiones a PDF',
    },
    errors: {
      forbidden: 'No tienes permiso para revisar esta rutina.',
      notFound: 'La rutina ya no existe.',
      invalid: 'La rutina ya fue revisada o la decisión no es válida.',
      serverError: 'No se pudo completar la revisión. Inténtalo de nuevo.',
    },
  },
  // Routine adjustment requests (E8-08, RF-32 to RF-34).
  adjustments: {
    loadError: 'No se pudieron cargar las solicitudes de ajuste.',
    // Client screen: request adjustments and follow their status.
    client: {
      eyebrow: 'Mi entrenamiento',
      title: 'Solicitudes de ajuste',
      subtitle: 'Pide cambios en tus rutinas asignadas y consulta la respuesta de tu entrenador.',
      createButton: 'Solicitar ajuste',
      listLabel: 'Historial de solicitudes de ajuste',
      created: (trainer: string) => `Solicitud enviada. ${trainer} la revisará pronto.`,
      emptyTitle: 'Aún no has solicitado ajustes',
      emptyDescription: 'Cuando necesites cambiar una rutina asignada, pulsa «Solicitar ajuste».',
    },
    // Trainer screen: only the requests addressed to the trainer.
    trainer: {
      eyebrow: 'Entrenamiento',
      title: 'Ajustes asignados',
      subtitle: 'Solicitudes de ajuste en las que un cliente te eligió como entrenador.',
      listLabel: 'Solicitudes asignadas',
      resolveButton: 'Resolver',
      resolveRow: (client: string) => `Resolver la solicitud de ${client}`,
      resolved: 'Ajuste registrado. El cliente ya tiene asignada la rutina ajustada.',
      emptyTitle: 'No tienes solicitudes asignadas',
      emptyDescription: 'Aquí aparecerán las solicitudes en las que un cliente te elija.',
    },
    // Keys match `AdjustmentStatus`, so a status indexes its label directly.
    status: {
      PENDING: 'Pendiente',
      IN_PROGRESS: 'En curso',
      RESOLVED: 'Resuelta',
      CANCELLED: 'Cancelada',
    },
    summary: {
      label: 'Resumen de solicitudes',
      total: 'Total',
      // Open requests: pending or in progress, i.e. not answered yet.
      open: 'Pendientes',
      resolved: 'Resueltas',
    },
    // One card per request, on both screens.
    cards: {
      count: (count: number) =>
        `${count} ${plural(count, { one: 'solicitud', other: 'solicitudes' })}`,
      requestedBy: (client: string) => `Solicitada por ${client}`,
      handledBy: (trainer: string) => `Entrenador: ${trainer}`,
      requestedOn: (date: string) => `Solicitada el ${date}`,
      viewButton: 'Ver detalle',
      viewLabel: (subject: string) => `Ver detalle de ${subject}`,
    },
    // Read-only detail of a request: who, which routine, why and what happened.
    details: {
      title: 'Detalle de la solicitud',
      clientLabel: 'Cliente',
      trainerLabel: 'Entrenador',
      routineLabel: 'Rutina original',
      reasonLabel: 'Motivo de la solicitud',
      resultTitle: 'Resultado',
    },
    result: {
      pending: 'En espera de la respuesta del entrenador.',
      cancelled: 'La solicitud se canceló.',
      resultingRoutine: 'Rutina resultante',
      noResultingRoutine: 'Sin nueva rutina',
      respondedBy: (trainer: string, date: string) => `Respondida por ${trainer} el ${date}`,
    },
    requestForm: {
      title: 'Solicitar ajuste de rutina',
      optionsLoading: 'Cargando tus rutinas y entrenadores…',
      optionsError: 'No se pudieron cargar tus rutinas y entrenadores.',
      noRoutines: 'No tienes rutinas asignadas. Cuando tengas una, podrás pedir un ajuste.',
      routineLabel: 'Rutina asignada',
      routinePlaceholder: 'Selecciona una rutina',
      routineRequired: 'Selecciona la rutina que quieres ajustar.',
      routineHasOpenRequest:
        'Esta rutina ya tiene una solicitud abierta. Espera a que tu entrenador la responda.',
      trainerLabel: 'Entrenador',
      trainerPlaceholder: 'Selecciona un entrenador',
      trainerRequired: 'Selecciona el entrenador que atenderá tu solicitud.',
      trainerHint: 'Solo este entrenador podrá resolver la solicitud.',
      reasonLabel: 'Motivo del ajuste',
      reasonPlaceholder: 'Ej. Siento dolor en el hombro al hacer press inclinado.',
      reasonRequired: 'Describe el motivo del ajuste.',
      submit: 'Enviar solicitud',
    },
    resolutionForm: {
      title: 'Resolver solicitud',
      descriptionLabel: 'Descripción del ajuste',
      descriptionPlaceholder:
        'Ej. Se sustituye el press militar por press con mancuernas en banco a 75°.',
      descriptionRequired: 'Describe el ajuste que realizaste.',
      submit: 'Registrar ajuste',
    },
    // Editor of the adjusted routine, preloaded with the original composition.
    compositionEditor: {
      legend: 'Composición de la rutina ajustada',
      hint: 'Parte de la rutina original: quita o reordena ejercicios y cambia series, repeticiones o descanso. Al registrar el ajuste se creará una rutina nueva para el cliente.',
      loading: 'Cargando la composición de la rutina…',
      loadError: 'No se pudo cargar la composición de la rutina original.',
      exerciseTitle: (position: number, exercise: string) => `${position}. ${exercise}`,
      setsLabel: 'Series',
      repetitionsLabel: 'Repeticiones',
      restLabel: 'Descanso (s)',
      moveUp: (exercise: string) => `Subir ${exercise}`,
      moveDown: (exercise: string) => `Bajar ${exercise}`,
      remove: (exercise: string) => `Quitar ${exercise}`,
      positiveRequired: 'Introduce un número entero mayor que cero.',
      restInvalid: 'Introduce un número entero de segundos, 0 o más.',
    },
    // Keys match `ADJUSTMENT_ERROR_CODES`; see `adjustmentErrorMessage.ts`.
    errors: {
      pendingRequestExists:
        'Ya tienes una solicitud abierta para esta rutina. Espera a que se resuelva antes de pedir otro ajuste.',
      routineNotAssigned: 'Esta rutina ya no está asignada a ti. Recarga la página y elige otra.',
      trainerNotFound: 'El entrenador elegido no está disponible. Elige otro.',
      trainerMismatch: 'Solo el entrenador elegido por el cliente puede resolver esta solicitud.',
      requestNotOpen: 'Esta solicitud ya se resolvió o se canceló.',
      requestNotFound: 'La solicitud ya no existe. Recarga la página.',
      invalidComposition:
        'Revisa la composición: cada ejercicio necesita series y repeticiones mayores que cero y un descanso de 0 o más segundos.',
      invalidInput: 'Revisa los datos del formulario.',
      createFailed: 'No se pudo enviar la solicitud. Inténtalo de nuevo.',
      resolveFailed: 'No se pudo registrar el ajuste. Inténtalo de nuevo.',
    },
  },
  // Trainer authorizations and client enrollments (E5-05, RF-16 to RF-18).
  programAccess: {
    // Admin screen of trainer authorizations (RF-16); texts from frontend_models/authorizations.
    authorizations: {
      title: 'Autorizaciones',
      subtitle: 'Gestiona qué entrenadores pueden generar o validar rutinas en cada programa.',
      createButton: 'Nueva autorización',
      loading: 'Cargando autorizaciones…',
      loadErrorTitle: 'No se pudieron cargar las autorizaciones',
      loadErrorDescription: 'Ocurrió un problema de conexión con el servidor. Inténtalo de nuevo.',
      emptyTitle: 'Aún no hay autorizaciones',
      emptyDescription: 'Crea la primera con «Nueva autorización».',
      emptyFilteredTitle: 'No hay autorizaciones para los filtros seleccionados.',
      emptyFilteredDescription:
        'Prueba ajustando el entrenador o programa, o crea una nueva autorización.',
      created: 'Autorización creada.',
      updated: 'Autorización actualizada.',
      deleted: 'Autorización eliminada.',
      filters: {
        trainerLabel: 'Entrenador',
        allTrainers: 'Todos los entrenadores',
        programLabel: 'Programa',
        allPrograms: 'Todos los programas',
      },
      // One card per authorization, on every screen size.
      cards: {
        listLabel: 'Lista de autorizaciones',
        count: (count: number) =>
          `${count} ${plural(count, { one: 'autorización', other: 'autorizaciones' })}`,
      },
      // Accessible name of each card's "⋯" menu.
      actionsLabel: (trainer: string, program: string) =>
        `Acciones de la autorización de ${trainer} en ${program}`,
      // Accessible name of a card's permission chips.
      permissionsLabel: 'Permisos',
      // Permission chips: only the allowed operations are shown.
      permission: {
        generate: 'Generar',
        validate: 'Validar',
      },
      // Period of each card; the dates arrive already formatted.
      validity: {
        range: (start: string, end: string) => `${start} – ${end}`,
        openEnded: (start: string) => `Desde ${start}`,
      },
      form: {
        createTitle: 'Nueva autorización',
        editTitle: 'Editar autorización',
        trainerLabel: 'Entrenador',
        trainerPlaceholder: 'Seleccionar entrenador',
        programLabel: 'Programa',
        programPlaceholder: 'Seleccionar programa',
        permissionsLegend: 'Permisos',
        generateLabel: 'Generar',
        generateHint: 'Crear y proponer nuevas rutinas en el programa',
        validateLabel: 'Validar',
        validateHint: 'Aprobar rutinas antes de su publicación',
        startDateLabel: 'Fecha de inicio',
        endDateLabel: 'Fecha de fin',
        endDateHint: 'Déjala vacía si la autorización no caduca.',
        trainerRequired: 'Elige un entrenador.',
        programRequired: 'Elige un programa.',
        permissionRequired: 'Elige al menos un permiso.',
        startDateRequired: 'Indica una fecha de inicio válida.',
        optionsLoading: 'Cargando entrenadores y programas…',
        optionsError:
          'No se pudieron cargar los entrenadores y programas. Cierra y vuelve a intentarlo.',
        noOptions:
          'Para crear una autorización necesitas al menos un entrenador activo y un programa.',
        save: 'Guardar',
      },
      delete: {
        title: 'Eliminar autorización',
        question: (trainer: string, program: string) =>
          `¿Seguro que deseas eliminar la autorización de ${trainer} en ${program}?`,
        consequence:
          'El entrenador dejará de poder generar o validar rutinas en este programa. Esta acción no se puede deshacer.',
      },
    },
    // Client enrollments (RF-17) for trainers and administrators (#204); texts from
    // frontend_models/enrollments.
    enrollments: {
      title: 'Inscripciones',
      subtitle:
        'Consulta los programas en los que está inscrito cada cliente y registra nuevas inscripciones.',
      createButton: 'Inscribir en programa',
      clientsLoading: 'Cargando clientes…',
      clientsErrorTitle: 'No se pudieron cargar los clientes',
      noClientsTitle: 'Aún no hay clientes activos',
      noClientsDescription: 'Crea una cuenta de cliente en «Usuarios» para poder inscribirla.',
      // Trainers cannot create accounts.
      noClientsDescriptionTrainer: 'Pide a un administrador que cree la cuenta del cliente.',
      loading: 'Cargando inscripciones…',
      loadErrorTitle: 'No se pudieron cargar las inscripciones',
      loadErrorDescription:
        'Ocurrió un problema de conexión al consultar los programas del cliente. Intenta nuevamente.',
      emptyTitle: 'Este cliente aún no tiene inscripciones registradas.',
      emptyDescription: 'Inscríbelo con «Inscribir en programa».',
      created: 'Inscripción registrada.',
      // One card per enrollment, on every screen size.
      cards: {
        listLabel: 'Lista de inscripciones',
        count: (count: number) =>
          `${count} ${plural(count, { one: 'inscripción', other: 'inscripciones' })}`,
        // The date arrives already formatted; neutral wording (no "inscrito/inscrita").
        enrolledOn: (date: string) => `Inscripción: ${date}`,
      },
      form: {
        title: 'Inscribir en programa',
        clientLabel: 'Cliente',
        programLabel: 'Programa',
        programPlaceholder: 'Selecciona un programa',
        programRequired: 'Elige un programa.',
        dateLabel: 'Fecha de inscripción',
        dateRequired: 'Indica una fecha de inscripción válida.',
        submit: 'Inscribir',
        optionsLoading: 'Cargando programas…',
        optionsError: 'No se pudieron cargar los programas. Cierra y vuelve a intentarlo.',
        allEnrolled: 'Este cliente ya está inscrito en todos los programas.',
        allEnrolledTrainer: 'Este cliente ya está inscrito en todos tus programas.',
        noProgramsTrainer:
          'No tienes programas autorizados. Pide a un administrador que te autorice en uno.',
      },
    },
    // See `programAccessErrorMessage.ts` for how codes and statuses map here.
    errors: {
      duplicateAuthorization:
        'Este entrenador ya tiene una autorización para este programa. Edítala en lugar de crear otra.',
      duplicateEnrollment: 'Este cliente ya está inscrito en este programa.',
      authorizationReferenceNotFound:
        'El entrenador o el programa elegido ya no existe. Recarga la página y vuelve a elegir.',
      enrollmentReferenceNotFound:
        'El cliente o el programa elegido ya no existe. Recarga la página y vuelve a elegir.',
      authorizationNotFound: 'Esta autorización ya no existe. Recarga la página.',
      invalidDate: 'Introduce una fecha válida.',
      invalidDateRange: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
      invalidAuthorization:
        'Revisa los datos: comprueba las fechas y que el entrenador y el programa sigan existiendo.',
      invalidEnrollment: 'Revisa los datos: comprueba la fecha de inscripción.',
      forbidden: 'No tienes permiso para gestionar este programa.',
      createAuthorizationFailed: 'No se pudo crear la autorización. Inténtalo de nuevo.',
      updateAuthorizationFailed: 'No se pudo guardar la autorización. Inténtalo de nuevo.',
      deleteAuthorizationFailed: 'No se pudo eliminar la autorización. Inténtalo de nuevo.',
      createEnrollmentFailed: 'No se pudo registrar la inscripción. Inténtalo de nuevo.',
    },
  },
  // "Enviar a revisión": generated routines start as drafts (generation result, routine detail).
  routineSubmit: {
    button: 'Enviar a revisión',
    done: 'Rutina enviada a revisión. Un jefe de sala la validará.',
    // Rejected routines: the creator applies the observations and sends it back.
    resubmitButton: 'Reenviar a revisión',
    resubmitHint: 'Revisa las observaciones del historial antes de reenviarla.',
    resubmitDone: 'Rutina reenviada a revisión. Un jefe de sala la validará de nuevo.',
    errors: {
      forbidden: 'Solo quien creó la rutina puede enviarla a revisión.',
      notFound: 'La rutina ya no existe.',
      notDraft: 'Esta rutina ya no está en borrador. Actualiza la página para ver su estado.',
      notRejected: 'Esta rutina ya no está rechazada. Actualiza la página para ver su estado.',
      failed: 'No se pudo enviar la rutina a revisión.',
    },
  },
  routineGeneration: {
    // Trainer form that generates a routine (RF-20, RF-21); texts from frontend_models/routine-generation.
    eyebrow: 'Entrenamiento',
    title: 'Generar rutina',
    subtitle: 'Configura los parámetros y genera una rutina para uno de tus programas autorizados.',
    loadingPrograms: 'Cargando tus programas…',
    programsErrorTitle: 'No se pudieron cargar tus programas',
    programsErrorDescription: 'Comprueba tu conexión e inténtalo de nuevo.',
    noProgramsTitle: 'No tienes programas autorizados para generar rutinas.',
    noProgramsDescription: 'Pide a un administrador que te autorice en un programa.',
    result: {
      title: (name: string) => `Rutina «${name}» generada`,
      draftStatus:
        'Está en borrador: envíala a revisión cuando quieras que un jefe de sala la valide.',
      pendingStatus: 'Enviada a revisión: un jefe de sala la validará.',
      summaryLabel: 'Resumen de la rutina',
      program: 'Programa',
      intensity: 'Intensidad',
      exercises: 'Ejercicios',
      exerciseList: 'Ejercicios incluidos',
      prescription: (sets: number, repetitions: number, restSeconds: number) =>
        `${sets} series × ${repetitions} repeticiones · ${restSeconds} s de descanso`,
      sharedPrescription: (prescription: string) => `Todos: ${prescription}`,
      exerciseFallback: (id: number) => `Ejercicio #${id}`,
      programFallback: (id: number) => `Programa #${id}`,
      generateAnother: 'Generar otra',
      viewRoutine: 'Ver rutina',
    },
    form: {
      name: 'Nombre de la rutina',
      namePlaceholder: 'Ej.: Fuerza tren superior',
      nameHint: 'Así la verán los entrenadores y los clientes.',
      program: 'Programa',
      programPlaceholder: 'Selecciona un programa',
      programUnverifiedHint:
        'Si en alguno de estos programas solo puedes validar rutinas, se te avisará al generar.',
      muscleGroups: 'Grupos musculares del programa',
      muscleGroupsLoading: 'Cargando grupos musculares…',
      muscleGroupsError: 'No se pudieron cargar los grupos musculares del programa.',
      noMuscleGroups:
        'Este programa no tiene grupos musculares asignados, así que todavía no se pueden generar rutinas para él.',
      intensity: 'Intensidad objetivo',
      totalExercises: 'Total de ejercicios',
      totalExercisesHint: (min: number, max: number) => `Entre ${min} y ${max}.`,
      proportions: 'Proporción por tipo de ejercicio',
      percentage: (value: number) => `${value} %`,
      total: (value: number) => `Total: ${value} %`,
      totalInvalid: (value: number) => `Total: ${value} % · debe sumar 100 %`,
      reset: 'Limpiar',
      submit: 'Generar rutina',
      submitting: 'Generando…',
    },
    intensities: {
      bajo: 'Baja',
      medio: 'Media',
      alto: 'Alta',
    },
    validation: {
      nameRequired: 'Escribe un nombre para la rutina.',
      nameTooLong: (max: number) => `El nombre puede tener como máximo ${max} caracteres.`,
      programRequired: 'Elige un programa.',
      totalExercisesInvalid: (min: number, max: number) =>
        `Introduce un número entero entre ${min} y ${max}.`,
    },
    errors: {
      forbidden: 'No tienes autorización para generar rutinas en este programa.',
      programNotFound: 'Este programa ya no existe. Recarga la página y elige otro.',
      noExercises:
        'El programa no tiene ejercicios para sus grupos musculares. Pide a un administrador que lo complete.',
      notEnoughExercises: (type: string) =>
        `No hay suficientes ejercicios de ${type} en los grupos musculares del programa. Baja su proporción o el total de ejercicios.`,
      invalidParameters:
        'Revisa los parámetros: la rutina necesita un nombre, las proporciones deben sumar 100 % y el total de ejercicios debe ser mayor que 0.',
      generateFailed: 'No se pudo generar la rutina. Inténtalo de nuevo.',
    },
  },
  // Admin screen to assign routines to clients (RF-28); texts from frontend_models/routine-assignment.
  routineAssignment: {
    title: 'Asignaciones',
    subtitle: 'Asigna rutinas a los clientes y consulta sus asignaciones vigentes.',
    clientsLoading: 'Cargando clientes…',
    clientsErrorTitle: 'No se pudieron cargar los clientes',
    noClientsTitle: 'Aún no hay clientes activos',
    noClientsDescription: 'Crea una cuenta de cliente en «Usuarios» para poder asignarle rutinas.',
    // Trainers cannot create accounts.
    noClientsDescriptionTrainer: 'Pide a un administrador que cree la cuenta del cliente.',
    // Enrolled programs inside the client card.
    programs: {
      label: 'Programas inscritos',
      loading: 'Cargando programas…',
      loadError: 'No se pudieron cargar los programas del cliente.',
      none: 'Este cliente no está inscrito en ningún programa.',
    },
    heading: (count: number) => `Asignaciones vigentes (${count})`,
    loading: 'Cargando asignaciones…',
    loadErrorTitle: 'No se pudieron cargar las asignaciones',
    loadErrorDescription:
      'Ocurrió un problema de conexión al consultar las asignaciones del cliente. Intenta nuevamente.',
    emptyTitle: 'Este cliente no tiene asignaciones vigentes.',
    emptyDescription: 'Asígnale su primera rutina con «Asignar rutina».',
    routinesLoadError:
      'No se pudieron cargar las rutinas, así que no se muestran su programa ni su estado.',
    // Period of each card; the dates arrive already formatted.
    validity: {
      range: (start: string, end: string) => `${start} – ${end}`,
      openEnded: (start: string) => `Desde ${start}`,
    },
    // One card per assignment, on every screen size.
    cards: {
      listLabel: 'Lista de asignaciones',
    },
    assignButton: 'Asignar rutina',
    created: 'Rutina asignada correctamente.',
    // The backend only lists assignments that already started.
    createdScheduled: (date: string) =>
      `Rutina asignada. Empieza el ${date}, así que aparecerá en la lista a partir de ese día.`,
    form: {
      title: 'Asignar rutina',
      clientLabel: 'Cliente',
      programLabel: 'Programa',
      allPrograms: 'Todos los programas',
      routineLabel: 'Rutina',
      routinePlaceholder: 'Selecciona una rutina',
      routineOption: (name: string, program: string, date: string) =>
        `${name} · ${program} · ${date}`,
      routineRequired: 'Elige una rutina.',
      noRoutinesInProgram: 'No hay rutinas en este programa.',
      startDateLabel: 'Fecha de asignación',
      startDateRequired: 'Indica una fecha de asignación válida.',
      endDateLabel: 'Fecha de fin (opcional)',
      endDateInvalid: 'Indica una fecha de fin válida o déjala vacía.',
      endBeforeStart: 'La fecha de fin no puede ser anterior a la fecha de asignación.',
      submit: 'Asignar',
      loading: 'Cargando rutinas…',
      loadError: 'No se pudieron cargar las rutinas. Cierra el diálogo e inténtalo de nuevo.',
      noRoutines: 'Aún no hay rutinas para asignar.',
      // Trainers may only assign approved routines (#204).
      noRoutinesTrainer: 'Aún no hay rutinas aprobadas en tus programas.',
    },
    // Panel shown once a routine is picked; the status badge sits next to the title.
    details: {
      title: 'Detalle de la rutina',
      program: 'Programa',
      creator: 'Creada por',
      creationDate: 'Fecha de creación',
      exercises: 'Ejercicios',
      intensity: 'Intensidad',
      distribution: 'Distribución',
      intensityLevels: { LOW: 'Baja', MEDIUM: 'Media', HIGH: 'Alta' },
      types: { strength: 'Fuerza', cardio: 'Cardio', flexibility: 'Flexibilidad' },
      share: (type: string, percent: string) => `${type} ${percent} %`,
    },
    // Enrollment indicator under the panel; neutral wording (no "inscrito/inscrita").
    enrollment: {
      enrolled: (program: string) => `Inscripción activa en ${program}.`,
      notEnrolled: (program: string) =>
        `Sin inscripción en ${program}: el servidor rechazará esta asignación.`,
      unknown: 'No se pudo comprobar la inscripción; el servidor la verificará al asignar.',
    },
    errors: {
      notEnrolled:
        'El cliente no está inscrito en el programa de esta rutina. Inscríbelo en «Inscripciones» antes de asignarla.',
      duplicate:
        'Esta rutina ya se asignó a este cliente, aunque esa asignación haya terminado. Elige otra rutina.',
      routineNotFound: 'La rutina elegida ya no existe. Recarga la página y vuelve a elegir.',
      clientNotFound: 'Este cliente ya no existe. Recarga la página.',
      invalidDateRange: 'La fecha de fin no puede ser anterior a la fecha de asignación.',
      invalidDate: 'Introduce fechas válidas.',
      invalidAssignment: 'Revisa los datos: comprueba las fechas y la rutina elegida.',
      forbidden: 'No tienes permiso para asignar rutinas de este programa.',
      createFailed: 'No se pudo asignar la rutina. Inténtalo de nuevo.',
    },
  },
} as const;

/**
 * Turns the literal types of `as const` back into plain strings, keeping the
 * keys, nesting and function parameters.
 */
type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { readonly [K in keyof T]: Widen<T[K]> };

/** Shape of every dictionary of interface texts: same keys, any wording. */
export type Messages = Widen<typeof es>;
