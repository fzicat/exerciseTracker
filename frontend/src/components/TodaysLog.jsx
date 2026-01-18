import { useState } from 'react';

/**
 * Format time in seconds to mm:ss.
 */
function formatTime(seconds) {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format datetime to HH:MM.
 */
function formatTimestamp(datetime) {
  if (!datetime) return '';
  const date = new Date(datetime);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Get today's date in YYYY-MM-DD format.
 */
function getTodayDate() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

/**
 * SetRow component with swipe-to-delete functionality.
 */
function SetRow({ set, isUnsaved, onEdit, onDelete }) {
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
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={() => !showDeleteConfirm && onEdit(datetime)}
    >
      <td className="py-2 px-3 text-sm">{weight || '-'}</td>
      <td className="py-2 px-3 text-sm">{reps || '-'}</td>
      <td className="py-2 px-3 text-sm">{time ? formatTime(parseInt(time)) : '-'}</td>
      <td className="py-2 px-3 text-sm">{distance || '-'}</td>
      <td className="py-2 px-3 text-sm">{rir || '-'}</td>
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
 * ExerciseGroup component.
 */
function ExerciseGroup({ exercise, sets, unsavedSetIds, onEdit, onDelete }) {
  // Determine which columns to show based on data
  const hasWeight = sets.some(s => s.Weight || s.weight);
  const hasReps = sets.some(s => s.Reps || s.reps);
  const hasTime = sets.some(s => s.Time || s.time);
  const hasDistance = sets.some(s => s.Distance || s.distance);
  const hasRir = sets.some(s => s.RIR || s.rir);

  return (
    <div className="mb-6">
      <h3 className="text-xl font-bold mb-2" style={{ color: 'var(--accent)' }}>
        {exercise}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2" style={{ borderColor: 'var(--accent)' }}>
              {hasWeight && <th className="py-2 px-3 text-left text-sm">Weight</th>}
              {hasReps && <th className="py-2 px-3 text-left text-sm">Reps</th>}
              {hasTime && <th className="py-2 px-3 text-left text-sm">Time</th>}
              {hasDistance && <th className="py-2 px-3 text-left text-sm">Dist</th>}
              {hasRir && <th className="py-2 px-3 text-left text-sm">RIR</th>}
              <th className="py-2 px-3 text-left text-sm">Time</th>
            </tr>
          </thead>
          <tbody>
            {sets.map((set, idx) => {
              const datetime = set.Datetime || set.datetime;
              const isUnsaved = unsavedSetIds.has(datetime);
              return (
                <SetRow
                  key={idx}
                  set={set}
                  isUnsaved={isUnsaved}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * TodaysLog component - displays all sets for today grouped by exercise.
 */
function TodaysLog({ allSets, unsavedSets, deletedIds, onEdit, onDelete, onSave }) {
  const today = getTodayDate();

  // Filter to today's sets
  const todaysSets = allSets.filter(set => {
    const datetime = set.Datetime || set.datetime;
    return datetime && datetime.startsWith(today);
  });

  // Group by exercise
  const groupedByExercise = {};
  todaysSets.forEach(set => {
    const exercise = set.Exercise || set.exercise;
    if (!groupedByExercise[exercise]) {
      groupedByExercise[exercise] = [];
    }
    groupedByExercise[exercise].push(set);
  });

  // Sort each group by datetime
  Object.keys(groupedByExercise).forEach(exercise => {
    groupedByExercise[exercise].sort((a, b) => {
      const aTime = a.Datetime || a.datetime;
      const bTime = b.Datetime || b.datetime;
      return aTime.localeCompare(bTime);
    });
  });

  // Sort exercises by first set datetime
  const sortedExercises = Object.keys(groupedByExercise).sort((a, b) => {
    const aFirstSet = groupedByExercise[a][0];
    const bFirstSet = groupedByExercise[b][0];
    const aTime = aFirstSet.Datetime || aFirstSet.datetime;
    const bTime = bFirstSet.Datetime || bFirstSet.datetime;
    return aTime.localeCompare(bTime);
  });

  // Create set of unsaved set IDs
  const unsavedSetIds = new Set(
    unsavedSets.map(s => s.datetime || s.Datetime)
  );

  const unsavedCount = unsavedSets.length + deletedIds.length;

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

      {/* Exercise Groups */}
      {sortedExercises.length === 0 ? (
        <div className="text-center mt-12" style={{ color: 'var(--gray)' }}>
          <p className="text-lg">No sets logged today.</p>
          <p className="mt-2">Tap + to start.</p>
        </div>
      ) : (
        sortedExercises.map(exercise => (
          <ExerciseGroup
            key={exercise}
            exercise={exercise}
            sets={groupedByExercise[exercise]}
            unsavedSetIds={unsavedSetIds}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))
      )}
    </div>
  );
}

export default TodaysLog;
