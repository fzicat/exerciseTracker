# Exercise Logger - Spec v2

A simple, mobile-first web app to log exercises set-by-set. Built for quick data entry at the gym with easy recall of recent performance.

---

## Core Purpose

> **Primary goal**: Help me remember what weight I used last week for each exercise.

- Log each **set** individually (not grouping sets together)
- Quick lookup of recent history per exercise
- Simple and fast—no coaching, planning, or analytics clutter

---

## Architecture Overview

### Tech Stack

| Layer    | Technology                              |
| -------- | --------------------------------------- |
| Frontend | React (Vite) - Single Page Application |
| Backend  | Python (FastAPI)                        |
| Database | **Google Drive CSV file**               |
| Auth     | Google Service Account (JSON key)       |
| Deploy   | Vercel (serverless)                     |

### Key Architectural Decisions

- **No SQLite**: Data stored in CSV file on Google Drive
- **In-memory data**: Python backend loads CSV at startup, keeps all data in memory
- **Batch saves**: User logs sets in memory during workout, clicks "Save Workout" to persist to CSV
- **localStorage backup**: Unsaved sets backed up to browser localStorage for refresh protection
- **Dynamic exercise discovery**: No exercise registry/metadata - exercises exist if they have data in CSV
- **Serverless-friendly**: Designed for Vercel's stateless function model

---

## Data Model

### CSV Structure

**File location**: Root of Google Drive shared folder
**Filename**: `exercise_log.csv`

**CSV Header**:
```
Datetime,Exercise,Weight,Reps,Time,Distance,RIR
```

**Field Definitions**:

| Field    | Type     | Description                                          | Notes                          |
| -------- | -------- | ---------------------------------------------------- | ------------------------------ |
| Datetime | datetime | ISO format: `YYYY-MM-DD HH:MM:SS`                    | When set was logged            |
| Exercise | string   | Exercise name (e.g., "Deadlift", "Plank")            | Case-sensitive                 |
| Weight   | integer  | Weight in lbs (0 valid for bodyweight)               | Empty for time/distance-only   |
| Reps     | integer  | Number of reps                                       | Empty for time/distance-only   |
| Time     | integer  | Duration in seconds                                  | Empty for weight/reps-only     |
| Distance | integer  | Distance in meters                                   | Empty if not applicable        |
| RIR      | integer  | Reps In Reserve (optional)                           | Optional, no hard limits       |

**Sparse data**: Not all fields required for every row. A plank set would have `Time` populated but `Weight`, `Reps`, `Distance` empty. A deadlift would have `Weight` and `Reps` but `Time` and `Distance` empty.

**Exercise discovery**: Unique exercise names extracted from CSV's `Exercise` column. No separate exercise metadata.

**No pre-seeding**: CSV starts empty (or with just headers). User creates exercises organically by logging sets.

---

## Data Flow

### Startup Sequence

1. **Backend startup**:
   - FastAPI loads on Vercel
   - Reads Google Drive CSV via service account
   - Parses CSV into list of dictionaries
   - Stores in global variable (in-memory)
   - Extracts unique exercise names for autocomplete

2. **Frontend load**:
   - React app initializes
   - Fetches data from backend (`GET /sets`)
   - Loads theme preference from localStorage
   - Checks localStorage for unsaved sets
   - Merges: CSV data + localStorage unsaved sets
   - Renders Today's Log

3. **On load failure**:
   - If Google Drive API fails, load from localStorage cache (last successful CSV load)
   - Show warning banner: "Using offline data - unable to sync with Drive"
   - User can still log sets (saved to localStorage only until Drive reconnects)

### During Workout

1. **User logs a set**:
   - Frontend validates input (client-side only)
   - Adds set to in-memory state (React state)
   - Saves to localStorage as backup
   - Set appears in Today's Log as "unsaved" (visual indicator)
   - FAB badge increments unsaved count

2. **User edits a set**:
   - Tap set to edit inline
   - If unsaved: edit in memory
   - If saved: edit in memory + mark as unsaved (badge increments)
   - Changes saved to localStorage

3. **User deletes a set**:
   - Swipe-to-delete gesture
   - If unsaved: remove from memory + localStorage immediately
   - If saved: mark for deletion in memory (badge decrements), actual removal on "Save Workout"

### Save Workout

1. **User clicks "Save Workout" button**:
   - Frontend sends all unsaved sets to backend (`POST /save_workout`)
   - Backend validates data
   - Reads current CSV from Google Drive
   - **Full rewrite**:
     - Remove rows marked for deletion
     - Append new rows
     - Write entire file back to Google Drive
   - On success:
     - Backend returns success
     - Frontend clears unsaved state
     - Clears localStorage unsaved backup
     - Updates FAB badge to 0
     - Shows success toast
   - On failure:
     - Keep unsaved sets in memory
     - Keep localStorage backup
     - Show error toast with retry button
     - User can continue working

### Page Refresh

1. **User refreshes browser**:
   - React app reinitializes
   - Fetches fresh CSV data from backend
   - Checks localStorage for unsaved sets
   - **Merge strategy**: CSV data + localStorage unsaved sets
   - Renders combined state
   - User can continue workout seamlessly

---

## Features

### 1. Log a Set

**UI Flow**:
1. Tap floating "+" button (bottom-right)
2. Log form appears (inline or modal)
3. Select exercise via fuzzy search dropdown
   - Shows all unique exercises from CSV
   - Sorted by MRU (most recently used) - all-time + current session
   - Simple substring match (case-insensitive)
   - If no match: user can type new exercise name (added on first log)
4. Input fields appear:
   - **Hybrid display**: Show all fields (Weight, Reps, Time, Distance, RIR) on first use
   - On subsequent logs of same exercise: show only fields that had values last time
   - Fields determined by looking at last set for that exercise in memory
5. Pre-filled defaults:
   - Weight, Reps, Time, Distance: values from most recent set of that exercise (includes unsaved)
   - RIR: empty
6. User enters values
7. Client-side validation:
   - Exercise name required
   - At least one metric (Weight, Reps, Time, or Distance) required
   - Time format: strict `mm:ss` or raw seconds (e.g., `90` or `01:30`)
   - Weight, Reps, Distance: integers only
8. Submit → set added to memory + localStorage
9. Set appears in Today's Log as unsaved
10. FAB badge increments

**"Last 10" History Button**:
- Button appears next to exercise name in log form
- Opens modal showing last 10 **saved sets** from CSV (unsaved sets excluded)
- Displays: Date, relevant metrics (Weight/Reps/Time/Distance), RIR
- Columns adapt based on exercise (hide empty columns)
- Scrollable
- Dismiss: tap outside or X button

**Add New Exercise**:
- No separate flow - just type new name in search
- Exercise created on first set submission
- All fields shown on first log, learns which fields to show next time

### 2. Today's Log View (Main Screen)

**Layout**:
- **Header**:
  - Hamburger menu icon (left)
  - Current date (ISO format: `2026-01-17`)
  - "Save Workout" button (right) with unsaved count badge
- **Content**:
  - All sets logged today (from CSV + unsaved in memory)
  - **Grouped by exercise** (frontend grouping)
  - **Order**: chronological by first set per exercise, oldest first
  - Within each group: sets ordered by datetime, oldest first
  - **Set display**: Table row format
    - `| Weight | Reps | Time | Dist | RIR | (14:23)`
    - Show only populated columns (hide empty ones)
    - Timestamp in HH:MM format
  - **Visual distinction**:
    - Saved sets: normal styling
    - Unsaved sets: subtle background tint or border indicator
- **Empty state**: "No sets logged today. Tap + to start."
- **Floating "+" button**: bottom-right corner, always visible

**Interaction**:
- **Tap set**: inline edit mode
  - Fields become editable
  - Explicit save button + checkmark on save
  - Saved sets edited become unsaved (add to save queue)
- **Swipe left**: delete gesture
  - Confirm button appears
  - Unsaved: immediate removal from memory
  - Saved: marks for deletion, removed on "Save Workout"

### 3. Settings

**Access**: Hamburger menu → Settings

**Layout**:
- Simple screen with settings list
- **Theme**: Button group toggle
  - `[Dark]` `[Light]`
  - Active theme: highlighted/selected state
  - Stored in localStorage
  - Applies immediately on change

**Themes**:
- **Gruvbox Dark** (default):
  - Background: `#282828`
  - Foreground: `#ebdbb2`
  - Accent: `#fe8019` (orange)
- **Gruvbox Light**:
  - Background: `#fbf1c7`
  - Foreground: `#3c3836`
  - Accent: `#d65d0e` (orange)

---

## Navigation

### Hamburger Menu
- **Style**: Slide-out drawer from left
- **Items**:
  - Today's Log (default view)
  - Settings
- **Behavior**:
  - Tap hamburger icon to open
  - Tap outside or X to close
  - Browser back button: returns to Today's Log

---

## API Endpoints

### Backend (FastAPI)

#### `GET /sets`
- **Description**: Return all sets from in-memory data
- **Query params** (optional):
  - `date` (YYYY-MM-DD): filter to specific date
- **Response**: Array of set objects
  ```json
  [
    {
      "datetime": "2026-01-17 14:23:05",
      "exercise": "Deadlift",
      "weight": 135,
      "reps": 5,
      "time": null,
      "distance": null,
      "rir": 2
    }
  ]
  ```

#### `GET /exercises`
- **Description**: List all unique exercise names
- **Sorting**: MRU (most recently used) - all-time + current session
- **Response**: Array of exercise names
  ```json
  ["Deadlift", "Bench Press", "Plank"]
  ```

#### `GET /history/{exercise}`
- **Description**: Last 10 saved sets for specific exercise
- **Response**: Array of set objects (sorted by datetime desc, limit 10)

#### `POST /save_workout`
- **Description**: Persist unsaved sets to CSV on Google Drive
- **Request body**:
  ```json
  {
    "unsaved_sets": [...],  // New sets to append
    "deleted_ids": [...],   // Datetimes of sets to delete
    "edited_sets": [...]    // Sets that were edited (treated as delete + add)
  }
  ```
- **Process**:
  1. Read current CSV from Google Drive
  2. Remove rows matching `deleted_ids` or edited sets
  3. Append `unsaved_sets` and `edited_sets`
  4. Write full CSV back to Drive
  5. Reload in-memory data
- **Response**: Success/error status

---

## UI/UX Guidelines

### Mobile Optimization

- **Target device**: Google Pixel 10 (1080x2424 resolution)
- **Viewport**: `<meta name="viewport" content="width=device-width, initial-scale=1">`
- **Touch targets**: Minimum 44x44px
- **Large tap areas**: Easy to hit with sweaty fingers
- **Minimal taps**: Log a set in < 5 taps
- **Single-page app**: No browser navigation, all views in same window

### Design Principles

- **Mobile-first**: Optimized for phone use at the gym
- **No clutter**: Only show what's needed for logging
- **Inline editing**: No separate edit screens
- **Clear state indicators**: Visual distinction between saved/unsaved sets
- **Batch operations**: Group saves to minimize API calls

### Loading States

- **Skeleton loaders**: Shimmer/pulse effect in shape of content (exercise groups, set rows)
- **Progressive loading**: Show cached localStorage data immediately, refresh from CSV in background

### Error Handling

- **Toast notifications**:
  - Position: Top of screen
  - Duration: 3-5 seconds auto-dismiss
  - User can tap to dismiss early
  - Types: success, error, warning
- **Specific errors**:
  - Google Drive API failure: "Unable to save - check connection. Data saved locally."
  - Validation errors: Inline below form fields
  - Network errors: Toast with retry button

### Gestures

- **Swipe-to-delete**: Horizontal swipe left on set row
- **No swipe-down**: Modals dismissed via tap outside or X button

---

## Input Specifications

### Exercise Name
- **Type**: String
- **Validation**: Required, any text
- **Case**: Preserved as entered
- **Autocomplete**: Fuzzy search, substring match (case-insensitive)

### Weight
- **Type**: Integer (whole lbs only)
- **Validation**: Non-negative integer
- **Special**: 0 is valid (bodyweight exercises)
- **Default**: Last logged weight for that exercise

### Reps
- **Type**: Integer
- **Validation**: Positive integer
- **Default**: Last logged reps for that exercise

### Time
- **Input format**: `mm:ss` (e.g., `01:30`) or raw seconds (e.g., `90`)
- **Validation**: Strict format enforcement
  - `90` → 90 seconds
  - `01:30` → 90 seconds
  - `1:30` → 90 seconds (allow single-digit minutes)
  - `1:5` → invalid (must be `01:05`)
- **Storage**: Integer (seconds)
- **Display**: `mm:ss` format
- **Supports**: Values over 59:59 (e.g., `90:00` = 90 minutes)

### Distance
- **Type**: Integer (meters)
- **Validation**: Positive integer
- **Display**: Show as "400m" etc.
- **Units**: Meters only (no conversion)

### RIR (Reps In Reserve)
- **Type**: Integer
- **Validation**: Any integer (no hard limits)
- **Optional**: Can be empty
- **No RPE**: RPE field removed entirely

---

## Google Drive Integration

### Authentication

- **Method**: Service Account
- **Setup**:
  1. Create Google Cloud project
  2. Enable Google Drive API
  3. Create service account
  4. Download JSON key file
  5. Share Drive folder with service account email
- **Deployment**:
  - Vercel environment variable: `GOOGLE_SERVICE_ACCOUNT`
  - Value: Full JSON key file as string
  - Backend reads from `os.environ['GOOGLE_SERVICE_ACCOUNT']`
  - Parses JSON and authenticates

### File Operations

**Read CSV**:
- On backend startup
- Use Google Drive API to download file by name
- Parse CSV into list of dicts
- Store in global variable

**Write CSV**:
- Full rewrite strategy (not append-only)
- Read current file
- Modify in memory (remove deleted rows, add new rows)
- Write entire file back
- Update in-memory global variable

**Caching**:
- Frontend caches last successful CSV load in localStorage
- Used as fallback on Drive API failure
- Timestamp included to show staleness

---

## State Management

### Backend State
- **In-memory data**: Global variable (list of dicts)
- **Lifetime**: Exists for duration of serverless function (Vercel cold starts = frequent reloads)
- **Thread safety**: Not needed (single-user app)

### Frontend State (React)
- **All sets**: Loaded from backend on mount
- **Unsaved sets**: Separate state array
- **Deleted IDs**: Array of datetimes marked for deletion
- **Edited sets**: Array of sets modified after saving

### localStorage
- **Keys**:
  - `theme`: "dark" | "light"
  - `unsaved_sets`: JSON array of unsaved set objects
  - `csv_cache`: Last successful CSV load (with timestamp)
- **Sync**: Update on every state change
- **Cleanup**: Clear unsaved sets on successful save

---

## Removed Features

The following features from the original spec have been removed:

- ❌ **Repeat Day**: No copying previous workouts
- ❌ **Exercise Library**: No separate exercise management screen
- ❌ **Soft-delete exercises**: Exercises exist if they have data
- ❌ **RPE toggle**: Only RIR available
- ❌ **Notes per set**: Removed from data model
- ❌ **Pre-seeded exercises**: Start with empty CSV
- ❌ **Draft sets**: All unsaved sets treated equally (no draft concept from Repeat Day)

---

## Edge Cases & Decisions

| Scenario                          | Decision                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Page refresh mid-workout          | Merge CSV data + localStorage unsaved sets                                                |
| Google Drive API failure on load  | Load from localStorage cache, show warning banner                                         |
| Google Drive API failure on save  | Keep unsaved in memory + localStorage, show error toast with retry                        |
| Delete exercise entirely          | Not supported - would need to manually delete all sets from CSV                           |
| Edit saved set                    | Marks as unsaved, added to save queue                                                     |
| Multiple unsaved edits to same set| Last edit wins                                                                            |
| Concurrent browser tabs           | Not supported - last tab to save wins (CSV overwrite)                                     |
| Empty exercise name               | Validation prevents submission                                                            |
| Exercise name case sensitivity    | Preserved as entered - "Deadlift" ≠ "deadlift" (separate exercises)                      |
| CSV corruption                    | Show error, load from localStorage cache if available                                     |
| Vercel cold start (data reload)   | Transparent to user - always loads fresh CSV                                              |
| localStorage quota exceeded       | Graceful degradation - skip unsaved backup, show warning                                  |
| Field learning (hybrid display)   | Infer from last set in memory - no persistent config                                      |
| MRU sorting with ties             | Alphabetical secondary sort                                                               |
| History modal with < 10 sets      | Show all available (don't pad with unsaved)                                               |
| Swipe-to-delete on unsaved set    | Remove immediately from memory                                                            |
| Swipe-to-delete on saved set      | Mark for deletion, remove on "Save Workout"                                               |
| Save workout with no unsaved sets | Button disabled or shows "All saved"                                                      |

---

## Future Improvements (v2+)

- Progress charts per exercise over time
- Calendar view of workout history
- Search/filter historical data
- Exercise categories/tags
- **Notes per set** (re-add to CSV)
- View/edit past dates (beyond today)
- **Repeat Day** feature (restore from previous implementation)
- Export data (CSV download)
- Data backup/restore
- Exercise name editing (merge/rename)
- Multi-device sync status indicator
- Offline mode with service worker
- PWA installation
- Unit conversion (kg/lbs, meters/feet)
- Advanced fuzzy search with typo tolerance

---

## Development Setup

### Prerequisites
- Node.js 18+ (for Vite + React)
- Python 3.10+ (for FastAPI)
- Google Cloud project with Drive API enabled
- Service account JSON key

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install fastapi uvicorn google-api-python-client
export GOOGLE_SERVICE_ACCOUNT='<json_content>'
uvicorn main:app --reload
```

### Frontend Setup
```bash
cd frontend
npm create vite@latest . -- --template react
npm install
npm run dev
```

### Environment Variables (Vercel)
- `GOOGLE_SERVICE_ACCOUNT`: Full JSON key file content

---

## Deployment

### Vercel Deployment
1. **Backend**: Deploy FastAPI as Vercel serverless function
   - `vercel.json` config for Python runtime
   - Set `GOOGLE_SERVICE_ACCOUNT` environment variable
2. **Frontend**: Deploy Vite React build
   - `npm run build` generates static assets
   - Served from Vercel CDN

### Google Drive Setup
1. Create folder for CSV file
2. Share folder with service account email
3. Ensure service account has read/write permissions

---

## Success Criteria

- ✅ Log a set in < 5 taps
- ✅ Pre-filled defaults from last set
- ✅ View last 10 sets in < 2 taps
- ✅ Edit/delete sets inline
- ✅ Unsaved sets survive page refresh
- ✅ Works offline with localStorage cache
- ✅ Clear visual distinction between saved/unsaved
- ✅ Graceful error handling on Drive API failures
- ✅ Fast load times with skeleton loaders
- ✅ Theme toggle (Gruvbox Dark/Light)
- ✅ Mobile-optimized for Pixel 10

---

## Non-Goals

- ❌ Workout planning / programming
- ❌ Personal coaching / AI suggestions
- ❌ Social features
- ❌ Progress photos
- ❌ Meal tracking
- ❌ Multi-user support
- ❌ Real-time sync across devices (eventual consistency acceptable)
- ❌ Complex analytics dashboard

---

## File Structure

```
exerciseTracker/
├── backend/
│   ├── main.py           # FastAPI app
│   ├── drive_client.py   # Google Drive API wrapper
│   ├── models.py         # Data models
│   ├── requirements.txt
│   └── vercel.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TodaysLog.jsx
│   │   │   ├── LogSetForm.jsx
│   │   │   ├── HistoryModal.jsx
│   │   │   ├── Settings.jsx
│   │   │   └── HamburgerMenu.jsx
│   │   ├── App.jsx
│   │   ├── api.js        # Backend API calls
│   │   ├── storage.js    # localStorage utilities
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── SPEC.md               # This file
```

---

## Glossary

- **Set**: Single exercise instance with metrics (weight, reps, etc.)
- **Unsaved set**: Set logged during workout, in memory + localStorage, not yet written to CSV
- **Saved set**: Set persisted to Google Drive CSV
- **MRU**: Most Recently Used (sorting strategy for exercise dropdown)
- **RIR**: Reps In Reserve (effort metric)
- **FAB**: Floating Action Button
- **Hybrid display**: UI field visibility that adapts based on previous usage
- **Dynamic discovery**: Exercises inferred from CSV data, no separate registry
- **Batch save**: Writing multiple unsaved sets to CSV in single operation
- **Full rewrite**: CSV write strategy that reads, modifies, and writes entire file

---

*Last updated: 2026-01-17*
