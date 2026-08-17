/**
 * StockReconcile - Preload Script
 *
 * This script runs in a privileged context before the renderer page loads.
 * It uses contextBridge to expose a minimal, controlled API surface to the
 * renderer process. The renderer has NO access to Node.js APIs directly.
 *
 * Exposed API: window.stockReconcile
 */

'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// ─── Allowed IPC channels ─────────────────────────────────────────────────────
// Whitelisting channels prevents the renderer from invoking arbitrary IPC.

const INVOKE_CHANNELS = Object.freeze([
  'file:select',
  'file:validate',
  'app:getLocale',
  'app:getVersion',
]);

const SEND_CHANNELS = Object.freeze([
  // Reserved for future renderer→main fire-and-forget messages
]);

const RECEIVE_CHANNELS = Object.freeze([
  'processing:progress',
  'processing:complete',
  'processing:error',
]);

// ─── Bridge API ───────────────────────────────────────────────────────────────

contextBridge.exposeInMainWorld('stockReconcile', {

  /**
   * File operations
   */
  files: {
    /**
     * Open a native file picker dialog.
     * @returns {Promise<{filePath: string, fileName: string}|null>}
     *   Resolves to selected file info, or null if cancelled.
     */
    select: () => ipcRenderer.invoke('file:select'),

    /**
     * Validate a file (existence, permissions, format).
     * @param {string} filePath
     * @returns {Promise<{valid: boolean, error?: string}>}
     */
    validate: (filePath) => ipcRenderer.invoke('file:validate', filePath),
  },

  /**
   * Application info
   */
  app: {
    /**
     * Get the OS locale (e.g. "es-UY", "en-US").
     * @returns {Promise<string>}
     */
    getLocale: () => ipcRenderer.invoke('app:getLocale'),

    /**
     * Get the application version.
     * @returns {Promise<string>}
     */
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
  },

  /**
   * Processing events (renderer listens for main-process updates).
   */
  processing: {
    /**
     * Register a callback for progress updates.
     * @param {function({percent: number, message: string}): void} callback
     * @returns {function} Unsubscribe function — call it to remove the listener.
     */
    onProgress: (callback) => {
      const handler = (_event, data) => callback(data);
      ipcRenderer.on('processing:progress', handler);
      return () => ipcRenderer.removeListener('processing:progress', handler);
    },

    /**
     * Register a callback for completion.
     * @param {function({outputPath: string, stats: object}): void} callback
     * @returns {function} Unsubscribe function.
     */
    onComplete: (callback) => {
      const handler = (_event, data) => callback(data);
      ipcRenderer.on('processing:complete', handler);
      return () => ipcRenderer.removeListener('processing:complete', handler);
    },

    /**
     * Register a callback for processing errors.
     * @param {function({code: string, message: string}): void} callback
     * @returns {function} Unsubscribe function.
     */
    onError: (callback) => {
      const handler = (_event, data) => callback(data);
      ipcRenderer.on('processing:error', handler);
      return () => ipcRenderer.removeListener('processing:error', handler);
    },
  },
});
