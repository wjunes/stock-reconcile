/**
 * StockReconcile - Application Constants
 */

'use strict';

const APP_NAME = 'StockReconcile';

/** Supported locale codes. Entries are checked in order for fallback. */
const SUPPORTED_LOCALES = Object.freeze(['es', 'en', 'pt']);

/** Default locale when OS locale is not supported. */
const DEFAULT_LOCALE = 'es';

/**
 * Application states — used to coordinate UI rendering.
 * @enum {string}
 */
const AppState = Object.freeze({
  IDLE:         'idle',         // No files selected
  FILE_PARTIAL: 'file_partial', // One file selected
  READY:        'ready',        // Both files selected and valid
  PROCESSING:   'processing',   // Comparison running
  COMPLETE:     'complete',     // Comparison done
  ERROR:        'error',        // Unrecoverable error
});

module.exports = {
  APP_NAME,
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  AppState,
};
