"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useDb } from "@/lib/use-db";
import type { Db } from "@/lib/db";
import base from "@/lib/base-page.json";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const LIMIT = 15;

function run(db: Db, sql: string) {
  const stmt = db.prepare(sql);
  if (!stmt.isSelect) throw new Error("разрешены только запросы SELECT");
  return { rows: stmt.all() as Record<string, unknown>[], cols: stmt.columns().map((c) => c.name) };
}

// Числа с пробелом между тысячами, деньги с €, нулевой остаток — прочерк.
function show(col: string, v: unknown) {
  if (typeof v !== "number") return String(v ?? "—");
  if (!base.money.includes(col)) return String(v);
  return v ? `${v.toLocaleString("ru-RU")} €` : "—";
}

function Result({ db, sql }: { db: Db; sql: string }) {
  let data: ReturnType<typeof run>;
  try {
    data = run(db, sql);
  } catch (e) {
    return <p className="text-bad text-sm">Запрос не выполнен: {(e as Error).message}</p>;
  }
  const { cols, rows } = data;
  const right = (c: string) => (rows.length > 0 && typeof rows[0][c] === "number" ? "text-right tabular-nums" : "");
  return (
    <div className="-mx-2">
      <Table>
        <TableHeader><TableRow>{cols.map((c) => <TableHead key={c} className={`text-muted-foreground text-xs font-medium ${right(c)}`}>{c}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {rows.slice(0, LIMIT).map((r, i) => (
            <TableRow key={i}>{cols.map((c, j) => <TableCell key={c} className={right(c) || (j ? "" : "whitespace-normal")}>{show(c, r[c])}</TableCell>)}</TableRow>
          ))}
          {rows.length === 0 && <TableRow><TableCell colSpan={cols.length || 1} className="text-muted-foreground">Ничего не найдено</TableCell></TableRow>}
        </TableBody>
      </Table>
      {rows.length > LIMIT && <p className="text-muted-foreground px-2 pt-3 text-xs">Показаны первые {LIMIT} из {rows.length}</p>}
    </div>
  );
}

function Question({ db, title, sql }: { db: Db; title: string; sql: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base font-semibold">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <Result db={db} sql={sql} />
        <details className="group">
          <summary className="text-primary cursor-pointer list-none text-sm select-none [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Показать запрос</span><span className="hidden group-open:inline">Скрыть запрос</span>
          </summary>
          <pre className="bg-accent text-muted-foreground mt-3 rounded-xl p-3 font-sans text-[13px] leading-relaxed break-words whitespace-pre-wrap">{sql}</pre>
        </details>
      </CardContent>
    </Card>
  );
}

function Sql() {
  const db = useDb();
  const router = useRouter();
  const q = useSearchParams().get("q") ?? "";
  const [text, setText] = useState(q);
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const [stages, ready, missing, paid] = base.queries;
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">База</h1>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4"><Question db={db} {...stages} /><Question db={db} {...ready} /></div>
        <div className="min-w-0 space-y-4"><Question db={db} {...missing} /><Question db={db} {...paid} /></div>
      </div>
      <Card>
        <CardHeader><CardTitle className="text-base font-semibold">Что хранится в базе</CardTitle></CardHeader>
        <CardContent className="grid items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
          {base.tables.map((t) => (
            <details key={t.name} className="group border-border rounded-xl border px-4 py-3 text-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none [&::-webkit-details-marker]:hidden">
                <span className="font-medium">{t.title}</span>
                <span className="text-muted-foreground flex items-center gap-3 tabular-nums">{(db.prepare(`SELECT COUNT(*) n FROM ${t.name}`).get() as { n: number }).n}<ChevronRight className="size-3.5 transition-transform group-open:rotate-90" /></span>
              </summary>
              <div className="border-border mt-3 space-y-1.5 border-t pt-3 text-[13px]">
                <div className="text-muted-foreground flex justify-between gap-3"><span>Таблица</span><span>{t.name}</span></div>
                {t.fields.map(([col, label, link]) => (
                  <div key={col} className="flex justify-between gap-3"><span>{label}{link && <span className="text-muted-foreground"><ArrowRight className="mx-1 inline size-3" />{link}</span>}</span><span className="text-muted-foreground">{col}</span></div>
                ))}
              </div>
            </details>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="text-base font-semibold">Свой запрос</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); router.push(`/sql/?q=${encodeURIComponent(text)}`, { scroll: false }); }}>
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="SELECT * FROM students" aria-label="Свой запрос" />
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
