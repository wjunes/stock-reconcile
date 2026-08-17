/**
 * StockReconcile - IPC App Handlers (Main Process)
 *
 * Handles application-level IPC messages: version, locale, and future
 * system-level queries.
 */

'use strict';

const { app } = require('electron');
const logger = require('../services/logger');

/**
 * Registers all application-level IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 */
function registerAppHandlers(ipcMain) {

  // ── app:getLocale ──────────────────────────────────────────────────────────

  ipcMain.handle('app:getLocale', (_event) => {
    const locale = app.getLocale(); // e.g. "es-UY", "en-US", "pt-BR"
    logger.debug(`IPC app:getLocale → ${locale}`);
    return locale;
  });

  // ── app:getVersion ─────────────────────────────────────────────────────────

  ipcMain.handle('app:getVersion', (_event) => {
    const version = app.getVersion();
    logger.debug(`IPC app:getVersion → ${version}`);
    return version;
  });
}

module.exports = { registerAppHandlers };
