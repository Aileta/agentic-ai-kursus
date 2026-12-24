"use client";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { stageCounts, stuckStudents, totals } from "@/lib/students";
import { StageBadge, stageColor } from "@/components/stage-badge";

import { useDb } from "@/lib/use-db";

export default function Home() {
  const db = useDb();
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const stages = stageCounts(db);
  const t = totals(db);
  const stuck = stuckStudents(db);
  const max = Math.max(...stages.map((s) => s.n), 1);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 pt-2">
        <span className="big-num text-6xl">{t.students}</span>
        <span className="text-muted-foreground">
          учеников{stuck.length > 0 && <> · застряли <b className="font-medium text-red-500">{stuck.length}</b></>}
        </span>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-1">
            {stages.map((s) => {
              const c = stageColor(s.tone);
              return (
                <Link key={s.id} href={`/students/?stage=${s.id}`} className="grid grid-cols-[7rem_1fr_1.75rem] items-center gap-3 py-1.5 text-sm hover:opacity-80">
                  <span className="text-muted-foreground">{s.name}</span>
                  <div className="bg-muted h-1.5 rounded-full">
                    <div className="bar-fill h-full rounded-full" style={{ width: `${(s.n / max) * 100}%`, background: c, boxShadow: `0 0 12px ${c}66` }} />
                  </div>
                  <span className="text-right tabular-nums">{s.n}</span>
                </Link>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-1">
            <div className="text-muted-foreground pb-2 text-sm">Нужно занятие практики</div>
            {stuck.length === 0 && <div className="text-muted-foreground py-4 text-sm">Никто не ждёт</div>}
            {stuck.slice(0, 6).map((s) => (
              <Link key={s.id} href={`/student/?id=${s.id}`} className="border-border flex items-center justify-between border-b py-2.5 text-sm last:border-0 hover:opacity-80">
                <span>{s.full_name}</span>
                <StageBadge name={s.stage_name} tone={s.stage_tone} />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
