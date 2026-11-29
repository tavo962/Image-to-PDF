export const APP_NAME = 'Ollin';

/** Max size accepted per file (bytes). Everything runs locally, so this only guards against running out of memory. */
export const MAX_FILE_SIZE = 300 * 1024 * 1024;

/** Above this size a file is accepted, but the user is warned it may be slow to open/process. */
export const LARGE_FILE_SIZE = 50 * 1024 * 1024;
