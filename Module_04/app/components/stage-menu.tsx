"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { moveStudent } from "@/app/actions";

type Next = { id: number; name: string };

export function StageMenu({ studentId, next }: { studentId: number; next: Next[] }) {
  const [pending, start] = useTransition();
  if (next.length === 0) return <span className="text-muted-foreground text-sm">—</span>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" disabled={pending} />}>
        Перевести <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {next.map((n) => (
          <DropdownMenuItem
            key={n.id}
            onClick={() =>
              start(async () => {
                const { error } = await moveStudent(studentId, n.id);
                if (error) toast.error(error);
                else toast.success(`Теперь: ${n.name}`);
              })
            }
          >
            {n.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
