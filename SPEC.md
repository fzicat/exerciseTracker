# Exercise Logger - Spec

A simple, mobile-first web app to log exercises set-by-set. Built for quick data entry at the gym with easy recall of recent performance.

---

## Core Purpose

> **Primary goal**: Help me remember what weight I used last week for each exercise.

- Log each **set** individually (not grouping sets together)
- Quick lookup of recent history per exercise
- Simple and fast—no coaching, planning, or analytics clutter

---

## Data Model

### Exercises

| Field       | Type     | Notes                                                                         |
| ----------- | -------- | ----------------------------------------------------------------------------- |
| id          | int (PK) | Auto-increment                                                                |
| name        | string   | e.g., "Deadlift", "Plank", "Rowing Machine"                                   |
| metric_type | enum     | `weight_reps` \| `time` \| `distance` \| `time_distance` \| `weight_distance` |
| is_deleted  | boolean  | Soft-delete flag (default: false)                                             |

- **Pre-seeded** with a starter list
- User can **add new exercises** on-the-fly
- **One metric type per exercise**—create separate exercises for variants (e.g., "Farmer's Walk" vs "Farmer's Hold")
- Deleted exercises are hidden from selector but history is preserved; can be restored from Exercise Library

### Sets (Log Entries)

| Field       | Type           | Notes                                         |
| ----------- | -------------- | --------------------------------------------- |
| id          | int (PK)       | Auto-increment                                |
| exercise_id | int (FK)       | Links to `exercises.id`                       |
| logged_at   | datetime       | Set when user confirms the set (not on draft) |
| date        | date           | Workout date (defaults to today)              |
| weight      | int (null)     | In lbs (0 valid for bodyweight exercises)     |
| reps        | int (null)     | Number of reps                                |
| time_sec    | int (null)     | Duration in seconds                           |
| distance_m  | int (null)     | Distance in meters                            |
| rir         | int (null)     | Reps In Reserve (optional, no hard limits)    |
| rpe         | decimal (null) | Rate of Perceived Exertion (optional, no hard limits) |
| is_draft    | boolean        | Draft flag for unconfirmed sets (default: false) |

> **Note**: `weight`, `reps`, `time_sec`, `distance_m` are conditionally required based on the exercise's `metric_type`. User logs **either** RIR **or** RPE per set, never both.

---

## Features

### MVP (v1)

#### 1. Log a Set

- Select exercise via **fuzzy search** dropdown (most recently used first)
- If no match: show "No exercises found" + "Add [typed text] as new exercise"
- Enter metrics based on exercise type:
  - `weight_reps`: weight + reps
  - `time`: time (mm:ss or just seconds)
  - `distance`: distance in meters
  - `time_distance`: time + distance
  - `weight_distance`: weight + distance
- **Default values**: pre-fill weight/reps from the last logged set of that exercise (regardless of date)
- **RIR/RPE toggle**: RIR shown by default, can toggle to RPE
- Submit → saves with current timestamp as `logged_at`

#### 2. Quick History Button

- Button beside each exercise name
- Opens modal showing **last 10 sets** of that exercise
- Displays: date (ISO format), weight, reps (or relevant metrics), RIR/RPE
- Dismiss via: tap outside, X button, or swipe down

#### 3. Today's Log View (Main Screen)

- Header: current date
- All sets logged today, **grouped by exercise**
- **Order**: chronological by first set per exercise, oldest first
- Within each group: sets ordered by `logged_at`, oldest first
- **Inline editing**: tap a set → fields become editable
- **Save**: explicit save button with checkmark confirmation
- **Delete**: swipe-to-delete with confirm button
- **Floating "+" button**: bottom-right corner, always visible
- New sets appear at bottom of the list
- **Draft sets** (from Repeat Day): visually faded/translucent

#### 4. Repeat a Day

- Button visible on Today's Log **when empty**
- Shows list of **last 10 workout days** with logged sets
- Select a date → all sets from that day appear as **draft entries** (faded)
- **Pre-filled metrics** from the original sets
- Each draft has a "Log" button to confirm → sets `logged_at` to NOW()
- Can **delete** draft sets (remove before logging)
- Can **insert** new sets: "Insert" button appears between logged and draft sections
- **Clears old drafts** automatically when starting a new repeat session
- If a repeated exercise was deleted: skip silently

#### 5. Add New Exercise

- Triggered from search dropdown when no match found
- Enter name + select metric type
- **Metric type required**, defaults to `weight_reps`, dropdown always visible
- Available immediately after creation

#### 6. Exercise Library

- Separate screen (accessed via hamburger menu)
- View all exercises (including soft-deleted)
- Add new exercise
- **Soft-delete** exercises (hides from selector, preserves history)
- **Restore** deleted exercises
- (Future: edit exercise name/type)

#### 7. Edit Set

- Inline in Today's Log view
- Tap a set → fields become editable
- Explicit save button + checkmark on save
- Original `logged_at` timestamp preserved

#### 8. Delete Set

- Swipe-to-delete gesture
- Confirm button appears after swipe
- Removes set from DB

### Future Improvements (v2+)

- Progress charts per exercise over time
- Calendar view of workout history
- Search/filter historical data
- Exercise categories/tags
- Notes per set
- View/edit past dates

---

## Tech Stack

| Layer    | Technology            |
| -------- | --------------------- |
| Frontend | HTML + CSS + JavaScript (SPA) |
| Backend  | Python (FastAPI)      |
| Database | SQLite3               |
| Dev      | Local (localhost:8000)|
| Deploy   | Cloud (Render or Vercel) |

> **Rationale**: Single user, text-only data, simple setup. SQLite is perfect.

---

## UI/UX Guidelines

### Core Principles

- **Mobile-first**: Designed for phone use at the gym
- **Large tap targets**: Easy to hit with sweaty fingers
- **Minimal taps**: Log a set in < 5 taps
- **No clutter**: Only show what's needed for logging
- **Single-page app**: No browser navigation, all views in same window
- **Inline editing**: No separate edit screens

### Theme

- **Gruvbox Dark** (strict palette):
  - Background: `#282828`
  - Foreground: `#ebdbb2`
  - Accent/primary: **Orange** (`#fe8019` or `#d65d0e`)
  - Use official Gruvbox hex codes throughout
- **Skeleton loaders** for loading states
- **Toast notifications** for errors

### Navigation

- **Hamburger menu** with two items:
  - Today's Log
  - Exercise Library
- Browser back button → returns to Today's Log
- Page refresh → reload state from DB (drafts persist)

### Key Screens

#### 1. Home / Today's Log

- Header: current date (ISO format: `2026-01-15`)
- List of today's sets grouped by exercise (chronological, oldest first)
- Inline editable sets
- Draft sets appear faded
- Floating "+" button (bottom-right, always visible)
- "Repeat Day" button when empty

#### 2. Log Set (Inline)

- Exercise selector (fuzzy search, MRU first)
- Input fields for metrics (dynamic based on exercise type)
- RIR/RPE toggle (RIR shown by default)
- Pre-filled with last known values for that exercise
- "Last 10" button to view history modal
- Save button

#### 3. History Modal

- Triggered from "Last 10" button
- Table: Date | Weight | Reps | RIR/RPE (columns vary by metric type)
- Scrollable, dismissible (tap outside, X button, swipe down)

#### 4. Exercise Library

- List of all exercises (including deleted, marked distinctly)
- Add new exercise form (name + metric type dropdown)
- Delete button (soft-delete)
- Restore button for deleted exercises

---

## Input Specifications

### Weight

- **Integer** (whole lbs only)
- Value of 0 is valid (for bodyweight exercises like "Weighted Pull-Up" with no added weight)
- Default: last logged weight for that exercise

### Time

- Input format: `mm:ss` (e.g., `01:30` = 90 seconds)
- Also accepts raw seconds (e.g., `45` = 45 seconds)
- Supports values over 59:59 (e.g., `90:00` = 90 minutes)
- No hours support needed
- Stored as seconds (integer)

### Distance

- Input and storage in **meters** (integer)

### RIR / RPE

- **Toggle**: user picks one or the other (RIR default)
- No hard validation limits—any number accepted
- Optional field

---

## Pre-seeded Exercises

### Weight + Reps (`weight_reps`)

- Barbell Deadlift
- Back Squat
- Barbell Bench Press
- Barbell Overhead Press
- Barbell Row
- Lat Pulldown
- Seated Cable Row
- Dumbbell Bicep Curl
- Overhead Tricep Extension
- Leg Press
- Leg Curl
- Leg Extension
- Calf Raise
- Dumbbell Lateral Raise
- Barbell Romanian Deadlift
- Hip Thrust Machine
- Walking Lunges
- Dumbbell Fly

### Time (`time`)

- Plank
- Dead Hang
- Wall Sit
- Battle Rope Tabata

### Weight + Distance (`weight_distance`)

- Farmer's Walk
- Sled Push
- Sled Pull

---

## Non-Goals

- ❌ Workout planning / programming
- ❌ Personal coaching / AI suggestions
- ❌ Social features
- ❌ Offline mode (future consideration)
- ❌ Data export
- ❌ Multi-user support
- ❌ Progress photos
- ❌ Viewing/editing past dates (today only)
- ❌ Onboarding flow

---

## Edge Cases & Decisions

| Scenario | Decision |
| -------- | -------- |
| Concurrent browser tabs | Allow—both read/write to same DB |
| Page refresh mid-workout | Reload from DB; drafts persist |
| Stale drafts from previous session | Auto-clear when starting new Repeat Day |
| Repeat day with deleted exercise | Skip silently |
| Delete exercise with history | Soft-delete only; history preserved |
| No exercises match search | Show "Add [typed text] as new exercise" |
| Weight 0 | Valid (bodyweight exercises) |
| RIR + RPE both filled | UI prevents this via toggle |

---

## Decisions Summary

| Decision            | Choice                                       |
| ------------------- | -------------------------------------------- |
| Weight units        | **lbs** (integer)                            |
| Distance units      | **meters**                                   |
| Time input format   | **mm:ss** or raw seconds → stored as seconds |
| Date display format | **ISO** (`2026-01-15`)                       |
| Effort metric       | **RIR or RPE** (toggle, RIR default)         |
| Backend framework   | **FastAPI**                                  |
| Hosting             | **Cloud** (Render or Vercel)                 |
| Theme               | **Gruvbox Dark** (strict, orange accent)     |
