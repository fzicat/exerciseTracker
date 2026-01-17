-- Exercise Tracker Database Schema
-- Exercises table
CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    metric_type TEXT NOT NULL CHECK (
        metric_type IN (
            'weight_reps',
            'time',
            'distance',
            'time_distance',
            'weight_distance'
        )
    ),
    is_deleted INTEGER NOT NULL DEFAULT 0
);
-- Sets (log entries) table
CREATE TABLE IF NOT EXISTS sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exercise_id INTEGER NOT NULL,
    logged_at TEXT,
    date TEXT NOT NULL,
    weight INTEGER,
    reps INTEGER,
    time_sec INTEGER,
    distance_m INTEGER,
    rir INTEGER,
    rpe REAL,
    is_draft INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id)
);
-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_sets_exercise_id ON sets(exercise_id);
CREATE INDEX IF NOT EXISTS idx_sets_date ON sets(date);
CREATE INDEX IF NOT EXISTS idx_sets_logged_at ON sets(logged_at);
-- Pre-seeded exercises: Weight + Reps
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Barbell Deadlift', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Back Squat', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Barbell Bench Press', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Barbell Overhead Press', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Barbell Row', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Lat Pulldown', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Seated Cable Row', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Dumbbell Bicep Curl', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Overhead Tricep Extension', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Leg Press', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Leg Curl', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Leg Extension', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Calf Raise', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Dumbbell Lateral Raise', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Barbell Romanian Deadlift', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Hip Thrust Machine', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Walking Lunges', 'weight_reps');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Dumbbell Fly', 'weight_reps');
-- Pre-seeded exercises: Time
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Plank', 'time');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Dead Hang', 'time');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Wall Sit', 'time');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Battle Rope Tabata', 'time');
-- Pre-seeded exercises: Weight + Distance
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Farmer''s Walk', 'weight_distance');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Sled Push', 'weight_distance');
INSERT
    OR IGNORE INTO exercises (name, metric_type)
VALUES ('Sled Pull', 'weight_distance');