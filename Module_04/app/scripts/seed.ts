// Заполняет учебную базу вымышленными данными. Запуск: npm run seed
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const dbPath = path.join(process.cwd(), "data", "school.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
fs.rmSync(dbPath, { force: true });
const db = new Database(dbPath);
db.pragma("foreign_keys = ON");
db.exec(fs.readFileSync(path.join(process.cwd(), "lib", "schema.sql"), "utf8"));

// детерминированный «случайный» генератор — данные одинаковы при каждом запуске
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const day = (offset: number) => new Date(Date.UTC(2026, 9, 1) + offset * 86400000).toISOString().slice(0, 10);

const stages = [
  ["Заявка", "slate"],
  ["Знакомство", "blue"],
  ["Теория", "violet"],
  ["Практика", "amber"],
  ["Аттестация", "green"],
  ["Завершён", "green"],
  ["Отказ", "red"],
] as const;
const insStage = db.prepare("INSERT INTO stages (id,name,position,tone) VALUES (?,?,?,?)");
stages.forEach(([n, t], i) => insStage.run(i + 1, n, i + 1, t));

// разрешённые переходы (id этапов: 1 Заявка … 7 Отказ)
const transitions = [
  [1, 2], [1, 7], [2, 3], [2, 7], [3, 4], [3, 7], [4, 5], [4, 3], [4, 7], [5, 6], [5, 4],
];
const insTr = db.prepare("INSERT INTO stage_transitions VALUES (?,?)");
transitions.forEach(([a, b]) => insTr.run(a, b));

const first = ["Анна","Борис","Вера","Глеб","Дарья","Егор","Жанна","Игорь","Кира","Лев","Мира","Назар","Ольга","Павел","Рита","Савва","Тина","Усман","Фёдор","Хлоя"];
const last = ["Алмазов","Белова","Верный","Громова","Данилов","Ежова","Зорин","Ильина","Ключев","Лесная","Маяков","Нестеров","Орлова","Птахин","Рябова","Светлов"];
const programs = ["Базовая программа", "Расширенная программа", "Интенсив"];

const insSt = db.prepare("INSERT INTO students (full_name,phone,email,program,stage_id,created_at) VALUES (?,?,?,?,?,?)");
const insLesson = db.prepare("INSERT INTO lessons (student_id,kind,held_at) VALUES (?,?,?)");
const insPay = db.prepare("INSERT INTO payments (student_id,amount,paid_at) VALUES (?,?,?)");
const insHist = db.prepare("INSERT INTO stage_history (student_id,from_stage_id,to_stage_id,changed_at) VALUES (?,?,?,?)");
const price: Record<string, number> = { "Базовая программа": 400, "Расширенная программа": 650, "Интенсив": 900 };

db.transaction(() => {
  for (let i = 0; i < 48; i++) {
    const name = `${pick(first)} ${pick(last)}`;
    // распределение по этапам: больше учеников в начале воронки
    const r = rnd();
    const stage = r < 0.14 ? 1 : r < 0.28 ? 2 : r < 0.5 ? 3 : r < 0.72 ? 4 : r < 0.82 ? 5 : r < 0.93 ? 6 : 7;
    const program = pick(programs);
    const created = i * 2;
    const id = Number(
      insSt.run(name, `+000 555 01${String(i).padStart(2, "0")}`, `student${i + 1}@example.test`, program, stage, day(created)).lastInsertRowid,
    );
    // история этапов по цепочке до текущего (отказ — из этапа 2)
    const path = stage === 7 ? [1, 2, 7] : Array.from({ length: stage }, (_, k) => k + 1);
    path.forEach((st, k) => insHist.run(id, k === 0 ? null : path[k - 1], st, day(created + k * 3)));
    // оплата — начиная с этапа «Теория» (3), у части на «Знакомстве»
    const paid = stage >= 3 && stage !== 7;
    if (paid) {
      insPay.run(id, Math.round(price[program] / 2), day(created + 5));
      if (stage >= 4) insPay.run(id, price[program] - Math.round(price[program] / 2), day(created + 14));
    }
    // занятия: теория с этапа 3, практика с этапа 4
    if (stage >= 3 && stage !== 7) for (let k = 0; k < (stage === 3 ? 1 + Math.floor(rnd() * 3) : 4); k++) insLesson.run(id, "theory", day(created + 6 + k * 2));
    if (stage >= 4 && stage !== 7) for (let k = 0; k < (stage === 4 ? Math.floor(rnd() * 3) : 3); k++) insLesson.run(id, "practice", day(created + 15 + k * 2));
  }
})();

console.log("Готово:", db.prepare("SELECT COUNT(*) n FROM students").get());
db.close();
