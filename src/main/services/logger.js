/**
 * StockReconcile - Logger Service (Main Process)
 *
 * Centralised logging for the main process.
 * Uses electron-log for file rotation and structured output.
 * Wraps the library so the rest of the codebase depends on this
 * abstraction, not on the library directly.
 */

'use strict';

let _log;

try {
  _log = require('electron-log');

  _log.transports.file.level = 'info';
  _log.transports.console.level = process.argv.includes('--dev') ? 'debug' : 'warn';

  // Log format: [timestamp] [level] message
  _log.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}] {text}';
} catch (_err) {
  // electron-log not available (e.g. running tests without full Electron env)
  // Fall back to a console-based logger with the same interface.
  _log = {
    error:   (...a) => console.error('[ERROR]', ...a),
    warn:    (...a) => console.warn('[WARN]', ...a),
    info:    (...a) => console.info('[INFO]', ...a),
    verbose: (...a) => console.log('[VERBOSE]', ...a),
    debug:   (...a) => console.log('[DEBUG]', ...a),
    silly:   (...a) => console.log('[SILLY]', ...a),
  };
}

/**
 * Application logger.
 *
 * @property {function} error   - Critical errors
 * @property {function} warn    - Recoverable warnings
 * @property {function} info    - General operational events
 * @property {function} verbose - Detailed diagnostic info
 * @property {function} debug   - Development-only details
 */
const logger = {
  error:   (...args) => _log.error(...args),
  warn:    (...args) => _log.warn(...args),
  info:    (...args) => _log.info(...args),
  verbose: (...args) => _log.verbose(...args),
  debug:   (...args) => _log.debug(...args),
};

module.exports = logger;
