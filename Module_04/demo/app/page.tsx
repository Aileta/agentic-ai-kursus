"use client";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { admission, attention, listStudents, overview, stageCounts } from "@/lib/students";
import { stageColor } from "@/components/stage-badge";
import { AdmissionMarks } from "@/components/admission-marks";
import { useDb } from "@/lib/use-db";

const eur = (n: number) => `${n.toLocaleString("ru-RU")} €`;

export default function Home() {
  const db = useDb();
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const stages = stageCounts(db);
  const t = overview(db);
  const att = attention(db);
  const max = Math.max(...stages.map((s) => s.n), 1);
  const ready = listStudents(db).filter((s) => s.stage_name === "Практика" || s.stage_name === "Аттестация");
  const stuck = att.length;
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">Обзор</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Card className="col-span-2 md:col-span-1" style={{ background: "var(--accent)" }}>
          <CardContent>
            <div className="text-muted-foreground text-xs">Ученики</div>
            <div className="big-num mt-1 text-4xl">{t.students}</div>
            <div className="text-bad mt-1 text-xs">{stuck > 0 ? `требуют внимания ${stuck}` : "\u00a0"}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="text-muted-foreground text-xs">Оплачено</div>
            <div className="big-num text-ok mt-1 text-3xl" style={{ color: "var(--ok)" }}>{eur(t.paid)}</div>
            <div className="text-muted-foreground mt-1 text-xs">полных оплат: {t.fullyPaid}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <div className="text-muted-foreground text-xs">Остаток</div>
            <div className="big-num mt-1 text-3xl" style={{ color: "var(--bad)" }}>{eur(t.debt)}</div>
            <div className="text-muted-foreground mt-1 text-xs">{t.debtors} с долгом</div>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Допуск к аттестации</span>
            <Link href="/admission/" className="text-primary text-xs hover:underline">все</Link>
          </div>
          {ready.slice(0, 4).map((s) => (
            <Link key={s.id} href={`/student/?id=${s.id}`} className="border-border flex flex-col items-start justify-between gap-1 border-b py-2 text-sm last:border-0 hover:opacity-80 sm:flex-row sm:items-center sm:gap-4">
              <span>{s.full_name}</span>
              <span className="flex items-center gap-3">
                <AdmissionMarks s={s} />
                {admission(s).ok && <span className="text-ok text-xs font-medium">допуск есть</span>}
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-1">
            <div className="text-muted-foreground pb-2 text-sm">Путь ученика</div>
            {stages.map((s) => {
              const c = stageColor(s.tone);
              return (
                <Link key={s.id} href={`/students/?stage=${s.id}`} className="grid grid-cols-[6.5rem_1fr_1.75rem] items-center gap-3 py-1.5 text-sm hover:opacity-80">
                  <span className="text-muted-foreground">{s.name}</span>
                  <div className="bg-border h-1.5 rounded-full">
                    <div className="bar-fill h-full rounded-full" style={{ width: `${(s.n / max) * 100}%`, background: c }} />
                  </div>
                  <span className="text-right tabular-nums">{s.n}</span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <div className="text-muted-foreground pb-2 text-sm">Требует внимания</div>
            {att.length === 0 && <div className="text-muted-foreground py-4 text-sm">Всё в порядке</div>}
            {att.slice(0, 7).map(({ s, text, tone }) => (
              <Link key={s.id} href={`/student/?id=${s.id}`} className="border-border flex items-center justify-between border-b py-2.5 text-sm last:border-0 hover:opacity-80">
                <span>{s.full_name}</span>
                <span className={`text-xs ${tone === "bad" ? "text-bad" : "text-warn"}`}>{text}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
