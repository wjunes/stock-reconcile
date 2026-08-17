/**
 * StockReconcile - Renderer Application Logic
 *
 * Orchestrates the main window UI: file selection, validation,
 * state management, and status feedback.
 *
 * All text uses t() — never hardcoded strings.
 * All Node.js access goes through window.stockReconcile (preload bridge).
 */

'use strict';

import { initI18n, t } from './i18n.js';
import { showError, clearError } from './errorHandler.js';

// ─── Application State ────────────────────────────────────────────────────────

/**
 * @typedef {object} FileState
 * @property {string|null} filePath
 * @property {string|null} fileName
 * @property {number}      sizeMb
 * @property {boolean}     valid
 */

const state = {
  /** @type {FileState} */
  previous: { filePath: null, fileName: null, sizeMb: 0, valid: false },
  /** @type {FileState} */
  current:  { filePath: null, fileName: null, sizeMb: 0, valid: false },
  /** @type {'idle'|'file_partial'|'ready'|'processing'|'complete'|'error'} */
  appState: 'idle',
  /** @type {string|null} */
  appVersion: null,
};

// ─── DOM References ───────────────────────────────────────────────────────────

const dom = {
  // File cards
  prevCard:       () => document.getElementById('filePrevious'),
  currCard:       () => document.getElementById('fileCurrent'),
  prevName:       () => document.getElementById('prevFileName'),
  prevSize:       () => document.getElementById('prevFileSize'),
  currName:       () => document.getElementById('currFileName'),
  currSize:       () => document.getElementById('currFileSize'),
  prevSelectBtn:  () => document.getElementById('btnSelectPrevious'),
  currSelectBtn:  () => document.getElementById('btnSelectCurrent'),

  // Actions
  compareBtn:     () => document.getElementById('btnCompare'),

  // Status
  statusBar:      () => document.getElementById('statusBar'),
  statusMsg:      () => document.getElementById('statusMessage'),
  progressBar:    () => document.getElementById('progressBar'),
  progressFill:   () => document.getElementById('progressFill'),

  // Footer
  versionLabel:   () => document.getElementById('versionLabel'),
};

// ─── State Management ─────────────────────────────────────────────────────────

function setState(appState) {
  state.appState = appState;
  renderUI();
}

function setFileState(role, fileInfo) {
  state[role] = fileInfo;
  determineAppState();
}

function determineAppState() {
  if (state.appState === 'processing') return; // Don't interrupt processing

  const prevOk = state.previous.valid;
  const currOk = state.current.valid;

  if (!prevOk && !currOk) {
    setState('idle');
  } else if (prevOk !== currOk) {
    setState('file_partial');
  } else {
    // Both valid — check they are different files
    if (state.previous.filePath === state.current.filePath) {
      setState('error');
      showStatusError('validation.sameFile');
    } else {
      setState('ready');
    }
  }
}

// ─── UI Rendering ─────────────────────────────────────────────────────────────

function renderUI() {
  renderFileCard('previous');
  renderFileCard('current');
  renderStatus();
  renderCompareButton();
}

function renderFileCard(role) {
  const s        = state[role];
  const card     = dom[`${role === 'previous' ? 'prev' : 'curr'}Card`]();
  const nameEl   = dom[`${role === 'previous' ? 'prev' : 'curr'}Name`]();
  const sizeEl   = dom[`${role === 'previous' ? 'prev' : 'curr'}Size`]();
  const btn      = dom[`btnSelect${role === 'previous' ? 'Previous' : 'Current'}`]();

  // Card state class
  card.classList.toggle('file-card--loaded', s.valid);
  card.classList.toggle('file-card--error', !s.valid && !!s.filePath);

  if (s.valid && s.fileName) {
    nameEl.textContent = s.fileName;
    sizeEl.textContent = s.sizeMb > 0 ? `${s.sizeMb} MB` : '';
    btn.textContent    = t(`files.${role}.buttonChange`);
    btn.title          = t(`files.${role}.buttonChange`);
  } else {
    nameEl.textContent = '';
    sizeEl.textContent = '';
    btn.textContent    = t(`files.${role}.button`);
    btn.title          = t(`files.${role}.button`);
  }
}

function renderStatus() {
  const bar = dom.statusBar();
  const msg = dom.statusMsg();

  // Remove all state classes
  bar.className = 'status-bar';

  const statusMap = {
    idle:         { cls: '',            key: 'status.idle' },
    file_partial: { cls: '',            key: 'status.filePartial' },
    ready:        { cls: 'status-bar--ready',    key: 'status.ready' },
    processing:   { cls: 'status-bar--processing', key: 'status.processing' },
    complete:     { cls: 'status-bar--complete', key: 'status.complete' },
    error:        { cls: 'status-bar--error',    key: 'status.error' },
  };

  const entry = statusMap[state.appState] || statusMap.idle;
  if (entry.cls) bar.classList.add(entry.cls);
  msg.textContent = t(entry.key);

  // Progress bar visibility
  const pb = dom.progressBar();
  pb.classList.toggle('visible', state.appState === 'processing');
}

function renderCompareButton() {
  const btn = dom.compareBtn();
  const isReady = state.appState === 'ready';
  btn.disabled = !isReady;
  btn.textContent = t('actions.compare');
}

function showStatusError(i18nKey) {
  const msg = dom.statusMsg();
  const bar = dom.statusBar();
  bar.className = 'status-bar status-bar--error';
  msg.textContent = t(i18nKey);
}

// ─── Progress Handling ────────────────────────────────────────────────────────

function setProgress(percent, message) {
  const fill = dom.progressFill();
  const msg  = dom.statusMsg();
  fill.style.width   = `${Math.min(100, percent)}%`;
  if (message) msg.textContent = message;
}

// ─── File Selection ───────────────────────────────────────────────────────────

async function selectFile(role) {
  try {
    const result = await window.stockReconcile.files.select();

    if (!result) return; // User cancelled

    const { filePath, fileName } = result;

    // Validate immediately
    const validation = await window.stockReconcile.files.validate(filePath);

    if (!validation.valid) {
      setFileState(role, { filePath, fileName, sizeMb: 0, valid: false });
      showStatusError(`errors.${validation.errorCode}`);
      return;
    }

    setFileState(role, {
      filePath,
      fileName,
      sizeMb: validation.sizeMb || 0,
      valid:  true,
    });

  } catch (err) {
    console.error(`[App] Error selecting ${role} file:`, err);
    showStatusError('errors.FILE_ACCESS_ERROR');
  }
}

// ─── Comparison (placeholder for Stage 2) ────────────────────────────────────

async function startComparison() {
  if (state.appState !== 'ready') return;

  setState('processing');
  setProgress(0, t('status.processing'));

  // Unsubscribe functions
  const unsubs = [];

  unsubs.push(window.stockReconcile.processing.onProgress(({ percent, message }) => {
    setProgress(percent, message);
  }));

  unsubs.push(window.stockReconcile.processing.onComplete((_data) => {
    unsubs.forEach(fn => fn());
    setProgress(100);
    setState('complete');
  }));

  unsubs.push(window.stockReconcile.processing.onError(({ code }) => {
    unsubs.forEach(fn => fn());
    setState('error');
    showStatusError(`errors.${code}`);
  }));

  // TODO (Stage 2): invoke the Python engine via IPC
  // window.stockReconcile.engine.compare({ previous: state.previous, current: state.current });

  // Temporary stub — remove when engine is wired up
  console.info('[App] Comparison requested — engine not yet implemented (Stage 2)');
  setTimeout(() => {
    const msg = dom.statusMsg();
    const bar = dom.statusBar();
    bar.className = 'status-bar';
    msg.textContent = '⚙️  Motor de procesamiento pendiente (Etapa 2)';
    dom.compareBtn().disabled = false;
  }, 800);
}

// ─── Initialisation ───────────────────────────────────────────────────────────

async function init() {
  // 1. Load i18n
  await initI18n();

  // 2. Resolve app version
  try {
    state.appVersion = await window.stockReconcile.app.getVersion();
  } catch (_) {
    state.appVersion = '—';
  }

  // 3. Localise static labels in HTML
  document.title = t('app.title');
  applyStaticTranslations();

  // 4. Render initial UI
  renderUI();

  // 5. Wire up events
  dom.prevSelectBtn().addEventListener('click', () => selectFile('previous'));
  dom.currSelectBtn().addEventListener('click', () => selectFile('current'));
  dom.compareBtn().addEventListener('click', startComparison);

  console.info('[App] StockReconcile initialised');
}

/**
 * Populates elements with a data-i18n attribute from the translation catalog.
 * This handles all static labels in index.html.
 */
function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key  = el.getAttribute('data-i18n');
    const text = t(key);
    if (text !== key) el.textContent = text;
  });

  // Version label with interpolation
  const versionEl = dom.versionLabel();
  if (versionEl && state.appVersion) {
    versionEl.textContent = t('footer.version', { version: state.appVersion });
  }
}

// Start
document.addEventListener('DOMContentLoaded', init);
