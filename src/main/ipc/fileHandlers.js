/**
 * StockReconcile - IPC File Handlers (Main Process)
 *
 * Handles all file-related IPC messages from the renderer.
 * Validates inputs, delegates to services, and returns structured responses.
 */

'use strict';

const { dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const logger = require('../services/logger');
const { AppError, ErrorCode } = require('../../shared/utils/errors');
const { SUPPORTED_EXTENSIONS } = require('../../shared/constants/fileConstants');

/**
 * Registers all file-related IPC handlers.
 * @param {Electron.IpcMain} ipcMain
 */
function registerFileHandlers(ipcMain) {

  // ── file:select ────────────────────────────────────────────────────────────

  ipcMain.handle('file:select', async (_event) => {
    logger.debug('IPC file:select received');

    try {
      const result = await dialog.showOpenDialog({
        title: 'Seleccionar archivo de inventario',
        properties: ['openFile'],
        filters: [
          { name: 'Excel Files', extensions: ['xlsx', 'xls', 'xlsm'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      });

      if (result.canceled || result.filePaths.length === 0) {
        logger.debug('File selection cancelled by user');
        return null;
      }

      const filePath = result.filePaths[0];
      const fileName = path.basename(filePath);

      logger.info(`File selected: ${fileName}`);

      return { filePath, fileName };

    } catch (err) {
      logger.error('Error opening file dialog:', err);
      throw new AppError(ErrorCode.FILE_ACCESS_ERROR, err.message);
    }
  });

  // ── file:validate ──────────────────────────────────────────────────────────

  ipcMain.handle('file:validate', async (_event, filePath) => {
    logger.debug(`IPC file:validate received for: ${filePath}`);

    // Input sanitation
    if (!filePath || typeof filePath !== 'string') {
      return { valid: false, errorCode: ErrorCode.INVALID_ARGUMENT };
    }

    try {
      // 1. Existence check
      if (!fs.existsSync(filePath)) {
        logger.warn(`File not found: ${filePath}`);
        return { valid: false, errorCode: ErrorCode.FILE_NOT_FOUND };
      }

      // 2. Read permission check
      fs.accessSync(filePath, fs.constants.R_OK);

      // 3. Extension check
      const ext = path.extname(filePath).toLowerCase().replace('.', '');
      if (!SUPPORTED_EXTENSIONS.includes(ext)) {
        logger.warn(`Unsupported file extension: .${ext}`);
        return { valid: false, errorCode: ErrorCode.UNSUPPORTED_FORMAT };
      }

      // 4. Basic size sanity (warn if > 200 MB; still allow)
      const stats = fs.statSync(filePath);
      const sizeMb = stats.size / (1024 * 1024);
      if (sizeMb > 200) {
        logger.warn(`Large file detected: ${sizeMb.toFixed(1)} MB — ${filePath}`);
      }

      logger.info(`File validated OK: ${path.basename(filePath)} (${sizeMb.toFixed(2)} MB)`);
      return { valid: true, sizeMb: parseFloat(sizeMb.toFixed(2)) };

    } catch (err) {
      if (err.code === 'EACCES') {
        logger.warn(`Permission denied: ${filePath}`);
        return { valid: false, errorCode: ErrorCode.FILE_PERMISSION_DENIED };
      }
      logger.error('Unexpected validation error:', err);
      return { valid: false, errorCode: ErrorCode.UNKNOWN_ERROR };
    }
  });
}

module.exports = { registerFileHandlers };
