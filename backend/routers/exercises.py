"""Exercises API router."""

from fastapi import APIRouter, HTTPException

from database import get_connection, dict_from_row
from models import Exercise, ExerciseCreate

router = APIRouter(prefix="/api/exercises", tags=["exercises"])


@router.get("", response_model=list[Exercise])
def list_exercises():
    """
    List all non-deleted exercises, ordered by most recently used first.
    """
    conn = get_connection()
    cursor = conn.execute("""
        SELECT e.id, e.name, e.metric_type, e.is_deleted
        FROM exercises e
        LEFT JOIN (
            SELECT exercise_id, MAX(logged_at) as last_used
            FROM sets
            WHERE is_draft = 0
            GROUP BY exercise_id
        ) s ON e.id = s.exercise_id
        WHERE e.is_deleted = 0
        ORDER BY s.last_used DESC NULLS LAST, e.name ASC
    """)
    exercises = [dict_from_row(row) for row in cursor.fetchall()]
    conn.close()
    return exercises


@router.get("/all", response_model=list[Exercise])
def list_all_exercises():
    """
    List all exercises including deleted (for Exercise Library).
    """
    conn = get_connection()
    cursor = conn.execute("""
        SELECT id, name, metric_type, is_deleted
        FROM exercises
        ORDER BY is_deleted ASC, name ASC
    """)
    exercises = [dict_from_row(row) for row in cursor.fetchall()]
    conn.close()
    return exercises


@router.post("", response_model=Exercise, status_code=201)
def create_exercise(exercise: ExerciseCreate):
    """
    Create a new exercise.
    """
    conn = get_connection()
    try:
        cursor = conn.execute(
            "INSERT INTO exercises (name, metric_type) VALUES (?, ?)",
            (exercise.name, exercise.metric_type.value)
        )
        conn.commit()
        exercise_id = cursor.lastrowid
    except Exception as e:
        conn.close()
        if "UNIQUE constraint" in str(e):
            raise HTTPException(status_code=400, detail="Exercise name already exists")
        raise HTTPException(status_code=500, detail=str(e))
    
    cursor = conn.execute("SELECT * FROM exercises WHERE id = ?", (exercise_id,))
    new_exercise = dict_from_row(cursor.fetchone())
    conn.close()
    return new_exercise


@router.delete("/{exercise_id}")
def delete_exercise(exercise_id: int):
    """
    Soft-delete an exercise (hide from selector but preserve history).
    """
    conn = get_connection()
    cursor = conn.execute("SELECT id FROM exercises WHERE id = ?", (exercise_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Exercise not found")
    
    conn.execute("UPDATE exercises SET is_deleted = 1 WHERE id = ?", (exercise_id,))
    conn.commit()
    conn.close()
    return {"message": "Exercise deleted"}


@router.post("/{exercise_id}/restore")
def restore_exercise(exercise_id: int):
    """
    Restore a soft-deleted exercise.
    """
    conn = get_connection()
    cursor = conn.execute("SELECT id FROM exercises WHERE id = ?", (exercise_id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Exercise not found")
    
    conn.execute("UPDATE exercises SET is_deleted = 0 WHERE id = ?", (exercise_id,))
    conn.commit()
    conn.close()
    return {"message": "Exercise restored"}
