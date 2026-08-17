/**
 * StockReconcile - InventoryFile Model (Shared)
 *
 * Represents a loaded inventory file. Used across the application
 * to pass file metadata in a consistent structure.
 * Does not contain the actual file data (that lives in the engine layer).
 */

'use strict';

class InventoryFile {
  /**
   * @param {object} params
   * @param {string} params.filePath  - Absolute path to the file
   * @param {string} params.fileName  - Basename of the file
   * @param {number} [params.sizeMb]  - File size in MB
   * @param {string} [params.role]    - 'previous' | 'current'
   */
  constructor({ filePath, fileName, sizeMb = 0, role = null }) {
    this.filePath = filePath;
    this.fileName = fileName;
    this.sizeMb   = sizeMb;
    this.role     = role;       // 'previous' | 'current'
    this.loadedAt = new Date();
  }

  /**
   * Returns a plain object safe to send over IPC.
   * @returns {object}
   */
  toJSON() {
    return {
      filePath:  this.filePath,
      fileName:  this.fileName,
      sizeMb:    this.sizeMb,
      role:      this.role,
      loadedAt:  this.loadedAt.toISOString(),
    };
  }
}

module.exports = { InventoryFile };
