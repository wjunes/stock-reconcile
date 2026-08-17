/**
 * StockReconcile - Processing Service (Main Process)
 *
 * Bridge between Electron IPC and the Python engine.
 * Spawns a Python child process, feeds it a ComparisonRequest via stdin,
 * and forwards progress/complete/error events to the renderer window via IPC.
 *
 * Communication contract (see engine/python/core/engine.py):
 *   Stdin  (to Python):  JSON-encoded ComparisonRequest
 *   Stdout (from Python): one JSON object per line
 *     { type: 'progress', percent: number, message: string }
 *     { type: 'complete', outputPath: string, stats: object }
 *     { type: 'error',    code: string, detail: string }
 *
 * Stage 1: Service skeleton — invoke() is stubbed.
 * Stage 2: Wire up the actual child_process.spawn call.
 */

'use strict';

const { spawn }  = require('child_process');
const path       = require('path');
const { app }    = require('electron');
const logger     = require('./logger');

/**
 * @typedef {object} ComparisonRequest
 * @property {string} previous_path
 * @property {string} current_path
 * @property {string} output_path
 * @property {object} config
 */

class ProcessingService {
  constructor() {
    /** @type {import('child_process').ChildProcess|null} */
    this._process = null;
  }

  /**
   * Resolve the path to the Python interpreter bundled with the app,
   * or fall back to the system Python.
   * @returns {string}
   */
  _getPythonExecutable() {
    if (app.isPackaged) {
      // Bundled Python (to be configured per platform in Stage 2)
      const bundled = path.join(process.resourcesPath, 'python', 'python3');
      return bundled;
    }
    // Development: use system Python
    return process.platform === 'win32' ? 'python' : 'python3';
  }

  /**
   * Resolve path to the engine entry script.
   * @returns {string}
   */
  _getEngineScript() {
    const base = app.isPackaged
      ? path.join(process.resourcesPath, 'engine', 'python')
      : path.join(__dirname, '../../../engine/python');
    return path.join(base, 'core', 'engine.py');
  }

  /**
   * Start an inventory comparison.
   *
   * @param {ComparisonRequest} request
   * @param {import('electron').BrowserWindow} senderWindow
   *   Window to receive progress/complete/error IPC events.
   * @returns {Promise<void>} Resolves when the engine exits cleanly.
   */
  invoke(request, senderWindow) {
    if (this._process) {
      logger.warn('ProcessingService: a job is already running');
      return Promise.reject(new Error('A comparison job is already running'));
    }

    // TODO (Stage 2): uncomment and complete the implementation below.
    logger.info('ProcessingService.invoke() called — engine not yet implemented (Stage 2)');

    return Promise.resolve();

    /* Stage 2 implementation:

    return new Promise((resolve, reject) => {
      const python = this._getPythonExecutable();
      const script = this._getEngineScript();

      logger.info(`Spawning: ${python} ${script}`);
      this._process = spawn(python, ['-u', script], { stdio: ['pipe', 'pipe', 'pipe'] });

      // Feed the request via stdin
      this._process.stdin.write(JSON.stringify(request));
      this._process.stdin.end();

      // Parse stdout line by line
      let buffer = '';
      this._process.stdout.on('data', (chunk) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep incomplete last line

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const msg = JSON.parse(line);
            this._handleEngineMessage(msg, senderWindow, resolve, reject);
          } catch (e) {
            logger.warn(`Unparseable engine output: ${line}`);
          }
        }
      });

      this._process.stderr.on('data', (chunk) => {
        logger.verbose(`[engine stderr] ${chunk.toString().trim()}`);
      });

      this._process.on('close', (code) => {
        this._process = null;
        if (code !== 0) {
          reject(new Error(`Engine exited with code ${code}`));
        }
      });

      this._process.on('error', (err) => {
        this._process = null;
        reject(err);
      });
    });
    */
  }

  /**
   * Forward engine messages to the renderer window.
   * @private
   */
  _handleEngineMessage(msg, window, resolve, reject) {
    if (!window || window.isDestroyed()) return;

    switch (msg.type) {
      case 'progress':
        window.webContents.send('processing:progress', {
          percent: msg.percent,
          message: msg.message,
        });
        break;

      case 'complete':
        window.webContents.send('processing:complete', {
          outputPath: msg.outputPath,
          stats: msg.stats,
        });
        resolve();
        break;

      case 'error':
        logger.error(`Engine error [${msg.code}]: ${msg.detail}`);
        window.webContents.send('processing:error', {
          code: msg.code,
        });
        reject(new Error(`[${msg.code}] ${msg.detail}`));
        break;

      default:
        logger.warn(`Unknown engine message type: ${msg.type}`);
    }
  }

  /**
   * Abort a running job.
   */
  cancel() {
    if (this._process) {
      logger.info('Cancelling processing job');
      this._process.kill('SIGTERM');
      this._process = null;
    }
  }
}

// Export a singleton — one active job at a time
module.exports = new ProcessingService();
