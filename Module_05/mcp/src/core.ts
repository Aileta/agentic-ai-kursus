// Логика приложения: чтение и изменение учебной базы «Ученики и этапы».
// Сервер MCP (server.ts) только вызывает эти функции — так их легко проверять тестами.
import Database from "better-sqlite3";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// База по умолчанию — файл учебного приложения М04, путь считается от этого файла, а не от папки запуска.
export const DEFAULT_DB = fileURLToPath(new URL("../../../Module_04/app/data/school.db", import.meta.url));

export function dbPath() {
  return process.env.DB_PATH ?? DEFAULT_DB;
}

export function openDb(path: string) {
  if (path !== ":memory:" && !fs.existsSync(path)) {
    throw new Error(`Файл базы не найден: ${path}. Сначала создайте её: cd Module_04/app && npm install && npm run seed`);
  }
  const db = new Database(path);
  db.pragma("foreign_keys = ON");
  db.exec(`CREATE TABLE IF NOT EXISTS weather_daily (
    date        TEXT NOT NULL,
    place       TEXT NOT NULL,
    t_max       REAL,
    t_min       REAL,
    precip_mm   REAL,
    source      TEXT NOT NULL,
    imported_at TEXT NOT NULL,
    PRIMARY KEY (date, place)
  )`);
  return db;
}
type Db = ReturnType<typeof openDb>;

export function listStages(db: Db) {
  return db.prepare("SELECT id, name, position FROM stages ORDER BY position").all();
}

export function listStudents(db: Db, opts: { stage?: string; search?: string; limit?: number } = {}) {
  const where: string[] = [];
  const args: unknown[] = [];
  if (opts.stage && !db.prepare("SELECT 1 FROM stages WHERE name = ?").get(opts.stage)) {
    const names = (db.prepare("SELECT name FROM stages ORDER BY position").all() as { name: string }[]).map((r) => `«${r.name}»`).join(", ");
    throw new Error(`Нет этапа «${opts.stage}». Есть: ${names}`);
  }
  if (opts.stage) { where.push("g.name = ?"); args.push(opts.stage); }
  if (opts.search) { where.push("s.full_name LIKE ?"); args.push(`%${opts.search}%`); }
  const sql = `SELECT s.id, s.full_name, s.program, g.name AS stage
    FROM students s JOIN stages g ON g.id = s.stage_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY s.id LIMIT ?`;
  return db.prepare(sql).all(...args, Math.min(opts.limit ?? 50, 200));
}

export type StudentRow = { id: number; full_name: string; phone: string; email: string; program: string; stage: string; created_at: string };

export function getStudent(db: Db, id: number) {
  const s = db.prepare(`SELECT s.id, s.full_name, s.phone, s.email, s.program, g.name AS stage, s.created_at
    FROM students s JOIN stages g ON g.id = s.stage_id WHERE s.id = ?`).get(id) as StudentRow | undefined;
  if (!s) throw new Error(`Ученик ${id} не найден`);
  const lessons = db.prepare("SELECT kind, held_at FROM lessons WHERE student_id = ? ORDER BY held_at").all(id);
  const payments = db.prepare("SELECT amount, paid_at FROM payments WHERE student_id = ? ORDER BY paid_at").all(id);
  return { ...s, lessons, payments };
}

// Бизнес-правило: переход только по разрешённым стрелкам таблицы stage_transitions.
export function moveStudent(db: Db, id: number, toStage: string) {
  const cur = db.prepare("SELECT stage_id FROM students WHERE id = ?").get(id) as { stage_id: number } | undefined;
  if (!cur) throw new Error(`Ученик ${id} не найден`);
  const to = db.prepare("SELECT id FROM stages WHERE name = ?").get(toStage) as { id: number } | undefined;
  if (!to) throw new Error(`Нет этапа «${toStage}»`);
  const ok = db.prepare("SELECT 1 FROM stage_transitions WHERE from_stage_id = ? AND to_stage_id = ?").get(cur.stage_id, to.id);
  if (!ok) throw new Error("Такой переход не разрешён правилами");
  const now = new Date().toISOString();
  db.transaction(() => {
    db.prepare("UPDATE students SET stage_id = ? WHERE id = ?").run(to.id, id);
    db.prepare("INSERT INTO stage_history (student_id, from_stage_id, to_stage_id, changed_at) VALUES (?,?,?,?)")
      .run(id, cur.stage_id, to.id, now);
  })();
  return getStudent(db, id);
}

export function addStudent(db: Db, p: { full_name: string; phone: string; email: string; program: string }) {
  const first = db.prepare("SELECT id FROM stages ORDER BY position LIMIT 1").get() as { id: number };
  const r = db.prepare("INSERT INTO students (full_name, phone, email, program, stage_id, created_at) VALUES (?,?,?,?,?,?)")
    .run(p.full_name, p.phone, p.email, p.program, first.id, new Date().toISOString());
  return getStudent(db, Number(r.lastInsertRowid));
}

// По умолчанию только дни до сегодняшнего включительно; прогноз на будущие дни — по просьбе (forecast: true).
export function listWeather(db: Db, days = 7, forecast = false, today = new Date().toISOString().slice(0, 10)) {
  const upTo = forecast ? "9999-12-31" : today;
  return db.prepare("SELECT date, place, t_max, t_min, precip_mm FROM weather_daily WHERE date <= ? ORDER BY date DESC LIMIT ?")
    .all(upTo, Math.min(days, 90));
}

export function stagesSummary(db: Db) {
  return db.prepare(`SELECT g.name AS stage, COUNT(s.id) AS students FROM stages g
    LEFT JOIN students s ON s.stage_id = g.id GROUP BY g.id ORDER BY g.position`).all();
}
