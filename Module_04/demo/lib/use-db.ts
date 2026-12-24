"use client";
import { useDbState } from "./db-context";
// Возвращает базу (или null, пока она грузится). Страница перерисовывается после каждой правки.
export function useDb() {
  const { db } = useDbState();
  return db;
}
export const useBump = () => useDbState().bump;
