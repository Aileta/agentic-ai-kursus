"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AdmissionMarks } from "@/components/admission-marks";
import { admission, getStudent, history, lessons, nextStages, payments } from "@/lib/students";
import { useDb } from "@/lib/use-db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { StageBadge } from "@/components/stage-badge";
import { StageMenu } from "@/components/stage-menu";
import { StudentActions } from "@/components/student-actions";

const HALF: Record<string, number> = { "Базовая программа": 200, "Расширенная программа": 325, "Интенсив": 450 };

function Student() {
  const db = useDb();
  const id = Number(useSearchParams().get("id"));
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const s = getStudent(db, id);
  if (!s) return <p className="text-muted-foreground py-10 text-center text-sm">Ученик не найден</p>;
  const next = nextStages(db, s.stage_id);
  return (
    <div className="space-y-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/students/" />}>Ученики</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{s.full_name}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Card>
        <CardHeader className="flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="big-num text-3xl">{s.full_name}</CardTitle>
          <div className="flex items-center gap-2"><StageBadge name={s.stage_name} tone={s.stage_tone} /><StageMenu studentId={s.id} next={next} /></div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="text-muted-foreground">{s.program} · {s.phone} · {s.email}</div>
          <div className="space-y-1"><div className="text-muted-foreground text-xs">Допуск к аттестации</div><AdmissionMarks s={s} />{!admission(s).ok && <div className="text-bad text-xs">{admission(s).missing.join(" · ")}</div>}</div>
          <StudentActions studentId={s.id} price={HALF[s.program] ?? 200} docs={s.docs === 1} />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <List title="Занятия" rows={lessons(db, s.id).map((l) => [l.kind === "theory" ? "Теория" : "Практика", l.held_at])} />
        <List title="Оплаты" rows={payments(db, s.id).map((p) => [String(p.amount), p.paid_at])} />
        <List title="История этапов" rows={history(db, s.id).map((h) => [h.to_name, h.changed_at.slice(0, 10)])} />
      </div>
    </div>
  );
}

function List({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-1 text-sm">
        {rows.length === 0 && <div className="text-muted-foreground">Пока пусто</div>}
        {rows.map((r, i) => (
          <div key={i} className="flex justify-between"><span>{r[0]}</span><span className="text-muted-foreground tabular-nums">{r[1]}</span></div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function StudentPage() {
  return <Suspense><Student /></Suspense>;
}
