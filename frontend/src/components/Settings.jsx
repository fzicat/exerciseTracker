import { useState } from 'react';

/**
 * Settings component - theme toggle, user info, and logout.
 */
function Settings({ currentTheme, onThemeChange, user, onLogout, onReloadData }) {
  const [isReloading, setIsReloading] = useState(false);

  async function handleReload() {
    setIsReloading(true);
    try {
      await onReloadData();
    } finally {
      setIsReloading(false);
    }
  }
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Settings</h2>

      {/* User Info */}
      {user && (
        <div className="mb-6">
          <h3 className="text-lg font-bold mb-3">Account</h3>
          <div
            className="p-4 rounded flex items-center gap-4"
            style={{ backgroundColor: 'var(--surface)' }}
          >
            {/* Profile Picture */}
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="w-12 h-12 rounded-full"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--bg)' }}
              >
                {user.name?.[0] || user.email?.[0] || '?'}
              </div>
            )}

            {/* Name and Email */}
            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{user.name || 'User'}</p>
              <p
                className="text-sm truncate"
                style={{ color: 'var(--gray)' }}
              >
                {user.email}
              </p>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={onLogout}
            className="w-full mt-3 px-4 py-3 rounded font-bold transition-all"
            style={{
              backgroundColor: 'var(--surface)',
              color: '#fb4934',
              border: '1px solid #fb4934',
            }}
          >
            Sign Out
          </button>
        </div>
      )}

      {/* Theme Toggle */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3">Theme</h3>
        <div className="flex gap-3">
          <button
            onClick={() => onThemeChange('dark')}
            className={`flex-1 px-4 py-3 rounded font-bold transition-all ${
              currentTheme === 'dark' ? 'ring-2' : ''
            }`}
            style={{
              backgroundColor: currentTheme === 'dark' ? 'var(--accent)' : 'var(--surface)',
              color: currentTheme === 'dark' ? 'var(--bg)' : 'var(--fg)',
              ringColor: 'var(--accent)',
            }}
          >
            Dark
          </button>
          <button
            onClick={() => onThemeChange('light')}
            className={`flex-1 px-4 py-3 rounded font-bold transition-all ${
              currentTheme === 'light' ? 'ring-2' : ''
            }`}
            style={{
              backgroundColor: currentTheme === 'light' ? 'var(--accent)' : 'var(--surface)',
              color: currentTheme === 'light' ? 'var(--bg)' : 'var(--fg)',
              ringColor: 'var(--accent)',
            }}
          >
            Light
          </button>
        </div>
      </div>

      {/* Data */}
      <div className="mb-6">
        <h3 className="text-lg font-bold mb-3">Data</h3>
        <button
          onClick={handleReload}
          disabled={isReloading}
          className="w-full px-4 py-3 rounded font-bold transition-all disabled:opacity-50"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--fg)',
          }}
        >
          {isReloading ? 'Reloading...' : 'Reload Data from CSV'}
        </button>
        <p className="mt-2 text-sm" style={{ color: 'var(--gray)' }}>
          Force a fresh reload of exercise data from Google Drive.
        </p>
      </div>

      {/* App Info */}
      <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--gray)' }}>
        <h3 className="text-lg font-bold mb-2">About</h3>
        <p style={{ color: 'var(--gray)' }}>
          Exercise Logger v1.0
        </p>
        <p className="mt-2 text-sm" style={{ color: 'var(--gray)' }}>
          A simple, fast exercise tracking app with offline support.
        </p>
      </div>
    </div>
  );
}

export default Settings;
