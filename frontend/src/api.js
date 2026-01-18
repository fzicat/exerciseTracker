/**
 * API client for backend communication.
 * Handles retries and error responses.
 */

const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

/**
 * Delay helper for retries.
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generic fetch wrapper with retry logic.
 */
async function fetchWithRetry(url, options = {}, retries = MAX_RETRIES) {
  try {
    const response = await fetch(url, options);

    // Handle HTTP errors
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
