/**
 * StockReconcile - i18n Module (Renderer Process)
 *
 * Lightweight internationalisation layer for the renderer.
 * Usage:
 *   import { t, initI18n } from './i18n.js';
 *   await initI18n('es');
 *   t('files.previous.label');         // → "Inventario anterior"
 *   t('footer.version', { version: '1.0' }); // → "Versión 1.0"
 *
 * Locale resolution order:
 *   1. Explicitly provided locale
 *   2. OS locale from main process (app.getLocale)
 *   3. Language part only (e.g. "es" from "es-UY")
 *   4. Default fallback: "es"
 */

'use strict';

/** @type {object} Currently loaded translations */
let _catalog = {};

/** @type {string} Active locale code */
let _locale = 'es';

const SUPPORTED_LOCALES = ['es', 'en', 'pt'];
const DEFAULT_LOCALE    = 'es';

/**
 * Resolves a locale string to a supported code.
 * e.g. "es-UY" → "es", "pt-BR" → "pt", "fr" → "es" (fallback)
 *
 * @param {string} locale
 * @returns {string}
 */
function resolveLocale(locale) {
  if (!locale) return DEFAULT_LOCALE;

  const normalized = locale.toLowerCase();

  // Exact match
  if (SUPPORTED_LOCALES.includes(normalized)) return normalized;

  // Language-only match (first part before hyphen)
  const lang = normalized.split('-')[0];
  if (SUPPORTED_LOCALES.includes(lang)) return lang;

  return DEFAULT_LOCALE;
}

/**
 * Loads a locale JSON file from the locales directory.
 * @param {string} locale
 * @returns {Promise<object>}
 */
async function loadCatalog(locale) {
  // In Electron renderer, we can use fetch() against the file:// origin
  const url = `../../locales/${locale}.json`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (err) {
    console.warn(`[i18n] Could not load locale "${locale}": ${err.message}`);
    return {};
  }
}

/**
 * Initialises the i18n system.
 * Should be called once at application startup before rendering any text.
 *
 * @param {string} [localeHint] - Preferred locale (e.g. from OS). Auto-detected if omitted.
 * @returns {Promise<void>}
 */
async function initI18n(localeHint) {
  let rawLocale = localeHint;

  // Auto-detect from OS if not provided
  if (!rawLocale && window.stockReconcile) {
    try {
      rawLocale = await window.stockReconcile.app.getLocale();
    } catch (_) {
      rawLocale = DEFAULT_LOCALE;
    }
  }

  _locale  = resolveLocale(rawLocale);
  _catalog = await loadCatalog(_locale);

  // If catalog is empty (load failed), try the fallback locale
  if (Object.keys(_catalog).length === 0 && _locale !== DEFAULT_LOCALE) {
    console.warn(`[i18n] Falling back to "${DEFAULT_LOCALE}"`);
    _locale  = DEFAULT_LOCALE;
    _catalog = await loadCatalog(DEFAULT_LOCALE);
  }

  console.info(`[i18n] Loaded locale: ${_locale}`);
}

/**
 * Translates a dot-notation key, optionally interpolating variables.
 *
 * @param {string} key        - Dot-separated path (e.g. "errors.FILE_NOT_FOUND")
 * @param {object} [vars={}]  - Variables to interpolate (e.g. { version: '1.0' })
 * @returns {string}          - Translated string, or the key itself if not found
 */
function t(key, vars = {}) {
  const parts = key.split('.');
  let value   = _catalog;

  for (const part of parts) {
    if (value && typeof value === 'object' && part in value) {
      value = value[part];
    } else {
      console.warn(`[i18n] Missing translation key: "${key}"`);
      return key;
    }
  }

  if (typeof value !== 'string') {
    console.warn(`[i18n] Key "${key}" does not resolve to a string`);
    return key;
  }

  // Simple {{variable}} interpolation
  return value.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    return name in vars ? String(vars[name]) : `{{${name}}}`;
  });
}

/**
 * Returns the currently active locale code.
 * @returns {string}
 */
function getLocale() {
  return _locale;
}

export { initI18n, t, getLocale };
