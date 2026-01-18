import { useState, useEffect } from 'react';
import { fetchSets, reloadData } from './api';
import {
  getTheme,
  setTheme as saveTheme,
  getUnsavedSets,
  setUnsavedSets as saveUnsavedSets,
  getDeletedIds,
  setDeletedIds as saveDeletedIds,
  clearUnsavedSets,
  clearDeletedIds,
  getCsvCache,
  setCsvCache,
  clearCsvCache,
} from './storage';
import { saveWorkout } from './api';
import { useAuth } from './hooks/useAuth';
import HamburgerMenu from './components/HamburgerMenu';
import TodaysLog from './components/TodaysLog';
import Settings from './components/Settings';
import LogSetForm from './components/LogSetForm';
import Toast from './components/Toast';
import LoginScreen from './components/LoginScreen';

function App() {
  // Auth state
  const {
    isAuthenticated,
    user,
    loading: authLoading,
    logout,
    initializeGoogleSignIn,
  } = useAuth();

  // State
  const [theme, setThemeState] = useState('dark');
  const [allSets, setAllSets] = useState([]);
  const [unsavedSets, setUnsavedSetsState] = useState([]);
  const [deletedIds, setDeletedIdsState] = useState([]);
  const [currentView, setCurrentView] = useState('log');
  const [showLogForm, setShowLogForm] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Load theme on mount
  useEffect(() => {
    loadTheme();
  }, []);

  // Load data when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  // Apply theme to DOM
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  /**
   * Load theme from localStorage.
   */
  function loadTheme() {
    const savedTheme = getTheme();
    setThemeState(savedTheme);
  }

  /**
   * Load and merge data from backend and localStorage.
   */
  async function loadData() {
    setLoading(true);

    try {
      // Fetch CSV data from backend
      const csvData = await fetchSets();

      // Cache CSV data
      setCsvCache(csvData);

      // Load unsaved sets and deleted IDs from localStorage
      const localUnsavedSets = getUnsavedSets();
      const localDeletedIds = getDeletedIds();

      // Update state
      setUnsavedSetsState(localUnsavedSets);
      setDeletedIdsState(localDeletedIds);

      // Merge: allSets = csvData + unsavedSets (filter out deletedIds)
      const deletedSet = new Set(localDeletedIds);
      const merged = [
        ...csvData.filter(set => !deletedSet.has(set.Datetime)),
        ...localUnsavedSets,
      ];

      setAllSets(merged);
    } catch (error) {
      console.error('Failed to load data from backend:', error);

      // Fallback: Load from cache
      const cached = getCsvCache();
      if (cached) {
        const localUnsavedSets = getUnsavedSets();
        const localDeletedIds = getDeletedIds();

        setUnsavedSetsState(localUnsavedSets);
        setDeletedIdsState(localDeletedIds);

        const deletedSet = new Set(localDeletedIds);
        const merged = [
          ...cached.data.filter(set => !deletedSet.has(set.Datetime)),
          ...localUnsavedSets,
        ];

        setAllSets(merged);
        showToast('Offline mode: Using cached data', 'warning');
      } else {
        showToast('Failed to load data. Please check your connection.', 'error');
      }
    } finally {
      setLoading(false);
    }
  }

  /**
   * Handle theme change.
   */
  function handleThemeChange(newTheme) {
    setThemeState(newTheme);
    saveTheme(newTheme);
  }

  /**
   * Show toast notification.
   */
  function showToast(message, type = 'success') {
    setToast({ message, type });
  }

  /**
   * Add new set (unsaved).
   */
  function handleAddSet(newSet) {
    const updatedUnsavedSets = [...unsavedSets, newSet];
    setUnsavedSetsState(updatedUnsavedSets);
    saveUnsavedSets(updatedUnsavedSets);

    // Add to allSets for immediate display
    setAllSets([...allSets, newSet]);

    setShowLogForm(false);
    showToast('Set logged', 'success');
  }

  /**
   * Edit set.
   */
  function handleEditSet(datetime) {
    // Find the set to edit
    const setToEdit = allSets.find(s => s.Datetime === datetime || s.datetime === datetime);

    if (setToEdit) {
      setEditingSet(setToEdit);
      setShowLogForm(true);
    }
  }

  /**
   * Update existing set (converts saved set to unsaved).
   */
  function handleUpdateSet(updatedSet) {
    // Check if this was originally a saved set
    const wasSaved = !unsavedSets.find(
      s => (s.datetime || s.Datetime) === (editingSet.datetime || editingSet.Datetime)
    );

    if (wasSaved) {
      // Mark original as deleted
      const originalDatetime = editingSet.Datetime || editingSet.datetime;
      const updatedDeletedIds = [...deletedIds, originalDatetime];
      setDeletedIdsState(updatedDeletedIds);
      saveDeletedIds(updatedDeletedIds);
    } else {
      // Remove from unsaved sets
      const updatedUnsavedSets = unsavedSets.filter(
        s => (s.datetime || s.Datetime) !== (editingSet.datetime || editingSet.Datetime)
      );
      setUnsavedSetsState(updatedUnsavedSets);
      saveUnsavedSets(updatedUnsavedSets);
    }

    // Add updated set to unsaved
    const updatedUnsavedSets = [...unsavedSets, updatedSet];
    setUnsavedSetsState(updatedUnsavedSets);
    saveUnsavedSets(updatedUnsavedSets);

    // Update allSets
    const updatedAllSets = allSets.map(s =>
      (s.Datetime || s.datetime) === (editingSet.Datetime || editingSet.datetime)
        ? updatedSet
        : s
    );
    setAllSets(updatedAllSets);

    setEditingSet(null);
    setShowLogForm(false);
    showToast('Set updated', 'success');
  }

  /**
   * Delete set.
   */
  function handleDeleteSet(datetime) {
    // Check if it's an unsaved set
    const isUnsaved = unsavedSets.find(s => (s.datetime || s.Datetime) === datetime);

    if (isUnsaved) {
      // Remove from unsaved sets immediately
      const updatedUnsavedSets = unsavedSets.filter(s => (s.datetime || s.Datetime) !== datetime);
      setUnsavedSetsState(updatedUnsavedSets);
      saveUnsavedSets(updatedUnsavedSets);

      // Remove from allSets
      setAllSets(allSets.filter(s => (s.Datetime || s.datetime) !== datetime));
    } else {
      // Mark saved set as deleted
      const updatedDeletedIds = [...deletedIds, datetime];
      setDeletedIdsState(updatedDeletedIds);
      saveDeletedIds(updatedDeletedIds);

      // Remove from allSets
      setAllSets(allSets.filter(s => (s.Datetime || s.datetime) !== datetime));
    }

    showToast('Set deleted', 'success');
  }

  /**
   * Save workout to backend.
   */
  async function handleSaveWorkout() {
    if (unsavedSets.length === 0 && deletedIds.length === 0) {
      showToast('No changes to save', 'warning');
      return;
    }

    try {
      const payload = {
        unsaved_sets: unsavedSets,
        deleted_ids: deletedIds,
        edited_sets: [],
      };

      const response = await saveWorkout(payload);

      // Clear unsaved state
      clearUnsavedSets();
      clearDeletedIds();
      setUnsavedSetsState([]);
      setDeletedIdsState([]);

      // Reload data from backend
      await loadData();

      showToast(response.message || 'Workout saved!', 'success');
    } catch (error) {
      console.error('Failed to save workout:', error);
      showToast('Save failed - data kept locally. Retry when online.', 'error');
    }
  }

  /**
   * Force reload data from backend CSV.
   */
  async function handleReloadData() {
    try {
      // Call backend to reload from Google Drive
      await reloadData();

      // Clear local cache
      clearCsvCache();

      // Reload data into app
      await loadData();

      showToast('Data reloaded successfully', 'success');
    } catch (error) {
      console.error('Failed to reload data:', error);
      showToast('Failed to reload data', 'error');
    }
  }

  /**
   * Open FAB to add new set.
   */
  function handleOpenLogForm() {
    setEditingSet(null);
    setShowLogForm(true);
  }

  /**
   * Close log form.
   */
  function handleCloseLogForm() {
    setShowLogForm(false);
    setEditingSet(null);
  }

  // Show loading spinner during auth check
  if (authLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
      >
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto mb-4"
            style={{ borderColor: 'var(--gray)', borderTopColor: 'var(--accent)' }}
          ></div>
          <p style={{ color: 'var(--gray)' }}>Loading...</p>
        </div>
      </div>
    );
  }

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return <LoginScreen onInitializeGoogleSignIn={initializeGoogleSignIn} />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}>
      {/* Hamburger Menu */}
      <HamburgerMenu
        currentView={currentView}
        onNavigate={(view) => {
          setCurrentView(view);
          setIsMenuOpen(false);
        }}
        isOpen={isMenuOpen}
        onToggle={() => setIsMenuOpen(!isMenuOpen)}
      />

      {/* Main Content */}
      <div className="pt-16 pb-24 px-4">
        {loading ? (
          <div className="text-center mt-8">Loading...</div>
        ) : (
          <>
            {currentView === 'log' && (
              <TodaysLog
                allSets={allSets}
                unsavedSets={unsavedSets}
                deletedIds={deletedIds}
                onEdit={handleEditSet}
                onDelete={handleDeleteSet}
                onSave={handleSaveWorkout}
              />
            )}

            {currentView === 'settings' && (
              <Settings
                currentTheme={theme}
                onThemeChange={handleThemeChange}
                user={user}
                onLogout={logout}
                onReloadData={handleReloadData}
              />
            )}
          </>
        )}
      </div>

      {/* Floating Action Button */}
      {currentView === 'log' && !showLogForm && (
        <button
          onClick={handleOpenLogForm}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center shadow-lg z-50"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--bg)' }}
          aria-label="Add set"
        >
          <span className="text-3xl font-bold leading-none">+</span>
          {unsavedSets.length > 0 && (
            <span
              className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ backgroundColor: '#cc241d', color: '#fff' }}
            >
              {unsavedSets.length}
            </span>
          )}
        </button>
      )}

      {/* Log Set Form (Modal) */}
      {showLogForm && (
        <LogSetForm
          allSets={allSets}
          editingSet={editingSet}
          onSubmit={editingSet ? handleUpdateSet : handleAddSet}
          onCancel={handleCloseLogForm}
        />
      )}

      {/* Toast Notification */}
      {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
    </div>
  );
}

export default App;
