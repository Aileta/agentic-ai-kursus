"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDb } from "@/lib/use-db";
import type { Db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const QUERIES = [
  { title: "Сколько учеников на каждом этапе", sql: `SELECT st.name AS этап, COUNT(s.id) AS учеников\nFROM stages st LEFT JOIN students s ON s.stage_id = st.id\nGROUP BY st.id ORDER BY st.position` },
  { title: "Сумма оплат по программам", sql: `SELECT s.program AS программа, COUNT(DISTINCT s.id) AS платящих, SUM(p.amount) AS сумма\nFROM payments p JOIN students s ON s.id = p.student_id\nGROUP BY s.program ORDER BY сумма DESC` },
  { title: "Готовы к аттестации: есть и теория, и практика", sql: `SELECT s.full_name AS ученик,\n  SUM(l.kind='theory') AS теория, SUM(l.kind='practice') AS практика\nFROM students s JOIN lessons l ON l.student_id = s.id\nWHERE s.stage_id = (SELECT id FROM stages WHERE name='Практика')\nGROUP BY s.id HAVING теория >= 1 AND практика >= 1` },
  { title: "Ещё не могут идти на аттестацию: на практике, но без занятий практики", sql: `SELECT s.full_name AS ученик, COUNT(l.id) AS занятий_практики\nFROM students s LEFT JOIN lessons l ON l.student_id = s.id AND l.kind='practice'\nWHERE s.stage_id = (SELECT id FROM stages WHERE name='Практика')\nGROUP BY s.id HAVING занятий_практики = 0` },
];

function run(db: Db, sql: string) {
  const stmt = db.prepare(sql);
  if (!stmt.isSelect) throw new Error("Разрешены только запросы SELECT");
  const rows = stmt.all() as Record<string, unknown>[];
  return { cols: stmt.columns().map((c) => c.name), rows };
}

function Result({ db, sql }: { db: Db; sql: string }) {
  try {
    const { cols, rows } = run(db, sql);
    return (
      <Table>
        <TableHeader><TableRow>{cols.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.slice(0, 15).map((r, i) => (
            <TableRow key={i}>{cols.map((c) => <TableCell key={c}>{String(r[c] ?? "")}</TableCell>)}</TableRow>
          ))}
          {rows.length === 0 && <TableRow><TableCell colSpan={cols.length} className="text-muted-foreground">Пусто</TableCell></TableRow>}
        </TableBody>
      </Table>
    );
  } catch (e) {
    return <p className="text-destructive text-sm">{(e as Error).message}</p>;
  }
}

function Sql() {
  const db = useDb();
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const [text, setText] = useState(q);
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const tables = db.prepare("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string; sql: string }[];
  const counts = Object.fromEntries(tables.map((t) => [t.name, (db.prepare(`SELECT COUNT(*) n FROM ${t.name}`).get() as { n: number }).n]));
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">База</h1>
      <Card>
        <CardHeader><CardTitle>Схема базы</CardTitle></CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {tables.map((t) => {
            const cols = db.prepare(`PRAGMA table_info(${t.name})`).all() as { name: string; type: string; pk: number }[];
            const fks = db.prepare(`PRAGMA foreign_key_list(${t.name})`).all() as { from: string; table: string }[];
            return (
              <div key={t.name} className="rounded-lg border p-3 text-sm">
                <div className="mb-1 flex justify-between font-medium"><span>{t.name}</span><span className="text-muted-foreground">{counts[t.name]} строк</span></div>
                {cols.map((c) => {
                  const fk = fks.find((f) => f.from === c.name);
                  return (
                    <div key={c.name} className="flex justify-between text-xs">
                      <span>{c.name}{c.pk ? " 🔑" : ""}</span>
                      <span className="text-muted-foreground">{fk ? `→ ${fk.table}` : c.type}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </CardContent>
      </Card>
      {QUERIES.map((x) => (
        <Card key={x.title}>
          <CardHeader><CardTitle className="text-base">{x.title}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <pre className="bg-muted overflow-x-auto rounded-md p-3 font-sans text-sm leading-relaxed whitespace-pre-wrap">{x.sql}</pre>
            <Result db={db} sql={x.sql} />
          </CardContent>
        </Card>
      ))}
      <Card>
        <CardHeader><CardTitle className="text-base">Свой запрос (только SELECT)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); router.push(`/sql/?q=${encodeURIComponent(text)}`); }}>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="SELECT * FROM students LIMIT 5" />
            <Button type="submit">Выполнить</Button>
          </form>
          {q && <Result db={db} sql={q} />}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SqlPage() {
  return <Suspense><Sql /></Suspense>;
}
