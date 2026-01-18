from typing import Optional, List
from pydantic import BaseModel, field_validator, model_validator
from datetime import datetime


class Set(BaseModel):
    """Model representing a single exercise set."""

    datetime: str  # ISO 8601 format
    exercise: str
    weight: Optional[int] = None
    reps: Optional[int] = None
    time: Optional[int] = None  # In seconds
    distance: Optional[float] = None
    rir: Optional[int] = None  # Reps in reserve

    @field_validator('exercise')
    @classmethod
    def exercise_not_empty(cls, v: str) -> str:
        """Ensure exercise name is not empty."""
        if not v or not v.strip():
            raise ValueError('Exercise name cannot be empty')
        return v.strip()

    @field_validator('datetime')
    @classmethod
    def validate_datetime(cls, v: str) -> str:
        """Ensure datetime is in valid ISO 8601 format."""
        try:
            # Replace space with T for Python < 3.11 compatibility
            normalized = v.replace(' ', 'T').replace('Z', '+00:00')
            datetime.fromisoformat(normalized)
        except ValueError:
            raise ValueError('Datetime must be in ISO 8601 format')
        return v

    @model_validator(mode='after')
    def validate_at_least_one_metric(self):
        """Ensure at least one metric (weight/reps/time/distance) is provided."""
        if not any([self.weight, self.reps, self.time, self.distance]):
            raise ValueError(
                'At least one metric (weight, reps, time, or distance) must be provided'
            )
        return self

    @field_validator('distance')
    @classmethod
    def validate_positive_float(cls, v: Optional[float]) -> Optional[float]:
        """Ensure distance is positive if provided."""
        if v is not None and v <= 0:
            raise ValueError('Value must be positive')
        return v

    @field_validator('weight', 'reps', 'time', 'rir')
    @classmethod
    def validate_positive_int(cls, v: Optional[int]) -> Optional[int]:
        """Ensure weight, reps, time, and rir are positive if provided."""
        if v is not None and v <= 0:
            raise ValueError('Value must be positive')
        return v


class SaveWorkoutRequest(BaseModel):
    """Request model for saving a workout."""

    unsaved_sets: List[Set] = []
    deleted_ids: List[str] = []  # Datetime strings of sets to delete
    edited_sets: List[Set] = []

    @model_validator(mode='after')
    def validate_at_least_one_change(self):
        """Ensure at least one change is being made."""
        if not any([self.unsaved_sets, self.deleted_ids, self.edited_sets]):
            raise ValueError(
                'At least one change (unsaved sets, deleted IDs, or edited sets) must be provided'
            )
        return self


class SaveWorkoutResponse(BaseModel):
    """Response model for save workout operation."""

    success: bool
    message: str


class ExerciseListResponse(BaseModel):
    """Response model for exercise list."""

    exercises: List[str]


class SetListResponse(BaseModel):
    """Response model for set list."""

    sets: List[dict]  # List of sets as dictionaries


class HistoryResponse(BaseModel):
    """Response model for exercise history."""

    exercise: str
    sets: List[dict]  # Last 10 sets for the exercise
