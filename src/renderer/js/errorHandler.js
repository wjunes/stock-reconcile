/**
 * StockReconcile - Error Handler (Renderer Process)
 *
 * Translates technical error codes into user-facing messages
 * and manages how errors are displayed in the UI.
 *
 * Technical details are logged to the console; only friendly
 * messages are shown to the user.
 */

'use strict';

import { t } from './i18n.js';

/**
 * Converts an error code (or unknown error) into a user-friendly message.
 *
 * @param {string|null} errorCode  - One of ErrorCode values, or null
 * @param {string}      [detail]   - Technical detail for console logging only
 * @returns {string}               - Localised, user-friendly error message
 */
function getFriendlyMessage(errorCode, detail = '') {
  if (detail) {
    console.error(`[ErrorHandler] ${errorCode}: ${detail}`);
  }

  const key = `errors.${errorCode}`;
  const msg = t(key);

  // If t() returned the key itself, the code is unknown → show generic message
  if (msg === key) {
    return t('errors.UNKNOWN_ERROR');
  }

  return msg;
}

/**
 * Displays an error in the application status area.
 *
 * @param {string}      errorCode  - Error code to translate
 * @param {string}      [detail]   - Technical detail (console only)
 * @param {HTMLElement} [statusEl] - The status DOM element (uses default if omitted)
 */
function showError(errorCode, detail = '', statusEl = null) {
  const message = getFriendlyMessage(errorCode, detail);
  const el = statusEl || document.getElementById('statusMessage');

  if (el) {
    el.textContent = message;
    el.className   = 'status-message status-error';
  }
}

/**
 * Clears any displayed error and restores the normal status.
 *
 * @param {string}      statusText - Text to show after clearing the error
 * @param {HTMLElement} [statusEl]
 */
function clearError(statusText, statusEl = null) {
  const el = statusEl || document.getElementById('statusMessage');
  if (el) {
    el.textContent = statusText;
    el.className   = 'status-message';
  }
}

export { getFriendlyMessage, showError, clearError };
