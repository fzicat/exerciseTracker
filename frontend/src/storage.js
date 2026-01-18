/**
 * localStorage utilities for persisting app state.
 * Includes quota exceeded handling.
 */

const KEYS = {
  THEME: 'theme',
  UNSAVED_SETS: 'unsaved_sets',
  DELETED_IDS: 'deleted_ids',
  CSV_CACHE: 'csv_cache',
  AUTH_TOKEN: 'auth_token',
  USER_INFO: 'user_info',
};

/**
 * Safe localStorage write with quota handling.
 */
function safeWrite(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    if (e.name === 'QuotaExceededError') {
      console.error('localStorage quota exceeded. Clearing cache...');
      // Clear cache to free up space
      localStorage.removeItem(KEYS.CSV_CACHE);
      // Try again
      try {
        localStorage.setItem(key, value);
      } catch (retryError) {
        console.error('Failed to write to localStorage even after clearing cache');
        throw new Error('Storage quota exceeded');
      }
    } else {
      throw e;
    }
  }
}

// ========== Theme ==========

/**
 * Get current theme preference.
 * @returns {string} 'dark' or 'light'
 */
export function getTheme() {
  return localStorage.getItem(KEYS.THEME) || 'dark';
}

/**
 * Set theme preference.
 * @param {string} theme - 'dark' or 'light'
 */
export function setTheme(theme) {
  safeWrite(KEYS.THEME, theme);
}

// ========== Unsaved Sets ==========

/**
 * Get unsaved sets from localStorage.
 * @returns {Array} Array of set objects
 */
export function getUnsavedSets() {
  try {
    const data = localStorage.getItem(KEYS.UNSAVED_SETS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to parse unsaved sets:', e);
    return [];
  }
}

/**
 * Save unsaved sets to localStorage.
 * @param {Array} sets - Array of set objects
 */
export function setUnsavedSets(sets) {
  safeWrite(KEYS.UNSAVED_SETS, JSON.stringify(sets));
}

/**
 * Clear unsaved sets from localStorage.
 */
export function clearUnsavedSets() {
  localStorage.removeItem(KEYS.UNSAVED_SETS);
}

// ========== Deleted IDs ==========

/**
 * Get deleted set IDs from localStorage.
 * @returns {Array<string>} Array of datetime strings
 */
export function getDeletedIds() {
  try {
    const data = localStorage.getItem(KEYS.DELETED_IDS);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to parse deleted IDs:', e);
    return [];
  }
}

/**
 * Save deleted set IDs to localStorage.
 * @param {Array<string>} ids - Array of datetime strings
 */
export function setDeletedIds(ids) {
  safeWrite(KEYS.DELETED_IDS, JSON.stringify(ids));
}

/**
 * Clear deleted IDs from localStorage.
 */
export function clearDeletedIds() {
  localStorage.removeItem(KEYS.DELETED_IDS);
}

// ========== CSV Cache ==========

/**
 * Get CSV cache from localStorage.
 * @returns {Object|null} { data: Array, timestamp: number } or null
 */
export function getCsvCache() {
  try {
    const cached = localStorage.getItem(KEYS.CSV_CACHE);
    if (!cached) return null;

    const parsed = JSON.parse(cached);

    // Check if cache is less than 1 hour old
    const ONE_HOUR = 60 * 60 * 1000;
    const age = Date.now() - parsed.timestamp;

    if (age > ONE_HOUR) {
      console.log('CSV cache expired, clearing...');
      localStorage.removeItem(KEYS.CSV_CACHE);
      return null;
    }

    return parsed;
  } catch (e) {
    console.error('Failed to parse CSV cache:', e);
    return null;
  }
}

/**
 * Save CSV cache to localStorage.
 * @param {Array} data - Array of set objects
 */
export function setCsvCache(data) {
  const cacheData = {
    data,
    timestamp: Date.now(),
  };
  safeWrite(KEYS.CSV_CACHE, JSON.stringify(cacheData));
}

/**
 * Clear CSV cache from localStorage.
 */
export function clearCsvCache() {
  localStorage.removeItem(KEYS.CSV_CACHE);
}

// ========== Auth Token ==========

/**
 * Get auth token from localStorage.
 * @returns {string|null} Auth token or null
 */
export function getAuthToken() {
  return localStorage.getItem(KEYS.AUTH_TOKEN);
}

/**
 * Set auth token in localStorage.
 * @param {string} token - Auth token
 */
export function setAuthToken(token) {
  safeWrite(KEYS.AUTH_TOKEN, token);
}

/**
 * Clear auth token from localStorage.
 */
export function clearAuthToken() {
  localStorage.removeItem(KEYS.AUTH_TOKEN);
}

// ========== User Info ==========

/**
 * Get user info from localStorage.
 * @returns {Object|null} User info object or null
 */
export function getUserInfo() {
  try {
    const data = localStorage.getItem(KEYS.USER_INFO);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error('Failed to parse user info:', e);
    return null;
  }
}

/**
 * Set user info in localStorage.
 * @param {Object} userInfo - User info object with email, name, picture
 */
export function setUserInfo(userInfo) {
  safeWrite(KEYS.USER_INFO, JSON.stringify(userInfo));
}

/**
 * Clear user info from localStorage.
 */
export function clearUserInfo() {
  localStorage.removeItem(KEYS.USER_INFO);
}
