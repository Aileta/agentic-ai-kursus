import Link from "next/link";
import { listStages, listStudents, nextStages } from "@/lib/students";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { StageBadge } from "@/components/stage-badge";
import { StageMenu } from "@/components/stage-menu";

export const dynamic = "force-dynamic";

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string }> }) {
  const { q, stage } = await searchParams;
  const stageId = stage ? Number(stage) : undefined;
  const stages = listStages();
  const students = listStudents(q, stageId);
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2">
        <Input name="q" defaultValue={q} placeholder="Поиск: имя, почта, телефон" className="max-w-xs" />
        {stageId ? <input type="hidden" name="stage" value={stageId} /> : null}
        <Button type="submit" variant="secondary">Найти</Button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        <Button nativeButton={false} size="sm" variant={stageId ? "ghost" : "secondary"} render={<Link href={`/students${q ? `?q=${q}` : ""}`} />}>Все</Button>
        {stages.map((s) => (
          <Button key={s.id} nativeButton={false} size="sm" variant={stageId === s.id ? "secondary" : "ghost"} render={<Link href={`/students?stage=${s.id}${q ? `&q=${q}` : ""}`} />}>
            {s.name}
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
                <TableCell><Link href={`/students/${s.id}`} className="font-medium hover:underline">{s.full_name}</Link></TableCell>
                <TableCell className="text-muted-foreground hidden md:table-cell">{s.program}</TableCell>
                <TableCell><StageBadge name={s.stage_name} tone={s.stage_tone} /></TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.theory}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.practice}</TableCell>
                <TableCell className="hidden text-right tabular-nums sm:table-cell">{s.paid}</TableCell>
                <TableCell className="text-right"><StageMenu studentId={s.id} next={nextStages(s.stage_id)} /></TableCell>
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
