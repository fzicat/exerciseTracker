/**
 * SkeletonLoader component - shimmer animation for loading state.
 */
function SkeletonLoader() {
  return (
    <div className="animate-pulse">
      {/* Exercise Group Skeleton */}
      {[1, 2].map((groupIdx) => (
        <div key={groupIdx} className="mb-6">
          {/* Exercise Name */}
          <div
            className="h-6 w-32 rounded mb-3"
            style={{ backgroundColor: 'var(--surface)' }}
          ></div>

          {/* Table Skeleton */}
          <div className="space-y-2">
            {[1, 2, 3].map((rowIdx) => (
              <div key={rowIdx} className="flex gap-3">
                <div
                  className="h-8 flex-1 rounded"
                  style={{ backgroundColor: 'var(--surface)' }}
                ></div>
                <div
                  className="h-8 flex-1 rounded"
                  style={{ backgroundColor: 'var(--surface)' }}
                ></div>
                <div
                  className="h-8 flex-1 rounded"
                  style={{ backgroundColor: 'var(--surface)' }}
                ></div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default SkeletonLoader;
