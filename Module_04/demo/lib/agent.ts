// Раздел «Агент»: готовые поручения, которые меняют базу демо так же, как кнопки приложения.
// Правила переходов — те же, что у кнопки «Перевести» (changeStage): схема этапов, оплата, допуск к аттестации.
import type { Db } from "./db";
import { admission, changeStage, getStudent, listStudents, nextStages } from "./students";

const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

export type AgentResult = { text: string; students: { id: number; name: string }[] };

const names = (db: Db, ids: number[]) => ids.map((id) => ({ id, name: getStudent(db, id)!.full_name }));
const at = (db: Db, stage: string) => listStudents(db).filter((s) => s.stage_name === stage).sort((a, b) => a.id - b.id);

export function agentShow(db: Db, stage: string): AgentResult {
  const rows = at(db, stage);
  if (!rows.length) return { text: `На этапе «${stage}» никого нет.`, students: [] };
  const shown = rows.slice(0, 12);
  return { text: `На этапе «${stage}» сейчас ${rows.length}${rows.length > shown.length ? `, показываю первых ${shown.length}` : ""}:`, students: shown.map((s) => ({ id: s.id, name: s.full_name })) };
}

/** Перевод первого ученика с «Теория» на «Практика» (разрешённый переход). */
export function agentMove(db: Db): AgentResult {
  const s = at(db, "Теория")[0];
  if (!s) return { text: "На этапе «Теория» никого не осталось, переводить некого. Нажмите «Начать заново».", students: [] };
  const before = at(db, "Теория").length;
  const to = nextStages(db, s.stage_id).find((x) => x.name === "Практика")!;
  const err = changeStage(db, s.id, to.id);
  if (err) return { text: `Приложение отказало: ${low(err)}.`, students: names(db, [s.id]) };
  return { text: `Готово: ученик переведён с «Теория» на «Практика». На «Теория» было ${before}, стало ${before - 1}. Изменение видно в разделах «Ученики» и «Обзор», в истории этапов появилась запись.`, students: names(db, [s.id]) };
}

/** Попытка перепрыгнуть через этапы: «Теория» → «Завершён». Схема переходов это запрещает. */
export function agentSkip(db: Db): AgentResult {
  const s = at(db, "Теория")[0];
  if (!s) return { text: "На этапе «Теория» никого не осталось. Нажмите «Начать заново».", students: [] };
  const to = db.prepare("SELECT id FROM stages WHERE name = 'Завершён'").get() as { id: number };
  const err = changeStage(db, s.id, to.id);
  if (!err) return { text: "Неожиданно: переход прошёл.", students: names(db, [s.id]) };
  const allowed = nextStages(db, s.stage_id).map((x) => `«${x.name}»`).join(", ");
  return { text: `Приложение отказало: ${low(err)}. Из «Теория» можно только ${allowed}. Ученик остался на месте, ничего не изменилось.`, students: names(db, [s.id]) };
}

/** Перевод на «Аттестация» ученика, у которого нет допуска (долг, не весь курс или нет документов). */
export function agentAdmit(db: Db): AgentResult {
  const s = at(db, "Практика").find((x) => !admission(x).ok);
  if (!s) return { text: "На этапе «Практика» нет учеников без допуска. Нажмите «Начать заново».", students: [] };
  const to = db.prepare("SELECT id FROM stages WHERE name = 'Аттестация'").get() as { id: number };
  const err = changeStage(db, s.id, to.id);
  if (!err) return { text: "Неожиданно: переход прошёл.", students: names(db, [s.id]) };
  return { text: `Приложение отказало: ${low(err)}. Агент подчиняется тем же правилам, что и кнопка «Перевести».`, students: names(db, [s.id]) };
}

/* ---- внешние данные: погода ---- */
export type Daily = { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_sum: number[] };
export const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=59.44&longitude=24.75&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&past_days=14&forecast_days=7&timezone=auto";

export function ensureWeather(db: Db) {
  db.exec(`CREATE TABLE IF NOT EXISTS weather_daily (
    date TEXT NOT NULL, place TEXT NOT NULL, t_max REAL, t_min REAL, precip_mm REAL,
    source TEXT NOT NULL, imported_at TEXT NOT NULL, PRIMARY KEY (date, place))`);
}

/** Сохраняет дни в таблицу. Повторная загрузка обновляет те же дни, дублей нет. */
export function saveWeather(db: Db, d: Daily, place = "Таллин") {
  ensureWeather(db);
  const now = new Date().toISOString();
  db.transaction(() => {
    d.time.forEach((date, i) =>
      db.prepare(`INSERT INTO weather_daily (date,place,t_max,t_min,precip_mm,source,imported_at) VALUES (?,?,?,?,?,?,?)
        ON CONFLICT(date,place) DO UPDATE SET t_max=excluded.t_max, t_min=excluded.t_min, precip_mm=excluded.precip_mm, imported_at=excluded.imported_at`)
        .run(date, place, d.temperature_2m_max[i], d.temperature_2m_min[i], d.precipitation_sum[i], "open-meteo.com", now));
  })();
  return d.time.length;
}

/** По умолчанию — дни до сегодняшнего включительно; прогноз на будущее — при forecast = true. */
export function listWeather(db: Db, days = 30, forecast = false, today = new Date().toISOString().slice(0, 10)) {
  ensureWeather(db);
  return db
    .prepare("SELECT date, t_max, t_min, precip_mm FROM weather_daily WHERE date <= ? ORDER BY date DESC LIMIT ?")
    .all(forecast ? "9999-12-31" : today, days) as { date: string; t_max: number; t_min: number; precip_mm: number }[];
}
