"use client";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StageBadge } from "@/components/stage-badge";
import { debt, listStudents, PRICE } from "@/lib/students";
import { useDb } from "@/lib/use-db";

export default function FinancePage() {
  const db = useDb();
  if (!db) return <p className="text-muted-foreground py-10 text-center text-sm">Загрузка…</p>;
  const rows = listStudents(db).filter((s) => s.paid > 0 || debt(s) > 0).sort((a, b) => debt(b) - debt(a));
  return (
    <div className="space-y-4">
      <h1 className="heading text-2xl font-semibold">Финансы</h1>
      <div className="border-border bg-card overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ученик</TableHead>
              <TableHead className="hidden sm:table-cell">Этап</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Цена</TableHead>
              <TableHead className="text-right">Оплачено</TableHead>
              <TableHead className="text-right">Остаток</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell><Link href={`/student/?id=${s.id}`} className="font-medium hover:underline">{s.full_name}</Link></TableCell>
                <TableCell className="hidden sm:table-cell"><StageBadge name={s.stage_name} tone={s.stage_tone} /></TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{PRICE[s.program]}</TableCell>
                <TableCell className="text-right tabular-nums">{s.paid}</TableCell>
                <TableCell className={`text-right tabular-nums ${debt(s) > 0 ? "text-bad font-medium" : "text-muted-foreground"}`}>{debt(s) > 0 ? debt(s) : "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="text-muted-foreground text-sm">Суммы в условных евро, данные вымышленные.</p>
    </div>
  );
}
