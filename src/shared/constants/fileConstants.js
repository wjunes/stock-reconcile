/**
 * StockReconcile - File Constants
 * Centralised list of supported file types and size limits.
 */

'use strict';

/** File extensions accepted by the application (without leading dot, lowercase). */
const SUPPORTED_EXTENSIONS = Object.freeze(['xlsx', 'xls', 'xlsm']);

/** Maximum recommended file size in MB (informational — not a hard block). */
const LARGE_FILE_THRESHOLD_MB = 200;

module.exports = {
  SUPPORTED_EXTENSIONS,
  LARGE_FILE_THRESHOLD_MB,
};
