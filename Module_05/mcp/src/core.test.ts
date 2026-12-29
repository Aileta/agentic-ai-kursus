import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_DB, openDb, listStudents, moveStudent, addStudent, listWeather, stagesSummary } from "./core.ts";
import { toRows, saveRows } from "./import-weather.ts";
import fs from "node:fs";


const SCHEMA = new URL("../../../Module_04/app/lib/schema.sql", import.meta.url);
function fresh() {
  const db = openDb(":memory:");
  db.exec(fs.readFileSync(SCHEMA, "utf8"));
  return db;
}
function seed(db: ReturnType<typeof fresh>) {
  db.exec(`INSERT INTO stages VALUES (1,'Заявка',1,'slate'),(2,'Оплата',2,'blue'),(3,'Обучение',3,'green');
    INSERT INTO stage_transitions VALUES (1,2),(2,3);`);
}

test("добавленный ученик попадает на первый этап", () => {
  const db = fresh(); seed(db);
  const s = addStudent(db, { full_name: "Иван Тестов", phone: "1", email: "a@b.ee", program: "Базовая" });
  assert.equal(s.stage, "Заявка");
  assert.equal(listStudents(db, { search: "Тестов" }).length, 1);
});

test("переход по правилам работает и пишется в историю, запрещённый отвергается", () => {
  const db = fresh(); seed(db);
  const s = addStudent(db, { full_name: "Иван Тестов", phone: "1", email: "a@b.ee", program: "Базовая" });
  assert.throws(() => moveStudent(db, s.id, "Обучение"), /не разрешён/);
  assert.equal(moveStudent(db, s.id, "Оплата").stage, "Оплата");
  assert.equal((db.prepare("SELECT COUNT(*) c FROM stage_history").get() as { c: number }).c, 1);
  assert.deepEqual(stagesSummary(db).map((r) => (r as { students: number }).students), [0, 1, 0]);
});

test("импорт погоды идемпотентен: повторная загрузка не плодит дубли", () => {
  const db = fresh();
  const rows = toRows({ time: ["2026-12-01", "2026-12-02"], temperature_2m_max: [1, 2], temperature_2m_min: [-3, -2], precipitation_sum: [0, 1.5] }, "Tallinn");
  saveRows(db, rows); saveRows(db, rows);
  assert.equal(listWeather(db, 30).length, 2);
});

test("неизвестный этап — понятная ошибка, а не пустой список", () => {
  const db = fresh(); seed(db);
  assert.throws(() => listStudents(db, { stage: "Нет такого" }), /Есть: «Заявка»/);
});

test("нет файла базы — понятная ошибка, пустая база не создаётся", () => {
  assert.throws(() => openDb("/tmp/net-takogo-faila/x.db"), /Файл базы не найден/);
  assert.ok(DEFAULT_DB.endsWith("Module_04/app/data/school.db"));
});

test("погода «за последние дни» не показывает будущие даты, прогноз — только по просьбе", () => {
  const db = fresh();
  saveRows(db, toRows({ time: ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"], temperature_2m_max: [1, 2, 3, 4, 5], temperature_2m_min: [0, 0, 0, 0, 0], precipitation_sum: [0, 0, 0, 0, 0] }, "Tallinn"));
  assert.deepEqual(listWeather(db, 3, false, "2026-12-28").map((r) => (r as { date: string }).date), ["2026-12-28", "2026-12-27", "2026-12-26"]);
  assert.equal((listWeather(db, 3, true, "2026-12-28")[0] as { date: string }).date, "2026-12-30");
});
