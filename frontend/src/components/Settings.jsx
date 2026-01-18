/**
 * Settings component - theme toggle and other settings.
 */
function Settings({ currentTheme, onThemeChange }) {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Settings</h2>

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
