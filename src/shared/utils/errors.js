/**
 * StockReconcile - Error Utilities (Shared)
 *
 * Defines error codes and the AppError class used throughout the application.
 * Error codes are mapped to user-facing messages via the i18n system.
 */

'use strict';

/**
 * Canonical error codes.
 * Each code corresponds to a key in locales/{lang}.json under "errors".
 * @enum {string}
 */
const ErrorCode = Object.freeze({
  // File errors
  FILE_NOT_FOUND:        'FILE_NOT_FOUND',
  FILE_PERMISSION_DENIED:'FILE_PERMISSION_DENIED',
  FILE_ACCESS_ERROR:     'FILE_ACCESS_ERROR',
  FILE_LOCKED:           'FILE_LOCKED',
  FILE_TOO_LARGE:        'FILE_TOO_LARGE',

  // Format errors
  UNSUPPORTED_FORMAT:    'UNSUPPORTED_FORMAT',
  INVALID_FORMAT:        'INVALID_FORMAT',
  CORRUPT_FILE:          'CORRUPT_FILE',

  // Data errors
  COLUMN_NOT_FOUND:      'COLUMN_NOT_FOUND',
  INVALID_DATA:          'INVALID_DATA',
  MISSING_KEY_COLUMN:    'MISSING_KEY_COLUMN',

  // Processing errors
  PROCESSING_ERROR:      'PROCESSING_ERROR',
  EXPORT_ERROR:          'EXPORT_ERROR',
  ENGINE_NOT_AVAILABLE:  'ENGINE_NOT_AVAILABLE',

  // General
  INVALID_ARGUMENT:      'INVALID_ARGUMENT',
  UNKNOWN_ERROR:         'UNKNOWN_ERROR',
});

/**
 * Structured application error.
 * Carries a machine-readable code and an optional technical detail.
 */
class AppError extends Error {
  /**
   * @param {string} code    - One of ErrorCode values
   * @param {string} [detail] - Technical detail (logged, never shown to user)
   */
  constructor(code, detail = '') {
    super(`[${code}] ${detail}`);
    this.name = 'AppError';
    this.code = code;
    this.detail = detail;
  }
}

module.exports = { ErrorCode, AppError };
