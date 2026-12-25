import { test } from "node:test";
import assert from "node:assert/strict";
import { admission, changeStage, COURSE, debt, getStudent, history, PRICE } from "../lib/students";
import { addStudent, freshDb, STAGE } from "./helpers";

const PROGRAMS = Object.keys(PRICE);

test("цены и размер курса — как заявлено (400 / 650 / 900, 4 теории + 3 практики)", () => {
  assert.deepEqual(PRICE, { "Базовая программа": 400, "Расширенная программа": 650, "Интенсив": 900 });
  assert.deepEqual(COURSE, { theory: 4, practice: 3 });
});

for (const program of PROGRAMS) {
  const full = PRICE[program];
  test(`допуск, «${program}»: нужно всё сразу`, async () => {
    const db = await freshDb();
    const ok = addStudent(db, { stage: "Практика", program, theory: 4, practice: 3, paid: full, docs: true });
    const a = admission(getStudent(db, ok)!);
    assert.equal(a.ok, true);
    assert.deepEqual(a.missing, []);

    // Ровно один пробел за раз — допуска нет, причина названа.
    const cases: [string, Omit<Parameters<typeof addStudent>[1], "stage">, RegExp][] = [
      ["не хватает 1 € оплаты", { paid: full - 1, theory: 4, practice: 3, docs: true }, /долг 1 €/],
      ["нет оплаты вообще", { paid: 0, theory: 4, practice: 3, docs: true }, new RegExp(`долг ${full} €`)],
      ["3 теории вместо 4", { paid: full, theory: 3, practice: 3, docs: true }, /курс 6 из 7/],
      ["2 практики вместо 3", { paid: full, theory: 4, practice: 2, docs: true }, /курс 6 из 7/],
      ["нет документов", { paid: full, theory: 4, practice: 3, docs: false }, /нет документов/],
    ];
    for (const [name, o, re] of cases) {
      const id = addStudent(db, { stage: "Практика", program, ...o });
      const a2 = admission(getStudent(db, id)!);
      assert.equal(a2.ok, false, name);
      assert.equal(a2.missing.length, 1, `${name}: должна быть ровно одна причина, а есть ${JSON.stringify(a2.missing)}`);
      assert.match(a2.missing[0], re, name);
      // и переход на «Аттестацию» закрыт с той же причиной
      const err = changeStage(db, id, STAGE.Аттестация);
      assert.match(err ?? "", /Допуска к аттестации нет/, name);
      assert.match(err ?? "", re, name);
      assert.equal(getStudent(db, id)!.stage_name, "Практика");
      assert.equal(history(db, id).length, 0);
    }
  });
}

test("все причины отказа названы сразу", async () => {
  const db = await freshDb();
  const id = addStudent(db, { stage: "Практика", paid: 100, theory: 1, practice: 0 });
  const a = admission(getStudent(db, id)!);
  assert.equal(a.missing.length, 3);
  assert.match(a.missing.join("|"), /долг 300 €.*курс 1 из 7.*нет документов/);
});

test("переплата не мешает; допуск даёт переход и запись в историю", async () => {
  const db = await freshDb();
  const id = addStudent(db, { stage: "Практика", theory: 5, practice: 4, paid: 999, docs: true });
  assert.equal(changeStage(db, id, STAGE.Аттестация), null);
  assert.equal(getStudent(db, id)!.stage_name, "Аттестация");
  assert.equal(history(db, id)[0].to_name, "Аттестация");
});

test("оплата частями суммируется", async () => {
  const db = await freshDb();
  const id = addStudent(db, { stage: "Практика", theory: 4, practice: 3, paid: 200, docs: true });
  assert.equal(admission(getStudent(db, id)!).ok, false);
  db.prepare("INSERT INTO payments (student_id,amount,paid_at) VALUES (?,?,?)").run(id, 200, "2026-10-10");
  assert.equal(admission(getStudent(db, id)!).ok, true);
});

test("долг: у «Заявки», «Знакомства» и «Отказа» его нет, дальше считается от цены", async () => {
  const db = await freshDb();
  for (const stage of ["Заявка", "Знакомство", "Отказ"] as const) {
    assert.equal(debt(getStudent(db, addStudent(db, { stage }))!), 0, stage);
  }
  assert.equal(debt(getStudent(db, addStudent(db, { stage: "Теория", paid: 150 }))!), 250);
  assert.equal(debt(getStudent(db, addStudent(db, { stage: "Теория", paid: 5000 }))!), 0, "долг не уходит в минус");
});
