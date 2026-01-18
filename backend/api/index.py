from fastapi import FastAPI, HTTPException, Query, Depends
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List, Dict
from datetime import datetime

from .models import (
    Set,
    SaveWorkoutRequest,
    SaveWorkoutResponse,
    ExerciseListResponse,
    SetListResponse,
    HistoryResponse
)
from .drive_client import get_drive_client
from .auth import get_current_user, UserInfo


# Global state for CSV data (will be loaded on-demand for serverless)
csv_data: List[Dict[str, str]] = []


app = FastAPI()

# CORS middleware - allow all origins for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "ok", "message": "Exercise Logger API"}


@app.get("/api/auth/verify")
async def verify_auth(user: UserInfo = Depends(get_current_user)):
    """
    Verify authentication and return user info.

    Returns:
        User information if authenticated
    """
    return {
        "authenticated": True,
        "user": {
            "email": user.email,
            "name": user.name,
            "picture": user.picture,
        }
    }


@app.get("/api/sets", response_model=SetListResponse)
async def get_sets(
    date: Optional[str] = Query(None, description="Filter by date (YYYY-MM-DD)"),
    user: UserInfo = Depends(get_current_user)
):
    """
    Get all sets, optionally filtered by date.

    Args:
        date: Optional date string in YYYY-MM-DD format

    Returns:
        List of sets as dictionaries
    """
    global csv_data

    try:
        # If no data in memory, try to reload from Drive
        if not csv_data:
            drive_client = get_drive_client()
            csv_data = drive_client.read_csv()

        # Filter by date if provided
        if date:
            try:
                # Validate date format
                datetime.strptime(date, "%Y-%m-%d")

                filtered_sets = [
                    row for row in csv_data
                    if row.get('Datetime', '').startswith(date)
                ]
                return SetListResponse(sets=filtered_sets)
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")

        return SetListResponse(sets=csv_data)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve sets: {str(e)}")


@app.get("/api/exercises", response_model=ExerciseListResponse)
async def get_exercises(user: UserInfo = Depends(get_current_user)):
    """
    Get list of unique exercise names, sorted by most recently used.

    Returns:
        List of exercise names
    """
    global csv_data

    try:
        # If no data in memory, try to reload from Drive
        if not csv_data:
            drive_client = get_drive_client()
            csv_data = drive_client.read_csv()

        # Extract unique exercises with their most recent datetime
        exercise_last_used: Dict[str, str] = {}

        for row in csv_data:
            exercise = row.get('Exercise', '').strip()
            datetime_str = row.get('Datetime', '')

            if exercise:
                # Keep track of the most recent datetime for each exercise
                if exercise not in exercise_last_used:
                    exercise_last_used[exercise] = datetime_str
                else:
                    # Compare datetimes and keep the most recent
                    if datetime_str > exercise_last_used[exercise]:
                        exercise_last_used[exercise] = datetime_str

        # Sort by most recent datetime (descending), then alphabetically
        sorted_exercises = sorted(
            exercise_last_used.items(),
            key=lambda x: (x[1], x[0]),
            reverse=True
        )

        # Extract just the exercise names
        exercises = [exercise for exercise, _ in sorted_exercises]

        return ExerciseListResponse(exercises=exercises)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve exercises: {str(e)}")


@app.get("/api/history/{exercise}", response_model=HistoryResponse)
async def get_history(exercise: str, user: UserInfo = Depends(get_current_user)):
    """
    Get last 10 sets for a specific exercise.

    Args:
        exercise: Exercise name

    Returns:
        Last 10 sets for the exercise, sorted by datetime descending
    """
    global csv_data

    try:
        # If no data in memory, try to reload from Drive
        if not csv_data:
            drive_client = get_drive_client()
            csv_data = drive_client.read_csv()

        # Filter by exercise name (case-insensitive)
        exercise_sets = [
            row for row in csv_data
            if row.get('Exercise', '').strip().lower() == exercise.lower()
        ]

        # Sort by datetime descending
        exercise_sets.sort(key=lambda x: x.get('Datetime', ''), reverse=True)

        # Limit to 10
        last_10 = exercise_sets[:10]

        return HistoryResponse(exercise=exercise, sets=last_10)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve history: {str(e)}")


@app.post("/api/reload")
async def reload_data(user: UserInfo = Depends(get_current_user)):
    """
    Force reload CSV data from Google Drive.
    Clears the in-memory cache and reloads fresh data.

    Returns:
        Success status and message
    """
    global csv_data

    try:
        drive_client = get_drive_client()
        csv_data = drive_client.read_csv()

        return {
            "success": True,
            "message": f"Data reloaded successfully. {len(csv_data)} sets loaded."
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to reload data: {str(e)}"
        )


@app.post("/api/save_workout", response_model=SaveWorkoutResponse)
async def save_workout(request: SaveWorkoutRequest, user: UserInfo = Depends(get_current_user)):
    """
    Save workout changes to Google Drive CSV.

    Handles:
    - New unsaved sets
    - Deleted sets (by datetime ID)
    - Edited sets (removes old version, adds new)

    Args:
        request: SaveWorkoutRequest with unsaved_sets, deleted_ids, edited_sets

    Returns:
        Success status and message
    """
    global csv_data

    try:
        drive_client = get_drive_client()

        # Read current CSV from Drive (fresh copy)
        current_data = drive_client.read_csv()

        # Build set of datetime IDs to delete
        deleted_datetimes = set(request.deleted_ids)

        # Add edited set datetimes to deletion list (we'll re-add them as new)
        for edited_set in request.edited_sets:
            deleted_datetimes.add(edited_set.datetime)

        # Filter out deleted and edited sets
        updated_data = [
            row for row in current_data
            if row.get('Datetime', '') not in deleted_datetimes
        ]

        # Convert new sets to dict format for CSV
        def set_to_dict(s: Set) -> Dict[str, str]:
            """Convert Set model to CSV row dictionary."""
            return {
                'Datetime': s.datetime,
                'Exercise': s.exercise,
                'Weight': str(s.weight) if s.weight is not None else '',
                'Reps': str(s.reps) if s.reps is not None else '',
                'Time': str(s.time) if s.time is not None else '',
                'Distance': str(s.distance) if s.distance is not None else '',
                'RIR': str(s.rir) if s.rir is not None else '',
            }

        # Append unsaved sets
        for new_set in request.unsaved_sets:
            updated_data.append(set_to_dict(new_set))

        # Append edited sets (as new versions)
        for edited_set in request.edited_sets:
            updated_data.append(set_to_dict(edited_set))

        # Sort by datetime to maintain chronological order
        updated_data.sort(key=lambda x: x.get('Datetime', ''))

        # Write back to Google Drive
        drive_client.write_csv(updated_data)

        # Reload global state from new CSV
        csv_data = drive_client.read_csv()

        num_added = len(request.unsaved_sets) + len(request.edited_sets)
        num_deleted = len(request.deleted_ids)

        return SaveWorkoutResponse(
            success=True,
            message=f"Workout saved successfully. Added/edited: {num_added}, Deleted: {num_deleted}"
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save workout: {str(e)}"
        )


# For local testing
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
