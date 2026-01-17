/**
 * Exercise Tracker - Main Application
 * Mobile-first SPA for logging workout sets
 */

// ==========================================
// API Client
// ==========================================

const API_BASE = '/api';

const api = {
    // Exercises
    async getExercises() {
        const res = await fetch(`${API_BASE}/exercises`);
        if (!res.ok) throw new Error('Failed to fetch exercises');
        return res.json();
    },

    async getAllExercises() {
        const res = await fetch(`${API_BASE}/exercises/all`);
        if (!res.ok) throw new Error('Failed to fetch exercises');
        return res.json();
    },

    async createExercise(name, metricType) {
        const res = await fetch(`${API_BASE}/exercises`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, metric_type: metricType })
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.detail || 'Failed to create exercise');
        }
        return res.json();
    },

    async deleteExercise(id) {
        const res = await fetch(`${API_BASE}/exercises/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete exercise');
        return res.json();
    },

    async restoreExercise(id) {
        const res = await fetch(`${API_BASE}/exercises/${id}/restore`, { method: 'POST' });
        if (!res.ok) throw new Error('Failed to restore exercise');
        return res.json();
    },

    // Sets
    async getTodaySets(date = null) {
        const url = date ? `${API_BASE}/sets/today?target_date=${date}` : `${API_BASE}/sets/today`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch sets');
        return res.json();
    },

    async getExerciseHistory(exerciseId, limit = 10) {
        const res = await fetch(`${API_BASE}/sets/history/${exerciseId}?limit=${limit}`);
        if (!res.ok) throw new Error('Failed to fetch history');
        return res.json();
    },

    async getLastSet(exerciseId) {
        const res = await fetch(`${API_BASE}/sets/last/${exerciseId}`);
        if (!res.ok) return null;
        return res.json();
    },

    async getWorkoutDays(limit = 10) {
        const res = await fetch(`${API_BASE}/sets/workout-days?limit=${limit}`);
        if (!res.ok) throw new Error('Failed to fetch workout days');
        return res.json();
    },

    async createSet(setData) {
        const res = await fetch(`${API_BASE}/sets`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(setData)
        });
        if (!res.ok) throw new Error('Failed to create set');
        return res.json();
    },

    async updateSet(id, setData) {
        const res = await fetch(`${API_BASE}/sets/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(setData)
        });
        if (!res.ok) throw new Error('Failed to update set');
        return res.json();
    },

    async deleteSet(id) {
        const res = await fetch(`${API_BASE}/sets/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete set');
        return res.json();
    },

    async confirmSet(id) {
        const res = await fetch(`${API_BASE}/sets/${id}/confirm`, { method: 'POST' });
        if (!res.ok) throw new Error('Failed to confirm set');
        return res.json();
    },

    async repeatDay(sourceDate) {
        const res = await fetch(`${API_BASE}/sets/repeat-day?source_date=${sourceDate}`, {
            method: 'POST'
        });
        if (!res.ok) throw new Error('Failed to repeat day');
        return res.json();
    }
};

// ==========================================
// State Management
// ==========================================

const state = {
    currentView: 'todaysLog',
    exercises: [],
    todaySets: [],
    selectedExercise: null,
    effortType: 'rir',
    editingSetId: null
};

// ==========================================
// Utility Functions
// ==========================================

function formatDate(dateStr) {
    return dateStr; // Already in ISO format
}

function formatTime(seconds) {
    if (seconds == null) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function parseTimeInput(input) {
    if (!input) return null;
    if (input.includes(':')) {
        const [mins, secs] = input.split(':').map(Number);
        return mins * 60 + (secs || 0);
    }
    return parseInt(input, 10);
}

function getMetricLabel(type) {
    const labels = {
        weight_reps: 'Weight + Reps',
        time: 'Time',
        distance: 'Distance',
        time_distance: 'Time + Distance',
        weight_distance: 'Weight + Distance'
    };
    return labels[type] || type;
}

function groupSetsByExercise(sets) {
    const groups = new Map();
    for (const set of sets) {
        if (!groups.has(set.exercise_id)) {
            groups.set(set.exercise_id, {
                exercise_id: set.exercise_id,
                exercise_name: set.exercise_name,
                metric_type: set.metric_type,
                sets: []
            });
        }
        groups.get(set.exercise_id).sets.push(set);
    }
    return Array.from(groups.values());
}

// Simple fuzzy search
function fuzzyMatch(text, query) {
    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();

    // Direct substring match
    if (lowerText.includes(lowerQuery)) return true;

    // Simple fuzzy: all query chars appear in order
    let queryIndex = 0;
    for (const char of lowerText) {
        if (char === lowerQuery[queryIndex]) {
            queryIndex++;
            if (queryIndex === lowerQuery.length) return true;
        }
    }
    return false;
}

// ==========================================
// Toast Notifications
// ==========================================

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('hiding');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// Navigation
// ==========================================

function initNavigation() {
    const navToggle = document.getElementById('navToggle');
    const menu = document.getElementById('menu');
    const menuOverlay = document.getElementById('menuOverlay');
    const menuItems = document.querySelectorAll('.menu-item');

    function toggleMenu() {
        menu.classList.toggle('active');
        menuOverlay.classList.toggle('active');
    }

    navToggle.addEventListener('click', toggleMenu);
    menuOverlay.addEventListener('click', toggleMenu);

    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            switchView(view);
            toggleMenu();

            // Update active state
            menuItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
        });
    });

    // Handle browser back button
    window.addEventListener('popstate', () => {
        switchView('todaysLog');
    });
}

function switchView(view) {
    state.currentView = view;
    const navTitle = document.getElementById('navTitle');
    const fab = document.getElementById('fabAdd');

    // Hide all views
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');

    if (view === 'todaysLog') {
        document.getElementById('todaysLogView').style.display = 'block';
        navTitle.textContent = "Today's Log";
        fab.style.display = 'flex';
        loadTodaySets();
    } else if (view === 'exerciseLibrary') {
        document.getElementById('exerciseLibraryView').style.display = 'block';
        navTitle.textContent = 'Exercise Library';
        fab.style.display = 'none';
        loadExerciseLibrary();
    }

    // Push state for browser back
    history.pushState({ view }, '', `#${view}`);
}

// ==========================================
// Today's Log View
// ==========================================

async function loadTodaySets() {
    const container = document.getElementById('setsContainer');
    const emptyState = document.getElementById('emptyState');
    const dateHeader = document.getElementById('dateHeader');

    // Set today's date
    dateHeader.textContent = new Date().toISOString().split('T')[0];

    try {
        state.todaySets = await api.getTodaySets();

        if (state.todaySets.length === 0) {
            emptyState.style.display = 'block';
            container.innerHTML = '';
            return;
        }

        emptyState.style.display = 'none';
        renderSets(state.todaySets);
    } catch (error) {
        showToast('Failed to load sets', 'error');
        console.error(error);
    }
}

function renderSets(sets) {
    const container = document.getElementById('setsContainer');
    const groups = groupSetsByExercise(sets);

    container.innerHTML = groups.map(group => `
        <div class="exercise-group" data-exercise-id="${group.exercise_id}">
            <div class="exercise-group-header">
                <h3>${group.exercise_name}</h3>
                <button class="btn-icon history-btn-inline" data-exercise-id="${group.exercise_id}" title="View history">
                    📊
                </button>
            </div>
            ${group.sets.map(set => renderSetItem(set, group.metric_type)).join('')}
        </div>
    `).join('');

    // Add event listeners
    container.querySelectorAll('.history-btn-inline').forEach(btn => {
        btn.addEventListener('click', () => showHistory(parseInt(btn.dataset.exerciseId)));
    });

    container.querySelectorAll('.set-item').forEach(item => {
        initSetItem(item);
    });
}

function renderSetItem(set, metricType) {
    const isDraft = set.is_draft;
    const metrics = getSetMetrics(set, metricType);

    return `
        <div class="set-item ${isDraft ? 'draft' : ''}" data-set-id="${set.id}" data-metric-type="${metricType}">
            <div class="set-delete-bg">Delete</div>
            <div class="set-item-content">
                <div class="set-metrics">
                    ${metrics.map(m => `
                        <div class="set-metric">
                            <span class="set-metric-value" data-field="${m.field}">${m.value}</span>
                            <span class="set-metric-label">${m.label}</span>
                        </div>
                    `).join('')}
                    ${set.rir != null ? `
                        <div class="set-metric">
                            <span class="set-metric-value">${set.rir}</span>
                            <span class="set-metric-label">RIR</span>
                        </div>
                    ` : ''}
                    ${set.rpe != null ? `
                        <div class="set-metric">
                            <span class="set-metric-value">${set.rpe}</span>
                            <span class="set-metric-label">RPE</span>
                        </div>
                    ` : ''}
                </div>
                <div class="set-actions">
                    ${isDraft ? `
                        <span class="draft-badge">Draft</span>
                        <button class="btn btn-sm btn-confirm confirm-draft-btn">Log</button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

function getSetMetrics(set, metricType) {
    const metrics = [];

    switch (metricType) {
        case 'weight_reps':
            metrics.push({ field: 'weight', value: set.weight ?? '-', label: 'lbs' });
            metrics.push({ field: 'reps', value: set.reps ?? '-', label: 'reps' });
            break;
        case 'time':
            metrics.push({ field: 'time_sec', value: formatTime(set.time_sec), label: 'time' });
            break;
        case 'distance':
            metrics.push({ field: 'distance_m', value: set.distance_m ?? '-', label: 'm' });
            break;
        case 'time_distance':
            metrics.push({ field: 'time_sec', value: formatTime(set.time_sec), label: 'time' });
            metrics.push({ field: 'distance_m', value: set.distance_m ?? '-', label: 'm' });
            break;
        case 'weight_distance':
            metrics.push({ field: 'weight', value: set.weight ?? '-', label: 'lbs' });
            metrics.push({ field: 'distance_m', value: set.distance_m ?? '-', label: 'm' });
            break;
    }

    return metrics;
}

function initSetItem(item) {
    const setId = parseInt(item.dataset.setId);
    const isDraft = item.classList.contains('draft');
    let startX = 0;
    let currentX = 0;
    let isSwiping = false;

    // Confirm draft button
    const confirmBtn = item.querySelector('.confirm-draft-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            try {
                await api.confirmSet(setId);
                showToast('Set logged!', 'success');
                loadTodaySets();
            } catch (error) {
                showToast('Failed to confirm set', 'error');
            }
        });
    }

    // Swipe to delete
    const content = item.querySelector('.set-item-content');

    item.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        isSwiping = true;
    });

    item.addEventListener('touchmove', (e) => {
        if (!isSwiping) return;
        currentX = e.touches[0].clientX;
        const diff = startX - currentX;

        if (diff > 0) {
            const translateX = Math.min(diff, 80);
            content.style.transform = `translateX(-${translateX}px)`;
            if (diff > 40) {
                item.classList.add('swiped');
            }
        }
    });

    item.addEventListener('touchend', async () => {
        isSwiping = false;
        const diff = startX - currentX;

        if (diff > 60) {
            // Delete
            try {
                await api.deleteSet(setId);
                item.style.height = item.offsetHeight + 'px';
                item.style.overflow = 'hidden';
                item.style.transition = 'height 0.3s, opacity 0.3s';
                item.style.height = '0';
                item.style.opacity = '0';
                setTimeout(() => {
                    loadTodaySets();
                }, 300);
            } catch (error) {
                showToast('Failed to delete set', 'error');
                content.style.transform = '';
                item.classList.remove('swiped');
            }
        } else {
            content.style.transform = '';
            item.classList.remove('swiped');
        }
    });

    // Tap to edit (for non-draft sets)
    if (!isDraft) {
        item.addEventListener('click', (e) => {
            if (e.target.closest('.set-actions') || item.classList.contains('swiped')) return;
            enableInlineEdit(item, setId);
        });
    }
}

function enableInlineEdit(item, setId) {
    if (state.editingSetId === setId) return;

    // Cancel any existing edit
    if (state.editingSetId) {
        const prevItem = document.querySelector(`.set-item[data-set-id="${state.editingSetId}"]`);
        if (prevItem) cancelInlineEdit(prevItem);
    }

    state.editingSetId = setId;
    item.classList.add('editing');

    const metricType = item.dataset.metricType;
    const set = state.todaySets.find(s => s.id === setId);

    // Replace metric values with inputs
    item.querySelectorAll('.set-metric-value').forEach(span => {
        const field = span.dataset.field;
        if (!field) return;

        const input = document.createElement('input');
        input.type = field === 'time_sec' ? 'text' : 'number';
        input.className = 'inline-input';
        input.dataset.field = field;

        if (field === 'time_sec') {
            input.value = set.time_sec ? formatTime(set.time_sec) : '';
            input.placeholder = 'mm:ss';
        } else {
            input.value = set[field] ?? '';
        }

        span.replaceWith(input);
    });

    // Add save/cancel buttons
    const actions = item.querySelector('.set-actions');
    actions.innerHTML = `
        <button class="btn btn-sm btn-primary save-edit-btn">✓</button>
        <button class="btn btn-sm btn-ghost cancel-edit-btn">✕</button>
    `;

    actions.querySelector('.save-edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        saveInlineEdit(item, setId);
    });

    actions.querySelector('.cancel-edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        loadTodaySets();
    });

    // Focus first input
    const firstInput = item.querySelector('.inline-input');
    if (firstInput) firstInput.focus();
}

async function saveInlineEdit(item, setId) {
    const updates = {};

    item.querySelectorAll('.inline-input').forEach(input => {
        const field = input.dataset.field;
        let value = input.value;

        if (field === 'time_sec') {
            value = parseTimeInput(value);
        } else if (value) {
            value = parseInt(value, 10);
        }

        if (value !== null && value !== '' && !isNaN(value)) {
            updates[field] = value;
        }
    });

    try {
        await api.updateSet(setId, updates);

        // Show checkmark animation
        const actions = item.querySelector('.set-actions');
        actions.innerHTML = '<span class="checkmark-animation">✓</span>';

        setTimeout(() => {
            state.editingSetId = null;
            loadTodaySets();
        }, 500);
    } catch (error) {
        showToast('Failed to save changes', 'error');
    }
}

function cancelInlineEdit(item) {
    state.editingSetId = null;
    loadTodaySets();
}

// ==========================================
// Set Form
// ==========================================

function initSetForm() {
    const form = document.getElementById('setForm');
    const formContainer = document.getElementById('setFormContainer');
    const fab = document.getElementById('fabAdd');
    const closeBtn = document.getElementById('closeSetForm');
    const exerciseSearch = document.getElementById('exerciseSearch');
    const dropdown = document.getElementById('exerciseDropdown');
    const historyBtn = document.getElementById('historyBtn');
    const effortTabs = document.querySelectorAll('.effort-tab');

    // Show form
    fab.addEventListener('click', async () => {
        formContainer.style.display = 'block';
        fab.style.display = 'none';
        await loadExercises();
        exerciseSearch.focus();
    });

    // Close form
    closeBtn.addEventListener('click', () => {
        formContainer.style.display = 'none';
        fab.style.display = 'flex';
        resetForm();
    });

    // Exercise search
    exerciseSearch.addEventListener('input', () => {
        filterExercises(exerciseSearch.value);
    });

    exerciseSearch.addEventListener('focus', () => {
        dropdown.classList.add('active');
        filterExercises(exerciseSearch.value);
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.exercise-selector')) {
            dropdown.classList.remove('active');
        }
    });

    // History button
    historyBtn.addEventListener('click', () => {
        if (state.selectedExercise) {
            showHistory(state.selectedExercise.id);
        }
    });

    // Effort toggle
    effortTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            effortTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.effortType = tab.dataset.effort;
        });
    });

    // Form submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitSet();
    });
}

async function loadExercises() {
    try {
        state.exercises = await api.getExercises();
        filterExercises('');
    } catch (error) {
        showToast('Failed to load exercises', 'error');
    }
}

function filterExercises(query) {
    const dropdown = document.getElementById('exerciseDropdown');

    let filtered = state.exercises;
    if (query) {
        filtered = state.exercises.filter(e => fuzzyMatch(e.name, query));
    }

    let html = filtered.map(e => `
        <li data-id="${e.id}" data-name="${e.name}" data-type="${e.metric_type}">
            ${e.name}
            <span class="metric-badge">${getMetricLabel(e.metric_type)}</span>
        </li>
    `).join('');

    // Add "create new" option if no exact match
    if (query && !filtered.some(e => e.name.toLowerCase() === query.toLowerCase())) {
        html += `
            <li class="add-new" data-name="${query}">
                + Add "${query}" as new exercise
            </li>
        `;
    }

    if (!html) {
        html = '<li class="no-results">No exercises found</li>';
    }

    dropdown.innerHTML = html;

    // Add click handlers
    dropdown.querySelectorAll('li').forEach(item => {
        if (item.classList.contains('no-results')) return;

        item.addEventListener('click', () => {
            if (item.classList.contains('add-new')) {
                showAddExerciseInline(item.dataset.name);
            } else {
                selectExercise({
                    id: parseInt(item.dataset.id),
                    name: item.dataset.name,
                    metric_type: item.dataset.type
                });
            }
        });
    });
}

function selectExercise(exercise) {
    state.selectedExercise = exercise;

    const search = document.getElementById('exerciseSearch');
    const dropdown = document.getElementById('exerciseDropdown');
    const historyBtn = document.getElementById('historyBtn');
    const selectedId = document.getElementById('selectedExerciseId');
    const selectedType = document.getElementById('selectedMetricType');

    search.value = exercise.name;
    dropdown.classList.remove('active');
    historyBtn.style.display = 'flex';
    selectedId.value = exercise.id;
    selectedType.value = exercise.metric_type;

    // Update metric fields
    renderMetricFields(exercise.metric_type);

    // Load defaults from last set
    loadDefaultValues(exercise.id);
}

function renderMetricFields(metricType) {
    const container = document.getElementById('metricFields');

    const fields = {
        weight_reps: `
            <div class="form-group">
                <label for="weightInput">Weight (lbs)</label>
                <input type="number" id="weightInput" placeholder="0" min="0">
            </div>
            <div class="form-group">
                <label for="repsInput">Reps</label>
                <input type="number" id="repsInput" placeholder="0" min="1">
            </div>
        `,
        time: `
            <div class="form-group" style="grid-column: span 2">
                <label for="timeInput">Time (mm:ss)</label>
                <input type="text" id="timeInput" placeholder="0:00">
            </div>
        `,
        distance: `
            <div class="form-group" style="grid-column: span 2">
                <label for="distanceInput">Distance (m)</label>
                <input type="number" id="distanceInput" placeholder="0" min="0">
            </div>
        `,
        time_distance: `
            <div class="form-group">
                <label for="timeInput">Time (mm:ss)</label>
                <input type="text" id="timeInput" placeholder="0:00">
            </div>
            <div class="form-group">
                <label for="distanceInput">Distance (m)</label>
                <input type="number" id="distanceInput" placeholder="0" min="0">
            </div>
        `,
        weight_distance: `
            <div class="form-group">
                <label for="weightInput">Weight (lbs)</label>
                <input type="number" id="weightInput" placeholder="0" min="0">
            </div>
            <div class="form-group">
                <label for="distanceInput">Distance (m)</label>
                <input type="number" id="distanceInput" placeholder="0" min="0">
            </div>
        `
    };

    container.innerHTML = fields[metricType] || '';
}

async function loadDefaultValues(exerciseId) {
    try {
        const lastSet = await api.getLastSet(exerciseId);
        if (!lastSet) return;

        const weightInput = document.getElementById('weightInput');
        const repsInput = document.getElementById('repsInput');
        const timeInput = document.getElementById('timeInput');
        const distanceInput = document.getElementById('distanceInput');

        if (weightInput && lastSet.weight != null) weightInput.value = lastSet.weight;
        if (repsInput && lastSet.reps != null) repsInput.value = lastSet.reps;
        if (timeInput && lastSet.time_sec != null) timeInput.value = formatTime(lastSet.time_sec);
        if (distanceInput && lastSet.distance_m != null) distanceInput.value = lastSet.distance_m;
    } catch (error) {
        console.error('Failed to load defaults:', error);
    }
}

async function submitSet() {
    if (!state.selectedExercise) {
        showToast('Please select an exercise', 'error');
        return;
    }

    const setData = {
        exercise_id: state.selectedExercise.id,
        date: new Date().toISOString().split('T')[0]
    };

    // Collect metric values
    const weightInput = document.getElementById('weightInput');
    const repsInput = document.getElementById('repsInput');
    const timeInput = document.getElementById('timeInput');
    const distanceInput = document.getElementById('distanceInput');
    const effortInput = document.getElementById('effortValue');

    if (weightInput && weightInput.value) setData.weight = parseInt(weightInput.value);
    if (repsInput && repsInput.value) setData.reps = parseInt(repsInput.value);
    if (timeInput && timeInput.value) setData.time_sec = parseTimeInput(timeInput.value);
    if (distanceInput && distanceInput.value) setData.distance_m = parseInt(distanceInput.value);

    if (effortInput && effortInput.value) {
        if (state.effortType === 'rir') {
            setData.rir = parseInt(effortInput.value);
        } else {
            setData.rpe = parseFloat(effortInput.value);
        }
    }

    try {
        await api.createSet(setData);
        showToast('Set logged!', 'success');

        // Close form and refresh
        document.getElementById('setFormContainer').style.display = 'none';
        document.getElementById('fabAdd').style.display = 'flex';
        resetForm();
        loadTodaySets();
    } catch (error) {
        showToast('Failed to save set', 'error');
    }
}

function resetForm() {
    state.selectedExercise = null;
    document.getElementById('setForm').reset();
    document.getElementById('metricFields').innerHTML = '';
    document.getElementById('historyBtn').style.display = 'none';
    document.getElementById('selectedExerciseId').value = '';
    document.getElementById('selectedMetricType').value = '';
}

function showAddExerciseInline(name) {
    const dropdown = document.getElementById('exerciseDropdown');

    dropdown.innerHTML = `
        <li class="add-new-form">
            <div class="form-group" style="margin-bottom: 8px">
                <input type="text" id="inlineNewName" value="${name}" placeholder="Exercise name">
            </div>
            <div class="form-group" style="margin-bottom: 8px">
                <select id="inlineNewType">
                    <option value="weight_reps">Weight + Reps</option>
                    <option value="time">Time</option>
                    <option value="distance">Distance</option>
                    <option value="time_distance">Time + Distance</option>
                    <option value="weight_distance">Weight + Distance</option>
                </select>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="inlineAddBtn">Add Exercise</button>
        </li>
    `;

    document.getElementById('inlineAddBtn').addEventListener('click', async () => {
        const newName = document.getElementById('inlineNewName').value.trim();
        const newType = document.getElementById('inlineNewType').value;

        if (!newName) {
            showToast('Please enter a name', 'error');
            return;
        }

        try {
            const exercise = await api.createExercise(newName, newType);
            state.exercises.unshift(exercise);
            selectExercise(exercise);
            showToast('Exercise created!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

// ==========================================
// History Modal
// ==========================================

async function showHistory(exerciseId) {
    const overlay = document.getElementById('historyModalOverlay');
    const title = document.getElementById('historyModalTitle');
    const body = document.getElementById('historyModalBody');

    const exercise = state.exercises.find(e => e.id === exerciseId) ||
        state.todaySets.find(s => s.exercise_id === exerciseId);

    title.textContent = exercise ? `${exercise.exercise_name || exercise.name} History` : 'Exercise History';
    body.innerHTML = '<div class="skeleton-loader"></div><div class="skeleton-loader"></div><div class="skeleton-loader"></div>';

    overlay.classList.add('active');

    try {
        const history = await api.getExerciseHistory(exerciseId);

        if (history.length === 0) {
            body.innerHTML = '<p style="text-align: center; color: var(--fg4)">No history yet</p>';
            return;
        }

        const metricType = history[0].metric_type;
        const headers = getHistoryHeaders(metricType);

        body.innerHTML = `
            <table class="history-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        ${headers.map(h => `<th>${h}</th>`).join('')}
                        <th>Effort</th>
                    </tr>
                </thead>
                <tbody>
                    ${history.map(set => `
                        <tr>
                            <td>${set.date}</td>
                            ${getHistoryValues(set, metricType).map(v => `<td>${v}</td>`).join('')}
                            <td>${set.rir != null ? `${set.rir} RIR` : (set.rpe != null ? `${set.rpe} RPE` : '-')}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        body.innerHTML = '<p style="color: var(--danger)">Failed to load history</p>';
    }
}

function getHistoryHeaders(metricType) {
    switch (metricType) {
        case 'weight_reps': return ['Weight', 'Reps'];
        case 'time': return ['Time'];
        case 'distance': return ['Distance'];
        case 'time_distance': return ['Time', 'Distance'];
        case 'weight_distance': return ['Weight', 'Distance'];
        default: return [];
    }
}

function getHistoryValues(set, metricType) {
    switch (metricType) {
        case 'weight_reps': return [`${set.weight ?? '-'} lbs`, set.reps ?? '-'];
        case 'time': return [formatTime(set.time_sec)];
        case 'distance': return [`${set.distance_m ?? '-'} m`];
        case 'time_distance': return [formatTime(set.time_sec), `${set.distance_m ?? '-'} m`];
        case 'weight_distance': return [`${set.weight ?? '-'} lbs`, `${set.distance_m ?? '-'} m`];
        default: return [];
    }
}

function initHistoryModal() {
    const overlay = document.getElementById('historyModalOverlay');
    const closeBtn = document.getElementById('closeHistoryModal');

    closeBtn.addEventListener('click', () => overlay.classList.remove('active'));
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
}

// ==========================================
// Repeat Day Modal
// ==========================================

function initRepeatDayModal() {
    const btn = document.getElementById('repeatDayBtn');
    const overlay = document.getElementById('repeatDayModalOverlay');
    const closeBtn = document.getElementById('closeRepeatDayModal');
    const body = document.getElementById('repeatDayModalBody');

    btn.addEventListener('click', async () => {
        overlay.classList.add('active');
        body.innerHTML = '<div class="skeleton-loader"></div><div class="skeleton-loader"></div>';

        try {
            const days = await api.getWorkoutDays();

            if (days.length === 0) {
                body.innerHTML = '<p style="text-align: center; color: var(--fg4)">No previous workouts found</p>';
                return;
            }

            body.innerHTML = `
                <ul class="workout-days-list">
                    ${days.map(day => `
                        <li class="workout-day-item" data-date="${day}">
                            <span>${day}</span>
                            <span style="color: var(--fg4)">→</span>
                        </li>
                    `).join('')}
                </ul>
            `;

            body.querySelectorAll('.workout-day-item').forEach(item => {
                item.addEventListener('click', async () => {
                    const sourceDate = item.dataset.date;
                    try {
                        await api.repeatDay(sourceDate);
                        overlay.classList.remove('active');
                        showToast(`Loaded sets from ${sourceDate}`, 'success');
                        loadTodaySets();
                    } catch (error) {
                        showToast('Failed to repeat day', 'error');
                    }
                });
            });
        } catch (error) {
            body.innerHTML = '<p style="color: var(--danger)">Failed to load workout days</p>';
        }
    });

    closeBtn.addEventListener('click', () => overlay.classList.remove('active'));
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
}

// ==========================================
// Exercise Library
// ==========================================

async function loadExerciseLibrary() {
    const container = document.getElementById('exercisesList');
    container.innerHTML = '<div class="skeleton-loader"></div><div class="skeleton-loader"></div>';

    try {
        const exercises = await api.getAllExercises();

        container.innerHTML = exercises.map(e => `
            <div class="exercise-item ${e.is_deleted ? 'deleted' : ''}" data-id="${e.id}">
                <div class="exercise-info">
                    <span class="exercise-name">${e.name}</span>
                    <span class="exercise-type">${getMetricLabel(e.metric_type)}</span>
                </div>
                <div class="exercise-actions">
                    ${e.is_deleted ? `
                        <button class="btn btn-sm btn-secondary restore-btn">Restore</button>
                    ` : `
                        <button class="btn btn-sm btn-ghost delete-btn">Delete</button>
                    `}
                </div>
            </div>
        `).join('');

        // Add event listeners
        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const item = btn.closest('.exercise-item');
                const id = parseInt(item.dataset.id);
                try {
                    await api.deleteExercise(id);
                    loadExerciseLibrary();
                    showToast('Exercise deleted', 'success');
                } catch (error) {
                    showToast('Failed to delete exercise', 'error');
                }
            });
        });

        container.querySelectorAll('.restore-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const item = btn.closest('.exercise-item');
                const id = parseInt(item.dataset.id);
                try {
                    await api.restoreExercise(id);
                    loadExerciseLibrary();
                    showToast('Exercise restored', 'success');
                } catch (error) {
                    showToast('Failed to restore exercise', 'error');
                }
            });
        });
    } catch (error) {
        container.innerHTML = '<p style="color: var(--danger)">Failed to load exercises</p>';
    }
}

function initAddExerciseForm() {
    const form = document.getElementById('addExerciseForm');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nameInput = document.getElementById('newExerciseName');
        const typeSelect = document.getElementById('newExerciseType');

        const name = nameInput.value.trim();
        const type = typeSelect.value;

        if (!name) {
            showToast('Please enter an exercise name', 'error');
            return;
        }

        try {
            await api.createExercise(name, type);
            nameInput.value = '';
            loadExerciseLibrary();
            showToast('Exercise added!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

// ==========================================
// Initialize App
// ==========================================

function init() {
    initNavigation();
    initSetForm();
    initHistoryModal();
    initRepeatDayModal();
    initAddExerciseForm();

    // Load initial view
    const hash = window.location.hash.slice(1);
    if (hash === 'exerciseLibrary') {
        switchView('exerciseLibrary');
    } else {
        switchView('todaysLog');
    }
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
