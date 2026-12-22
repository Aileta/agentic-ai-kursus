"use client";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { addLessonAction, addPaymentAction } from "@/app/actions";

export function StudentActions({ studentId, price }: { studentId: number; price: number }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(() => addLessonAction(studentId, "theory"))}>+ Теория</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(() => addLessonAction(studentId, "practice"))}>+ Практика</Button>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => start(() => addPaymentAction(studentId, price))}>+ Оплата {price}</Button>
    </div>
  );
}
