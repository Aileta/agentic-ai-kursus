"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { listStages, listStudents, nextStages } from "@/lib/students";
import { useDb } from "@/lib/use-db";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/components/stage-badge";
import { StageMenu } from "@/components/stage-menu";

function Students() {
  const db = useDb();
  const router = useRouter();
  const sp = useSearchParams();
  const q = sp.get("q") ?? "";
  const stageId = sp.get("stage") ? Number(sp.get("stage")) : undefined;
  const [text, setText] = useState(q);
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const stages = listStages(db);
  const students = listStudents(db, q || undefined, stageId);
  const counts: Record<number, number> = {};
  for (const x of listStudents(db, q || undefined)) counts[x.stage_id] = (counts[x.stage_id] ?? 0) + 1;
  const href = (stage?: number) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (stage) p.set("stage", String(stage));
    return `/students/${p.size ? "?" + p : ""}`;
  };
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">Ученики</h1>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const p = new URLSearchParams();
          if (text) p.set("q", text);
          if (stageId) p.set("stage", String(stageId));
          router.push(`/students/${p.size ? "?" + p : ""}`);
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Поиск: имя, почта, телефон" className="max-w-xs" />
        <Button type="submit" variant="secondary">Найти</Button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        <Button nativeButton={false} size="sm" variant={stageId ? "ghost" : "secondary"} render={<Link href={href()} />}>Все</Button>
        {stages.map((s) => (
          <Button key={s.id} nativeButton={false} size="sm" variant={stageId === s.id ? "secondary" : "ghost"} render={<Link href={href(s.id)} />}>
            {s.name} <span className="text-muted-foreground tabular-nums">{counts[s.id] ?? 0}</span>
          </Button>
        ))}
      </div>
      <div className="border-border bg-card overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ученик</TableHead>
              <TableHead className="hidden md:table-cell">Программа</TableHead>
              <TableHead>Этап</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Теория</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Практика</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Оплачено</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {students.map((s) => (
              <TableRow key={s.id}>
                <TableCell><Link href={`/student/?id=${s.id}`} className="font-medium hover:underline">{s.full_name}</Link></TableCell>
                <TableCell className="text-muted-foreground hidden md:table-cell">{s.program}</TableCell>
                <TableCell><StageBadge name={s.stage_name} tone={s.stage_tone} /></TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.theory}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.practice}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.paid}</TableCell>
                <TableCell className="text-right"><StageMenu studentId={s.id} next={nextStages(db, s.stage_id)} /></TableCell>
              </TableRow>
            ))}
            {students.length === 0 && (
              <TableRow><TableCell colSpan={7} className="text-muted-foreground py-8 text-center">Никого не найдено</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground text-sm">Показано: {students.length}</p>
    </div>
  );
}

export default function StudentsPage() {
  return <Suspense><Students /></Suspense>;
}
