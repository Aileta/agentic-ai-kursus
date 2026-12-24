"use client";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useBump, useDb } from "@/lib/use-db";
import { changeStage } from "@/lib/students";

type Next = { id: number; name: string };

export function StageMenu({ studentId, next }: { studentId: number; next: Next[] }) {
  const db = useDb();
  const bump = useBump();
  if (next.length === 0) return <span className="text-muted-foreground text-sm">—</span>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        Перевести <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {next.map((n) => (
          <DropdownMenuItem
            key={n.id}
            onClick={() => {
              if (!db) return;
              const error = changeStage(db, studentId, n.id);
              bump();
              if (error) toast.error(error);
              else toast.success(`Теперь: ${n.name}`);
            }}
          >
            {n.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
