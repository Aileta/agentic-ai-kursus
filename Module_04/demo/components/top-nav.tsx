"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Обзор" },
  { href: "/students/", label: "Ученики" },
  { href: "/sql/", label: "База" },
];

export function TopNav() {
  const path = usePathname();
  return (
    <header className="border-border/60 sticky top-0 z-10 border-b backdrop-blur bg-background/80">
      <nav className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-4">
        {items.map((i) => {
          const active = i.href === "/" ? path === "/" : path.startsWith(i.href.replace(/\/$/, ""));
          return (
            <Link
              key={i.href}
              href={i.href}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
