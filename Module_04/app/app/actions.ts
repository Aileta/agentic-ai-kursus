"use server";
import { revalidatePath } from "next/cache";
import { addLesson, addPayment, changeStage } from "@/lib/students";

export async function moveStudent(studentId: number, toStageId: number) {
  const error = changeStage(studentId, toStageId);
  revalidatePath("/", "layout");
  return { error };
}

export async function addLessonAction(studentId: number, kind: "theory" | "practice") {
  addLesson(studentId, kind);
  revalidatePath("/", "layout");
}

export async function addPaymentAction(studentId: number, amount: number) {
  if (amount > 0) addPayment(studentId, amount);
  revalidatePath("/", "layout");
}
