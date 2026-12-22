import Link from "next/link";
import { LayoutDashboard, Users, Database } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";

const items = [
  { href: "/", label: "Обзор", icon: LayoutDashboard },
  { href: "/students", label: "Ученики", icon: Users },
  { href: "/sql", label: "База и SQL", icon: Database },
];

export function AppSidebar() {
  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-3 text-sm font-semibold">Ученики и этапы</SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Разделы</SidebarGroupLabel>
          <SidebarMenu>
            {items.map((i) => (
              <SidebarMenuItem key={i.href}>
                <SidebarMenuButton render={<Link href={i.href} />}>
                  <i.icon />
                  <span>{i.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
