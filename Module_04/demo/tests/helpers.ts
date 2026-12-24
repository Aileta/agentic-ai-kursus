// Общие помощники тестов: свежая база в памяти, как в демо (sql.js + тот же seed).
import initSqlJs from "sql.js";
import { Db } from "../lib/db";
import { seed } from "../lib/seed";
import { PRICE } from "../lib/students";

export async function freshDb(): Promise<Db> {
  const SQL = await initSqlJs();
  const db = new Db(new SQL.Database());
  seed(db);
  return db;
}

export const STAGE = { Заявка: 1, Знакомство: 2, Теория: 3, Практика: 4, Аттестация: 5, Завершён: 6, Отказ: 7 } as const;
export type StageName = keyof typeof STAGE;

let nextId = 1000;

/** Добавляет вымышленного ученика с заданным числом занятий, оплатой и документами. */
export function addStudent(
  db: Db,
  o: { stage: StageName; program?: string; theory?: number; practice?: number; paid?: number; docs?: boolean },
): number {
  const id = nextId++;
  const program = o.program ?? "Базовая программа";
  db.prepare(
    "INSERT INTO students (id,full_name,phone,email,program,stage_id,created_at,docs) VALUES (?,?,?,?,?,?,?,?)",
  ).run(id, `Тест Тестов ${id}`, "+000 555 0000", `t${id}@example.test`, program, STAGE[o.stage], "2026-10-01", o.docs ? 1 : 0);
  for (let i = 0; i < (o.theory ?? 0); i++) db.prepare("INSERT INTO lessons (student_id,kind,held_at) VALUES (?,?,?)").run(id, "theory", "2026-10-02");
  for (let i = 0; i < (o.practice ?? 0); i++) db.prepare("INSERT INTO lessons (student_id,kind,held_at) VALUES (?,?,?)").run(id, "practice", "2026-10-03");
  if (o.paid) db.prepare("INSERT INTO payments (student_id,amount,paid_at) VALUES (?,?,?)").run(id, o.paid, "2026-10-04");
  return id;
}

export const price = (program = "Базовая программа") => PRICE[program];
