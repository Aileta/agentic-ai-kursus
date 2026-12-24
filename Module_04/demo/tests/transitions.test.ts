import { test } from "node:test";
import assert from "node:assert/strict";
import { changeStage, getStudent, history } from "../lib/students";
import { addStudent, freshDb, price, STAGE, type StageName } from "./helpers";

// Эталон из описания приложения (записан вручную, а не прочитан из базы):
// какие переходы между этапами разрешены.
const ALLOWED: [StageName, StageName][] = [
  ["Заявка", "Знакомство"], ["Заявка", "Отказ"],
  ["Знакомство", "Теория"], ["Знакомство", "Отказ"],
  ["Теория", "Практика"], ["Теория", "Отказ"],
  ["Практика", "Аттестация"], ["Практика", "Теория"], ["Практика", "Отказ"],
  ["Аттестация", "Завершён"], ["Аттестация", "Практика"],
];
const NAMES = Object.keys(STAGE) as StageName[];
const isAllowed = (a: StageName, b: StageName) => ALLOWED.some(([x, y]) => x === a && y === b);

test("все 49 пар этапов: разрешены ровно 11 переходов", async () => {
  const db = await freshDb();
  let allowedCount = 0;
  for (const from of NAMES) {
    for (const to of NAMES) {
      // Ученик, у которого выполнены ВСЕ условия (оплата, 4+3 занятия, документы),
      // чтобы отказ мог быть только из-за самой таблицы переходов.
      const id = addStudent(db, { stage: from, theory: 4, practice: 3, paid: price(), docs: true });
      const err = changeStage(db, id, STAGE[to]);
      if (isAllowed(from, to)) {
        allowedCount++;
        assert.equal(err, null, `${from} → ${to} должен быть разрешён, а вернул: ${err}`);
        assert.equal(getStudent(db, id)!.stage_name, to);
      } else {
        assert.match(err ?? "", /Нельзя перейти/, `${from} → ${to} должен быть запрещён`);
        assert.equal(getStudent(db, id)!.stage_name, from, "этап не должен измениться");
      }
    }
  }
  assert.equal(allowedCount, 11);
});

test("неизвестный ученик и неизвестный этап", async () => {
  const db = await freshDb();
  assert.equal(changeStage(db, 99999, 2), "Ученик не найден");
  const id = addStudent(db, { stage: "Заявка" });
  assert.equal(changeStage(db, id, 99), "Этап не найден");
});

test("«Теория» — только после первой оплаты", async () => {
  const db = await freshDb();
  const noPay = addStudent(db, { stage: "Знакомство" });
  assert.equal(changeStage(db, noPay, STAGE.Теория), "Сначала нужна оплата");
  assert.equal(getStudent(db, noPay)!.stage_name, "Знакомство");
  const paid = addStudent(db, { stage: "Знакомство", paid: 1 });
  assert.equal(changeStage(db, paid, STAGE.Теория), null);
});

test("успешный переход пишется в историю, отказ — нет", async () => {
  const db = await freshDb();
  const id = addStudent(db, { stage: "Заявка" });
  assert.match(changeStage(db, id, STAGE.Теория) ?? "", /Нельзя перейти/); // из «Заявки» в «Теорию» нельзя
  assert.equal(history(db, id).length, 0, "после отказа истории нет");
  assert.equal(changeStage(db, id, STAGE.Знакомство), null);
  const h = history(db, id);
  assert.equal(h.length, 1);
  assert.deepEqual([h[0].from_name, h[0].to_name], ["Заявка", "Знакомство"]);
});
