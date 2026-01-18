# Exercise Logger

A mobile-first exercise tracking web app with offline support, built with FastAPI, React, and Google Drive storage.

## Features

- **Fast Logging**: <5 taps to log a set
- **Offline Support**: localStorage backup with automatic sync
- **Google Drive Storage**: Serverless CSV storage
- **Dark/Light Themes**: Gruvbox color scheme
- **Exercise History**: View last 10 sets per exercise
- **Smart Pre-filling**: Auto-fill from last set
- **Mobile-Optimized**: Touch targets ≥44px, swipe gestures

## Tech Stack

- **Backend**: Python FastAPI + Google Drive API (serverless on Vercel)
- **Frontend**: React + Vite + Tailwind CSS
- **Data Storage**: Google Drive CSV (with localStorage cache)
- **Deployment**: Vercel

## Project Structure

```
exerciseTracker/
├── backend/
│   ├── api/
│   │   ├── __init__.py (create empty file)
│   │   ├── index.py          # FastAPI app
│   │   ├── drive_client.py   # Google Drive integration
│   │   └── models.py         # Pydantic schemas
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TodaysLog.jsx
│   │   │   ├── LogSetForm.jsx
│   │   │   ├── HistoryModal.jsx
│   │   │   ├── Settings.jsx
│   │   │   ├── HamburgerMenu.jsx
│   │   │   ├── Toast.jsx
│   │   │   └── SkeletonLoader.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   ├── api.js            # Backend API client
│   │   └── storage.js        # localStorage utilities
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── vercel.json
├── .gitignore
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+
- Python 3.9+
- Google Cloud account
- Vercel account

### 1. Google Drive Setup (CRITICAL - Do This First!)

1. **Create Google Cloud Project**
   - Go to https://console.cloud.google.com
   - Create new project "Exercise Logger"

2. **Enable Google Drive API**
   - In your project, go to "APIs & Services" → "Library"
   - Search for "Google Drive API"
   - Click "Enable"

3. **Create Service Account**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "Service Account"
   - Name: "exercise-logger-service"
   - Click "Create and Continue"
   - Skip roles and permissions (click "Continue" then "Done")

4. **Download Service Account Key**
   - Click on the service account you just created
   - Go to "Keys" tab
   - Click "Add Key" → "Create new key"
   - Choose JSON format
   - Download the file (keep it safe!)

5. **Create Google Drive Folder**
   - Go to https://drive.google.com
   - Create folder "ExerciseTrackerData"
   - Right-click folder → "Share"
   - Add the service account email (found in the JSON key, looks like `exercise-logger-service@...iam.gserviceaccount.com`)
   - Set permission to "Editor"
   - Click "Send"

6. **Create CSV File**
   - Inside the "ExerciseTrackerData" folder, create a new Google Sheets file
   - Name it "exercise_log"
   - Add headers in first row: `Datetime,Exercise,Weight,Reps,Time,Distance,RIR`
   - File → Download → Comma Separated Values (.csv)
   - Upload the CSV back to the folder (delete the Sheets version)
   - Or manually create exercise_log.csv with the headers

### 2. Local Development Setup

1. **Create missing backend file**
   ```bash
   # Create empty __init__.py
   touch backend/api/__init__.py
   # Or on Windows
   type nul > backend\api\__init__.py
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Set Environment Variable (Local Testing)**
   ```bash
   # Copy the entire content of your service account JSON file
   # Set as environment variable (replace with your actual JSON)
   export GOOGLE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"...","private_key":"..."}'

   # On Windows PowerShell:
   $env:GOOGLE_SERVICE_ACCOUNT='{"type":"service_account","project_id":"...","private_key":"..."}'
   ```

4. **Test Backend Locally**
   ```bash
   # From backend directory
   cd backend
   python -m uvicorn api.index:app --reload

   # Open http://localhost:8000
   # Test: http://localhost:8000/api/sets
   ```

5. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

6. **Start Frontend Dev Server**
   ```bash
   npm run dev
   # Open http://localhost:5173
   ```

### 3. Vercel Deployment

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Link to Vercel**
   ```bash
   vercel login
   vercel link
   ```

3. **Set Environment Variable in Vercel**
   ```bash
   # Copy your service account JSON content
   vercel env add GOOGLE_SERVICE_ACCOUNT
   # When prompted:
   # - Paste the entire JSON content (one line, minified)
   # - Select: Production, Preview, Development (all environments)
   ```

   Or via Vercel Dashboard:
   - Go to your project settings
   - Environment Variables
   - Add: `GOOGLE_SERVICE_ACCOUNT`
   - Value: Entire JSON key file content (minified to one line)
   - Apply to: Production, Preview, Development

4. **Deploy**
   ```bash
   vercel --prod
   ```

5. **Test Production**
   - Visit your Vercel URL (e.g., `https://exercise-tracker-xyz.vercel.app`)
   - Test API: `https://exercise-tracker-xyz.vercel.app/api/sets`
   - Log a set and verify it appears in Google Drive CSV

## Usage

### Logging a Set
1. Tap the "+" button (bottom-right)
2. Select or type exercise name
3. Enter metrics (weight, reps, time, distance, RIR)
4. Tap "Log Set"

### Viewing History
1. In the log form, select an exercise
2. Tap "Last 10" button
3. View recent performance

### Saving Workout
- Sets are saved locally immediately (offline support)
- Tap "Save Workout" to sync to Google Drive
- Badge shows number of unsaved changes

### Editing/Deleting Sets
- Tap a set row to edit
- Swipe left on a set row to delete
- Changes are tracked until you save

### Theme Toggle
1. Open hamburger menu (top-left)
2. Go to Settings
3. Select Dark or Light theme

## API Endpoints

- `GET /api/sets?date=YYYY-MM-DD` - Get all sets (optional date filter)
- `GET /api/exercises` - Get unique exercise names (MRU sorted)
- `GET /api/history/{exercise}` - Get last 10 sets for exercise
- `POST /api/save_workout` - Save changes to Google Drive

## Data Format

### CSV Structure
```csv
Datetime,Exercise,Weight,Reps,Time,Distance,RIR
2024-01-17T10:30:00Z,Deadlift,135,5,,,2
2024-01-17T10:35:00Z,Running,,,180,2.5,
```

### Set Object (JSON)
```json
{
  "datetime": "2024-01-17T10:30:00Z",
  "exercise": "Deadlift",
  "weight": 135,
  "reps": 5,
  "time": null,
  "distance": null,
  "rir": 2
}
```

## Troubleshooting

### Backend fails to start
- Check `GOOGLE_SERVICE_ACCOUNT` environment variable is set
- Verify JSON is valid (use https://jsonlint.com)
- Ensure service account has access to Drive folder

### "CSV file not found" error
- Verify `exercise_log.csv` exists in Google Drive
- Check service account email has Editor permissions on folder
- Ensure file is named exactly "exercise_log.csv" (not .xlsx or Google Sheets)

### Frontend can't connect to backend
- Local dev: Check Vite proxy in `vite.config.js`
- Production: Verify Vercel deployment succeeded
- Check browser console for CORS errors

### Unsaved sets not persisting
- Check browser localStorage is enabled
- Try different browser if quota exceeded
- Clear cache and reload if corrupted

## Development

### Running Tests
```bash
# Backend
cd backend
pytest

# Frontend
cd frontend
npm test
```

### Building for Production
```bash
# Frontend only (backend builds automatically on Vercel)
cd frontend
npm run build
```

## License

MIT

## Credits

Built with Claude Code following the spec in SPEC.md.
