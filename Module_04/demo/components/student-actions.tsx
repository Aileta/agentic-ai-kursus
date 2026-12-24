"use client";
import { Button } from "@/components/ui/button";
import { useBump, useDb } from "@/lib/use-db";
import { addLesson, addPayment, setDocs } from "@/lib/students";

export function StudentActions({ studentId, price, docs }: { studentId: number; price: number; docs: boolean }) {
  const db = useDb();
  const bump = useBump();
  const act = (f: () => void) => () => { if (db) { f(); bump(); } };
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={act(() => addLesson(db!, studentId, "theory"))}>+ Теория</Button>
      <Button size="sm" variant="outline" onClick={act(() => addLesson(db!, studentId, "practice"))}>+ Практика</Button>
      <Button size="sm" variant="outline" onClick={act(() => addPayment(db!, studentId, price))}>+ Оплата {price}</Button>
      <Button size="sm" variant="outline" onClick={act(() => setDocs(db!, studentId, !docs))}>{docs ? "Документы: сданы" : "Документы сданы"}</Button>
    </div>
  );
}
