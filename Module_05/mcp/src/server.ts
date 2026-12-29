// MCP-сервер приложения «Ученики и этапы»: даёт агенту инструменты для работы с данными.
// Запуск: подключается к агенту по stdio. База по умолчанию — Module_04/app/data/school.db, другой файл — переменная DB_PATH.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import * as core from "./core.ts";

const db = core.openDb(core.dbPath());
const server = new McpServer({ name: "ucheniki-i-etapy", version: "0.1.0" });
const out = (v: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(v, null, 2) }] });
const run = (f: () => unknown) => {
  try { return out(f()); }
  catch (e) { return { isError: true, content: [{ type: "text" as const, text: (e as Error).message }] }; }
};

server.tool("list_stages", "Этапы воронки по порядку", {}, () => run(() => core.listStages(db)));
server.tool("stages_summary", "Сколько учеников на каждом этапе", {}, () => run(() => core.stagesSummary(db)));
server.tool("list_students", "Список учеников, можно по этапу или части имени",
  { stage: z.string().optional(), search: z.string().optional(), limit: z.number().int().optional() },
  (a) => run(() => core.listStudents(db, a)));
server.tool("get_student", "Карточка ученика: занятия и оплаты", { id: z.number().int() },
  ({ id }) => run(() => core.getStudent(db, id)));
server.tool("move_student", "Перевести ученика на другой этап (только по разрешённым переходам)",
  { id: z.number().int(), stage: z.string() }, ({ id, stage }) => run(() => core.moveStudent(db, id, stage)));
server.tool("add_student", "Добавить ученика на первый этап",
  { full_name: z.string().min(1), phone: z.string().min(1), email: z.string().email(), program: z.string().min(1) },
  (a) => run(() => core.addStudent(db, a)));
server.tool("list_weather", "Погода по дням, загруженная из внешнего источника. По умолчанию — последние дни до сегодняшнего, прогноз на будущее только при forecast=true",
  { days: z.number().int().optional(), forecast: z.boolean().optional() },
  ({ days, forecast }) => run(() => core.listWeather(db, days, forecast)));

await server.connect(new StdioServerTransport());
