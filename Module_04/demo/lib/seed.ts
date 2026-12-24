// Те же вымышленные данные, что в основном приложении (тот же генератор, 48 учеников).
import { Db } from "./db";
import { SCHEMA } from "./schema";

export function seed(db: Db) {
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(SCHEMA);
  let s = 42;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const day = (o: number) => new Date(Date.UTC(2026, 9, 1) + o * 86400000).toISOString().slice(0, 10);
  const stages = [["Заявка","slate"],["Знакомство","blue"],["Теория","violet"],["Практика","amber"],["Аттестация","green"],["Завершён","green"],["Отказ","red"]];
  const insStage = db.prepare("INSERT INTO stages (id,name,position,tone) VALUES (?,?,?,?)");
  stages.forEach(([n, t], i) => insStage.run(i + 1, n, i + 1, t));
  const insTr = db.prepare("INSERT INTO stage_transitions VALUES (?,?)");
  [[1,2],[1,7],[2,3],[2,7],[3,4],[3,7],[4,5],[4,3],[4,7],[5,6],[5,4]].forEach(([a, b]) => insTr.run(a, b));
  const first = ["Анна","Борис","Вера","Глеб","Дарья","Егор","Жанна","Игорь","Кира","Лев","Мира","Назар","Ольга","Павел","Рита","Савва","Тина","Усман","Фёдор","Хлоя"];
  const last = [["Алмазов","Алмазова"],["Беляев","Беляева"],["Верный","Верная"],["Громов","Громова"],["Данилов","Данилова"],["Ежов","Ежова"],["Зорин","Зорина"],["Ильин","Ильина"],["Ключев","Ключева"],["Лесной","Лесная"],["Маяков","Маякова"],["Нестеров","Нестерова"],["Орлов","Орлова"],["Птахин","Птахина"],["Рябов","Рябова"],["Светлов","Светлова"]];
  const fem = ["Анна","Вера","Дарья","Жанна","Кира","Мира","Ольга","Рита","Тина","Хлоя"];
  // Без полных тёзок: если имя занято, берём следующую фамилию.
  const used = new Set<string>();
  const fullName = (f: string, l: string[]) => {
    for (let k = last.indexOf(l); ; k++) {
      const n = `${f} ${last[k % last.length][fem.includes(f) ? 1 : 0]}`;
      if (!used.has(n)) { used.add(n); return n; }
    }
  };
  const programs = ["Базовая программа", "Расширенная программа", "Интенсив"];
  const price: Record<string, number> = { "Базовая программа": 400, "Расширенная программа": 650, "Интенсив": 900 };
  const insSt = db.prepare("INSERT INTO students (id,full_name,phone,email,program,stage_id,created_at,docs) VALUES (?,?,?,?,?,?,?,?)");
  const insLesson = db.prepare("INSERT INTO lessons (student_id,kind,held_at) VALUES (?,?,?)");
  const insPay = db.prepare("INSERT INTO payments (student_id,amount,paid_at) VALUES (?,?,?)");
  const insHist = db.prepare("INSERT INTO stage_history (student_id,from_stage_id,to_stage_id,changed_at) VALUES (?,?,?,?)");
  db.transaction(() => {
    for (let i = 0; i < 48; i++) {
      const name = fullName(pick(first), pick(last));
      const r = rnd();
      const stage = r < 0.14 ? 1 : r < 0.28 ? 2 : r < 0.5 ? 3 : r < 0.72 ? 4 : r < 0.82 ? 5 : r < 0.93 ? 6 : 7;
      const program = pick(programs);
      const created = i * 2;
      // документы: у аттестации и дальше есть всегда, у практики — у большинства, у теории — у части (без случайных чисел, чтобы данные не менялись)
      const docs = stage >= 5 && stage !== 7 ? 1 : stage === 4 ? ((i * 7) % 10 < 7 ? 1 : 0) : stage === 3 ? ((i * 7) % 10 < 4 ? 1 : 0) : 0;
      const id = i + 1;
      insSt.run(id, name, `+000 555 01${String(i).padStart(2, "0")}`, `student${i + 1}@example.test`, program, stage, day(created), docs);
      const path = stage === 7 ? [1, 2, 7] : Array.from({ length: stage }, (_, k) => k + 1);
      path.forEach((st, k) => insHist.run(id, k === 0 ? null : path[k - 1], st, day(created + k * 3)));
      if (stage >= 3 && stage !== 7) {
        insPay.run(id, Math.round(price[program] / 2), day(created + 5));
        if (stage >= 4) insPay.run(id, price[program] - Math.round(price[program] / 2), day(created + 14));
      }
      if (stage >= 3 && stage !== 7) for (let k = 0; k < (stage === 3 ? 1 + Math.floor(rnd() * 3) : 4); k++) insLesson.run(id, "theory", day(created + 6 + k * 2));
      if (stage >= 4 && stage !== 7) for (let k = 0; k < (stage === 4 ? Math.floor(rnd() * 3) : 3); k++) insLesson.run(id, "practice", day(created + 15 + k * 2));
    }
  })();
}
