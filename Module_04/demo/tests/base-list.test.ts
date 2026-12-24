// Список «Кто готов к аттестации?» на странице «База» — это отдельный SQL-запрос.
// Он должен давать тот же ответ, что и правило admission() в приложении
// (раньше они расходились). Запрос берём из того же файла, что показывает страница.
import { test } from "node:test";
import assert from "node:assert/strict";
import base from "../lib/base-page.json";
import { admission, listStudents } from "../lib/students";
import { addStudent, freshDb } from "./helpers";
import type { Db } from "../lib/db";

const sqlOf = (title: string) => {
  const q = (base.queries as { title: string; sql: string }[]).find((x) => x.title === title);
  assert.ok(q, `на странице «База» нет вопроса «${title}»`);
  return q!.sql;
};
const names = (db: Db, sql: string) => (db.prepare(sql).all() as Record<string, unknown>[]).map((r) => r["Ученик"] as string).sort();
const byRule = (db: Db, stages: string[]) =>
  listStudents(db).filter((s) => stages.includes(s.stage_name) && admission(s).ok).map((s) => s.full_name).sort();

test("«Кто готов»: список на «Базе» = правило допуска (на учебных данных)", async () => {
  const db = await freshDb();
  const expected = byRule(db, ["Практика", "Аттестация"]);
  assert.ok(expected.length > 0, "в учебных данных должен быть хоть один готовый ученик, иначе тест ничего не проверяет");
  assert.deepEqual(names(db, sqlOf("Кто готов к аттестации?")), expected);
});

test("«Кто готов»: совпадает с правилом при любой одной поломке условия", async () => {
  const db = await freshDb();
  const base0 = { stage: "Практика" as const, theory: 4, practice: 3, paid: 400, docs: true };
  const variants = [
    base0,
    { ...base0, paid: 399 }, { ...base0, theory: 3 }, { ...base0, practice: 2 }, { ...base0, docs: false },
    { ...base0, program: "Интенсив", paid: 900 }, { ...base0, program: "Интенсив", paid: 650 },
    { ...base0, program: "Расширенная программа", paid: 650 }, { ...base0, program: "Расширенная программа", paid: 400 },
    { ...base0, stage: "Аттестация" as const }, { ...base0, stage: "Теория" as const }, { ...base0, stage: "Отказ" as const },
    { ...base0, theory: 9, practice: 9, paid: 5000 },
  ];
  for (const v of variants) addStudent(db, v);
  assert.deepEqual(names(db, sqlOf("Кто готов к аттестации?")), byRule(db, ["Практика", "Аттестация"]));
});

test("«Чего не хватает»: это ровно те на «Практике», кого правило не допускает", async () => {
  const db = await freshDb();
  addStudent(db, { stage: "Практика", theory: 4, practice: 3, paid: 399, docs: true });
  addStudent(db, { stage: "Практика", theory: 3, practice: 3, paid: 400, docs: true });
  addStudent(db, { stage: "Практика", theory: 4, practice: 3, paid: 400, docs: false });
  addStudent(db, { stage: "Практика", theory: 4, practice: 3, paid: 400, docs: true });
  const expected = listStudents(db).filter((s) => s.stage_name === "Практика" && !admission(s).ok).map((s) => s.full_name).sort();
  assert.deepEqual(names(db, sqlOf("Чего не хватает до аттестации?")), expected);
});
