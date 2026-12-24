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
 *  3. «Аттестация» — только с допуском: оплачено полностью, курс пройден полностью, документы сданы.
 */
export function changeStage(db: Db, studentId: number, toStageId: number): string | null {
  
  const s = getStudent(db, studentId);
  if (!s) return "Ученик не найден";
  const to = db.prepare("SELECT * FROM stages WHERE id = ?").get(toStageId) as Stage | undefined;
  if (!to) return "Этап не найден";

  const allowed = nextStages(db, s.stage_id).some((x) => x.id === toStageId);
  if (!allowed) return `Нельзя перейти из «${s.stage_name}» в «${to.name}»`;
  if (to.name === "Теория" && s.paid <= 0) return "Сначала нужна оплата";
  if (to.name === "Аттестация") {
    const a = admission(s);
    if (!a.ok) return `Допуска к аттестации нет: ${a.missing.join(", ")}`;
  }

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

/** Полная цена программы (условные €, вымышленные). */
export const PRICE: Record<string, number> = { "Базовая программа": 400, "Расширенная программа": 650, "Интенсив": 900 };
/** «Курс пройден полностью»: сколько занятий нужно. */
export const COURSE = { theory: 4, practice: 3 };

export function debt(s: Student): number {
  // долг считаем с этапа «Теория» (первая оплата уже была), у отказавшихся долга нет
  if (s.stage_name === "Заявка" || s.stage_name === "Знакомство" || s.stage_name === "Отказ") return 0;
  return Math.max(0, (PRICE[s.program] ?? 0) - s.paid);
}

/** Допуск к аттестации: три условия. Долг блокирует допуск. */
export function admission(s: Student) {
  const pay = debt(s) === 0 && s.paid >= (PRICE[s.program] ?? 0);
  const course = s.theory >= COURSE.theory && s.practice >= COURSE.practice;
  const docs = s.docs === 1;
  const missing: string[] = [];
  if (!pay) missing.push(`долг ${Math.max(0, (PRICE[s.program] ?? 0) - s.paid)} €`);
  if (!course) missing.push(`курс ${Math.min(s.theory, COURSE.theory) + Math.min(s.practice, COURSE.practice)} из ${COURSE.theory + COURSE.practice}`);
  if (!docs) missing.push("нет документов");
  return { pay, course, docs, ok: pay && course && docs, missing };
}

export function setDocs(db: Db, studentId: number, value: boolean) {
  db.prepare("UPDATE students SET docs = ? WHERE id = ?").run(value ? 1 : 0, studentId);
}

export function overview(db: Db) {
  const all = listStudents(db);
  const active = all.filter((s) => s.stage_name !== "Отказ");
  const debtors = all.filter((s) => debt(s) > 0);
  return {
    students: all.length,
    paid: all.reduce((a, s) => a + s.paid, 0),
    debt: debtors.reduce((a, s) => a + debt(s), 0),
    debtors: debtors.length,
    fullyPaid: active.filter((s) => debt(s) === 0 && s.paid > 0).length,
  };
}

/** «Требует внимания»: только проблемы. */
export function attention(db: Db) {
  const rows: { s: Student; text: string; tone: "bad" | "warn" }[] = [];
  for (const s of listStudents(db)) {
    if (debt(s) > 0 && (s.stage_name === "Практика" || s.stage_name === "Аттестация")) rows.push({ s, text: `долг ${debt(s)} €`, tone: "bad" });
    else if (s.stage_name === "Аттестация" && s.docs === 0) rows.push({ s, text: "нет документов", tone: "warn" });
    else if (s.stage_name === "Практика" && s.practice === 0) rows.push({ s, text: "нет занятий практики", tone: "warn" });
  }
  return rows.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === "bad" ? -1 : 1));
}
