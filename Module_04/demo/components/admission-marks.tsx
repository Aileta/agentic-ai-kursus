import { Check, X } from "lucide-react";
import type { Student } from "@/lib/db";
import { admission } from "@/lib/students";

function Mark({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${ok ? "text-ok" : "text-bad"}`} title={label}>
      {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
      <span className="text-muted-foreground text-xs">{label}</span>
    </span>
  );
}

export function AdmissionMarks({ s }: { s: Student }) {
  const a = admission(s);
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      <Mark ok={a.pay} label="Оплата" />
      <Mark ok={a.course} label="Курс" />
      <Mark ok={a.docs} label="Документы" />
    </div>
  );
}
