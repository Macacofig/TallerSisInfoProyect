/**
 * Textos de la pantalla de horarios.
 * Todos los textos visibles de la interfaz viven aquí.
 */
export const HORARIOS_MESSAGES = {
  PLANNING: 'Planificación',
  TITLE: 'Generador de horarios',
  DESCRIPTION:
    'Elige tus materias y sus opciones horarias. Descartamos automáticamente las combinaciones con cruces.',
  ADD_SUBJECT: 'Agregar materia',
  DOWNLOAD_SCHEDULE: 'Descargar horario',
  GENERATE_WITH_AI: 'Generar con IA',
  DOWNLOAD_DOCUMENT_TITLE: 'Horario académico',
  DOWNLOAD_GENERATED_AT: 'Generado el',
  DOWNLOAD_FILE: 'Descargar PDF',
  DOWNLOADING: 'Generando PDF...',
  DOWNLOAD_SUCCESS:
    'El PDF se generó y la descarga se inició en el navegador.',
  DOWNLOAD_PARTIAL:
    'El PDF se generó y la descarga se inició; algunas materias no tienen bloque en la opción activa.',
  DOWNLOAD_ERROR:
    'No se pudo generar el PDF. Intenta nuevamente.',
  DOWNLOAD_EMPTY:
    'No hay bloques de horario válidos en la opción seleccionada.',
  DOWNLOAD_NO_OPTION:
    'No hay una opción de horario disponible para descargar.',
  DOWNLOAD_PDF_HINT:
    'Se descargará un archivo PDF con el horario de la opción activa.',
  DOWNLOAD_PAGE: 'Página',
  DOWNLOAD_NO_DATA: 'dato no disponible',
  DOWNLOAD_OMITTED_SUBJECTS:
    'Materias sin bloque en la opción activa',

  SEMESTER_SUBJECTS: 'Materias del semestre',
  OPTION_LABEL: 'Opción',
  SELECT_SUBJECT: 'Seleccionar',
  PREVIOUS_SUBJECTS_PAGE: 'Página anterior de materias',
  NEXT_SUBJECTS_PAGE: 'Página siguiente de materias',
  SUBJECT_NAMES: {
    'INF-101': 'Programación I',
    'INF-202': 'Estructuras de Datos',
    'INF-305': 'Bases de Datos',
    'INF-410': 'Ingeniería de Software',
  },

  HOUR: 'Hora',
  OPTIONS_FOUND: 'Opciones horarias disponibles:',
  PREVIOUS: 'Anterior',
  NEXT: 'Siguiente',

  EMPTY_STATE:
    'Selecciona al menos una materia para ver sus opciones horarias.',
  ADD_SUBJECTS_TITLE: 'Agregar materias',
  ADD_SUBJECTS_DESCRIPTION:
    'Ingresa los datos de cada materia y sus horarios, luego agrégalas a la lista.',
  CLOSE_MODAL: 'Cerrar modal',
  SEMESTER: 'Semestre',
  SEMESTER_OPTION_SUFFIX: '.º semestre',
  ADD_SUBJECTS_EMPTY:
    'No hay materias disponibles para agregar en este semestre.',
  CANCEL: 'Cancelar',
  ADD_SELECTED: 'Agregar seleccionadas',
  SIGLA: 'Sigla',
  SUBJECT_NAME: 'Nombre de la materia',
  PARALLEL: 'Paralelo',
  TEACHER: 'Docente',
  DAY: 'Día',
  START_TIME: 'Hora inicio',
  END_TIME: 'Hora fin',
  SCHEDULE_BLOCKS: 'Horarios de la materia',
  ADD_SCHEDULE_BLOCK: 'Agregar horario',
  ADD_TO_LIST: 'Añadir a la lista',
  SUBJECTS_TO_SEND: 'Materias a enviar',
  SUBJECTS_TO_SEND_EMPTY: 'Aún no has agregado materias a la lista.',
  SEND_SUBJECTS: 'Enviar materias',
  REMOVE: 'Quitar',
  NO_OFFERS: 'Sin ofertas disponibles.',
  SHOW_OFFERS: 'Ver docentes y horarios',
  HIDE_OFFERS: 'Ocultar docentes y horarios',
  REUSE: 'Reutilizar',
  DUPLICATE_SUBJECT:
    'Ese docente ya está agregado con el mismo paralelo para esta materia.',
  DOWNLOAD_DESCRIPTION:
    'Revisa el horario seleccionado antes de continuar.',
  SCHEDULE_OPTION_OF: 'de',
  SELECTED_SUBJECT: 'materia seleccionada',
  SELECTED_SUBJECTS: 'materias seleccionadas',
  INCLUDED_SUBJECTS: 'Materias incluidas',
  SELECTED_SUBJECTS_EMPTY: 'No hay materias seleccionadas para mostrar.',
  CONFIRM: 'Confirmar',

  FILTERS: 'Filtros de generación',
  COUNT_SUBJECTS: 'Cantidad de materias',
  MIN_SUBJECTS: 'Cantidad mínima de materias',
  MAX_SUBJECTS: 'Cantidad máxima de materias',
  MINIMUM_SUBJECTS_WARNING:
    'Debes tener mínimo 4 materias seleccionadas para crear tu horario.',
  ACKNOWLEDGE: 'Entendido',
  REQUIRED_SUBJECT: 'Obligatoria',
  EXCLUDE_SUBJECT: 'Excluir',
  TEACHER_REQUIRED: 'Obligatorio',
  TEACHER_FREE: 'Libre',

  GENERATE_SCHEDULES: 'Generar horarios',
  GENERATING: 'Generando...',
  GENERATED_SOLUTIONS: 'Soluciones generadas',
  SOLUTION: 'Solución',
  SCORE: 'Puntuación',
  NO_SOLUTIONS: 'No se encontraron soluciones con los filtros seleccionados.',
  GENERATE_ERROR: 'No se pudo generar horarios. Intenta nuevamente.',

  AUTO_LOAD_SUBJECTS: 'Carga automática de materias',
  AUTO_LOAD_TITLE: 'Carga automática de materias',
  AUTO_LOAD_DESCRIPTION:
    'Selecciona la carrera para cargar las materias que puedes cursar y sus horarios.',
  SELECT_CAREER_TOTAL: 'Carrera',
  LOADING_CAREERS: 'Cargando carreras...',
  NO_CAREERS: 'No hay carreras disponibles.',
  AUTO_LOAD: 'Cargar materias',
  AUTO_LOADING: 'Cargando...',
  AUTO_LOAD_ERROR: 'No se pudieron cargar las materias automáticamente.',
  NO_STUDENT: 'Inicia sesión para cargar tus materias automáticamente.',

  DAYS: [
    'Lunes',
    'Martes',
    'Miércoles',
    'Jueves',
    'Viernes',
    'Sábado',
  ],
} as const;