import { useState, useEffect } from 'react';

/**
 * Format time in seconds to mm:ss.
 */
function formatTime(seconds) {
  if (seconds == null) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format datetime to HH:MM.
 */
function formatTimestamp(datetime) {
  if (!datetime) return '';
  // Handle "2026-01-18 16:51:33" format by replacing space with T for parsing
  const normalizedDatetime = datetime.replace(' ', 'T');
  const date = new Date(normalizedDatetime);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Get today's date in YYYY-MM-DD format (local time).
 */
function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * SetRow component with swipe-to-delete functionality.
 */
function SetRow({ set, isUnsaved, onEdit, onDelete, showExercise, showWeight, showReps, showTime, showDistance, showRir }) {
  const [swipeX, setSwipeX] = useState(0);
  const [touchStart, setTouchStart] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleTouchStart = (e) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchMove = (e) => {
    if (!touchStart) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - touchStart;
    if (diff < 0) {
      setSwipeX(Math.max(diff, -100));
    }
  };

  const handleTouchEnd = () => {
    if (swipeX < -50) {
      setShowDeleteConfirm(true);
    }
    setSwipeX(0);
    setTouchStart(null);
  };

  const handleDelete = () => {
    const datetime = set.Datetime || set.datetime;
    onDelete(datetime);
    setShowDeleteConfirm(false);
  };

  const datetime = set.Datetime || set.datetime;
  const exercise = set.Exercise || set.exercise;
  const weight = set.Weight || set.weight;
  const reps = set.Reps || set.reps;
  const time = set.Time || set.time;
  const distance = set.Distance || set.distance;
  const rir = set.RIR || set.rir;

  return (
    <tr
      className={`swipeable border-b ${isUnsaved ? 'bg-yellow-900 bg-opacity-20' : ''}`}
      style={{
        borderColor: 'var(--gray)',
        transform: `translateX(${swipeX}px)`,
        transition: swipeX === 0 ? 'transform 0.2s' : 'none',
        position: 'relative',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={() => !showDeleteConfirm && onEdit(datetime)}
    >
      {showExercise && <td className="py-2 px-3 text-sm font-medium" style={{ color: 'var(--accent)' }}>{exercise}</td>}
      {showWeight && <td className="py-2 px-3 text-sm">{weight || '-'}</td>}
      {showReps && <td className="py-2 px-3 text-sm">{reps || '-'}</td>}
      {showTime && <td className="py-2 px-3 text-sm">{time ? formatTime(parseInt(time)) : '-'}</td>}
      {showDistance && <td className="py-2 px-3 text-sm">{distance || '-'}</td>}
      {showRir && <td className="py-2 px-3 text-sm">{rir || '-'}</td>}
      <td className="py-2 px-3 text-sm text-gray-400">{formatTimestamp(datetime)}</td>
      {showDeleteConfirm && (
        <td className="absolute right-0 top-0 h-full">
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDelete();
            }}
            className="h-full px-4 text-white font-bold"
            style={{ backgroundColor: '#cc241d' }}
          >
            Delete
          </button>
        </td>
      )}
    </tr>
  );
}

/**
 * TodaysLog component - displays all sets for today in a single table.
 */
function TodaysLog({ allSets, unsavedSets, deletedIds, onEdit, onDelete, onSave }) {
  const today = getTodayDate();
  const [showStopwatch, setShowStopwatch] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Timer effect for stopwatch
  useEffect(() => {
    if (!showStopwatch) return;
    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [showStopwatch]);

  // Filter to today's sets
  const todaysSets = allSets.filter(set => {
    const datetime = set.Datetime || set.datetime;
    return datetime && datetime.startsWith(today);
  });

  // Sort by datetime (chronological order)
  const sortedSets = [...todaysSets].sort((a, b) => {
    const aTime = a.Datetime || a.datetime;
    const bTime = b.Datetime || b.datetime;
    return aTime.localeCompare(bTime);
  });

  // Create set of unsaved set IDs
  const unsavedSetIds = new Set(
    unsavedSets.map(s => s.datetime || s.Datetime)
  );

  const unsavedCount = unsavedSets.length + deletedIds.length;

  // Determine which columns to show based on ALL sets
  const showExercise = true; // Always show exercise column
  const showWeight = sortedSets.some(s => s.Weight || s.weight);
  const showReps = sortedSets.some(s => s.Reps || s.reps);
  const showTime = sortedSets.some(s => s.Time || s.time);
  const showDistance = sortedSets.some(s => s.Distance || s.distance);
  const showRir = sortedSets.some(s => s.RIR || s.rir);

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">{today}</h2>
        {unsavedCount > 0 && (
          <button
            onClick={onSave}
            className="px-4 py-2 rounded font-bold relative"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--bg)' }}
          >
            Save Workout
            <span
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ backgroundColor: '#cc241d', color: '#fff' }}
            >
              {unsavedCount}
            </span>
          </button>
        )}
      </div>

      {/* Single Table with All Sets */}
      {sortedSets.length === 0 ? (
        <div className="text-center mt-12" style={{ color: 'var(--gray)' }}>
          <p className="text-lg">No sets logged today.</p>
          <p className="mt-2">Tap + to start.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2" style={{ borderColor: 'var(--accent)' }}>
                {showExercise && <th className="py-2 px-3 text-left text-sm">Exercise</th>}
                {showWeight && <th className="py-2 px-3 text-left text-sm">Weight</th>}
                {showReps && <th className="py-2 px-3 text-left text-sm">Reps</th>}
                {showTime && <th className="py-2 px-3 text-left text-sm">Time</th>}
                {showDistance && <th className="py-2 px-3 text-left text-sm">Dist</th>}
                {showRir && <th className="py-2 px-3 text-left text-sm">RIR</th>}
                <th className="py-2 px-3 text-left text-sm">Time</th>
              </tr>
            </thead>
            <tbody>
              {sortedSets.map((set, idx) => {
                const datetime = set.Datetime || set.datetime;
                const isUnsaved = unsavedSetIds.has(datetime);
                return (
                  <SetRow
                    key={idx}
                    set={set}
                    isUnsaved={isUnsaved}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    showExercise={showExercise}
                    showWeight={showWeight}
                    showReps={showReps}
                    showTime={showTime}
                    showDistance={showDistance}
                    showRir={showRir}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Stopwatch FAB */}
      <button
        onClick={() => setShowStopwatch(true)}
        className="fixed bottom-6 left-6 w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl shadow-lg z-40"
        style={{ backgroundColor: '#458588' }}
      >
        ⏱
      </button>

      {/* Stopwatch Modal */}
      {showStopwatch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div style={{ backgroundColor: 'var(--surface)' }} className="rounded-lg p-8 text-center">
            <div className="text-6xl font-mono mb-6" style={{ color: 'var(--fg)' }}>
              {formatTime(elapsedSeconds)}
            </div>
            <button
              onClick={() => setShowStopwatch(false)}
              className="px-6 py-2 rounded font-bold"
              style={{ backgroundColor: '#458588', color: '#fff' }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TodaysLog;
