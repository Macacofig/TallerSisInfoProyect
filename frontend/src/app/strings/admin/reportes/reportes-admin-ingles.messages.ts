export const REPORTES_ADMIN_MESSAGES_EN = {
  SECTION_LABEL: 'Reported materials',
  TITLE: 'Reported materials',
  COUNT_SINGULAR: '{count} pending report',
  COUNT_PLURAL: '{count} pending reports',
  BADGE: 'Reported',
  REPORTED_BY: 'Reported by',
  MATERIAL_ID_LABEL: 'Material',
  NOT_AVAILABLE: '—',
  LOADING: 'Loading reported materials…',
  LOAD_ERROR: 'Reported materials could not be loaded.',
  LOAD_ACCESS_ERROR: 'You do not have permission to view reported materials.',
  EMPTY: 'There are no pending reported materials.',
  EMPTY_HINT: 'Reports submitted by students will appear here for review.',
  PROCESSING: 'Processing…',
  ACTIONS: {
    KEEP: 'Keep material',
    DELETE: 'Delete'
  },
  CONFIRMATIONS: {
    KEEP_TITLE: 'Keep material',
    KEEP: 'Keep the material "{name}"? The report will be rejected.',
    DELETE_TITLE: 'Delete material',
    DELETE: 'Permanently delete the material "{name}"? The file and its data will be removed.',
    CANCEL: 'Cancel'
  },
  FEEDBACK: {
    KEEP_SUCCESS: 'The report was rejected and the material will remain available.',
    KEEP_ERROR: 'The material could not be kept.',
    DELETE_SUCCESS: 'The material was deleted successfully.',
    DELETE_ERROR: 'The material could not be deleted.',
    PERSISTENCE_ERROR: 'The server confirmed the action, but the report is still listed as pending. Refresh the list or contact support.'
  },
  ACTION_ACCESS_ERROR: 'You do not have permission to review this report.',
  ACTION_NOT_FOUND_ERROR: 'The report request no longer exists.',
  ACTION_ALREADY_PROCESSED_ERROR: 'The report request has already been processed.'
} as const;
