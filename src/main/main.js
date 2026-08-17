/**
 * StockReconcile - Main Process
 *
 * Entry point for the Electron application.
 * Responsible for: window lifecycle, app events, and IPC handler registration.
 *
 * Security model:
 *   - contextIsolation: true
 *   - nodeIntegration: false
 *   - sandbox: true (renderer)
 *   - All Node.js APIs exposed through controlled preload bridge only
 */

'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const logger = require('./services/logger');
const { registerFileHandlers } = require('./ipc/fileHandlers');
const { registerAppHandlers } = require('./ipc/appHandlers');

// ─── Environment ─────────────────────────────────────────────────────────────

const isDev = process.argv.includes('--dev') || !app.isPackaged;

// ─── Window Management ────────────────────────────────────────────────────────

/** @type {BrowserWindow|null} */
let mainWindow = null;

/**
 * Creates and configures the main application window.
 * @returns {BrowserWindow}
 */
function createMainWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 680,
    minWidth: 720,
    minHeight: 560,
    title: 'StockReconcile',
    backgroundColor: '#f8f9fa',
    show: false, // shown after ready-to-show to avoid white flash
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: isDev,
    },
    // Icon paths are set during build packaging
    // icon: path.join(__dirname, '../../assets/icon.png'),
  });

  // Load the renderer entry point
  win.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Show window only when fully loaded (avoids visual flash)
  win.once('ready-to-show', () => {
    win.show();
    if (isDev) {
      win.webContents.openDevTools({ mode: 'detach' });
    }
  });

  win.on('closed', () => {
    mainWindow = null;
  });

  logger.info('Main window created');
  return win;
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  logger.info(`StockReconcile v${app.getVersion()} starting (isDev=${isDev})`);

  // Register all IPC handlers before creating the window
  registerFileHandlers(ipcMain);
  registerAppHandlers(ipcMain);

  mainWindow = createMainWindow();

  // macOS: re-create window when dock icon is clicked and no windows are open
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createMainWindow();
    }
  });
});

// Quit when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    logger.info('All windows closed — quitting');
    app.quit();
  }
});

app.on('will-quit', () => {
  logger.info('Application shutting down');
});

// ─── Security: Prevent navigation to external URLs ───────────────────────────

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-navigate', (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    // Only allow local file:// navigation
    if (parsedUrl.protocol !== 'file:') {
      logger.warn(`Blocked navigation to external URL: ${navigationUrl}`);
      event.preventDefault();
    }
  });

  contents.setWindowOpenHandler(({ url }) => {
    logger.warn(`Blocked new window request for: ${url}`);
    return { action: 'deny' };
  });
});
