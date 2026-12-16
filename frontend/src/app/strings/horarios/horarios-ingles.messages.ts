/**
 * Texts for the schedule page.
 * All visible interface text is stored here.
 */
export const HORARIOS_MESSAGES = {
  PLANNING: 'Planning',
  TITLE: 'Schedule Generator',
  DESCRIPTION:
    'Choose your subjects and their time options. We automatically discard combinations with scheduling conflicts.',
  ADD_SUBJECT: 'Add subject',
  DOWNLOAD_SCHEDULE: 'Download schedule',
  GENERATE_WITH_AI: 'Generate with AI',
  DOWNLOAD_DOCUMENT_TITLE: 'Academic schedule',
  DOWNLOAD_GENERATED_AT: 'Generated on',
  DOWNLOAD_FILE: 'Download PDF',
  DOWNLOADING: 'Generating PDF...',
  DOWNLOAD_SUCCESS:
    'The PDF was generated and the download started in the browser.',
  DOWNLOAD_PARTIAL:
    'The PDF was generated and the download started; some subjects have no block in the active option.',
  DOWNLOAD_ERROR:
    'Could not generate the PDF. Please try again.',
  DOWNLOAD_EMPTY:
    'There are no valid schedule blocks in the selected option.',
  DOWNLOAD_NO_OPTION:
    'There is no schedule option available to download.',
  DOWNLOAD_PDF_HINT:
    'A PDF with the active schedule option will be downloaded.',
  DOWNLOAD_PAGE: 'Page',
  DOWNLOAD_NO_DATA: 'data not available',
  DOWNLOAD_OMITTED_SUBJECTS:
    'Subjects without a block in the active option',

  SEMESTER_SUBJECTS: 'Semester Subjects',
  OPTION_LABEL: 'Option',
  SELECT_SUBJECT: 'Select',
  PREVIOUS_SUBJECTS_PAGE: 'Previous page of subjects',
  NEXT_SUBJECTS_PAGE: 'Next page of subjects',
  SUBJECT_NAMES: {
    'INF-101': 'Programming I',
    'INF-202': 'Data Structures',
    'INF-305': 'Databases',
    'INF-410': 'Software Engineering',
  },

  HOUR: 'Time',
  OPTIONS_FOUND: 'Available schedule options:',
  PREVIOUS: 'Previous',
  NEXT: 'Next',

  EMPTY_STATE:
    'Select at least one subject to view its schedule options.',
  ADD_SUBJECTS_TITLE: 'Add subjects',
  ADD_SUBJECTS_DESCRIPTION:
    'Enter the details of each subject and its schedules, then add them to the list.',
  CLOSE_MODAL: 'Close dialog',
  SEMESTER: 'Semester',
  SEMESTER_OPTION_SUFFIX: ' semester',
  ADD_SUBJECTS_EMPTY:
    'There are no subjects available to add for this semester.',
  CANCEL: 'Cancel',
  ADD_SELECTED: 'Add selected',
  SIGLA: 'Code',
  SUBJECT_NAME: 'Subject name',
  PARALLEL: 'Parallel',
  TEACHER: 'Teacher',
  DAY: 'Day',
  START_TIME: 'Start time',
  END_TIME: 'End time',
  SCHEDULE_BLOCKS: 'Subject schedules',
  ADD_SCHEDULE_BLOCK: 'Add time block',
  ADD_TO_LIST: 'Add to list',
  SUBJECTS_TO_SEND: 'Subjects to send',
  SUBJECTS_TO_SEND_EMPTY: 'You have not added any subject to the list yet.',
  SEND_SUBJECTS: 'Send subjects',
  REMOVE: 'Remove',
  NO_OFFERS: 'No offers available.',
  SHOW_OFFERS: 'Show teachers and schedules',
  HIDE_OFFERS: 'Hide teachers and schedules',
  REUSE: 'Reuse',
  DUPLICATE_SUBJECT:
    'That teacher is already added with the same parallel for this subject.',
  DOWNLOAD_DESCRIPTION:
    'Review the selected schedule before continuing.',
  SCHEDULE_OPTION_OF: 'of',
  SELECTED_SUBJECT: 'subject selected',
  SELECTED_SUBJECTS: 'subjects selected',
  INCLUDED_SUBJECTS: 'Included subjects',
  SELECTED_SUBJECTS_EMPTY: 'No subjects selected to display.',
  CONFIRM: 'Confirm',

  FILTERS: 'Generation filters',
  COUNT_SUBJECTS: 'Number of subjects',
  MIN_SUBJECTS: 'Minimum number of subjects',
  MAX_SUBJECTS: 'Maximum number of subjects',
  MINIMUM_SUBJECTS_WARNING:
    'You must have at least 4 selected subjects to create your schedule.',
  ACKNOWLEDGE: 'Understood',
  REQUIRED_SUBJECT: 'Required',
  EXCLUDE_SUBJECT: 'Exclude',
  TEACHER_REQUIRED: 'Required',
  TEACHER_FREE: 'Free',

  GENERATE_SCHEDULES: 'Generate schedules',
  GENERATING: 'Generating...',
  GENERATED_SOLUTIONS: 'Generated solutions',
  SOLUTION: 'Solution',
  SCORE: 'Score',
  NO_SOLUTIONS: 'No solutions found with the selected filters.',
  GENERATE_ERROR: 'Could not generate schedules. Please try again.',

  AUTO_LOAD_SUBJECTS: 'Automatic subject loading',
  AUTO_LOAD_TITLE: 'Automatic subject loading',
  AUTO_LOAD_DESCRIPTION:
    'Select the career to load the subjects you can take and their schedules.',
  SELECT_CAREER_TOTAL: 'Career',
  LOADING_CAREERS: 'Loading careers...',
  NO_CAREERS: 'No careers available.',
  AUTO_LOAD: 'Load subjects',
  AUTO_LOADING: 'Loading...',
  AUTO_LOAD_ERROR: 'Could not load subjects automatically.',
  NO_STUDENT: 'Sign in to load your subjects automatically.',

  DAYS: [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
  ],
} as const;