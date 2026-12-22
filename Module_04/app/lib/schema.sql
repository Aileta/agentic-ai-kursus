-- Учебная база: ученики и этапы (все данные вымышленные)
CREATE TABLE IF NOT EXISTS stages (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL UNIQUE,
  position  INTEGER NOT NULL,          -- порядок на воронке
  tone      TEXT NOT NULL              -- цвет бейджа: slate|blue|violet|amber|green|red
);

-- Бизнес-логика: какие переходы между этапами разрешены
CREATE TABLE IF NOT EXISTS stage_transitions (
  from_stage_id INTEGER NOT NULL REFERENCES stages(id),
  to_stage_id   INTEGER NOT NULL REFERENCES stages(id),
  PRIMARY KEY (from_stage_id, to_stage_id)
);

CREATE TABLE IF NOT EXISTS students (
  id         INTEGER PRIMARY KEY,
  full_name  TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT NOT NULL,
  program    TEXT NOT NULL,            -- программа обучения
  stage_id   INTEGER NOT NULL REFERENCES stages(id),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  id         INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  kind       TEXT NOT NULL CHECK (kind IN ('theory','practice')),
  held_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id         INTEGER PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id),
  amount     INTEGER NOT NULL,         -- в условных единицах
  paid_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stage_history (
  id            INTEGER PRIMARY KEY,
  student_id    INTEGER NOT NULL REFERENCES students(id),
  from_stage_id INTEGER REFERENCES stages(id),
  to_stage_id   INTEGER NOT NULL REFERENCES stages(id),
  changed_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_stage ON students(stage_id);
CREATE INDEX IF NOT EXISTS idx_lessons_student ON lessons(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_student ON payments(student_id);
