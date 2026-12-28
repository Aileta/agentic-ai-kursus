// Загрузка внешних данных: суточная погода из открытого API Open-Meteo (ключ не нужен).
// Запуск: DB_PATH=... npm run import:weather. Повторный запуск обновляет те же дни, дублей нет.
import { openDb } from "./core.ts";

export type Daily = { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_sum: number[] };

export function toRows(d: Daily, place: string) {
  return d.time.map((date, i) => ({
    date, place, t_max: d.temperature_2m_max[i], t_min: d.temperature_2m_min[i], precip_mm: d.precipitation_sum[i],
  }));
}

export function saveRows(db: ReturnType<typeof openDb>, rows: ReturnType<typeof toRows>) {
  const st = db.prepare(`INSERT INTO weather_daily (date, place, t_max, t_min, precip_mm, source, imported_at)
    VALUES (@date, @place, @t_max, @t_min, @precip_mm, 'open-meteo', @now)
    ON CONFLICT(date, place) DO UPDATE SET t_max=@t_max, t_min=@t_min, precip_mm=@precip_mm, imported_at=@now`);
  const now = new Date().toISOString();
  db.transaction(() => rows.forEach((r) => st.run({ ...r, now })))();
  return rows.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lat = process.env.LAT ?? "59.44", lon = process.env.LON ?? "24.75", place = process.env.PLACE ?? "Tallinn";
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&past_days=14&forecast_days=7&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo ответил ${res.status}`);
  const json = (await res.json()) as { daily: Daily };
  const db = openDb(process.env.DB_PATH ?? "../../Module_04/app/data/school.db");
  console.log("Загружено дней:", saveRows(db, toRows(json.daily, place)));
}
