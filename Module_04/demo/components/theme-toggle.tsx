"use client";
import { useEffect, useState } from "react";

type Mode = "auto" | "light" | "dark";
const next: Record<Mode, Mode> = { auto: "light", light: "dark", dark: "auto" };
const label: Record<Mode, string> = { auto: "Тема: авто", light: "Тема: светлая", dark: "Тема: тёмная" };

export function applyTheme() {
  let m: Mode = "auto";
  try { m = (localStorage.getItem("theme") as Mode) || "auto"; } catch {}
  const dark = m === "dark" || (m === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  return m;
}

// По умолчанию тема устройства; кнопка переключает авто → светлая → тёмная и запоминает выбор.
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => { setMode(applyTheme()); }, []);
  return (
    <button
      type="button"
      className={`border-border bg-card text-muted-foreground shrink-0 rounded-xl border px-3 py-1.5 text-xs ${className}`}
      onClick={() => { const n = next[mode]; try { localStorage.setItem("theme", n); } catch {} setMode(n); applyTheme(); }}
    >
      {label[mode]}
    </button>
  );
}
