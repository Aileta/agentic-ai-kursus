export const SCHEMA = `
CREATE TABLE stages (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, position INTEGER NOT NULL, tone TEXT NOT NULL);
CREATE TABLE stage_transitions (from_stage_id INTEGER NOT NULL REFERENCES stages(id), to_stage_id INTEGER NOT NULL REFERENCES stages(id), PRIMARY KEY (from_stage_id, to_stage_id));
CREATE TABLE students (id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, program TEXT NOT NULL, stage_id INTEGER NOT NULL REFERENCES stages(id), created_at TEXT NOT NULL, docs INTEGER NOT NULL DEFAULT 0);
CREATE TABLE lessons (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), kind TEXT NOT NULL CHECK (kind IN ('theory','practice')), held_at TEXT NOT NULL);
CREATE TABLE payments (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), amount INTEGER NOT NULL, paid_at TEXT NOT NULL);
CREATE TABLE stage_history (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL REFERENCES students(id), from_stage_id INTEGER REFERENCES stages(id), to_stage_id INTEGER NOT NULL REFERENCES stages(id), changed_at TEXT NOT NULL);
CREATE INDEX idx_students_stage ON students(stage_id);
CREATE INDEX idx_lessons_student ON lessons(student_id);
CREATE INDEX idx_payments_student ON payments(student_id);
`;
