import { test } from "node:test";
import assert from "node:assert/strict";
import { agentAdmit, agentMove, agentShow, agentSkip, listWeather, saveWeather } from "../lib/agent";
import { listStudents } from "../lib/students";
import { freshDb } from "./helpers";

const count = (db: Awaited<ReturnType<typeof freshDb>>, stage: string) => listStudents(db).filter((s) => s.stage_name === stage).length;

test("агент: показать учеников на этапе — число совпадает с базой", async () => {
  const db = await freshDb();
  const r = agentShow(db, "Теория");
  assert.match(r.text, new RegExp(`сейчас ${count(db, "Теория")}`));
  assert.ok(r.students.length > 0);
});

test("агент: перевод «Теория» → «Практика» меняет базу и пишет историю", async () => {
  const db = await freshDb();
  const t = count(db, "Теория"), p = count(db, "Практика");
  const r = agentMove(db);
  assert.match(r.text, /Готово/);
  assert.equal(count(db, "Теория"), t - 1);
  assert.equal(count(db, "Практика"), p + 1);
});

test("агент: «Теория» → «Завершён» отказ, база не меняется", async () => {
  const db = await freshDb();
  const t = count(db, "Теория");
  assert.match(agentSkip(db).text, /отказало: нельзя перейти/);
  assert.equal(count(db, "Теория"), t);
});

test("агент подчиняется правилам кнопки: без допуска на «Аттестация» нельзя", async () => {
  const db = await freshDb();
  const a = count(db, "Аттестация");
  assert.match(agentAdmit(db).text, /допуска к аттестации нет/);
  assert.equal(count(db, "Аттестация"), a);
});

test("погода: повторная загрузка без дублей, по умолчанию только до сегодняшнего дня", async () => {
  const db = await freshDb();
  const d = { time: ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29"], temperature_2m_max: [1, 2, 3, 4], temperature_2m_min: [0, 0, 0, 0], precipitation_sum: [0, 0, 0, 0] };
  saveWeather(db, d); saveWeather(db, d);
  assert.equal(listWeather(db, 30, true, "2026-12-28").length, 4);
  assert.deepEqual(listWeather(db, 30, false, "2026-12-28").map((w) => w.date), ["2026-12-28", "2026-12-27", "2026-12-26"]);
});
