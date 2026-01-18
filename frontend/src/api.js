/**
 * API client for backend communication.
 * Handles retries, authentication, and error responses.
 */

import { getAuthToken, clearAuthToken, clearUserInfo } from './storage';

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Delay helper for retries.
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Dispatch auth error event to trigger logout.
 */
function dispatchAuthError() {
  window.dispatchEvent(new CustomEvent('auth-error'));
}

/**
 * Get authorization headers if token exists.
 */
function getAuthHeaders() {
  const token = getAuthToken();
  if (token) {
    return { 'Authorization': `Bearer ${token}` };
  }
  return {};
}

/**
 * Generic fetch wrapper with retry logic and auth handling.
 */
async function fetchWithRetry(url, options = {}, retries = MAX_RETRIES) {
  try {
    // Merge auth headers with existing headers
    const headers = {
      ...options.headers,
      ...getAuthHeaders(),
    };

    const response = await fetch(url, { ...options, headers });

    // Handle auth errors
    if (response.status === 401 || response.status === 403) {
      clearAuthToken();
      clearUserInfo();
      dispatchAuthError();
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Authentication failed');
    }

    // Handle other HTTP errors
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `HTTP ${response.status}: ${response.statusText}`);
    }

    // Parse JSON response
    const data = await response.json();
    return data;

  } catch (error) {
    // Network error or fetch failed
    if (retries > 0 && (error.name === 'TypeError' || error.message.includes('fetch'))) {
      console.warn(`Fetch failed, retrying... (${MAX_RETRIES - retries + 1}/${MAX_RETRIES})`);
      await delay(RETRY_DELAY);
      return fetchWithRetry(url, options, retries - 1);
    }

    // No more retries or non-network error
    throw error;
  }
}

/**
 * Verify authentication with backend.
 *
 * @returns {Promise<Object>} User info if authenticated
 */
export async function verifyAuth() {
  const response = await fetchWithRetry('/api/auth/verify');
  return response;
}

/**
 * Fetch all sets, optionally filtered by date.
 *
 * @param {string} [date] - Optional date filter in YYYY-MM-DD format
 * @returns {Promise<Array>} Array of set objects
 */
export async function fetchSets(date = null) {
  const url = date ? `/api/sets?date=${date}` : '/api/sets';
  const response = await fetchWithRetry(url);
  return response.sets || [];
}

/**
 * Fetch list of unique exercise names (sorted by MRU).
 *
 * @returns {Promise<Array<string>>} Array of exercise names
 */
export async function fetchExercises() {
  const response = await fetchWithRetry('/api/exercises');
  return response.exercises || [];
}

/**
 * Fetch last 10 sets for a specific exercise.
 *
 * @param {string} exercise - Exercise name
 * @returns {Promise<Array>} Array of set objects
 */
export async function fetchHistory(exercise) {
  const encodedExercise = encodeURIComponent(exercise);
  const response = await fetchWithRetry(`/api/history/${encodedExercise}`);
  return response.sets || [];
}

/**
 * Save workout changes to backend.
 *
 * @param {Object} payload - Workout data
 * @param {Array} payload.unsaved_sets - New sets to add
 * @param {Array<string>} payload.deleted_ids - Datetime IDs to delete
 * @param {Array} payload.edited_sets - Edited sets
 * @returns {Promise<Object>} Save response with success and message
 */
export async function saveWorkout(payload) {
  const response = await fetchWithRetry('/api/save_workout', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  return response;
}

/**
 * Force reload data from the CSV file on Google Drive.
 *
 * @returns {Promise<Object>} Reload response with success and message
 */
export async function reloadData() {
  const response = await fetchWithRetry('/api/reload', {
    method: 'POST',
  });

  return response;
}
