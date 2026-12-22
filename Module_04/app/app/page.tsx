import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { stageCounts, totals } from "@/lib/students";
import { StageBadge } from "@/components/stage-badge";

export const dynamic = "force-dynamic";

export default function Home() {
  const stages = stageCounts();
  const t = totals();
  const max = Math.max(...stages.map((s) => s.n), 1);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="grid grid-cols-3 gap-3">
        {[
          ["Учеников", t.students],
          ["Занятий", t.lessons],
          ["Оплачено", t.revenue.toLocaleString("ru-RU")],
        ].map(([k, v]) => (
          <Card key={k}>
            <CardHeader><CardTitle className="text-muted-foreground text-sm font-normal">{k}</CardTitle></CardHeader>
            <CardContent className="text-2xl font-semibold">{v}</CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader><CardTitle>Воронка</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {stages.map((s) => (
            <Link key={s.id} href={`/students?stage=${s.id}`} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 hover:opacity-80">
              <StageBadge name={s.name} tone={s.tone} />
              <div className="bg-muted h-2 rounded-full">
                <div className="bg-primary h-2 rounded-full" style={{ width: `${(s.n / max) * 100}%` }} />
              </div>
              <span className="text-right tabular-nums">{s.n}</span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
