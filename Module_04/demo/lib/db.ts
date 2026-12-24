// Демо: SQLite работает прямо в браузере (sql.js, WebAssembly).
// Тонкая обёртка повторяет те методы better-sqlite3, что использует приложение,
// поэтому бизнес-логика (lib/students.ts) осталась без изменений.
import type { Database as SqlJsDb, SqlValue } from "sql.js";

type Row = Record<string, unknown>;

export class Db {
  constructor(private raw: SqlJsDb) {}
  exec(sql: string) { this.raw.exec(sql); }
  prepare(sql: string) {
    const raw = this.raw;
    const all = (...args: unknown[]): Row[] => {
      const st = raw.prepare(sql);
      try {
        st.bind(args as SqlValue[]);
        const out: Row[] = [];
        while (st.step()) out.push(st.getAsObject() as Row);
        return out;
      } finally { st.free(); }
    };
    return {
      all,
      get: (...args: unknown[]) => all(...args)[0],
      run: (...args: unknown[]) => { raw.run(sql, args as SqlValue[]); },
      columns: () => {
        const st = raw.prepare(sql);
        try { return st.getColumnNames().map((name) => ({ name })); } finally { st.free(); }
      },
      isSelect: /^\s*(select|with)\b/i.test(sql),
    };
  }
  transaction<T>(fn: () => T) {
    return () => {
      this.raw.exec("BEGIN");
      try { const r = fn(); this.raw.exec("COMMIT"); return r; }
      catch (e) { this.raw.exec("ROLLBACK"); throw e; }
    };
  }
}

export type Stage = { id: number; name: string; position: number; tone: string };
export type Student = {
  id: number; full_name: string; phone: string; email: string; program: string;
  stage_id: number; stage_name: string; stage_tone: string; created_at: string;
  theory: number; practice: number; paid: number; docs: number;
};
