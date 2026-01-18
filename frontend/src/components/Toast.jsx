import { useEffect } from 'react';

/**
 * Get background color for toast type.
 */
function getToastColor(type) {
  switch (type) {
    case 'success':
      return '#98971a'; // Gruvbox green
    case 'error':
      return '#cc241d'; // Gruvbox red
    case 'warning':
      return '#d79921'; // Gruvbox yellow
    default:
      return '#458588'; // Gruvbox blue
  }
}

/**
 * Toast component - notification message.
 */
function Toast({ message, type = 'success', onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 5000);

    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div
      className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[70] px-6 py-3 rounded shadow-lg cursor-pointer"
      style={{ backgroundColor: getToastColor(type), color: '#fff' }}
      onClick={onDismiss}
    >
      <p className="font-bold">{message}</p>
    </div>
  );
}

export default Toast;
