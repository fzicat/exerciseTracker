import { useState, useEffect } from 'react';
import { fetchExercises } from '../api';
import HistoryModal from './HistoryModal';

/**
 * Parse time input to seconds.
 * Accepts "90" (raw seconds) or "01:30" (mm:ss).
 */
function parseTimeInput(input) {
  if (!input) return null;

  const trimmed = input.trim();

  // Check for mm:ss format
  const mmssRegex = /^(\d+):(\d{2})$/;
  const match = trimmed.match(mmssRegex);

  if (match) {
    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    return minutes * 60 + seconds;
  }

  // Check for raw seconds
  const secondsRegex = /^\d+$/;
  if (secondsRegex.test(trimmed)) {
    return parseInt(trimmed, 10);
  }

  return null;
}

/**
 * Format seconds to mm:ss for display.
 */
function formatSecondsToMMSS(seconds) {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format date to local datetime string: YYYY-MM-DD HH:MM:SS
 */
function formatLocalDateTime(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * LogSetForm component - modal form for logging/editing sets.
 */
function LogSetForm({ allSets, editingSet, onSubmit, onCancel }) {
  const [exerciseInput, setExerciseInput] = useState('');
  const [selectedExercise, setSelectedExercise] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [exerciseOptions, setExerciseOptions] = useState([]);
  const [filteredExercises, setFilteredExercises] = useState([]);

  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [timeInput, setTimeInput] = useState('');
  const [distance, setDistance] = useState('');
  const [rir, setRir] = useState('');

  const [showHistory, setShowHistory] = useState(false);
  const [errors, setErrors] = useState({});

  // Load exercise options on mount
  useEffect(() => {
    loadExercises();
  }, []);

  // Pre-fill form if editing
  useEffect(() => {
    if (editingSet) {
      const exercise = editingSet.Exercise || editingSet.exercise;
      setExerciseInput(exercise);
      setSelectedExercise(exercise);

      setWeight(editingSet.Weight || editingSet.weight || '');
      setReps(editingSet.Reps || editingSet.reps || '');

      const timeValue = editingSet.Time || editingSet.time;
      setTimeInput(timeValue ? formatSecondsToMMSS(parseInt(timeValue)) : '');

      setDistance(editingSet.Distance || editingSet.distance || '');
      setRir(editingSet.RIR || editingSet.rir || '');
    }
  }, [editingSet]);

  // Pre-fill from last today's set when adding new set (not editing)
  useEffect(() => {
    if (!editingSet) {
      const lastSet = findLastTodaySet();
      if (lastSet) {
        const exercise = lastSet.Exercise || lastSet.exercise;
        if (exercise) {
          setExerciseInput(exercise);
          setSelectedExercise(exercise);
        }
        if (lastSet.Weight || lastSet.weight) {
          setWeight(lastSet.Weight || lastSet.weight);
        }
        if (lastSet.Reps || lastSet.reps) {
          setReps(lastSet.Reps || lastSet.reps);
        }
        if (lastSet.Time || lastSet.time) {
          const timeValue = parseInt(lastSet.Time || lastSet.time);
          setTimeInput(formatSecondsToMMSS(timeValue));
        }
        if (lastSet.Distance || lastSet.distance) {
          setDistance(lastSet.Distance || lastSet.distance);
        }
        // RIR intentionally not pre-filled
      }
    }
  }, []); // Run once on mount

  // Update filtered exercises when input changes
  useEffect(() => {
    if (exerciseInput) {
      const filtered = exerciseOptions.filter(ex =>
        ex.toLowerCase().includes(exerciseInput.toLowerCase())
      );
      setFilteredExercises(filtered);
    } else {
      setFilteredExercises(exerciseOptions);
    }
  }, [exerciseInput, exerciseOptions]);

  /**
   * Load exercise list from backend.
   */
  async function loadExercises() {
    try {
      const exercises = await fetchExercises();
      setExerciseOptions(exercises);
      setFilteredExercises(exercises);
    } catch (error) {
      console.error('Failed to load exercises:', error);
    }
  }

  /**
   * Handle exercise selection from dropdown.
   */
  function handleSelectExercise(exercise) {
    setExerciseInput(exercise);
    setSelectedExercise(exercise);
    setShowDropdown(false);

    // Pre-fill fields based on last set for this exercise
    const lastSet = findLastSetForExercise(exercise);
    if (lastSet) {
      // Pre-fill weight, reps, time, distance (but not RIR)
      if (lastSet.Weight || lastSet.weight) {
        setWeight(lastSet.Weight || lastSet.weight);
      }
      if (lastSet.Reps || lastSet.reps) {
        setReps(lastSet.Reps || lastSet.reps);
      }
      if (lastSet.Time || lastSet.time) {
        const timeValue = parseInt(lastSet.Time || lastSet.time);
        setTimeInput(formatSecondsToMMSS(timeValue));
      }
      if (lastSet.Distance || lastSet.distance) {
        setDistance(lastSet.Distance || lastSet.distance);
      }
    }
  }

  /**
   * Find last set for a given exercise.
   */
  function findLastSetForExercise(exercise) {
    const exerciseSets = allSets.filter(set => {
      const setExercise = set.Exercise || set.exercise;
      return setExercise && setExercise.toLowerCase() === exercise.toLowerCase();
    });

    if (exerciseSets.length === 0) return null;

    // Sort by datetime descending
    exerciseSets.sort((a, b) => {
      const aTime = a.Datetime || a.datetime;
      const bTime = b.Datetime || b.datetime;
      return bTime.localeCompare(aTime);
    });

    return exerciseSets[0];
  }

  /**
   * Find the last set entered today.
   */
  function findLastTodaySet() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todaysSets = allSets.filter(set => {
      const datetime = set.Datetime || set.datetime;
      return datetime && datetime.startsWith(today);
    });

    if (todaysSets.length === 0) return null;

    // Sort by datetime descending to get the most recent
    todaysSets.sort((a, b) => {
      const aTime = a.Datetime || a.datetime;
      const bTime = b.Datetime || b.datetime;
      return bTime.localeCompare(aTime);
    });

    return todaysSets[0];
  }

  /**
   * Validate form.
   */
  function validate() {
    const newErrors = {};

    // Exercise required
    if (!exerciseInput.trim()) {
      newErrors.exercise = 'Exercise name is required';
    }

    // At least one metric required
    const hasWeight = weight && parseInt(weight) > 0;
    const hasReps = reps && parseInt(reps) > 0;
    const hasTime = timeInput && parseTimeInput(timeInput);
    const hasDistance = distance && parseFloat(distance) > 0;

    if (!hasWeight && !hasReps && !hasTime && !hasDistance) {
      newErrors.metrics = 'At least one metric (weight, reps, time, or distance) is required';
    }

    // Validate time format
    if (timeInput && !parseTimeInput(timeInput)) {
      newErrors.time = 'Invalid time format. Use mm:ss or raw seconds (e.g., 01:30 or 90)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  /**
   * Handle form submission.
   */
  function handleSubmit(e) {
    e.preventDefault();

    if (!validate()) return;

    const newSet = {
      datetime: editingSet ? (editingSet.Datetime || editingSet.datetime) : formatLocalDateTime(new Date()),
      exercise: exerciseInput.trim(),
      weight: weight ? parseInt(weight) : null,
      reps: reps ? parseInt(reps) : null,
      time: timeInput ? parseTimeInput(timeInput) : null,
      distance: distance ? parseFloat(distance) : null,
      rir: rir ? parseInt(rir) : null,
    };

    onSubmit(newSet);
  }

  return (
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        onClick={onCancel}
      >
        {/* Modal Content */}
        <div
          className="w-full max-w-md rounded-lg p-6"
          style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)' }}
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="text-2xl font-bold mb-4" style={{ color: 'var(--accent)' }}>
            {editingSet ? 'Edit Set' : 'Log Set'}
          </h2>

          <form onSubmit={handleSubmit}>
            {/* Exercise Autocomplete */}
            <div className="mb-4 relative">
              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <label className="block text-sm font-bold mb-1">Exercise</label>
                  <input
                    type="text"
                    value={exerciseInput}
                    onChange={(e) => {
                      setExerciseInput(e.target.value);
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    className="w-full px-3 py-2 rounded"
                    style={{
                      backgroundColor: 'var(--bg)',
                      color: 'var(--fg)',
                      border: `1px solid ${errors.exercise ? '#cc241d' : 'var(--gray)'}`,
                    }}
                    placeholder="Enter exercise name"
                  />
                  {errors.exercise && (
                    <p className="text-xs mt-1" style={{ color: '#cc241d' }}>
                      {errors.exercise}
                    </p>
                  )}
                </div>

                {/* Last 10 Button */}
                {selectedExercise && (
                  <button
                    type="button"
                    onClick={() => setShowHistory(true)}
                    className="px-3 py-2 rounded text-sm font-bold mt-6"
                    style={{ backgroundColor: 'var(--gray)', color: 'var(--bg)' }}
                  >
                    Last 10
                  </button>
                )}
              </div>

              {/* Dropdown */}
              {showDropdown && filteredExercises.length > 0 && (
                <div
                  className="absolute z-10 w-full mt-1 rounded shadow-lg max-h-48 overflow-y-auto"
                  style={{ backgroundColor: 'var(--bg)', border: '1px solid var(--gray)' }}
                >
                  {filteredExercises.map((ex, idx) => (
                    <div
                      key={idx}
                      onClick={() => handleSelectExercise(ex)}
                      className="px-3 py-2 cursor-pointer hover:bg-opacity-80"
                      style={{ backgroundColor: 'var(--surface)' }}
                    >
                      {ex}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-bold mb-1">Weight (lbs)</label>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full px-3 py-2 rounded"
                  style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--gray)' }}
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">Reps</label>
                <input
                  type="number"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                  className="w-full px-3 py-2 rounded"
                  style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--gray)' }}
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">Time (mm:ss)</label>
                <input
                  type="text"
                  value={timeInput}
                  onChange={(e) => setTimeInput(e.target.value)}
                  className="w-full px-3 py-2 rounded"
                  style={{
                    backgroundColor: 'var(--bg)',
                    color: 'var(--fg)',
                    border: `1px solid ${errors.time ? '#cc241d' : 'var(--gray)'}`,
                  }}
                  placeholder="01:30 or 90"
                />
                {errors.time && (
                  <p className="text-xs mt-1" style={{ color: '#cc241d' }}>
                    {errors.time}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">Distance</label>
                <input
                  type="number"
                  step="0.1"
                  value={distance}
                  onChange={(e) => setDistance(e.target.value)}
                  className="w-full px-3 py-2 rounded"
                  style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--gray)' }}
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-1">RIR</label>
                <input
                  type="number"
                  value={rir}
                  onChange={(e) => setRir(e.target.value)}
                  className="w-full px-3 py-2 rounded"
                  style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)', border: '1px solid var(--gray)' }}
                />
              </div>
            </div>

            {errors.metrics && (
              <p className="text-sm mb-4" style={{ color: '#cc241d' }}>
                {errors.metrics}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2 rounded font-bold"
                style={{ backgroundColor: 'var(--gray)', color: 'var(--bg)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 rounded font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--bg)' }}
              >
                {editingSet ? 'Update' : 'Log Set'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* History Modal */}
      {showHistory && (
        <HistoryModal exercise={selectedExercise} onClose={() => setShowHistory(false)} />
      )}
    </>
  );
}

export default LogSetForm;
