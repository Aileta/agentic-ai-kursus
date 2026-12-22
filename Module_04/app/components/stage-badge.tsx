import { Badge } from "@/components/ui/badge";

const tones: Record<string, string> = {
  slate: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  blue: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  violet: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  amber: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  red: "bg-red-500/15 text-red-700 dark:text-red-300",
};

export function StageBadge({ name, tone }: { name: string; tone: string }) {
  return <Badge variant="ghost" className={tones[tone] ?? tones.slate}>{name}</Badge>;
}
