export const REPORTES_ADMIN_MESSAGES = {
  SECTION_LABEL: 'Materiales reportados',
  TITLE: 'Materiales reportados',
  COUNT_SINGULAR: '{count} reporte pendiente',
  COUNT_PLURAL: '{count} reportes pendientes',
  BADGE: 'Reportado',
  REPORTED_BY: 'Reportado por',
  MATERIAL_ID_LABEL: 'Material',
  NOT_AVAILABLE: '—',
  LOADING: 'Cargando materiales reportados…',
  LOAD_ERROR: 'No se pudieron cargar los materiales reportados.',
  LOAD_ACCESS_ERROR: 'No tienes permiso para consultar los materiales reportados.',
  EMPTY: 'No hay materiales reportados pendientes.',
  EMPTY_HINT: 'Los reportes enviados por los estudiantes aparecerán aquí para su revisión.',
  PROCESSING: 'Procesando…',
  ACTIONS: {
    KEEP: 'Mantener material',
    DELETE: 'Eliminar'
  },
  CONFIRMATIONS: {
    KEEP_TITLE: 'Mantener material',
    KEEP: '¿Mantener el material "{name}"? Se rechazará el reporte.',
    DELETE_TITLE: 'Eliminar material',
    DELETE: '¿Eliminar definitivamente el material "{name}"? El archivo y sus datos se borrarán.',
    CANCEL: 'Cancelar'
  },
  FEEDBACK: {
    KEEP_SUCCESS: 'El reporte fue rechazado y el material permanecerá disponible.',
    KEEP_ERROR: 'No se pudo mantener el material.',
    DELETE_SUCCESS: 'El material fue eliminado correctamente.',
    DELETE_ERROR: 'No se pudo eliminar el material.',
    PERSISTENCE_ERROR: 'El servidor confirmó la acción, pero el reporte sigue apareciendo como pendiente. Actualiza la lista o contacta a soporte.'
  },
  ACTION_ACCESS_ERROR: 'No tienes permiso para revisar este reporte.',
  ACTION_NOT_FOUND_ERROR: 'La solicitud de reporte ya no existe.',
  ACTION_ALREADY_PROCESSED_ERROR: 'La solicitud de reporte ya fue procesada.'
} as const;
