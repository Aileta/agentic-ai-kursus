"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { BarChart3, Bot, Command, Database, GraduationCap, Search, Users, Wallet } from "lucide-react";

const items = [
  { href: "/", label: "Обзор", icon: BarChart3 },
  { href: "/students/", label: "Ученики", icon: Users },
  { href: "/finance/", label: "Финансы", icon: Wallet },
  { href: "/admission/", label: "Аттестация", icon: GraduationCap },
  { href: "/sql/", label: "База", icon: Database },
  { href: "/agent/", label: "Агент", icon: Bot },
];

export function AppNav() {
  const path = usePathname();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  // поиск по Ctrl/Cmd+K
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/s?\/$/, "")));
  return (
    <>
      <aside className="border-border bg-background/80 sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r p-3 backdrop-blur md:flex">
        <div className="heading px-3 pt-2 pb-5 text-lg font-semibold">Ученики</div>
        {items.map((i) => (
          <Link key={i.href} href={i.href} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${active(i.href) ? "bg-accent text-primary font-semibold" : "text-muted-foreground hover:text-foreground"}`}>
            <i.icon className="size-4" />{i.label}
          </Link>
        ))}
        <ThemeToggle className="mt-auto" />
      </aside>
      <header className="border-border bg-background/80 sticky top-0 z-20 border-b backdrop-blur md:hidden">
        <div className="flex items-center justify-between px-4 pt-2.5"><span className="heading text-base font-semibold">Ученики</span><ThemeToggle /></div>
        <nav className="flex gap-0.5 overflow-x-auto px-2 py-2">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={`shrink-0 rounded-full px-2.5 py-1.5 text-[13px] ${active(i.href) ? "bg-accent text-primary font-semibold" : "text-muted-foreground"}`}>{i.label}</Link>
          ))}
        </nav>
      </header>
      <form
        className="absolute top-5 right-6 z-20 hidden md:block"
        onSubmit={(e) => { e.preventDefault(); const v = input.current?.value.trim(); router.push(`/students/${v ? "?q=" + encodeURIComponent(v) : ""}`); }}
      >
        <div className="border-border bg-card text-muted-foreground flex w-60 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm">
          <Search className="size-4" />
          <input ref={input} placeholder="Поиск" className="placeholder:text-muted-foreground w-full bg-transparent outline-none" />
          <kbd className="flex items-center text-xs"><Command className="size-3" />K</kbd>
        </div>
      </form>
    </>
  );
}
