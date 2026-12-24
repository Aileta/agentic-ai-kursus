"use client";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StageBadge } from "@/components/stage-badge";
import { StageMenu } from "@/components/stage-menu";
import { AdmissionMarks } from "@/components/admission-marks";
import { admission, listStudents, nextStages } from "@/lib/students";
import { useDb } from "@/lib/use-db";

export default function AdmissionPage() {
  const db = useDb();
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const rows = listStudents(db)
    .filter((s) => s.stage_name === "Практика" || s.stage_name === "Аттестация")
    .sort((a, b) => Number(admission(b).ok) - Number(admission(a).ok));
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">Аттестация</h1>
      <p className="text-muted-foreground text-sm">Допуск: оплата полностью, курс пройден полностью, документы сданы. Пока есть долг, перевести на аттестацию нельзя.</p>
      <div className="border-border bg-card overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ученик</TableHead>
              <TableHead className="hidden sm:table-cell">Этап</TableHead>
              <TableHead className="hidden sm:table-cell">Условия</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => {
              const a = admission(s);
              return (
                <TableRow key={s.id}>
                  <TableCell>
                    <Link href={`/student/?id=${s.id}`} className="font-medium hover:underline">{s.full_name}</Link>
                    <div className="mt-1 sm:hidden"><AdmissionMarks s={s} /></div>
                    {!a.ok && <div className="text-bad text-xs">{a.missing.join(" · ")}</div>}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell"><StageBadge name={s.stage_name} tone={s.stage_tone} /></TableCell>
                  <TableCell className="hidden sm:table-cell"><AdmissionMarks s={s} /></TableCell>
                  <TableCell className="text-right"><StageMenu studentId={s.id} next={nextStages(db, s.stage_id)} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
