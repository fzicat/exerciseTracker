/**
 * HamburgerMenu component - navigation drawer.
 */
function HamburgerMenu({ currentView, onNavigate, isOpen, onToggle }) {
  return (
    <>
      {/* Hamburger Icon */}
      <button
        onClick={onToggle}
        className="fixed top-4 left-4 z-50 p-2 rounded"
        style={{ backgroundColor: 'var(--surface)' }}
        aria-label="Menu"
      >
        <div className="w-6 h-0.5 mb-1.5" style={{ backgroundColor: 'var(--fg)' }}></div>
        <div className="w-6 h-0.5 mb-1.5" style={{ backgroundColor: 'var(--fg)' }}></div>
        <div className="w-6 h-0.5" style={{ backgroundColor: 'var(--fg)' }}></div>
      </button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onToggle}
        ></div>
      )}

      {/* Drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-64 z-40 shadow-lg transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ backgroundColor: 'var(--surface)', color: 'var(--fg)' }}
      >
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--accent)' }}>
            Exercise Logger
          </h2>

          {/* Menu Items */}
          <nav>
            <button
              onClick={() => onNavigate('log')}
              className={`w-full text-left px-4 py-3 rounded mb-2 font-bold ${
                currentView === 'log' ? 'ring-2' : ''
              }`}
              style={{
                backgroundColor: currentView === 'log' ? 'var(--accent)' : 'transparent',
                color: currentView === 'log' ? 'var(--bg)' : 'var(--fg)',
                ringColor: 'var(--accent)',
              }}
            >
              Today's Log
            </button>

            <button
              onClick={() => onNavigate('settings')}
              className={`w-full text-left px-4 py-3 rounded font-bold ${
                currentView === 'settings' ? 'ring-2' : ''
              }`}
              style={{
                backgroundColor: currentView === 'settings' ? 'var(--accent)' : 'transparent',
                color: currentView === 'settings' ? 'var(--bg)' : 'var(--fg)',
                ringColor: 'var(--accent)',
              }}
            >
              Settings
            </button>
          </nav>
        </div>
      </div>
    </>
  );
}

export default HamburgerMenu;
