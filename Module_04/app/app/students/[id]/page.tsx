import Link from "next/link";
import { notFound } from "next/navigation";
import { getStudent, history, lessons, nextStages, payments } from "@/lib/students";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { StageBadge } from "@/components/stage-badge";
import { StageMenu } from "@/components/stage-menu";
import { StudentActions } from "@/components/student-actions";

export const dynamic = "force-dynamic";
const PRICE: Record<string, number> = { "Базовая программа": 200, "Расширенная программа": 325, "Интенсив": 450 };

export default async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = getStudent(Number(id));
  if (!s) notFound();
  const next = nextStages(s.stage_id);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink render={<Link href="/students" />}>Ученики</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{s.full_name}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-xl">{s.full_name}</CardTitle>
          <div className="flex items-center gap-2"><StageBadge name={s.stage_name} tone={s.stage_tone} /><StageMenu studentId={s.id} next={next} /></div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="text-muted-foreground">{s.program} · {s.phone} · {s.email}</div>
          <StudentActions studentId={s.id} price={PRICE[s.program] ?? 200} />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <List title="Занятия" rows={lessons(s.id).map((l) => [l.kind === "theory" ? "Теория" : "Практика", l.held_at])} />
        <List title="Оплаты" rows={payments(s.id).map((p) => [String(p.amount), p.paid_at])} />
        <List title="История этапов" rows={history(s.id).map((h) => [h.to_name, h.changed_at.slice(0, 10)])} />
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
