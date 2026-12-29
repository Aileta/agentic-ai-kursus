"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { agentAdmit, agentMove, agentShow, agentSkip, listWeather, saveWeather, WEATHER_URL, type AgentResult, type Daily } from "@/lib/agent";
import { listStages } from "@/lib/students";
import { useBump, useDb } from "@/lib/use-db";

const time = () => new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function AgentPage() {
  const db = useDb();
  const bump = useBump();
  const [stage, setStage] = useState("Теория");
  const [answer, setAnswer] = useState<AgentResult | null>(null);
  const [weatherNote, setWeatherNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const note = (t: string) => setLog((l) => [`${time()} — ${t}`, ...l].slice(0, 8));
  const run = (what: string, f: () => AgentResult) => { setWeatherNote(null); setAnswer(f()); note(what); bump(); };
  const loadWeather = async () => {
    setBusy(true); setWeatherNote(null);
    try {
      const res = await fetch(WEATHER_URL);
      if (!res.ok) throw new Error(res.status === 429 ? "сервис временно отказал: слишком много запросов (код 429), попробуйте позже" : `сервис ответил кодом ${res.status}`);
      const d = ((await res.json()) as { daily: Daily }).daily;
      const n = saveWeather(db, d);
      setAnswer({ text: `Погода загружена с open-meteo.com: ${n} дней по Таллину (14 прошедших и 7 прогнозных). Она записана в таблицу базы. Ниже — дни до сегодняшнего, повторная загрузка обновит те же дни, дублей не будет.`, students: [] });
      note(`загрузил погоду: ${n} дней`);
    } catch (e) {
      setAnswer(null);
      setWeatherNote(e instanceof TypeError ? "Не удалось загрузить погоду: нет связи с интернетом или сайт недоступен. Проверьте сеть и нажмите ещё раз." : `Не удалось загрузить погоду: ${(e as Error).message}.`);
      note("погоду загрузить не удалось");
    }
    setBusy(false); bump();
  };
  const weather = listWeather(db, 14);
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">Агент</h1>
      <div className="border-border bg-card rounded-2xl border p-4 text-sm">
        Кнопки ниже показывают готовые поручения агенту. Они меняют базу этой страницы так же, как кнопки приложения, по тем же правилам. Настоящий агент подключается к приложению через MCP-сервер (код в папке Module_05 репозитория). Данные вымышленные, после перезагрузки страницы всё возвращается как было.
      </div>
      <div className="border-border bg-card space-y-3 rounded-2xl border p-4">
        <div className="text-muted-foreground text-xs">Поручения агенту</div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Этап" value={stage} onChange={(e) => setStage(e.target.value)} className="border-border bg-background h-8 rounded-lg border px-2 text-sm">
            {listStages(db).map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
          <Button size="sm" variant="outline" onClick={() => run(`показал учеников на этапе «${stage}»`, () => agentShow(db, stage))}>Показать учеников на этапе</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => run("перевёл ученика «Теория» → «Практика»", () => agentMove(db))}>Перевести ученика «Теория» → «Практика»</Button>
          <Button size="sm" variant="outline" onClick={() => run("попробовал «Теория» → «Завершён» — отказ", () => agentSkip(db))}>Попробовать «Теория» → «Завершён»</Button>
          <Button size="sm" variant="outline" onClick={() => run("попробовал «Практика» → «Аттестация» без допуска — отказ", () => agentAdmit(db))}>Практика → «Аттестация» без допуска</Button>
          <Button size="sm" variant="outline" disabled={busy} onClick={loadWeather}>{busy ? "Загружаю погоду…" : "Загрузить погоду"}</Button>
          <Button size="sm" variant="ghost" onClick={() => location.reload()}>Начать заново</Button>
        </div>
      </div>
      {answer && (
        <div className="border-border bg-card rounded-2xl border p-4">
          <div className="text-muted-foreground mb-2 text-xs">Ответ агента</div>
          <p className="leading-relaxed">{answer.text}</p>
          {answer.students.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
              {answer.students.map((s) => <Link key={s.id} href={`/student/?id=${s.id}`} className="text-primary font-medium hover:underline">{s.name}</Link>)}
            </p>
          )}
        </div>
      )}
      {weatherNote && <div className="border-border bg-card text-bad rounded-2xl border p-4 text-sm">{weatherNote}</div>}
      <div className="border-border bg-card overflow-hidden rounded-2xl border">
        <h2 className="heading px-4 pt-4 text-base font-semibold">Погода в Таллине из открытого источника</h2>
        {weather.length ? (
          <div className="max-h-80 overflow-auto">
            <Table>
              <TableHeader><TableRow><TableHead>Дата</TableHead><TableHead className="text-right">Макс.</TableHead><TableHead className="text-right">Мин.</TableHead><TableHead className="text-right">Осадки</TableHead></TableRow></TableHeader>
              <TableBody>
                {weather.map((w) => (
                  <TableRow key={w.date}><TableCell>{w.date}</TableCell><TableCell className="text-right tabular-nums">{w.t_max}°</TableCell><TableCell className="text-right tabular-nums">{w.t_min}°</TableCell><TableCell className="text-right tabular-nums">{w.precip_mm} мм</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <p className="text-muted-foreground px-4 pt-2 pb-4 text-sm">Пока не загружена. Нажмите «Загрузить погоду»: страница сходит на сайт open-meteo.com.</p>
        )}
      </div>
      {log.length > 0 && (
        <div className="border-border bg-card rounded-2xl border p-4 text-sm">
          <div className="text-muted-foreground mb-2 text-xs">Что делал агент</div>
          {log.map((l) => <div key={l} className="border-border border-b py-1.5 last:border-0">{l}</div>)}
        </div>
      )}
    </div>
  );
}
