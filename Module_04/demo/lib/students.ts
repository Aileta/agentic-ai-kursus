import type { Db, Stage, Student } from "./db";

export function listStages(db: Db): Stage[] {
  return db.prepare("SELECT * FROM stages ORDER BY position").all() as Stage[];
}

const STUDENT_SELECT = `
  SELECT s.*, st.name AS stage_name, st.tone AS stage_tone,
    (SELECT COUNT(*) FROM lessons l WHERE l.student_id = s.id AND l.kind='theory')   AS theory,
    (SELECT COUNT(*) FROM lessons l WHERE l.student_id = s.id AND l.kind='practice') AS practice,
    (SELECT COALESCE(SUM(amount),0) FROM payments p WHERE p.student_id = s.id)        AS paid
  FROM students s JOIN stages st ON st.id = s.stage_id`;

export function listStudents(db: Db, q?: string, stageId?: number): Student[] {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (q) {
    where.push("(s.full_name LIKE ? OR s.email LIKE ? OR s.phone LIKE ?)");
    args.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (stageId) {
    where.push("s.stage_id = ?");
    args.push(stageId);
  }
  const sql = `${STUDENT_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY s.id DESC`;
  return db.prepare(sql).all(...args) as Student[];
}

export function getStudent(db: Db, id: number): Student | undefined {
  return db.prepare(`${STUDENT_SELECT} WHERE s.id = ?`).get(id) as Student | undefined;
}

export function nextStages(db: Db, stageId: number): Stage[] {
  return db
    .prepare(
      `SELECT st.* FROM stage_transitions t JOIN stages st ON st.id = t.to_stage_id
       WHERE t.from_stage_id = ? ORDER BY st.position`,
    )
    .all(stageId) as Stage[];
}

export function history(db: Db, studentId: number) {
  return db
    .prepare(
      `SELECT h.changed_at, a.name AS from_name, b.name AS to_name
       FROM stage_history h LEFT JOIN stages a ON a.id = h.from_stage_id
       JOIN stages b ON b.id = h.to_stage_id
       WHERE h.student_id = ? ORDER BY h.id DESC`,
    )
    .all(studentId) as { changed_at: string; from_name: string | null; to_name: string }[];
}

export function lessons(db: Db, studentId: number) {
  return db
    .prepare("SELECT kind, held_at FROM lessons WHERE student_id = ? ORDER BY held_at DESC")
    .all(studentId) as { kind: "theory" | "practice"; held_at: string }[];
}

export function payments(db: Db, studentId: number) {
  return db
    .prepare("SELECT amount, paid_at FROM payments WHERE student_id = ? ORDER BY paid_at DESC")
    .all(studentId) as { amount: number; paid_at: string }[];
}

export function stageCounts(db: Db) {
  return db
    .prepare(
      `SELECT st.id, st.name, st.tone, COUNT(s.id) AS n
       FROM stages st LEFT JOIN students s ON s.stage_id = st.id
       GROUP BY st.id ORDER BY st.position`,
    )
    .all() as { id: number; name: string; tone: string; n: number }[];
}

export function totals(db: Db) {
  return db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM students) AS students,
              (SELECT COALESCE(SUM(amount),0) FROM payments) AS revenue,
              (SELECT COUNT(*) FROM lessons) AS lessons`,
    )
    .get() as { students: number; revenue: number; lessons: number };
}

/**
 * Бизнес-логика смены этапа. Возвращает текст ошибки или null, если всё хорошо.
 * Правила:
 *  1. переход должен быть в таблице stage_transitions;
 *  2. «Теория» — только после первой оплаты;
 *  3. «Аттестация» — только после хотя бы одного занятия теории И одного практики.
 */
export function changeStage(db: Db, studentId: number, toStageId: number): string | null {
  
  const s = getStudent(db, studentId);
  if (!s) return "Ученик не найден";
  const to = db.prepare("SELECT * FROM stages WHERE id = ?").get(toStageId) as Stage | undefined;
  if (!to) return "Этап не найден";

  const allowed = nextStages(db, s.stage_id).some((x) => x.id === toStageId);
  if (!allowed) return `Нельзя перейти из «${s.stage_name}» в «${to.name}»`;
  if (to.name === "Теория" && s.paid <= 0) return "Сначала нужна оплата";
  if (to.name === "Аттестация" && (s.theory < 1 || s.practice < 1))
    return "К аттестации — только после теории и практики (нужно хотя бы по одному занятию)";

  const now = new Date().toISOString();
  db.transaction(() => {
    db.prepare("UPDATE students SET stage_id = ? WHERE id = ?").run(toStageId, studentId);
    db.prepare(
      "INSERT INTO stage_history (student_id, from_stage_id, to_stage_id, changed_at) VALUES (?,?,?,?)",
    ).run(studentId, s.stage_id, toStageId, now);
  })();
  return null;
}

export function addLesson(db: Db, studentId: number, kind: "theory" | "practice") {
  db
    .prepare("INSERT INTO lessons (student_id, kind, held_at) VALUES (?,?,?)")
    .run(studentId, kind, new Date().toISOString().slice(0, 10));
}

export function addPayment(db: Db, studentId: number, amount: number) {
  db
    .prepare("INSERT INTO payments (student_id, amount, paid_at) VALUES (?,?,?)")
    .run(studentId, amount, new Date().toISOString().slice(0, 10));
}

/** «Застряли»: на этапе «Практика», но ни одного занятия практики — к аттестации не пустят. */
export function stuckStudents(db: Db): Student[] {
  return listStudents(db).filter((s) => s.stage_name === "Практика" && s.practice === 0);
}
