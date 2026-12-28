# Модуль 05 — MCP и внешние данные (задачи 2 и 3)

Приложение то же, что в модуле 04 («Ученики и этапы», учебные вымышленные данные).

## Что сделано
- **Задача 2, MCP.** `mcp/src/server.ts` — MCP-сервер: агент (Claude Code, Codex) получает инструменты
  `list_stages`, `stages_summary`, `list_students`, `get_student`, `move_student`, `add_student`, `list_weather`.
  Правило переходов между этапами проверяется в коде (`core.ts`), агент не может его обойти.
- **Задача 3, внешний источник.** `mcp/src/import-weather.ts` грузит суточную погоду из открытого API Open-Meteo
  (ключ не нужен) в таблицу `weather_daily`. Повторный запуск обновляет те же дни, дублей нет.

## Запуск
```
cd Module_04/app && npm install && npm run seed     # база с учениками
cd ../../Module_05/mcp && npm install
DB_PATH=../../Module_04/app/data/school.db npm run import:weather
npm test
```
Подключение к агенту (Claude Code): `claude mcp add ucheniki -e DB_PATH=<путь к school.db> -- npx tsx <путь>/mcp/src/server.ts`

## Ограничения
- Сервер работает локально (stdio), ключ и открытый адрес не нужны. Для доступа по сети понадобится HTTP-вариант с ключом.
- **Задача 1 (VPS и домен).** Рабочее приложение уже развёрнуто на собственном VPS, второй сервер ради задания не покупали.
  Адрес рабочего сервера не публикуем из соображений безопасности. Открыто учебное демо с вымышленными данными:
  https://aileta.github.io/agentic-ai-kursus/
