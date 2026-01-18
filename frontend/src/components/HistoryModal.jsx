import { useState, useEffect } from 'react';
import { fetchHistory } from '../api';
import SkeletonLoader from './SkeletonLoader';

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
 * Format datetime to YYYY-MM-DD.
 */
function formatDate(datetime) {
  if (!datetime) return '';
  // Handle both "2026-01-18 16:51:33" and "2026-01-18T16:51:33.559Z" formats
  return datetime.split(/[T ]/)[0];
}

/**
 * HistoryModal component - displays last 10 sets for an exercise.
 */
function HistoryModal({ exercise, onClose }) {
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadHistory();
  }, [exercise]);

  /**
   * Load history from backend.
   */
  async function loadHistory() {
    setLoading(true);
    setError(null);

    try {
      const history = await fetchHistory(exercise);
      setSets(history);
    } catch (err) {
      console.error('Failed to load history:', err);
      setError('Failed to load history');
    } finally {
      setLoading(false);
    }
  }

  // Determine which columns to show
  const hasWeight = sets.some(s => s.Weight);
  const hasReps = sets.some(s => s.Reps);
  const hasTime = sets.some(s => s.Time);
  const hasDistance = sets.some(s => s.Distance);
  const hasRir = sets.some(s => s.RIR);

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg p-6 max-h-[80vh] overflow-y-auto"
        style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold" style={{ color: 'var(--accent)' }}>
            Last 10 Sets - {exercise}
          </h2>
          <button
            onClick={onClose}
            className="text-2xl font-bold leading-none"
            style={{ color: 'var(--gray)' }}
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <SkeletonLoader />
        ) : error ? (
          <div className="text-center py-8" style={{ color: '#cc241d' }}>
            {error}
          </div>
        ) : sets.length === 0 ? (
          <div className="text-center py-8" style={{ color: 'var(--gray)' }}>
            No history found for this exercise.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2" style={{ borderColor: 'var(--accent)' }}>
                  <th className="py-2 px-3 text-left text-sm">Date</th>
                  {hasWeight && <th className="py-2 px-3 text-left text-sm">Weight</th>}
                  {hasReps && <th className="py-2 px-3 text-left text-sm">Reps</th>}
                  {hasTime && <th className="py-2 px-3 text-left text-sm">Time</th>}
                  {hasDistance && <th className="py-2 px-3 text-left text-sm">Distance</th>}
                  {hasRir && <th className="py-2 px-3 text-left text-sm">RIR</th>}
                </tr>
              </thead>
              <tbody>
                {sets.map((set, idx) => (
                  <tr key={idx} className="border-b" style={{ borderColor: 'var(--gray)' }}>
                    <td className="py-2 px-3 text-sm">{formatDate(set.Datetime)}</td>
                    {hasWeight && <td className="py-2 px-3 text-sm">{set.Weight || '-'}</td>}
                    {hasReps && <td className="py-2 px-3 text-sm">{set.Reps || '-'}</td>}
                    {hasTime && <td className="py-2 px-3 text-sm">{set.Time ? formatTime(parseInt(set.Time)) : '-'}</td>}
                    {hasDistance && <td className="py-2 px-3 text-sm">{set.Distance || '-'}</td>}
                    {hasRir && <td className="py-2 px-3 text-sm">{set.RIR || '-'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoryModal;
