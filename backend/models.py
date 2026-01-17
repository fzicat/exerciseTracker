"""Pydantic models for Exercise Tracker API."""

from datetime import date as date_type, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class MetricType(str, Enum):
    """Types of metrics an exercise can track."""
    WEIGHT_REPS = "weight_reps"
    TIME = "time"
    DISTANCE = "distance"
    TIME_DISTANCE = "time_distance"
    WEIGHT_DISTANCE = "weight_distance"


# Exercise Models

class ExerciseBase(BaseModel):
    """Base exercise model."""
    name: str
    metric_type: MetricType = MetricType.WEIGHT_REPS


class ExerciseCreate(ExerciseBase):
    """Model for creating a new exercise."""
    pass


class Exercise(ExerciseBase):
    """Full exercise model with database fields."""
    id: int
    is_deleted: bool = False

    class Config:
        from_attributes = True


# Set Models

class SetBase(BaseModel):
    """Base set model with optional metric fields."""
    exercise_id: int
    date: date_type = Field(default_factory=date_type.today)
    weight: Optional[int] = None
    reps: Optional[int] = None
    time_sec: Optional[int] = None
    distance_m: Optional[int] = None
    rir: Optional[int] = None
    rpe: Optional[float] = None


class SetCreate(SetBase):
    """Model for creating a new set."""
    is_draft: bool = False


class SetUpdate(BaseModel):
    """Model for updating a set (all fields optional)."""
    weight: Optional[int] = None
    reps: Optional[int] = None
    time_sec: Optional[int] = None
    distance_m: Optional[int] = None
    rir: Optional[int] = None
    rpe: Optional[float] = None


class Set(SetBase):
    """Full set model with database fields."""
    id: int
    logged_at: Optional[datetime] = None
    is_draft: bool = False

    class Config:
        from_attributes = True


class SetWithExercise(Set):
    """Set model with exercise details included."""
    exercise_name: str
    metric_type: MetricType
