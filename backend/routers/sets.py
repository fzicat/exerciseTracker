"""Sets (log entries) API router."""

from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from database import get_connection, dict_from_row
from models import SetCreate, SetUpdate, SetWithExercise

router = APIRouter(prefix="/api/sets", tags=["sets"])


@router.get("/today", response_model=list[SetWithExercise])
def get_today_sets(target_date: Optional[str] = Query(None)):
    """
    Get all sets for today (or specified date), with exercise details.
    Ordered by first set per exercise (chronological), then by logged_at within each exercise.
    """
    query_date = target_date or date.today().isoformat()
    
    conn = get_connection()
    cursor = conn.execute("""
        SELECT 
            s.id, s.exercise_id, s.logged_at, s.date, 
            s.weight, s.reps, s.time_sec, s.distance_m, 
            s.rir, s.rpe, s.is_draft,
            e.name as exercise_name, e.metric_type
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.date = ?
        ORDER BY 
            (SELECT MIN(s2.logged_at) FROM sets s2 WHERE s2.exercise_id = s.exercise_id AND s2.date = ? AND s2.is_draft = 0) ASC NULLS LAST,
            s.is_draft ASC,
            s.logged_at ASC NULLS LAST,
            s.id ASC
    """, (query_date, query_date))
    
    sets = [dict_from_row(row) for row in cursor.fetchall()]
    conn.close()
    return sets


@router.get("/history/{exercise_id}", response_model=list[SetWithExercise])
def get_exercise_history(exercise_id: int, limit: int = 10):
    """
    Get the last N sets for a specific exercise (excluding drafts).
    """
    conn = get_connection()
    cursor = conn.execute("""
        SELECT 
            s.id, s.exercise_id, s.logged_at, s.date,
            s.weight, s.reps, s.time_sec, s.distance_m,
            s.rir, s.rpe, s.is_draft,
            e.name as exercise_name, e.metric_type
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.exercise_id = ? AND s.is_draft = 0
        ORDER BY s.logged_at DESC
        LIMIT ?
    """, (exercise_id, limit))
    
    sets = [dict_from_row(row) for row in cursor.fetchall()]
    conn.close()
    return sets


@router.get("/last/{exercise_id}")
def get_last_set(exercise_id: int):
    """
    Get the most recent set for an exercise (for default values).
    """
    conn = get_connection()
    cursor = conn.execute("""
        SELECT weight, reps, time_sec, distance_m, rir, rpe
        FROM sets
        WHERE exercise_id = ? AND is_draft = 0
        ORDER BY logged_at DESC
        LIMIT 1
    """, (exercise_id,))
    
    row = cursor.fetchone()
    conn.close()
    return dict_from_row(row) if row else None


@router.get("/workout-days")
def get_workout_days(limit: int = 10):
    """
    Get the last N distinct workout days that have logged sets.
    """
    conn = get_connection()
    cursor = conn.execute("""
        SELECT DISTINCT date
        FROM sets
        WHERE is_draft = 0
        ORDER BY date DESC
        LIMIT ?
    """, (limit,))
    
    days = [row["date"] for row in cursor.fetchall()]
    conn.close()
    return days


@router.post("", response_model=SetWithExercise, status_code=201)
def create_set(set_data: SetCreate):
    """
    Create a new set. Sets logged_at to current timestamp if not a draft.
    """
    conn = get_connection()
    
    # Verify exercise exists and is not deleted
    cursor = conn.execute(
        "SELECT id, name, metric_type FROM exercises WHERE id = ? AND is_deleted = 0",
        (set_data.exercise_id,)
    )
    exercise = cursor.fetchone()
    if not exercise:
        conn.close()
        raise HTTPException(status_code=404, detail="Exercise not found")
    
    logged_at = None if set_data.is_draft else datetime.now().isoformat()
    
    cursor = conn.execute("""
        INSERT INTO sets (exercise_id, logged_at, date, weight, reps, time_sec, distance_m, rir, rpe, is_draft)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        set_data.exercise_id,
        logged_at,
        set_data.date.isoformat(),
        set_data.weight,
        set_data.reps,
        set_data.time_sec,
        set_data.distance_m,
        set_data.rir,
        set_data.rpe,
        1 if set_data.is_draft else 0
    ))
    conn.commit()
    set_id = cursor.lastrowid
    
    # Return the created set with exercise details
    cursor = conn.execute("""
        SELECT 
            s.id, s.exercise_id, s.logged_at, s.date,
            s.weight, s.reps, s.time_sec, s.distance_m,
            s.rir, s.rpe, s.is_draft,
            e.name as exercise_name, e.metric_type
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.id = ?
    """, (set_id,))
    
    new_set = dict_from_row(cursor.fetchone())
    conn.close()
    return new_set


@router.put("/{set_id}", response_model=SetWithExercise)
def update_set(set_id: int, set_data: SetUpdate):
    """
    Update an existing set. Preserves original logged_at timestamp.
    """
    conn = get_connection()
    
    cursor = conn.execute("SELECT id FROM sets WHERE id = ?", (set_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Set not found")
    
    # Build dynamic update query for provided fields
    updates = []
    values = []
    
    if set_data.weight is not None:
        updates.append("weight = ?")
        values.append(set_data.weight)
    if set_data.reps is not None:
        updates.append("reps = ?")
        values.append(set_data.reps)
    if set_data.time_sec is not None:
        updates.append("time_sec = ?")
        values.append(set_data.time_sec)
    if set_data.distance_m is not None:
        updates.append("distance_m = ?")
        values.append(set_data.distance_m)
    if set_data.rir is not None:
        updates.append("rir = ?")
        values.append(set_data.rir)
    if set_data.rpe is not None:
        updates.append("rpe = ?")
        values.append(set_data.rpe)
    
    if updates:
        values.append(set_id)
        conn.execute(f"UPDATE sets SET {', '.join(updates)} WHERE id = ?", values)
        conn.commit()
    
    # Return updated set
    cursor = conn.execute("""
        SELECT 
            s.id, s.exercise_id, s.logged_at, s.date,
            s.weight, s.reps, s.time_sec, s.distance_m,
            s.rir, s.rpe, s.is_draft,
            e.name as exercise_name, e.metric_type
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.id = ?
    """, (set_id,))
    
    updated_set = dict_from_row(cursor.fetchone())
    conn.close()
    return updated_set


@router.delete("/{set_id}")
def delete_set(set_id: int):
    """
    Delete a set permanently.
    """
    conn = get_connection()
    
    cursor = conn.execute("SELECT id FROM sets WHERE id = ?", (set_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Set not found")
    
    conn.execute("DELETE FROM sets WHERE id = ?", (set_id,))
    conn.commit()
    conn.close()
    return {"message": "Set deleted"}


@router.post("/{set_id}/confirm", response_model=SetWithExercise)
def confirm_set(set_id: int):
    """
    Confirm a draft set (sets logged_at to current timestamp, is_draft to false).
    """
    conn = get_connection()
    
    cursor = conn.execute("SELECT id, is_draft FROM sets WHERE id = ?", (set_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Set not found")
    
    if not row["is_draft"]:
        conn.close()
        raise HTTPException(status_code=400, detail="Set is not a draft")
    
    logged_at = datetime.now().isoformat()
    conn.execute(
        "UPDATE sets SET logged_at = ?, is_draft = 0 WHERE id = ?",
        (logged_at, set_id)
    )
    conn.commit()
    
    # Return confirmed set
    cursor = conn.execute("""
        SELECT 
            s.id, s.exercise_id, s.logged_at, s.date,
            s.weight, s.reps, s.time_sec, s.distance_m,
            s.rir, s.rpe, s.is_draft,
            e.name as exercise_name, e.metric_type
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.id = ?
    """, (set_id,))
    
    confirmed_set = dict_from_row(cursor.fetchone())
    conn.close()
    return confirmed_set


@router.post("/repeat-day")
def repeat_day(source_date: str):
    """
    Create draft sets from all sets on a source date.
    Clears existing drafts first. Skips deleted exercises.
    """
    conn = get_connection()
    
    # Clear existing drafts
    conn.execute("DELETE FROM sets WHERE is_draft = 1")
    
    # Get all sets from source date (excluding drafts, only non-deleted exercises)
    cursor = conn.execute("""
        SELECT s.exercise_id, s.weight, s.reps, s.time_sec, s.distance_m, s.rir, s.rpe
        FROM sets s
        JOIN exercises e ON s.exercise_id = e.id
        WHERE s.date = ? AND s.is_draft = 0 AND e.is_deleted = 0
        ORDER BY s.logged_at ASC
    """, (source_date,))
    
    source_sets = cursor.fetchall()
    today = date.today().isoformat()
    created_count = 0
    
    for row in source_sets:
        conn.execute("""
            INSERT INTO sets (exercise_id, date, weight, reps, time_sec, distance_m, rir, rpe, is_draft)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
        """, (
            row["exercise_id"],
            today,
            row["weight"],
            row["reps"],
            row["time_sec"],
            row["distance_m"],
            row["rir"],
            row["rpe"]
        ))
        created_count += 1
    
    conn.commit()
    conn.close()
    return {"message": f"Created {created_count} draft sets from {source_date}"}


@router.delete("/drafts")
def clear_drafts():
    """
    Clear all draft sets.
    """
    conn = get_connection()
    cursor = conn.execute("DELETE FROM sets WHERE is_draft = 1")
    deleted_count = cursor.rowcount
    conn.commit()
    conn.close()
    return {"message": f"Cleared {deleted_count} draft sets"}
